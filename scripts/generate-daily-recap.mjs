#!/usr/bin/env node

/**
 * Deterministic daily GPW session recap generator (100% local, zero external API keys).
 *
 * Reads GPW company list from src/data/gpw-companies.js, fetches closing prices
 * from Yahoo Finance (v7/quote + v8/chart fallback) and Stooq/indices-cache fallback,
 * computes market breadth, sector leaders, top 5 gainers/losers/turnover,
 * builds deterministic Polish commentary, 4 FAQ items, and a <=270-char X post.
 *
 * Usage:
 *   node scripts/generate-daily-recap.mjs             # Production mode (writes only if today has a new session)
 *   node scripts/generate-daily-recap.mjs --dry-run   # Read-only preview on latest available session
 *   node scripts/generate-daily-recap.mjs --latest    # Write report for latest available session
 *   node scripts/generate-daily-recap.mjs --force     # Overwrite existing report for the target date
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { toYahoo, YF_HEADERS } from "../api/_yahoo-map.js";
import { getYahooCrumb } from "../api/_yahoo-crumb.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SESSIONS_DIR = join(ROOT, "src", "content", "sesje");
const INDEX_PATH = join(SESSIONS_DIR, "index.json");
const SITEMAP_PATH = join(ROOT, "public", "sitemap.xml");
const INDICES_CACHE_PATH = join(ROOT, "data", "indices-cache.json");

const SITE_URL = "https://wigmarkets.pl";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36";

const INDEX_DEFS = [
  { name: "WIG20", stooq: "wig20", yahoo: "WIG20.WA" },
  { name: "WIG", stooq: "wig", yahoo: "WIG.WA" },
  { name: "mWIG40", stooq: "mwig40", yahoo: "MWIG40.WA" },
  { name: "sWIG80", stooq: "swig80", yahoo: "SWIG80.WA" },
];

const POLISH_MONTHS_GENITIVE = [
  "stycznia",
  "lutego",
  "marca",
  "kwietnia",
  "maja",
  "czerwca",
  "lipca",
  "sierpnia",
  "września",
  "października",
  "listopada",
  "grudnia",
];

// ── CLI flags ────────────────────────────────────────────────────────────────

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const USE_LATEST = args.has("--latest");
const FORCE = args.has("--force");
const ALLOW_INTRADAY = args.has("--allow-intraday");

function getWarsawMinutesOfDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hh = Number(parts.find((p) => p.type === "hour")?.value || 0);
  const mm = Number(parts.find((p) => p.type === "minute")?.value || 0);
  return hh * 60 + mm;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function round(val, digits = 2) {
  if (val == null || !Number.isFinite(val)) return null;
  const f = 10 ** digits;
  return Math.round(val * f) / f;
}

function toWarsawDate(dateOrEpochSec) {
  const d =
    typeof dateOrEpochSec === "number"
      ? new Date(dateOrEpochSec * 1000)
      : dateOrEpochSec instanceof Date
        ? dateOrEpochSec
        : new Date(dateOrEpochSec);
  if (Number.isNaN(d.getTime())) return null;
  // en-CA yields YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function formatPolishDate(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  return `${Number(m[3])} ${POLISH_MONTHS_GENITIVE[Number(m[2]) - 1]} ${m[1]}`;
}

function formatShortDate(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function fmtNumPl(v, digits = 2) {
  if (v == null || !Number.isFinite(Number(v))) return "b.d.";
  return Number(v).toLocaleString("pl-PL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtSignedPctPl(v, digits = 2) {
  if (v == null || !Number.isFinite(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n > 0 ? "+" : ""}${fmtNumPl(n, digits)}%`;
}

function fmtTurnoverPl(pln) {
  if (pln == null || !Number.isFinite(Number(pln)) || pln <= 0) return "b.d.";
  if (pln >= 1e9) return `${fmtNumPl(pln / 1e9, 2)} mld zł`;
  if (pln >= 1e6) return `${fmtNumPl(pln / 1e6, 1)} mln zł`;
  if (pln >= 1e3) return `${fmtNumPl(pln / 1e3, 0)} tys. zł`;
  return `${fmtNumPl(pln, 0)} zł`;
}

// ── Network fetchers ─────────────────────────────────────────────────────────

async function fetchYahooQuoteBatch(yahooSymbols, crumb, cookieStr, timeoutMs = 10_000) {
  const symbols = yahooSymbols.map(encodeURIComponent).join(",");
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols}&crumb=${encodeURIComponent(crumb)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": UA,
        Cookie: cookieStr,
        Accept: "application/json",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json?.quoteResponse?.result || [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYahooChartRaw(yahooSymbol, range = "10d", timeoutMs = 8_000) {
  const hosts = ["query1", "query2"];
  const encoded = encodeURIComponent(yahooSymbol);
  for (let attempt = 0; attempt < 2; attempt++) {
    const host = hosts[attempt % hosts.length];
    const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encoded}?interval=1d&range=${range}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
      clearTimeout(timer);
      if (!res.ok) {
        if (res.status === 429 || res.status >= 500) {
          await sleep(400);
          continue;
        }
        return null;
      }
      const json = await res.json();
      return json?.chart?.result?.[0] || null;
    } catch {
      clearTimeout(timer);
      await sleep(300);
    }
  }
  return null;
}

async function fetchStooqIndexLatest(stooqSymbol, timeoutMs = 5_000) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 14);
  const fmt = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const url = `https://stooq.pl/q/d/l/?s=${stooqSymbol}&d1=${fmt(start)}&d2=${fmt(end)}&i=d`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "text/csv, text/plain, */*" },
    });
    if (!res.ok) return null;
    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 3) return null;
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const close = parseFloat(cols[4]);
      if (!Number.isFinite(close) || close <= 0) continue;
      rows.push({ date: cols[0].trim(), close });
    }
    if (rows.length < 2) return null;
    const latest = rows[rows.length - 1];
    const prev = rows[rows.length - 2];
    return {
      value: round(latest.close, 2),
      prevClose: round(prev.close, 2),
      changePts: round(latest.close - prev.close, 2),
      changePct: round(((latest.close - prev.close) / prev.close) * 100, 2),
      date: latest.date,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ── Index fetching ───────────────────────────────────────────────────────────

async function fetchIndicesData(crumbAuth) {
  const indices = {};

  // 1. Primary: Yahoo v7/finance/quote
  if (crumbAuth) {
    const quotes = await fetchYahooQuoteBatch(
      INDEX_DEFS.map((d) => d.yahoo),
      crumbAuth.crumb,
      crumbAuth.cookieStr
    );
    const bySym = new Map(quotes.map((q) => [q.symbol, q]));
    for (const def of INDEX_DEFS) {
      const q = bySym.get(def.yahoo);
      if (q?.regularMarketPrice > 0 && q?.regularMarketPreviousClose > 0) {
        const value = round(q.regularMarketPrice, 2);
        const prevClose = round(q.regularMarketPreviousClose, 2);
        const changePts = round(value - prevClose, 2);
        const changePct =
          q.regularMarketChangePercent != null
            ? round(q.regularMarketChangePercent, 2)
            : round(((value - prevClose) / prevClose) * 100, 2);
        const date = q.regularMarketTime ? toWarsawDate(q.regularMarketTime) : null;
        indices[def.name] = { value, changePct, changePts, prevClose, date };
      }
    }
  }

  // 2. Fallback: Yahoo v8/finance/chart (reads meta.regularMarketPrice vs chartPreviousClose)
  for (const def of INDEX_DEFS) {
    if (indices[def.name]) continue;
    const res = await fetchYahooChartRaw(def.yahoo, "5d");
    const meta = res?.meta;
    const price = meta?.regularMarketPrice;
    const prev = meta?.chartPreviousClose ?? meta?.previousClose;
    if (price > 0 && prev > 0) {
      const date = meta?.regularMarketTime ? toWarsawDate(meta.regularMarketTime) : null;
      indices[def.name] = {
        value: round(price, 2),
        prevClose: round(prev, 2),
        changePts: round(price - prev, 2),
        changePct: round(((price - prev) / prev) * 100, 2),
        date,
      };
    }
    await sleep(150);
  }

  // 3. Fallback: Stooq CSV
  for (const def of INDEX_DEFS) {
    if (indices[def.name]) continue;
    const stooqData = await fetchStooqIndexLatest(def.stooq);
    if (stooqData) {
      indices[def.name] = stooqData;
    }
  }

  // 4. Last resort fallback: data/indices-cache.json
  if (Object.keys(indices).length < INDEX_DEFS.length && existsSync(INDICES_CACHE_PATH)) {
    try {
      const cache = JSON.parse(readFileSync(INDICES_CACHE_PATH, "utf8"));
      for (const def of INDEX_DEFS) {
        if (indices[def.name]) continue;
        const cached = (cache?.indices || []).find((i) => i.name === def.name);
        if (cached?.value > 0 && cached?.change24h != null) {
          const prevClose = round(cached.value / (1 + cached.change24h / 100), 2);
          indices[def.name] = {
            value: round(cached.value, 2),
            prevClose,
            changePts: round(cached.value - prevClose, 2),
            changePct: round(cached.change24h, 2),
            date: cached.latestDate || null,
          };
        }
      }
    } catch {
      // Ignore cache read error
    }
  }

  return indices;
}

// ── Stock fetching ───────────────────────────────────────────────────────────

function extractStockFromChart(company, chartResult) {
  if (!chartResult) return null;
  const timestamps = chartResult.timestamp || [];
  const quote = chartResult.indicators?.quote?.[0] || {};
  const closes = quote.close || [];
  const volumes = quote.volume || [];

  const bars = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = closes[i];
    if (c == null || !Number.isFinite(c) || c <= 0) continue;
    bars.push({
      date: toWarsawDate(timestamps[i]),
      close: c,
      volume: volumes[i] || 0,
    });
  }
  if (bars.length === 0) return null;

  const latest = bars[bars.length - 1];
  const prevClose =
    bars.length >= 2
      ? bars[bars.length - 2].close
      : chartResult.meta?.chartPreviousClose ?? chartResult.meta?.previousClose;

  if (!prevClose || prevClose <= 0) return null;

  return {
    ticker: company.ticker,
    name: company.name,
    sector: company.sector,
    index: company.index,
    tradeDate: latest.date,
    close: round(latest.close, 2),
    prevClose: round(prevClose, 2),
    changePct: round(((latest.close - prevClose) / prevClose) * 100, 2),
    volume: Math.round(latest.volume || 0),
    turnoverPln: Math.round(latest.close * (latest.volume || 0)),
  };
}

