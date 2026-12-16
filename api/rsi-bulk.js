/**
 * Bulk RSI(14) calculation for all GPW stocks.
 *
 * Replaces sequential client-side /api/history calls with a single
 * server-side endpoint. Fetches daily history per stock from Yahoo Finance
 * (primary) with Stooq.pl fallback, then computes Wilder RSI(14).
 *
 * CDN-cached for 1 hour (RSI changes meaningfully only at market close).
 *
 * Returns: { rsi: { "PKN": 54.2, "CDR": 31.8, ... }, computed: 380, ts: "..." }
 */

import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { toYahoo, YF_HEADERS } from "./_yahoo-map.js";

const SPARK_BATCH = 20;
const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 50;
const FETCH_TIMEOUT_MS = 4_000;
const HISTORY_DAYS = 60;

// ── RSI(14) — Wilder smoothing (same as src/lib/formatters.js) ──────

function calculateRSI(prices, period = 14) {
  if (!prices || prices.length < period + 1) return null;
  const closes = prices.map(p => p.close);
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

// ── Date formatter ──────────────────────────────────────────────────

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

// ── Stooq history fetch ─────────────────────────────────────────────

async function fetchStooqHistory(stooqSymbol) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - HISTORY_DAYS);
  const url = `https://stooq.pl/q/d/l/?s=${stooqSymbol.toLowerCase()}&d1=${fmtDate(start)}&d2=${fmtDate(end)}&i=d`;

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/csv, text/plain, */*",
      },
    });
    clearTimeout(t);
    if (!res.ok) return null;

    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 3) return null;

    const prices = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const close = parseFloat(cols[4]);
      if (isNaN(close) || close <= 0) continue;
      prices.push({ close });
    }
    return prices.length >= 15 ? prices : null;
  } catch {
    return null;
  }
}

// ── Yahoo Finance history fallback ──────────────────────────────────

async function fetchSparkHistoryBatch(yahooSymbols) {
  const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(yahooSymbols.join(","))}&range=3mo&interval=1d`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const r = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
    clearTimeout(t);
    if (!r.ok) return {};
    return await r.json();
  } catch {
    return {};
  }
}

async function fetchYahooHistory(yahooSymbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=6mo`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const r = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
    clearTimeout(t);
    if (!r.ok) return null;

    const json = await r.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;

    const closes = (result.indicators?.quote?.[0]?.close || [])
      .filter(c => c !== null && !isNaN(c));
    return closes.length >= 15 ? closes.map(c => ({ close: c })) : null;
  } catch {
    return null;
  }
}

// ── Handler ─────────────────────────────────────────────────────────

export default async function handler(req, res) {
  const rsi = {};

  // Step 1: Ultra-fast batch spark (~2s for all 391 companies)
  const sparkBatches = [];
  for (let i = 0; i < GPW_COMPANIES.length; i += SPARK_BATCH) {
    sparkBatches.push(GPW_COMPANIES.slice(i, i + SPARK_BATCH));
  }
  const sparkResponses = [];
  for (let i = 0; i < sparkBatches.length; i += 5) {
    const group = sparkBatches.slice(i, i + 5);
    const groupRes = await Promise.all(
      group.map(b => fetchSparkHistoryBatch(b.map(c => toYahoo(c.stooq))))
    );
    sparkResponses.push(...groupRes);
  }
  const sparkMap = Object.assign({}, ...sparkResponses);

  const fallbackList = [];
  for (const company of GPW_COMPANIES) {
    const yahooSym = toYahoo(company.stooq);
    const closes = (sparkMap[yahooSym]?.close || []).filter(c => c != null && !isNaN(c));
    if (closes.length >= 15) {
      const value = calculateRSI(closes.map(c => ({ close: c })));
      if (value != null) {
        rsi[company.ticker] = parseFloat(value.toFixed(1));
        continue;
      }
    }
    fallbackList.push(company);
  }

  // Step 2: 6mo Yahoo + Stooq fallback only for thin/newly-listed companies (~7 tickers)
  for (let i = 0; i < fallbackList.length; i += BATCH_SIZE) {
    const batch = fallbackList.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async ({ ticker, stooq }) => {
        let prices = await fetchYahooHistory(toYahoo(stooq));
        if (!prices) prices = await fetchStooqHistory(stooq);
        const value = calculateRSI(prices);
        return { ticker, value };
      })
    );

    for (const r of results) {
      if (r.status === "fulfilled" && r.value.value != null) {
        rsi[r.value.ticker] = parseFloat(r.value.value.toFixed(1));
      }
    }
  }

  const computed = Object.keys(rsi).length;
  res.setHeader(
    "Cache-Control",
    computed > 0
      ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
      : "no-store"
  );
  res.status(200).json({
    rsi,
    computed,
    ts: new Date().toISOString(),
  });
}
