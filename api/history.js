import { createRequire } from "module";
import { toYahoo, YF_HEADERS } from "./_yahoo-map.js";
import { marketCacheHeader } from "./_cache.js";

// ─── Bundled cache data (guaranteed available on Vercel) ─────────
const require = createRequire(import.meta.url);
let CACHE = { indices: [], history: {} };
try { CACHE = require("../data/indices-cache.json"); } catch {}

const INDEX_STOOQ_SYMBOLS = new Set(["wig20", "wig", "mwig40", "swig80"]);
const BANKIER_INDEX_MAP = {
  wig20: "WIG20",
  wig: "WIG",
  mwig40: "MWIG40",
  swig80: "SWIG80",
};
const STOOQ_ALIAS = {
  sp500: "^spx",
  nasdaq: "^ndq",
  djia: "^dji",
  dax: "^dax",
  ftse: "^ukx",
  cac40: "^cac",
  nikkei: "^nkx",
  hsi: "^hsi",
};
const FETCH_TIMEOUT_MS = 8_000;
const MAX_DAILY_BARS_BEFORE_WEEKLY = 2_200; // ~8.8 years of daily sessions

const WARSAW_DTF = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function toWarsawParts(unixSec) {
  const parts = WARSAW_DTF.formatToParts(new Date(unixSec * 1000));
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
  };
}

function isStooqErrorBody(csv) {
  if (!csv || csv.length < 20) return true;
  const head = csv.slice(0, 240);
  return /limit|<!doctype|<html|brak danych|exceeded/i.test(head);
}

function toStooqSymbol(symbol) {
  const s = String(symbol).toLowerCase();
  return STOOQ_ALIAS[s] || s;
}