async function fetchAllGpwStocks(crumbAuth) {
  // Keep only GPW-listed (.WA) companies
  const gpwList = GPW_COMPANIES.filter((c) => toYahoo(c.stooq).endsWith(".WA"));
  const byYahoo = new Map(gpwList.map((c) => [toYahoo(c.stooq), c]));
  const stockMap = new Map();

  // 1. Primary: Yahoo v7/finance/quote in batches of 40
  if (crumbAuth) {
    const yahooSyms = [...byYahoo.keys()];
    const BATCH = 40;
    for (let i = 0; i < yahooSyms.length; i += BATCH) {
      const slice = yahooSyms.slice(i, i + BATCH);
      const results = await fetchYahooQuoteBatch(slice, crumbAuth.crumb, crumbAuth.cookieStr);
      for (const q of results) {
        const company = byYahoo.get(q.symbol);
        if (!company) continue;
        const close = q.regularMarketPrice;
        const prevClose = q.regularMarketPreviousClose;
        const volume = q.regularMarketVolume ?? 0;
        const tradeDate = q.regularMarketTime ? toWarsawDate(q.regularMarketTime) : null;
        if (!(close > 0) || !(prevClose > 0) || !tradeDate) continue;
        const changePct =
          q.regularMarketChangePercent != null
            ? round(q.regularMarketChangePercent, 2)
            : round(((close - prevClose) / prevClose) * 100, 2);
        stockMap.set(company.ticker, {
          ticker: company.ticker,
          name: company.name,
          sector: company.sector,
          index: company.index,
          tradeDate,
          close: round(close, 2),
          prevClose: round(prevClose, 2),
          changePct,
          volume: Math.round(volume),
          turnoverPln: Math.round(close * volume),
        });
      }
      if (i + BATCH < yahooSyms.length) await sleep(150);
    }
  }

  // 2. Fallback: Yahoo v8/finance/chart for missing stocks
  const missing = gpwList.filter((c) => !stockMap.has(c.ticker));
  if (missing.length > 0) {
    console.log(`  Fetching ${missing.length} missing stocks via v8/chart fallback...`);
    const BATCH = 10;
    for (let i = 0; i < missing.length; i += BATCH) {
      const slice = missing.slice(i, i + BATCH);
      const settled = await Promise.allSettled(
        slice.map(async (c) => {
          const chart = await fetchYahooChartRaw(toYahoo(c.stooq), "10d");
          return extractStockFromChart(c, chart);
        })
      );
      for (const r of settled) {
        if (r.status === "fulfilled" && r.value) {
          stockMap.set(r.value.ticker, r.value);
        }
      }
      if (i + BATCH < missing.length) await sleep(150);
    }
  }

  return [...stockMap.values()];
}

