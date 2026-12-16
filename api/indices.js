import { createRequire } from "module";
import { YF_HEADERS } from "./_yahoo-map.js";
import { marketCacheHeader } from "./_cache.js";

// ─── Bundled cache data (guaranteed available on Vercel) ─────────
const require = createRequire(import.meta.url);
let CACHE = { indices: [], history: {} };
try { CACHE = require("../data/indices-cache.json"); } catch {}

// Yahoo Finance uses .WA suffix for Polish indices (NOT ^ prefix)
const INDEX_SYMBOLS = [
  { name: "WIG20",  yahoo: "WIG20.WA",  stooq: "wig20"  },
  { name: "WIG",    yahoo: "WIG.WA",    stooq: "wig"    },
  { name: "mWIG40", yahoo: "MWIG40.WA", stooq: "mwig40" },
  { name: "sWIG80", yahoo: "SWIG80.WA", stooq: "swig80" },
];

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const WARSAW_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toWarsawDate(unixSec) {
  return WARSAW_DATE_FMT.format(new Date(unixSec * 1000));
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Aggregate Yahoo 60m bars into exact Warsaw-session daily closes
function aggregateHourlyToDaily(timestamps, rawCloses) {
  const byDate = new Map();
  for (let i = 0; i < timestamps.length; i++) {
    const close = rawCloses[i];
    if (close == null || Number.isNaN(close) || close <= 0) continue;
    const date = toWarsawDate(timestamps[i]);
    byDate.set(date, { date, close });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// ─── Yahoo Finance fetcher (60m&range=1mo aggregates to exact daily + live meta) ──
async function fetchFromYahoo(yahooSymbol) {
  for (const host of ["query2.finance.yahoo.com", "query1.finance.yahoo.com"]) {
    // Yahoo returns full 60m bars for GPW .WA indices (while 1d currently returns only 1 bar)
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=60m&range=1mo`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(url, { signal: controller.signal, headers: YF_HEADERS });
      clearTimeout(timeout);
      if (!res.ok) continue;

      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result) continue;

      const timestamps = result.timestamp || [];
      const rawCloses = result.indicators?.quote?.[0]?.close || [];
      const daily = aggregateHourlyToDaily(timestamps, rawCloses);

      const metaPx = result.meta?.regularMarketPrice;
      const metaPrev = result.meta?.chartPreviousClose ?? result.meta?.previousClose;

      if (daily.length >= 2) {
        const lastBar = daily[daily.length - 1];
        const today = (typeof metaPx === "number" && metaPx > 0) ? metaPx : lastBar.close;
        daily[daily.length - 1] = { date: lastBar.date, close: today };

        const yesterday = daily[daily.length - 2].close;
        const weekAgo = daily[Math.max(0, daily.length - 6)].close;

        return {
          value: parseFloat(today.toFixed(2)),
          change24h: parseFloat((((today - yesterday) / yesterday) * 100).toFixed(2)),
          change7d: parseFloat((((today - weekAgo) / weekAgo) * 100).toFixed(2)),
          sparkline: daily,
        };
      }

      // Single-bar fallback using live Yahoo meta
      if (typeof metaPx === "number" && metaPx > 0 && typeof metaPrev === "number" && metaPrev > 0) {
        return {
          value: parseFloat(metaPx.toFixed(2)),
          change24h: parseFloat((((metaPx - metaPrev) / metaPrev) * 100).toFixed(2)),
          change7d: null,
          sparkline: daily,
        };
      }
    } catch {
      // try next host
    }
  }
  return null;
}

// ─── Stooq.pl historical CSV fallback ────────────────────────────
async function fetchFromStooq(stooqSymbol) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 35);
  const d1 = start.toISOString().slice(0, 10).replace(/-/g, "");
  const d2 = end.toISOString().slice(0, 10).replace(/-/g, "");
  const url = `https://stooq.pl/q/d/l/?s=${stooqSymbol}&d1=${d1}&d2=${d2}&i=d`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": UA, Accept: "text/csv, text/plain, */*" },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const csv = await res.text();
    return parseCSV(csv);
  } catch {
    return null;
  }
}

function parseCSV(csv) {
  const lines = csv.trim().split("\n");
  if (lines.length < 3) return null;
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length < 5) continue;
    const close = parseFloat(cols[4]);
    if (isNaN(close) || close <= 0) continue;
    rows.push({ date: cols[0].trim(), close });
  }
  if (rows.length < 2) return null;
  const latest = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const weekAgo = rows[Math.max(0, rows.length - 6)];
  return {
    value: latest.close,
    change24h: parseFloat((((latest.close - prev.close) / prev.close) * 100).toFixed(2)),
    change7d: parseFloat((((latest.close - weekAgo.close) / weekAgo.close) * 100).toFixed(2)),
    sparkline: rows.map(r => ({ date: r.date, close: r.close })),
  };
}

// ─── Handler ─────────────────────────────────────────────────────
export default async function handler(req, res) {
  const startTime = Date.now();

  const cacheMap = {};
  for (const idx of (CACHE.indices || [])) {
    cacheMap[idx.name] = idx;
  }
  const baseline = INDEX_SYMBOLS.map(({ name }) =>
    cacheMap[name] || { name, value: null, change24h: null, change7d: null, sparkline: [] }
  );

  const results = new Array(INDEX_SYMBOLS.length).fill(null);

  // Strategy 1: Parallel Yahoo Finance (60m aggregated to daily + live meta)
  const yahooSettled = await Promise.allSettled(
    INDEX_SYMBOLS.map(({ yahoo }) => fetchFromYahoo(yahoo))
  );
  for (let i = 0; i < INDEX_SYMBOLS.length; i++) {
    const r = yahooSettled[i];
    if (r.status === "fulfilled" && r.value) {
      results[i] = { name: INDEX_SYMBOLS[i].name, ...r.value, _source: "yahoo" };
    }
  }

  // Strategy 2: Stooq fallback only for any missing index
  const missingAfterYahoo = INDEX_SYMBOLS
    .map((sym, i) => ({ ...sym, idx: i }))
    .filter((_, i) => results[i] == null);

  if (missingAfterYahoo.length > 0) {
    for (let j = 0; j < missingAfterYahoo.length; j++) {
      const { name, stooq, idx } = missingAfterYahoo[j];
      try {
        const data = await fetchFromStooq(stooq);
        if (data) results[idx] = { name, ...data, _source: "stooq" };
      } catch {}
      if (j < missingAfterYahoo.length - 1) await sleep(350);
    }
  }

  const elapsed = Date.now() - startTime;
  const hasLive = results.some(r => r != null);

  console.log(`[indices] Done (${elapsed}ms): ${results.map((r, i) =>
    r ? `${r.name}=${r.value} (${r._source})` : `${INDEX_SYMBOLS[i].name}=MISS`
  ).join(", ")}`);

  if (hasLive) {
    const merged = INDEX_SYMBOLS.map(({ name }, i) => {
      const live = results[i];
      if (live) {
        const { _source, ...data } = live;
        return data;
      }
      return cacheMap[name] || baseline[i];
    });
    res.setHeader("Cache-Control", marketCacheHeader({
      openMaxAge: 15, openSMaxAge: 60, openSwr: 300,
      closedMaxAge: 300, closedSMaxAge: 3600, closedSwr: 86400,
    }));
    return res.status(200).json(merged);
  }

  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=120, stale-while-revalidate=600");
  res.status(200).json(baseline);
}