function isoWeekKey(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function aggregateToWeekly(dailyBars) {
  const buckets = new Map();
  for (const b of dailyBars) {
    const key = isoWeekKey(b.date);
    const prev = buckets.get(key);
    if (!prev) {
      buckets.set(key, {
        date: b.date,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume || 0,
      });
    } else {
      prev.date = b.date; // keep last trading session date of the week
      if (b.high > prev.high) prev.high = b.high;
      if (b.low < prev.low) prev.low = b.low;
      prev.close = b.close;
      prev.volume += b.volume || 0;
    }
  }
  return [...buckets.values()];
}

// ─── Handler ─────────────────────────────────────────────────────

export default async function handler(req, res) {
  const { symbol, interval: reqInterval, range: reqRange } = req.query;
  if (!symbol) return res.status(400).json({ error: "Symbol is required" });

  const interval = reqInterval === "1h" ? "1h" : reqInterval === "1wk" ? "1wk" : "1d";
  const range = interval === "1h"
    ? "10d"
    : (reqRange === "max" ? "max" : reqRange === "5y" ? "5y" : "1y");

  res.setHeader("Cache-Control", marketCacheHeader(
    interval === "1h"
      ? { openMaxAge: 30, openSMaxAge: 60, openSwr: 300, closedMaxAge: 300, closedSMaxAge: 3600, closedSwr: 86400 }
      : range === "1y"
        ? { openMaxAge: 120, openSMaxAge: 600, openSwr: 3600, closedMaxAge: 600, closedSMaxAge: 3600, closedSwr: 86400 }
        : { openMaxAge: 300, openSMaxAge: 1800, openSwr: 7200, closedMaxAge: 900, closedSMaxAge: 7200, closedSwr: 86400 }
  ));

  // ── Strategy 1: Yahoo Finance (primary — fast, reliable; 60m->1d for GPW indices) ──
  const symLower = String(symbol).toLowerCase();
  let yahooResult = null;
  try {
    yahooResult = await fetchYahooHistory(symbol, range, interval);
    // For GPW indices on 5y/max, stitch Bankier (1991+) + Yahoo 60m->1d (last 2y)
    const needsGpwEnrichment =
      INDEX_STOOQ_SYMBOLS.has(symLower) &&
      interval !== "1h" &&
      (range === "max" || range === "5y" || !yahooResult || yahooResult.prices.length < 200);

    if (yahooResult && yahooResult.prices.length >= 2 && !needsGpwEnrichment) {
      return res.status(200).json(buildPayload(yahooResult.prices, {
        range,
        barInterval: yahooResult.barInterval,
        previousClose: yahooResult.previousClose,
        source: "yahoo",
      }));
    }
  } catch {
    // Yahoo failed
  }

  // ── Strategy 2: Multi-decade GPW Index merge (Bankier 1991+ + Cache + Yahoo 2y daily) ──
  if (INDEX_STOOQ_SYMBOLS.has(symLower)) {
    const merged = await fetchGpwIndexFallback(symLower, range, interval, yahooResult);
    if (merged && merged.prices.length >= 2) {
      return res.status(200).json(buildPayload(merged.prices, {
        range,
        barInterval: merged.barInterval,
        isDailyFallback: interval === "1h",
        source: merged.source,
      }));
    }
  }

  // ── Strategy 3: Stooq.pl fallback ──
  try {
    const stooqResult = await fetchStooqHistory(symbol, range, interval);
    if (stooqResult && stooqResult.prices.length >= 2) {
      return res.status(200).json(buildPayload(stooqResult.prices, {
        range,
        barInterval: stooqResult.barInterval,
        source: "stooq",
      }));
    }
  } catch {
    // Stooq failed
  }

  if (yahooResult && yahooResult.prices.length >= 2) {
    return res.status(200).json(buildPayload(yahooResult.prices, {
      range,
      barInterval: yahooResult.barInterval,
      previousClose: yahooResult.previousClose,
      source: "yahoo",
    }));
  }

  return res.status(404).json({ error: "No data" });
}

function buildPayload(prices, meta = {}) {
  const last = prices[prices.length - 1];
  const prev = prices.length >= 2 ? prices[prices.length - 2] : null;
  return {
    prices,
    range: meta.range || "1y",
    barInterval: meta.barInterval || "1d",
    firstDate: prices[0]?.date || null,
    lastDate: last?.date || null,
    previousClose: meta.previousClose ?? prev?.close ?? null,
    isDailyFallback: Boolean(meta.isDailyFallback),
    source: meta.source || "unknown",
  };
}

// ─── Stooq historical OHLCV ─────────────────────────────────────

async function fetchStooqHistory(symbol, range = "1y", interval = "1d") {
  const stooqSym = toStooqSymbol(symbol);
  const stooqInterval = interval === "1h" ? "60" : interval === "1wk" ? "w" : "d";

  let url;
  if (range === "max" && interval !== "1h") {
    // 1970-01-01 captures 100% of GPW (since 1991) and modern global markets
    // while avoiding 40,000-row 18th-century series on Stooq.
    url = `https://stooq.pl/q/d/l/?s=${encodeURIComponent(stooqSym)}&d1=19700101&i=${stooqInterval}`;
  } else {
    // Include ~200-session warm-up buffer so SMA 200 renders from day 1 of 1R and 5R.
    const days = interval === "1h" ? 12 : range === "5y" ? 2180 : 700;
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days);
    url = `https://stooq.pl/q/d/l/?s=${encodeURIComponent(stooqSym)}&d1=${fmtDate(start)}&d2=${fmtDate(end)}&i=${stooqInterval}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/csv, text/plain, */*",
      },
    });
    if (!res.ok) return null;

    const csv = await res.text();
    if (isStooqErrorBody(csv)) return null;

    const lines = csv.trim().split(/\r?\n/);
    if (lines.length < 3) return null;

    const headerCols = lines[0].split(",").length;
    const hasTime = headerCols >= 7 || interval === "1h";

    const prices = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < (hasTime ? 6 : 5)) continue;

      const dateCol = cols[0].trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateCol)) continue;

      const offset = hasTime ? 1 : 0;
      const rawTime = hasTime ? cols[1].trim() : null;
      const timeCol = rawTime ? rawTime.slice(0, 5) : null;

      const open = parseFloat(cols[1 + offset]);
      const high = parseFloat(cols[2 + offset]);
      const low = parseFloat(cols[3 + offset]);
      const close = parseFloat(cols[4 + offset]);
      const vol = parseInt(cols[5 + offset], 10) || 0;
      if (Number.isNaN(close) || close <= 0) continue;

      const bar = {
        date: dateCol,
        open: Number.isNaN(open) || open <= 0 ? close : open,
        high: Number.isNaN(high) || high <= 0 ? close : high,
        low: Number.isNaN(low) || low <= 0 ? close : low,
        close,
        volume: vol,
      };
      if (timeCol) bar.time = timeCol;
      prices.push(bar);
    }

    if (prices.length < 2) return null;

    // For multi-decade MAX series, aggregate to weekly OHLCV so candles stay crisp
    // while mathematically preserving ATH (max high), ATL (min low), debut date, and latest close.
    if (range === "max" && interval === "1d" && prices.length > MAX_DAILY_BARS_BEFORE_WEEKLY) {
      return { prices: aggregateToWeekly(prices), barInterval: "1wk" };
    }

    return { prices, barInterval: interval };
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Yahoo Finance historical OHLCV ─────────────────────────────

async function queryYahooChart(yahooSymbol, queryString) {
  const hosts = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"];
  for (const host of hosts) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?${queryString}`;
      const response = await fetch(url, { signal: controller.signal, headers: YF_HEADERS });
      if (!response.ok) continue;
      const json = await response.json();
      const result = json?.chart?.result?.[0];
      if (result?.timestamp?.length >= 2) return result;
    } catch {
      // try next Yahoo host
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

function parseYahooResult(result, includeTime) {
  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const rawOpens = quote.open || [];
  const rawHighs = quote.high || [];
  const rawLows = quote.low || [];
  const rawCloses = quote.close || [];
  const rawVolumes = quote.volume || [];

  const prices = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = rawCloses[i];
    if (close == null || Number.isNaN(close) || close <= 0) continue;
    const { date, time } = toWarsawParts(timestamps[i]);
    const open = rawOpens[i];
    const high = rawHighs[i];
    const low = rawLows[i];
    const bar = {
      date,
      open: open != null && !Number.isNaN(open) && open > 0 ? open : close,
      high: high != null && !Number.isNaN(high) && high > 0 ? high : Math.max(open || close, close),
      low: low != null && !Number.isNaN(low) && low > 0 ? low : Math.min(open || close, close),
      close,
      volume: rawVolumes[i] ?? 0,
    };
    if (includeTime) bar.time = time;
    prices.push(bar);
  }
  return prices;
}

function spanYears(prices) {
  if (!prices || prices.length < 2) return 0;
  const t0 = Date.parse(prices[0].date);
  const t1 = Date.parse(prices[prices.length - 1].date);
  if (Number.isNaN(t0) || Number.isNaN(t1)) return 0;
  return (t1 - t0) / (365.25 * 86400 * 1000);
}

// Aggregate Yahoo 60m bars into daily OHLCV (used for GPW .WA indices where Yahoo 1d returns only 1 bar)
function aggregateHourlyToDaily(hourlyBars) {
  const byDate = new Map();
  for (const b of hourlyBars) {
    const prev = byDate.get(b.date);
    if (!prev) {
      byDate.set(b.date, {
        date: b.date,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume || 0,
      });
    } else {
      if (b.high > prev.high) prev.high = b.high;
      if (b.low < prev.low) prev.low = b.low;
      prev.close = b.close;
      prev.volume += b.volume || 0;
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchYahooHistory(symbol, range = "1y", interval = "1d") {
  const yahooSymbol = toYahoo(symbol);
  const symLower = String(symbol).toLowerCase();
  const nowSec = Math.floor(Date.now() / 1000);

  if (interval === "1h") {
    const res = await queryYahooChart(yahooSymbol, "interval=60m&range=10d");
    if (!res) return null;
    const prices = parseYahooResult(res, true);
    return prices.length >= 2 ? { prices, barInterval: "1h", previousClose: res.meta?.chartPreviousClose ?? null } : null;
  }

  // GPW indices (.WA): Yahoo 1d returns only 1 bar, whereas 60m&range=2y returns ~4,500 exact bars (~500 sessions)
  if (INDEX_STOOQ_SYMBOLS.has(symLower)) {
    const hourlyRes = await queryYahooChart(yahooSymbol, "interval=60m&range=2y");
    if (hourlyRes) {
      const hourlyBars = parseYahooResult(hourlyRes, false);
      const dailyPrices = aggregateHourlyToDaily(hourlyBars);
      const metaPx = hourlyRes.meta?.regularMarketPrice;
      if (dailyPrices.length >= 2 && typeof metaPx === "number" && metaPx > 0) {
        const last = dailyPrices[dailyPrices.length - 1];
        last.close = metaPx;
        if (metaPx > last.high) last.high = metaPx;
        if (metaPx < last.low) last.low = metaPx;
      }
      if (dailyPrices.length >= 2) {
        return {
          prices: dailyPrices,
          barInterval: "1d",
          previousClose: dailyPrices[dailyPrices.length - 2]?.close ?? hourlyRes.meta?.chartPreviousClose ?? null,
        };
      }
    }
  }

  if (range === "max") {
    // Use explicit period1=0&period2=now&interval=1wk instead of range=max!
    // Yahoo silently downgrades range=max to monthly/quarterly bars, whereas explicit
    // period1/period2 returns true crisp weekly candles going back to 1970 / IPO.
    const weeklyRes = await queryYahooChart(yahooSymbol, `interval=1wk&period1=0&period2=${nowSec}`);
    if (weeklyRes) {
      const weeklyPrices = parseYahooResult(weeklyRes, false);
      const gran = weeklyRes.meta?.dataGranularity || "1wk";
      // If instrument is a recent IPO (< 6.5 years of history), upgrade to full daily bars
      if (weeklyPrices.length >= 2 && spanYears(weeklyPrices) < 6.5 && interval !== "1wk") {
        const dailyRes = await queryYahooChart(yahooSymbol, `interval=1d&period1=0&period2=${nowSec}`);
        if (dailyRes) {
          const dailyPrices = parseYahooResult(dailyRes, false);
          if (dailyPrices.length >= 2) {
            return {
              prices: dailyPrices,
              barInterval: dailyRes.meta?.dataGranularity || "1d",
              previousClose: dailyRes.meta?.regularMarketPreviousClose ?? null,
            };
          }
        }
      }
      if (weeklyPrices.length >= 2) {
        return {
          prices: weeklyPrices,
          barInterval: gran,
          previousClose: weeklyRes.meta?.regularMarketPreviousClose ?? null,
        };
      }
    }
    // Last-resort daily max
    const dailyRes = await queryYahooChart(yahooSymbol, `interval=1d&period1=0&period2=${nowSec}`);
    if (!dailyRes) return null;
    const dailyPrices = parseYahooResult(dailyRes, false);
    if (dailyPrices.length < 2) return null;
    if (dailyPrices.length > MAX_DAILY_BARS_BEFORE_WEEKLY) {
      return {
        prices: aggregateToWeekly(dailyPrices),
        barInterval: "1wk",
        previousClose: dailyRes.meta?.regularMarketPreviousClose ?? null,
      };
    }
    return {
      prices: dailyPrices,
      barInterval: dailyRes.meta?.dataGranularity || "1d",
      previousClose: dailyRes.meta?.regularMarketPreviousClose ?? null,
    };
  }

  if (range === "5y") {
    // 6-year window (5y + ~200 trading day buffer for SMA 200)
    const sixYearsAgo = nowSec - Math.floor(6 * 365.25 * 86400);
    let res = await queryYahooChart(yahooSymbol, `interval=1d&period1=${sixYearsAgo}&period2=${nowSec}`);
    if (!res) res = await queryYahooChart(yahooSymbol, "interval=1d&range=5y");
    if (!res) return null;
    const prices = parseYahooResult(res, false);
    return prices.length >= 2
      ? { prices, barInterval: res.meta?.dataGranularity || "1d", previousClose: res.meta?.regularMarketPreviousClose ?? null }
      : null;
  }

  // Default 1y -> fetch 2y so SMA 200 and EMA 20 have full warm-up on the 1R chart
  const res = await queryYahooChart(yahooSymbol, "interval=1d&range=2y");
  if (!res) return null;
  const prices = parseYahooResult(res, false);
  return prices.length >= 2
    ? { prices, barInterval: res.meta?.dataGranularity || "1d", previousClose: res.meta?.regularMarketPreviousClose ?? null }
    : null;
}

// ─── Multi-decade GPW Index fallback (Bankier + Cache + Yahoo) ──

async function fetchBankierIndexHistory(symLower) {
  const bankierSym = BANKIER_INDEX_MAP[symLower];
  if (!bankierSym) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `https://www.bankier.pl/new-charts/get-data?symbol=${encodeURIComponent(bankierSym)}&intraday=false&type=candlestick&max_period=true`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        Accept: "application/json, text/plain, */*",
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const main = json?.main;
    if (!Array.isArray(main) || main.length < 2) return null;

    const volMap = new Map();
    if (Array.isArray(json?.volume)) {
      for (const v of json.volume) {
        if (Array.isArray(v) && v.length >= 2) volMap.set(v[0], Number(v[1]) || 0);
      }
    }

    const bars = [];
    for (const row of main) {
      if (!Array.isArray(row) || row.length < 2) continue;
      const tsMs = Number(row[0]);
      if (!Number.isFinite(tsMs)) continue;
      const { date } = toWarsawParts(Math.floor(tsMs / 1000));
      let open, high, low, close;
      if (row.length >= 5) {
        open = Number(row[1]);
        high = Number(row[2]);
        low = Number(row[3]);
        close = Number(row[4]);
      } else {
        close = Number(row[1]);
        open = high = low = close;
      }
      if (!Number.isFinite(close) || close <= 0) continue;
      bars.push({
        date,
        open: Number.isFinite(open) && open > 0 ? open : close,
        high: Number.isFinite(high) && high > 0 ? high : close,
        low: Number.isFinite(low) && low > 0 ? low : close,
        close,
        volume: volMap.get(tsMs) || 0,
      });
    }
    return bars.length >= 2 ? bars : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGpwIndexFallback(symLower, range, interval, yahooResult) {
  const cached = Array.isArray(CACHE.history?.[symLower]) ? CACHE.history[symLower] : [];
  const bankier = interval === "1h" ? null : await fetchBankierIndexHistory(symLower);

  // Stitch Bankier (1991/1994+) -> bundled cache -> Yahoo daily (if daily)
  const byDate = new Map();
  for (const b of bankier || []) byDate.set(b.date, b);
  for (const b of cached) byDate.set(b.date, b);
  if (yahooResult?.prices?.length && yahooResult.barInterval === "1d") {
    for (const b of yahooResult.prices) byDate.set(b.date, b);
  }

  let combined = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (combined.length < 2) return null;

  if (interval === "1h") {
    return { prices: combined.slice(-10), barInterval: "1d", source: "cache" };
  }

  if (range === "1y") {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 700);
    const iso = cutoff.toISOString().slice(0, 10);
    const sliced = combined.filter((b) => b.date >= iso);
    return {
      prices: sliced.length >= 2 ? sliced : combined.slice(-400),
      barInterval: "1d",
      source: bankier ? "bankier+cache" : "cache",
    };
  }

  if (range === "5y") {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 2180);
    const iso = cutoff.toISOString().slice(0, 10);
    const sliced = combined.filter((b) => b.date >= iso);
    return {
      prices: sliced.length >= 2 ? sliced : combined,
      barInterval: "1d",
      source: bankier ? "bankier+cache" : "cache",
    };
  }

  // MAX: aggregate multi-decade daily history cleanly to weekly OHLCV
  if (combined.length > MAX_DAILY_BARS_BEFORE_WEEKLY) {
    let weekly = aggregateToWeekly(combined);
    // If Yahoo provided continuous weekly bars newer than cache (e.g. WIG.WA), stitch seamlessly
    if (yahooResult?.prices?.length >= 10 && yahooResult.barInterval === "1wk") {
      const lastW = weekly[weekly.length - 1]?.date || "";
      const newer = yahooResult.prices.filter((b) => b.date > lastW);
      if (newer.length) weekly = [...weekly, ...newer];
    }
    return {
      prices: weekly,
      barInterval: "1wk",
      source: bankier ? "bankier+cache" : "cache",
    };
  }
  return {
    prices: combined,
    barInterval: "1d",
    source: bankier ? "bankier+cache" : "cache",
  };
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}