// ── Deterministic Polish content builders ────────────────────────────────────

function describeIndexMove(chg) {
  if (chg == null) return "utrzymał poziom z poprzedniego zamknięcia";
  if (chg >= 2.0) return `zanotował silny wzrost o ${fmtSignedPctPl(chg)}`;
  if (chg >= 0.7) return `zakończył dzień wyraźnym wzrostem o ${fmtSignedPctPl(chg)}`;
  if (chg > 0.15) return `zyskał ${fmtSignedPctPl(chg)}`;
  if (chg >= -0.15) return `zakończył sesję blisko poziomu odniesienia (${fmtSignedPctPl(chg)})`;
  if (chg > -0.7) return `zniżkował o ${fmtNumPl(Math.abs(chg), 2)}%`;
  if (chg > -2.0) return `stracił ${fmtNumPl(Math.abs(chg), 2)}%`;
  return `zanotował wyraźną przecenę o ${fmtNumPl(Math.abs(chg), 2)}%`;
}

function buildCommentary({ date, indices, breadth, sectors, topGainers, topLosers, topTurnover, totalTurnoverPln }) {
  const w20 = indices.WIG20;
  const wig = indices.WIG;
  const m40 = indices.mWIG40;
  const s80 = indices.sWIG80;

  const p1Parts = [
    `Sesja na Giełdzie Papierów Wartościowych w Warszawie w dniu ${formatPolishDate(date)} przyniosła ${
      w20?.changePct >= 0.5
        ? "przewagę popytu wśród największych spółek"
        : w20?.changePct <= -0.5
          ? "wyraźną presję podażową na indeksie blue chipów"
          : "zrównoważony układ sił na głównym parkiecie"
    }.`,
  ];

  if (w20) {
    p1Parts.push(
      `Indeks WIG20 ${describeIndexMove(w20.changePct)} i zamknął notowania na poziomie ${fmtNumPl(w20.value, 2)} pkt (${w20.changePts >= 0 ? "+" : ""}${fmtNumPl(w20.changePts, 2)} pkt).`
    );
  }
  if (wig && m40 && s80) {
    p1Parts.push(
      `Szeroki indeks WIG osiągnął ${fmtNumPl(wig.value, 2)} pkt (${fmtSignedPctPl(wig.changePct)}), mWIG40 wyniósł ${fmtNumPl(m40.value, 2)} pkt (${fmtSignedPctPl(m40.changePct)}), a sWIG80 zamknął się na poziomie ${fmtNumPl(s80.value, 2)} pkt (${fmtSignedPctPl(s80.changePct)}).`
    );
  }

  const p2Parts = [
    `Szerokość rynku wśród ${breadth.total} aktywnych spółek GPW wyniosła ${breadth.advancing} spółek rosnących (${fmtNumPl(breadth.advancingPct, 1)}%) wobec ${breadth.declining} spółek spadkowych (${fmtNumPl(breadth.decliningPct, 1)}%) oraz ${breadth.unchanged} bez zmian kursu.`,
  ];

  if (sectors.strongest && sectors.weakest) {
    p2Parts.push(
      `W ujęciu branżowym najlepiej poradził sobie sektor ${sectors.strongest.name} ze średnią zmianą ${fmtSignedPctPl(sectors.strongest.avgChangePct)}, natomiast najsłabiej wypadł sektor ${sectors.weakest.name} (${fmtSignedPctPl(sectors.weakest.avgChangePct)}).`
    );
  }
  if (totalTurnoverPln > 0) {
    p2Parts.push(
      `Łączna wartość obrotów na monitorowanych spółkach wyniosła ${fmtTurnoverPl(totalTurnoverPln)}.`
    );
  }

  const gainerLead = topGainers[0];
  const loserLead = topLosers[0];
  const turnoverLead = topTurnover[0];
  const p3Parts = [];
  if (gainerLead && loserLead) {
    p3Parts.push(
      `Liderem wzrostów wśród analizowanych walorów był ${gainerLead.name} (${gainerLead.ticker}), którego kurs wzrósł o ${fmtSignedPctPl(gainerLead.changePct)} do ${fmtNumPl(gainerLead.close, 2)} zł.`
    );
    p3Parts.push(
      `Na przeciwnym biegunie znalazł się ${loserLead.name} (${loserLead.ticker}), tracąc ${fmtNumPl(Math.abs(loserLead.changePct), 2)}% przy zamknięciu na ${fmtNumPl(loserLead.close, 2)} zł.`
    );
  }
  if (turnoverLead) {
    p3Parts.push(
      `Największą aktywność inwestorów przyciągnął ${turnoverLead.name} (${turnoverLead.ticker}) z obrotem ${fmtTurnoverPl(turnoverLead.turnoverPln)} i zmianą ${fmtSignedPctPl(turnoverLead.changePct)}.`
    );
  }

  return [p1Parts.join(" "), p2Parts.join(" "), p3Parts.join(" ")].filter(Boolean);
}

