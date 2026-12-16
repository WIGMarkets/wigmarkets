/**
 * Cron script: fetches current GPW index values + 2-year daily OHLCV history.
 * Primary: Yahoo Finance 60m bars aggregated to Warsaw daily OHLCV (4,400+ bars = ~500 sessions).
 * Fallback: Stooq.pl CSV.
 * Writes to data/indices-cache.json for use as a fast fallback by /api/indices and /api/history.
 *
 * Usage:  node scripts/fetch-indices.mjs
 * Cron:   every 30 min Mon-Fri during GPW hours (see .github/workflows/fetch-indices.yml)
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "fs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const INDICES = [
  { name: "WIG20",  stooq: "wig20",  yahoo: "WIG20.WA"  },
  { name: "WIG",    stooq: "wig",    yahoo: "WIG.WA"    },
  { name: "mWIG40", stooq: "mwig40", yahoo: "MWIG40.WA" },
  { name: "sWIG80", stooq: "swig80", yahoo: "SWIG80.WA" },
];

const WARSAW_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toWarsawDate(unixSec) {
  return WARSAW_DATE_FMT.format(new Date(unixSec * 1000));
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ─── Yahoo Finance 60m -> Daily OHLCV aggregator ────────────────────────────

async function fetchYahooDailyFrom60m(yahooSymbol, retries = 2) {
  const hosts = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"];

  for (let attempt = 0; attempt <= retries; attempt++) {
    const host = hosts[attempt % hosts.length];
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=60m&range=2y`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": UA,
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });
      clearTimeout(timeout);

      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) { await sleep(800 * (attempt + 1)); continue; }
        return null;
      }
      if (!res.ok) continue;

      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result?.timestamp?.length) continue;

      const timestamps = result.timestamp;
      const quote = result.indicators?.quote?.[0] || {};
      const rawOpens = quote.open || [];
      const rawHighs = quote.high || [];
      const rawLows = quote.low || [];
      const rawCloses = quote.close || [];
      const rawVols = quote.volume || [];

      const byDate = new Map();
      for (let i = 0; i < timestamps.length; i++) {
        const close = rawCloses[i];
        if (close == null || Number.isNaN(close) || close <= 0) continue;
        const date = toWarsawDate(timestamps[i]);
        const open = rawOpens[i] > 0 ? rawOpens[i] : close;
        const high = rawHighs[i] > 0 ? rawHighs[i] : Math.max(open, close);
        const low = rawLows[i] > 0 ? rawLows[i] : Math.min(open, close);
        const volume = rawVols[i] > 0 ? rawVols[i] : 0;

        const prev = byDate.get(date);
        if (!prev) {
          byDate.set(date, { date, open, high, low, close, volume });
        } else {
          if (high > prev.high) prev.high = high;
          if (low < prev.low) prev.low = low;
          prev.close = close;
          prev.volume += volume;
        }
      }

      const rows = [...byDate.values()]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((r) => ({
          date: r.date,
          open: Math.round(r.open * 100) / 100,
          high: Math.round(r.high * 100) / 100,
          low: Math.round(r.low * 100) / 100,
          close: Math.round(r.close * 100) / 100,
          volume: Math.round(r.volume),
        }));

      const metaPx = result.meta?.regularMarketPrice;
      if (rows.length >= 2 && typeof metaPx === "number" && metaPx > 0) {
        const last = rows[rows.length - 1];
        last.close = Math.round(metaPx * 100) / 100;
        if (last.close > last.high) last.high = last.close;
        if (last.close < last.low) last.low = last.close;
      }

      if (rows.length >= 20) return rows;
    } catch {
      if (attempt < retries) { await sleep(800 * (attempt + 1)); continue; }
    }
  }
  return null;
}

// ─── Stooq CSV fallback ─────────────────────────────────────────────────────

async function fetchStooqCSV(symbol, days) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - days);
  const url = `https://stooq.pl/q/d/l/?s=${symbol}&d1=${fmtDate(start)}&d2=${fmtDate(end)}&i=d`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": UA, Accept: "text/csv, text/plain, */*" },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 3) return null;

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const date = cols[0].trim();
      const close = parseFloat(cols[4]);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(close) || close <= 0) continue;
      rows.push({
        date,
        open: parseFloat(cols[1]) || close,
        high: parseFloat(cols[2]) || close,
        low: parseFloat(cols[3]) || close,
        close,
        volume: parseInt(cols[5], 10) || 0,
      });
    }
    return rows.length >= 5 ? rows : null;
  } catch {
    return null;
  }
}

