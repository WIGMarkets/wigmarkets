import { createRequire } from "module";
import { toYahoo, YF_HEADERS } from "./_yahoo-map.js";
import { marketCacheHeader } from "./_cache.js";
import { singleParam, isAllowedSymbol } from "./_validate.js";

// Bundled daily cache for GPW indices fallback
const require2 = createRequire(import.meta.url);
let CACHE = { indices: [], history: {} };
try { CACHE = require2("../data/indices-cache.json"); } catch {}

const INDEX_STOOQ_SYMBOLS = new Set(["wig20", "wig", "mwig40", "swig80"]);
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
  return /limit|<!doctype|<html|brak danych|exceeded/i.test(csv.slice(0, 240));
}

function toStooqSymbol(symbol) {
  const s = String(symbol).toLowerCase();
  return STOOQ_ALIAS[s] || s;
}

export default async function handler(req, res) {
  const symbol = singleParam(req.query?.symbol);
  if (!symbol || !isAllowedSymbol(symbol)) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(400).json({ error: "Invalid or unsupported symbol parameter" });
  }

  const cacheHdr = marketCacheHeader({
    openMaxAge: 30, openSMaxAge: 60, openSwr: 300,
    closedMaxAge: 300, closedSMaxAge: 3600, closedSwr: 86400,
  });

  // ── Strategy 1: Yahoo Finance ──
  try {
    const yahoo = await fetchYahooIntraday(symbol);
    if (yahoo && yahoo.prices.length >= 2) {
      res.setHeader("Cache-Control", cacheHdr);
      return res.status(200).json({
        prices: yahoo.prices,
        previousClose: yahoo.previousClose,
        sessionDate: yahoo.sessionDate,
        isDailyFallback: false,
        source: "yahoo",
      });
    }
  } catch {
    // Yahoo failed, fall through to Stooq
  }

  // ── Strategy 2: Stooq.pl 5-min bars (fallback) ─────────
  try {
    const stooq = await fetchStooqIntraday(symbol);
    if (stooq && stooq.prices.length >= 2) {
      res.setHeader("Cache-Control", cacheHdr);
      return res.status(200).json({
        prices: stooq.prices,
        previousClose: stooq.previousClose,
        sessionDate: stooq.sessionDate,
        isDailyFallback: false,
        source: "stooq",
      });
    }
  } catch {
    // Stooq also failed
  }

  // ── Strategy 3: Daily data fallback (GPW indices) ─────
  const symLower = symbol.toLowerCase();
  if (INDEX_STOOQ_SYMBOLS.has(symLower)) {
    try {
      const dailyPrices = await fetchStooqDaily(symbol);
      if (dailyPrices && dailyPrices.length >= 2) {
        res.setHeader("Cache-Control", cacheHdr);
        return res.status(200).json({
          prices: dailyPrices,
          previousClose: dailyPrices[dailyPrices.length - 2]?.close ?? null,
          sessionDate: dailyPrices[dailyPrices.length - 1]?.date ?? null,
          isDailyFallback: true,
          source: "stooq-daily",
        });
      }
    } catch {}

    const cached = CACHE.history?.[symLower];
    if (Array.isArray(cached) && cached.length >= 2) {
      const recent = cached.slice(-5);
      return res.status(200).json({
        prices: recent,
        previousClose: recent[recent.length - 2]?.close ?? null,
        sessionDate: recent[recent.length - 1]?.date ?? null,
        isDailyFallback: true,
        source: "cache-daily",
      });
    }
  }

  return res.status(404).json({ error: "No data" });
}

// ─── Yahoo Finance 5-min intraday ───────────────────────────