function buildFaq({ date, indices, breadth, sectors, topGainers, topLosers, topTurnover, totalTurnoverPln }) {
  const dateLabel = formatPolishDate(date);
  const w20 = indices.WIG20;
  const wig = indices.WIG;
  const m40 = indices.mWIG40;
  const s80 = indices.sWIG80;

  const q1 = {
    question: `Jak zakończyła się sesja GPW w dniu ${dateLabel}?`,
    answer: `W dniu ${dateLabel} indeks WIG20 zamknął się na poziomie ${fmtNumPl(w20?.value, 2)} pkt (${fmtSignedPctPl(w20?.changePct)}), szeroki WIG osiągnął ${fmtNumPl(wig?.value, 2)} pkt (${fmtSignedPctPl(wig?.changePct)}), mWIG40 wyniósł ${fmtNumPl(m40?.value, 2)} pkt (${fmtSignedPctPl(m40?.changePct)}), a sWIG80 ${fmtNumPl(s80?.value, 2)} pkt (${fmtSignedPctPl(s80?.changePct)}).`,
  };

  const gList = topGainers
    .slice(0, 3)
    .map((s) => `${s.name} (${s.ticker}: ${fmtSignedPctPl(s.changePct)})`)
    .join(", ");
  const lList = topLosers
    .slice(0, 3)
    .map((s) => `${s.name} (${s.ticker}: ${fmtSignedPctPl(s.changePct)})`)
    .join(", ");

  const q2 = {
    question: "Które spółki GPW najbardziej wzrosły i spadły na dzisiejszej sesji?",
    answer: `Największe wzrosty zanotowały: ${gList || "b.d."}. Najmocniej spadły: ${lList || "b.d."}.`,
  };

  const tList = topTurnover
    .slice(0, 3)
    .map((s) => `${s.name} (${s.ticker}: ${fmtTurnoverPl(s.turnoverPln)})`)
    .join(", ");

  const q3 = {
    question: "Jakie spółki miały najwyższe obroty na GPW?",
    answer: `Liderami obrotów na sesji ${formatShortDate(date)} były: ${tList || "b.d."}. Łączny obrót monitorowanych spółek wyniósł ${fmtTurnoverPl(totalTurnoverPln)}.`,
  };

  const sectorInfo =
    sectors.strongest && sectors.weakest
      ? ` Najsilniejszym sektorem był ${sectors.strongest.name} (${fmtSignedPctPl(sectors.strongest.avgChangePct)}), a najsłabszym ${sectors.weakest.name} (${fmtSignedPctPl(sectors.weakest.avgChangePct)}).`
      : "";

  const q4 = {
    question: "Jaka była szerokość rynku na warszawskiej giełdzie?",
    answer: `Spośród ${breadth.total} aktywnych spółek GPW na plusie zakończyło ${breadth.advancing} (${fmtNumPl(breadth.advancingPct, 1)}%), spadło ${breadth.declining} (${fmtNumPl(breadth.decliningPct, 1)}%), a ${breadth.unchanged} nie zmieniło kursu.${sectorInfo}`,
  };

  return [q1, q2, q3, q4];
}