function computeSummary(name, rows) {
  if (!rows || rows.length === 0) return null;
  const latest = rows[rows.length - 1];
  const prev = rows.length >= 2 ? rows[rows.length - 2] : null;
  const weekAgoRow = rows.length >= 6 ? rows[rows.length - 6] : prev;

  return {
    name,
    value: latest.close,
    change24h: prev ? parseFloat((((latest.close - prev.close) / prev.close) * 100).toFixed(2)) : null,
    change7d: weekAgoRow ? parseFloat((((latest.close - weekAgoRow.close) / weekAgoRow.close) * 100).toFixed(2)) : null,
    sparkline: rows.slice(-35).map((r) => ({ date: r.date, close: r.close })),
    latestDate: latest.date,
  };
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log(`[${new Date().toISOString()}] Fetching GPW indices (Yahoo 60m->1d + Stooq fallback)...`);

  let existingCache = null;
  const cachePath = "data/indices-cache.json";
  try {
    if (existsSync(cachePath)) {
      existingCache = JSON.parse(readFileSync(cachePath, "utf-8"));
    }
  } catch {}

  const results = { indices: [], history: {}, updatedAt: new Date().toISOString() };

  for (const idx of INDICES) {
    let rows = await fetchYahooDailyFrom60m(idx.yahoo);
    if (!rows || rows.length < 5) {
      console.log(`  Yahoo 60m failed for ${idx.name}, trying Stooq...`);
      rows = await fetchStooqCSV(idx.stooq, 400);
    }

    if (rows && rows.length >= 2) {
      // Merge with any older cached history so we never lose earlier dates
      const oldHistory = Array.isArray(existingCache?.history?.[idx.stooq]) ? existingCache.history[idx.stooq] : [];
      const byDate = new Map();
      for (const b of oldHistory) byDate.set(b.date, b);
      for (const b of rows) byDate.set(b.date, b);
      const merged = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
      const trimmed = merged.slice(-520); // keep ~2 years

      const summary = computeSummary(idx.name, trimmed);
      results.indices.push(summary);
      results.history[idx.stooq] = trimmed;
      console.log(`  [OK] ${idx.name}: ${summary.value} (${summary.change24h >= 0 ? "+" : ""}${summary.change24h}%) — ${trimmed.length} bars, latest: ${summary.latestDate}`);
    } else if (existingCache) {
      const oldSummary = existingCache.indices?.find((i) => i.name === idx.name);
      const oldHistory = existingCache.history?.[idx.stooq];
      if (oldSummary) results.indices.push(oldSummary);
      if (oldHistory) results.history[idx.stooq] = oldHistory;
      console.warn(`  [KEEP] Using previous cached data for ${idx.name}`);
    }

    await sleep(300);
  }

  if (results.indices.length === 0) {
    console.error("No index data fetched at all. Not writing cache.");
    process.exit(1);
  }

  if (!existsSync("data")) mkdirSync("data", { recursive: true });
  writeFileSync(cachePath, JSON.stringify(results, null, 2), "utf-8");
  console.log(`\nSaved ${results.indices.length} indices to ${cachePath}`);
  console.log(`History: ${Object.keys(results.history).map((k) => `${k}(${results.history[k].length})`).join(", ")}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