async function fetchYahooIntraday(symbol) {
  const yahooSymbol = toYahoo(symbol);
  const hosts = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"];

  for (const host of hosts) {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=5m&range=5d`;
      const response = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
      if (!response.ok) continue;
      const json = await response.json();
      const result = json?.chart?.result?.[0];
      if (!result?.timestamp?.length) continue;

      const timestamps = result.timestamp;
      const quote = result.indicators?.quote?.[0] || {};
      const rawOpens = quote.open || [];
      const rawHighs = quote.high || [];
      const rawLows = quote.low || [];
      const rawCloses = quote.close || [];
      const rawVolumes = quote.volume || [];

      const allBars = [];
      for (let i = 0; i < timestamps.length; i++) {
        const close = rawCloses[i];
        if (close == null || Number.isNaN(close) || close <= 0) continue;
        const { date, time } = toWarsawParts(timestamps[i]);
        const open = rawOpens[i];
        const high = rawHighs[i];
        const low = rawLows[i];
        allBars.push({
          date,
          time,
          open: open != null && !Number.isNaN(open) && open > 0 ? open : close,
          high: high != null && !Number.isNaN(high) && high > 0 ? high : Math.max(open || close, close),
          low: low != null && !Number.isNaN(low) && low > 0 ? low : Math.min(open || close, close),
          close,
          volume: rawVolumes[i] ?? 0,
        });
      }

      if (allBars.length === 0) continue;

      const metaPrev = result.meta?.regularMarketPreviousClose ?? result.meta?.previousClose ?? result.meta?.chartPreviousClose ?? null;
      const lastDate = allBars[allBars.length - 1].date;
      const todayBars = allBars.filter(b => b.date === lastDate);
      const prevBars = allBars.filter(b => b.date < lastDate);
      const prevDayClose = prevBars.length ? prevBars[prevBars.length - 1].close : null;
      const previousClose = prevDayClose ?? metaPrev;

      // Normal liquid session: >= 2 5-min bars today
      if (todayBars.length >= 2) {
        return {
          prices: todayBars,
          previousClose,
          sessionDate: lastDate,
        };
      }

      // Low-liquidity stock with 1 trade today (e.g. SAN): anchor session start at previous close -> today's trade
      if (todayBars.length === 1 && previousClose != null && previousClose > 0) {
        const single = todayBars[0];
        const refTime = single.time > "09:00" ? "09:00" : "08:55";
        return {
          prices: [
            {
              date: lastDate,
              time: refTime,
              open: previousClose,
              high: previousClose,
              low: previousClose,
              close: previousClose,
              volume: 0,
            },
            single,
          ],
          previousClose,
          sessionDate: lastDate,
        };
      }

      // Fallback: find the most recent trading day in the 5-day window that had >= 2 intraday bars
      const datesDesc = [...new Set(allBars.map(b => b.date))].sort().reverse();
      for (const d of datesDesc) {
        const dayBars = allBars.filter(b => b.date === d);
        if (dayBars.length >= 2) {
          const earlier = allBars.filter(b => b.date < d);
          const dayPrevClose = earlier.length ? earlier[earlier.length - 1].close : metaPrev;
          return {
            prices: dayBars,
            previousClose: dayPrevClose,
            sessionDate: d,
          };
        }
      }
    } catch {
      // try next Yahoo host
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

// ─── Stooq daily bars (fallback for GPW indices) ────────────

async function fetchStooqDaily(symbol) {
  const stooqSym = toStooqSymbol(symbol);
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 10);
  const url = `https://stooq.pl/q/d/l/?s=${encodeURIComponent(stooqSym)}&d1=${fmtDate(start)}&d2=${fmtDate(end)}&i=d`;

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

    const prices = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const dateCol = cols[0].trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateCol)) continue;
      const close = parseFloat(cols[4]);
      if (Number.isNaN(close) || close <= 0) continue;
      prices.push({
        date: dateCol,
        open: parseFloat(cols[1]) || close,
        high: parseFloat(cols[2]) || close,
        low: parseFloat(cols[3]) || close,
        close,
        volume: parseInt(cols[5], 10) || 0,
      });
    }
    return prices.length >= 2 ? prices : null;
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Stooq 5-min intraday CSV ──────────────────────────────

async function fetchStooqIntraday(symbol) {
  const stooqSym = toStooqSymbol(symbol);
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 6); // 6 days covers long weekends / Polish holidays

  const url = `https://stooq.pl/q/d/l/?s=${encodeURIComponent(stooqSym)}&d1=${fmtDate(start)}&d2=${fmtDate(end)}&i=5`;

  for (let attempt = 0; attempt <= 1; attempt++) {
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
      if (!res.ok) {
        if (attempt < 1) { await new Promise(r => setTimeout(r, 250)); continue; }
        return null;
      }

      const csv = await res.text();
      if (isStooqErrorBody(csv)) return null;
      const lines = csv.trim().split(/\r?\n/);
      if (lines.length < 3) return null;

      const allBars = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",");
        if (cols.length < 6) continue;

        const dateCol = cols[0].trim();
        const timeCol = cols[1].trim().slice(0, 5);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateCol) || !/^\d{2}:\d{2}$/.test(timeCol)) continue;
        const close = parseFloat(cols[5]);
        if (Number.isNaN(close) || close <= 0) continue;

        allBars.push({
          date: dateCol,
          time: timeCol,
          open: parseFloat(cols[2]) || close,
          high: parseFloat(cols[3]) || close,
          low: parseFloat(cols[4]) || close,
          close,
          volume: parseInt(cols[6], 10) || 0,
        });
      }

      if (allBars.length < 2) return null;

      const lastDate = allBars[allBars.length - 1].date;
      const prices = allBars.filter(b => b.date === lastDate);
      const prevBars = allBars.filter(b => b.date < lastDate);
      const previousClose = prevBars.length ? prevBars[prevBars.length - 1].close : null;

      if (prices.length >= 2) {
        return { prices, previousClose, sessionDate: lastDate };
      }
      return null;
    } catch {
      if (attempt < 1) { await new Promise(r => setTimeout(r, 250)); continue; }
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}