function buildSocialPost({ date, indices, breadth, topGainers, topLosers, topTurnover }) {
  const url = `${SITE_URL}/podsumowanie-sesji/${date}`;
  const shortDate = formatShortDate(date);
  const w20 = fmtSignedPctPl(indices.WIG20?.changePct);
  const m40 = fmtSignedPctPl(indices.mWIG40?.changePct);
  const s80 = fmtSignedPctPl(indices.sWIG80?.changePct);
  const g1 = topGainers[0] ? `$${topGainers[0].ticker} ${fmtSignedPctPl(topGainers[0].changePct)}` : "";
  const l1 = topLosers[0] ? `$${topLosers[0].ticker} ${fmtSignedPctPl(topLosers[0].changePct)}` : "";
  const t1 = topTurnover[0] ? `$${topTurnover[0].ticker} (${fmtTurnoverPl(topTurnover[0].turnoverPln)})` : "";

  const candidates = [
    `GPW ${shortDate}: WIG20 ${w20} (${fmtNumPl(indices.WIG20?.value, 0)} pkt), mWIG40 ${m40}, sWIG80 ${s80}. Szerokość: ${breadth.advancing}↑ / ${breadth.declining}↓. Lider: ${g1}, spadek: ${l1}. Obrót: ${t1}. Pełny raport: ${url}`,
    `GPW ${shortDate}: WIG20 ${w20}, mWIG40 ${m40}, sWIG80 ${s80}. ${breadth.advancing}↑ / ${breadth.declining}↓. Top: ${g1} | ${l1}. Obrót: ${t1}. ${url}`,
    `GPW ${shortDate}: WIG20 ${w20}, mWIG40 ${m40}, sWIG80 ${s80}. ${breadth.advancing}↑/${breadth.declining}↓. ${g1}, ${l1}. ${url}`,
    `GPW ${shortDate}: WIG20 ${w20}, mWIG40 ${m40}. ${g1} | ${l1}. ${url}`,
  ];

  for (const text of candidates) {
    if (text.length <= 270) return text;
  }
  const fallback = `GPW ${shortDate}: WIG20 ${w20}. ${url}`;
  return fallback.slice(0, 270);
}

// ── File updaters ────────────────────────────────────────────────────────────

function updateSitemap(sessionDate) {
  if (!existsSync(SITEMAP_PATH)) {
    console.warn(`  [WARN] ${SITEMAP_PATH} not found, skipping sitemap update.`);
    return;
  }

  let xml = readFileSync(SITEMAP_PATH, "utf8");
  const archiveLoc = `${SITE_URL}/podsumowanie-sesji`;
  const sessionLoc = `${SITE_URL}/podsumowanie-sesji/${sessionDate}`;

  if (!xml.includes(`<loc>${archiveLoc}</loc>`)) {
    const archiveBlock =
      `  <url>\n` +
      `    <loc>${archiveLoc}</loc>\n` +
      `    <lastmod>${sessionDate}</lastmod>\n` +
      `    <changefreq>daily</changefreq>\n` +
      `    <priority>0.8</priority>\n` +
      `  </url>\n`;
    xml = xml.replace("</urlset>", `${archiveBlock}</urlset>`);
  } else {
    // Refresh lastmod on archive URL
    const archiveRe = new RegExp(
      `(<loc>${archiveLoc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>\\s*<lastmod>)[^<]*(</lastmod>)`
    );
    xml = xml.replace(archiveRe, `$1${sessionDate}$2`);
  }

  if (!xml.includes(`<loc>${sessionLoc}</loc>`)) {
    const sessionBlock =
      `  <url>\n` +
      `    <loc>${sessionLoc}</loc>\n` +
      `    <lastmod>${sessionDate}</lastmod>\n` +
      `    <changefreq>never</changefreq>\n` +
      `    <priority>0.7</priority>\n` +
      `  </url>\n`;
    xml = xml.replace("</urlset>", `${sessionBlock}</urlset>`);
  }

  writeFileSync(SITEMAP_PATH, xml, "utf8");
}

function writeGitHubStepSummary(recap) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;

  const w20 = recap.indices.WIG20;
  const md = [
    `## Podsumowanie sesji GPW — ${formatPolishDate(recap.date)}`,
    ``,
    `- **WIG20:** ${fmtNumPl(w20?.value, 2)} pkt (${fmtSignedPctPl(w20?.changePct)})`,
    `- **Szerokość rynku:** ${recap.breadth.advancing} wzrosło / ${recap.breadth.declining} spadło / ${recap.breadth.unchanged} bez zmian`,
    `- **URL:** ${SITE_URL}/podsumowanie-sesji/${recap.date}`,
    ``,
    `### Gotowy wpis na X (${recap.socialPost.length}/270 znaków)`,
    "```",
    recap.socialPost,
    "```",
    ``,
  ].join("\n");

  appendFileSync(summaryPath, md, "utf8");
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const now = new Date();
  const todayWarsaw = toWarsawDate(now);
  const warsawMins = getWarsawMinutesOfDay(now);
  console.log(`[daily-recap] Date (Europe/Warsaw): ${todayWarsaw} (${String(Math.floor(warsawMins / 60)).padStart(2, "0")}:${String(warsawMins % 60).padStart(2, "0")}) | mode: ${DRY_RUN ? "DRY-RUN" : USE_LATEST ? "LATEST" : "PROD"}`);

  // LEGAL/ACCURACY GUARD: GPW continuous trading closes at 17:05 Warsaw time.
  // Never publish a "Zamknięcie GPW" report before 17:15 Warsaw time for today's session.
  if (!DRY_RUN && !ALLOW_INTRADAY && warsawMins < 17 * 60 + 15) {
    console.log(`[daily-recap] Refusing to generate official closing recap before 17:15 Europe/Warsaw (avoiding publishing mid-session data as GPW closing). Exiting cleanly.`);
    process.exit(0);
  }

  // Early idempotency check for today's report in normal mode
  const todayFile = join(SESSIONS_DIR, `${todayWarsaw}.json`);
  if (!DRY_RUN && !USE_LATEST && !FORCE && existsSync(todayFile)) {
    console.log(`[daily-recap] Report for ${todayWarsaw} already exists. Exiting cleanly.`);
    process.exit(0);
  }

  // Acquire Yahoo Finance crumb (optional — fallbacks work without it)
  let crumbAuth = null;
  try {
    crumbAuth = await getYahooCrumb();
    console.log("[daily-recap] Yahoo Finance crumb acquired.");
  } catch (err) {
    console.warn(`[daily-recap] Yahoo crumb unavailable (${err.message}); using v8/chart & Stooq fallbacks.`);
  }

  // 1. Fetch GPW indices
  const indices = await fetchIndicesData(crumbAuth);
  const sessionDate = indices.WIG20?.date || indices.WIG?.date || null;
  console.log(
    `[daily-recap] Indices fetched: ${Object.keys(indices).join(", ")} | latest sessionDate: ${sessionDate}`
  );

  if (!sessionDate) {
    console.log("[daily-recap] No session date available from index feeds. Exiting cleanly.");
    process.exit(0);
  }

  // Non-trading day / no new session check
  if (!DRY_RUN && !USE_LATEST && sessionDate !== todayWarsaw) {
    console.log(
      `[daily-recap] No GPW session today (${todayWarsaw}; latest available session is ${sessionDate}). Exiting cleanly.`
    );
    process.exit(0);
  }

  const targetFile = join(SESSIONS_DIR, `${sessionDate}.json`);
  if (!DRY_RUN && !FORCE && existsSync(targetFile)) {
    console.log(`[daily-recap] Report for ${sessionDate} already exists. Exiting cleanly.`);
    process.exit(0);
  }

  if (DRY_RUN && sessionDate !== todayWarsaw) {
    console.log(
      `[daily-recap] [DRY-RUN] Today (${todayWarsaw}) has no new session; previewing latest session ${sessionDate}.`
    );
  }

  // 2. Fetch all GPW companies
  const allStocks = await fetchAllGpwStocks(crumbAuth);
  const activeStocks = allStocks.filter(
    (s) =>
      s.tradeDate === sessionDate &&
      s.close > 0 &&
      s.prevClose > 0 &&
      s.volume > 0 &&
      Number.isFinite(s.changePct)
  );
  console.log(
    `[daily-recap] Stocks fetched: ${allStocks.length} | active on ${sessionDate} (vol > 0): ${activeStocks.length}`
  );

  if (activeStocks.length < 20) {
    console.warn(
      `[daily-recap] Insufficient active stocks (${activeStocks.length} < 20) for ${sessionDate}. Exiting cleanly without writing.`
    );
    process.exit(0);
  }

  // 3. Breadth
  let advancing = 0;
  let declining = 0;
  let unchanged = 0;
  let totalTurnoverPln = 0;

  for (const s of activeStocks) {
    if (s.changePct > 0) advancing++;
    else if (s.changePct < 0) declining++;
    else unchanged++;
    totalTurnoverPln += s.turnoverPln || 0;
  }

  const total = activeStocks.length;
  const breadth = {
    advancing,
    declining,
    unchanged,
    total,
    advancingPct: round((advancing / total) * 100, 1),
    decliningPct: round((declining / total) * 100, 1),
  };

  // 4. Top 5 gainers, losers, turnover
  const liquidPool = activeStocks.filter((s) => s.turnoverPln >= 10_000);
  const pickTop = (filterFn, sortFn) => {
    const primary = liquidPool.filter(filterFn).sort(sortFn).slice(0, 5);
    if (primary.length >= 5) return primary;
    return activeStocks.filter(filterFn).sort(sortFn).slice(0, 5);
  };

  const serializeMover = (s) => ({
    ticker: s.ticker,
    name: s.name,
    sector: s.sector,
    index: s.index,
    close: s.close,
    changePct: s.changePct,
    volume: s.volume,
    turnoverPln: s.turnoverPln,
  });

  const topGainers = pickTop(
    (s) => s.changePct > 0,
    (a, b) => b.changePct - a.changePct || b.turnoverPln - a.turnoverPln
  ).map(serializeMover);

  const topLosers = pickTop(
    (s) => s.changePct < 0,
    (a, b) => a.changePct - b.changePct || b.turnoverPln - a.turnoverPln
  ).map(serializeMover);

  const topTurnover = [...activeStocks]
    .sort((a, b) => b.turnoverPln - a.turnoverPln)
    .slice(0, 5)
    .map(serializeMover);

  // 5. Sectors
  const sectorBuckets = new Map();
  for (const s of activeStocks) {
    const sec = s.sector || "Inne";
    const cur = sectorBuckets.get(sec) || { sum: 0, count: 0 };
    cur.sum += s.changePct;
    cur.count += 1;
    sectorBuckets.set(sec, cur);
  }

  const allSectors = [...sectorBuckets.entries()]
    .map(([name, st]) => ({
      name,
      avgChangePct: round(st.sum / st.count, 2),
      count: st.count,
    }))
    .sort((a, b) => b.avgChangePct - a.avgChangePct);

  const sectorCandidates = allSectors.filter((s) => s.count >= 2);
  const sectorPool = sectorCandidates.length >= 2 ? sectorCandidates : allSectors;
  const sectors = {
    strongest: sectorPool[0] || null,
    weakest: sectorPool.length > 0 ? sectorPool[sectorPool.length - 1] : null,
    all: allSectors,
  };

  // 6. Polish deterministic narrative, FAQ, social post
  const commentary = buildCommentary({
    date: sessionDate,
    indices,
    breadth,
    sectors,
    topGainers,
    topLosers,
    topTurnover,
    totalTurnoverPln,
  });

  const faq = buildFaq({
    date: sessionDate,
    indices,
    breadth,
    sectors,
    topGainers,
    topLosers,
    topTurnover,
    totalTurnoverPln,
  });

  const socialPost = buildSocialPost({
    date: sessionDate,
    indices,
    breadth,
    topGainers,
    topLosers,
    topTurnover,
  });

  const title = `Podsumowanie sesji GPW — ${formatPolishDate(sessionDate)}`;
  const w20 = indices.WIG20;
  const metaTitle = `Podsumowanie sesji GPW ${formatShortDate(sessionDate)}: WIG20 ${fmtSignedPctPl(w20?.changePct)}, liderzy i obroty — WIGmarkets.pl`;
  const metaDescription = `Sesja GPW ${formatPolishDate(sessionDate)}: WIG20 ${fmtSignedPctPl(w20?.changePct)} (${fmtNumPl(w20?.value, 2)} pkt), mWIG40 ${fmtSignedPctPl(indices.mWIG40?.changePct)}, sWIG80 ${fmtSignedPctPl(indices.sWIG80?.changePct)}. Wzrosło ${breadth.advancing} z ${breadth.total} spółek.`;

  const recap = {
    date: sessionDate,
    generatedAt: new Date().toISOString(),
    title,
    metaTitle,
    metaDescription,
    indices,
    breadth,
    sectors,
    topGainers,
    topLosers,
    topTurnover,
    totalTurnoverPln,
    commentary,
    faq,
    socialPost,
  };

  if (DRY_RUN) {
    console.log("\n=== DRY-RUN PREVIEW ===");
    console.log("Title:", recap.title);
    console.log("MetaTitle:", recap.metaTitle);
    console.log("Indices:", JSON.stringify(recap.indices));
    console.log("Breadth:", JSON.stringify(recap.breadth));
    console.log("Strongest sector:", recap.sectors.strongest);
    console.log("Weakest sector:", recap.sectors.weakest);
    console.log("Top 5 gainers:", recap.topGainers.map((s) => `${s.ticker} ${s.changePct}%`).join(", "));
    console.log("Top 5 losers:", recap.topLosers.map((s) => `${s.ticker} ${s.changePct}%`).join(", "));
    console.log("Top 5 turnover:", recap.topTurnover.map((s) => `${s.ticker} ${fmtTurnoverPl(s.turnoverPln)}`).join(", "));
    console.log("Commentary paragraphs:", recap.commentary.length);
    recap.commentary.forEach((p, i) => console.log(`  [${i + 1}] ${p}`));
    console.log("FAQ count:", recap.faq.length);
    console.log(`Social post (${recap.socialPost.length}/270 chars):\n  ${recap.socialPost}`);
    console.log("=== END DRY-RUN (no files written) ===");
    return;
  }

  // 7. Write daily JSON, index.json, sitemap.xml, GITHUB_STEP_SUMMARY
  mkdirSync(SESSIONS_DIR, { recursive: true });
  writeFileSync(targetFile, JSON.stringify(recap, null, 2) + "\n", "utf8");

  let indexList = [];
  if (existsSync(INDEX_PATH)) {
    try {
      indexList = JSON.parse(readFileSync(INDEX_PATH, "utf8"));
      if (!Array.isArray(indexList)) indexList = [];
    } catch {
      indexList = [];
    }
  }

  const indexEntry = {
    date: sessionDate,
    title,
    summary: commentary[0] || metaDescription,
    wig20: indices.WIG20 ? { value: indices.WIG20.value, changePct: indices.WIG20.changePct } : null,
    wig: indices.WIG ? { value: indices.WIG.value, changePct: indices.WIG.changePct } : null,
    mwig40: indices.mWIG40 ? { value: indices.mWIG40.value, changePct: indices.mWIG40.changePct } : null,
    swig80: indices.sWIG80 ? { value: indices.sWIG80.value, changePct: indices.sWIG80.changePct } : null,
    breadth: {
      advancing: breadth.advancing,
      declining: breadth.declining,
      unchanged: breadth.unchanged,
      total: breadth.total,
    },
    topGainer: topGainers[0]
      ? { ticker: topGainers[0].ticker, name: topGainers[0].name, changePct: topGainers[0].changePct }
      : null,
    topLoser: topLosers[0]
      ? { ticker: topLosers[0].ticker, name: topLosers[0].name, changePct: topLosers[0].changePct }
      : null,
  };

  indexList = indexList.filter((item) => item.date !== sessionDate);
  indexList.push(indexEntry);
  indexList.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  writeFileSync(INDEX_PATH, JSON.stringify(indexList, null, 2) + "\n", "utf8");

  updateSitemap(sessionDate);
  writeGitHubStepSummary(recap);

  console.log(`[daily-recap] Saved ${targetFile}`);
  console.log(`[daily-recap] Updated ${INDEX_PATH} (${indexList.length} sessions)`);
  console.log(`[daily-recap] Social post (${socialPost.length}/270): ${socialPost}`);
}

main().catch((err) => {
  console.error("[daily-recap] Fatal error:", err);
  process.exit(1);
});
