#!/usr/bin/env node

/**
 * GPW Fear & Greed Index — Calculation Engine (v2)
 *
 * Runs daily via GitHub Actions after GPW close (18:00 UTC Mon-Fri).
 * Uses reliable GPW Total Return ETF proxies on Yahoo Finance (500+ daily bars):
 *   - ETFBW20TR.WA (Beta ETF WIG20TR — large-cap GPW benchmark, total return)
 *   - ETFBS80TR.WA (Beta ETF sWIG80TR — small-cap GPW benchmark, total return)
 *   - ETFBTBSP.WA  (Beta ETF TBSP — Polish Treasury Bonds index in PLN)
 *   - GC=F × PLN=X (Gold price converted to PLN)
 *   - ~140 WIG20/mWIG40/sWIG80 constituents from GPW_COMPANIES
 *
 * Calculates 7 mathematically symmetric, real-data sub-indicators:
 *   1. Momentum rynku (20%)             — WIG20TR vs SMA125 (±16%)
 *   2. Szerokość rynku (20%)            — % spółek WIG140 powyżej SMA50
 *   3. Zmienność rynku (15%)            — Zmienność 20d vs 252d (skala logarytmiczna z korektą kierunku trendu)
 *   4. Nowe szczyty vs dołki (15%)      — Blisko 52w high vs low (mutually exclusive + smoothed)
 *   5. Siła obrotu (10%)                — Obrót w PLN w dni wzrostowe vs spadkowe (30 sesji, symetryczny udział)
 *   6. Małe vs duże spółki (10%)        — sWIG80TR vs WIG20TR (20 sesji, ±10 pp)
 *   7. Popyt na bezpieczne aktywa (10%) — WIG20TR vs koszyk 50% obligacje TBSP + 50% złoto w PLN (20 sesji, ±10 pp)
 *
 * Usage:
 *   node scripts/calculate-fear-greed.mjs                 # Calculate & upsert latest GPW session
 *   node scripts/calculate-fear-greed.mjs --backfill=255  # Rebuild last ~255 real GPW sessions from 2Y market data
 */

import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { toYahoo } from "../api/_yahoo-map.js";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const HISTORY_PATH = join(__dirname, "..", "data", "fear-greed-history.json");

// ─── Configuration ───────────────────────────────────────────────────────────

const YF_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
};

const BENCHMARKS = {
  wig20tr: "ETFBW20TR.WA", // Beta ETF WIG20TR (GPW)
  swig80tr: "ETFBS80TR.WA", // Beta ETF sWIG80TR (GPW)
  bondsPln: "ETFBTBSP.WA", // Beta ETF TBSP — Polish Treasury Bonds (GPW)
  goldUsd: "GC=F", // Gold Futures (USD/oz)
  usdPln: "PLN=X", // USD/PLN FX rate
};

const WEIGHTS = {
  "Momentum rynku": 0.20,
  "Szerokość rynku": 0.20,
  "Zmienność rynku": 0.15,
  "Nowe szczyty vs dołki": 0.15,
  "Siła wolumenu": 0.10,
  "Małe vs duże spółki": 0.10,
  "Popyt na bezpieczne aktywa": 0.10,
};

const TARGET_INDICES = new Set(["WIG20", "mWIG40", "sWIG80"]);

function loadWIG140Tickers() {
  return GPW_COMPANIES.filter((c) => TARGET_INDICES.has(c.index)).map((c) => ({
    ticker: c.ticker,
    stooq: c.stooq,
    index: c.index,
  }));
}

// ─── Math & Formatting Helpers ───────────────────────────────────────────────

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function log(msg) {
  console.log(`[F&G] ${msg}`);
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function sampleStdDev(arr) {
  if (arr.length < 2) return 0;
  const avg = average(arr);
  const sumSq = arr.reduce((acc, v) => acc + (v - avg) ** 2, 0);
  return Math.sqrt(sumSq / (arr.length - 1));
}

function normalize(value, min, max) {
  if (max === min) return 50;
  if (min > max) {
    const clamped = Math.max(max, Math.min(min, value));
    return ((min - clamped) / (min - max)) * 100;
  }
  const clamped = Math.max(min, Math.min(max, value));
  return ((clamped - min) / (max - min)) * 100;
}

// Unified 5-zone thresholds (matches frontend FearGreedGauge, FearGreedPage, api/og.js, EmbedWidgetPage)
export function getLabel(score) {
  const s = Math.round(score);
  if (s <= 24) return "Skrajna panika";
  if (s <= 44) return "Strach";
  if (s <= 55) return "Neutralny";
  if (s <= 74) return "Chciwość";
  return "Skrajna chciwość";
}

export function getColor(score) {
  const s = Math.round(score);
  if (s <= 24) return "#dc2626";
  if (s <= 44) return "#ea580c";
  if (s <= 55) return "#ca8a04";
  if (s <= 74) return "#16a34a";
  return "#15803d";
}

// ─── Yahoo Finance Data Fetching ─────────────────────────────────────────────

const WARSAW_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function unixToWarsawDate(tsSec) {
  return WARSAW_DATE_FMT.format(new Date(tsSec * 1000));
}

async function fetchYFChart(symbol, range = "2y", interval = "1d", retries = 3) {
  const hosts = ["query2", "query1"];
  const encoded = encodeURIComponent(symbol);
  const path = `/v8/finance/chart/${encoded}?interval=${interval}&range=${range}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const host = hosts[attempt % hosts.length];
    const url = `https://${host}.finance.yahoo.com${path}`;
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 10_000);
      const res = await fetch(url, { headers: YF_HEADERS, signal: ctrl.signal });
      clearTimeout(timeout);

      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          await sleep(700 * (attempt + 1));
          continue;
        }
        return null;
      }
      if (!res.ok) return null;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result) return null;

      const timestamps = result.timestamp || [];
      const quote = result.indicators?.quote?.[0] || {};
      const closes = quote.close || [];
      const volumes = quote.volume || [];
      const highs = quote.high || [];
      const lows = quote.low || [];

      // Deduplicate by Warsaw trading date (Yahoo can occasionally emit two bars for today)
      const byDate = new Map();
      for (let i = 0; i < timestamps.length; i++) {
        const close = closes[i];
        if (close == null || Number.isNaN(close) || close <= 0) continue;
        const date = unixToWarsawDate(timestamps[i]);
        const high = highs[i] != null && highs[i] > 0 ? highs[i] : close;
        const low = lows[i] != null && lows[i] > 0 ? lows[i] : close;
        const volume = volumes[i] != null && volumes[i] >= 0 ? volumes[i] : 0;
        byDate.set(date, { date, close, high, low, volume });
      }
      return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    } catch {
      if (attempt < retries) {
        await sleep(700 * (attempt + 1));
        continue;
      }
    }
  }
  return null;
}

async function fetchStockHistories(stocks, range = "2y") {
  const results = {};
  const BATCH = 6;
  const DELAY = 250;

  for (let i = 0; i < stocks.length; i += BATCH) {
    const batch = stocks.slice(i, i + BATCH);
    const settled = await Promise.allSettled(
      batch.map(async (s) => {
        const yahoo = toYahoo(s.stooq);
        const bars = await fetchYFChart(yahoo, range, "1d");
        return { stooq: s.stooq, bars };
      })
    );

    for (const r of settled) {
      if (r.status === "fulfilled" && r.value.bars && r.value.bars.length >= 25) {
        results[r.value.stooq] = r.value.bars;
      }
    }

    if (i + BATCH < stocks.length) await sleep(DELAY);
    if ((i + BATCH) % 48 === 0 || i + BATCH >= stocks.length) {
      log(`  Fetched ${Math.min(i + BATCH, stocks.length)}/${stocks.length} stocks (${Object.keys(results).length} OK)...`);
    }
  }

  return results;
}

// Build gold-in-PLN daily series aligned by trading date (carries forward FX rate for minor calendar diffs)
function buildGoldPlnSeries(goldBars, usdPlnBars) {
  if (!goldBars?.length || !usdPlnBars?.length) return null;
  const fxByDate = new Map(usdPlnBars.map((b) => [b.date, b.close]));
  const fxDates = usdPlnBars.map((b) => b.date);

  const out = [];
  let fxIdx = 0;
  let lastFx = null;

  for (const g of goldBars) {
    if (fxByDate.has(g.date)) {
      lastFx = fxByDate.get(g.date);
    } else {
      while (fxIdx < fxDates.length && fxDates[fxIdx] <= g.date) {
        lastFx = fxByDate.get(fxDates[fxIdx]);
        fxIdx++;
      }
    }
    if (lastFx && lastFx > 0) {
      out.push({
        date: g.date,
        close: g.close * lastFx,
        high: g.high * lastFx,
        low: g.low * lastFx,
        volume: g.volume,
      });
    }
  }
  return out.length >= 25 ? out : null;
}

// Slice any sorted bar array up to and including `asOfDate` using binary search
function sliceUpTo(bars, asOfDate) {
  if (!bars?.length) return [];
  if (bars[bars.length - 1].date <= asOfDate) return bars;
  let lo = 0;
  let hi = bars.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid].date <= asOfDate) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans >= 0 ? bars.slice(0, ans + 1) : [];
}

// ─── Sub-Indicator Calculations (pure functions of sliced histories) ─────────

/**
 * 1. Momentum rynku (20%)
 * Compares WIG20TR (ETFBW20TR) to its 125-session SMA.
 * Deviation [-12%, +12%] -> [0, 100].
 */
function calcMomentum(wig20Bars) {
  if (!wig20Bars || wig20Bars.length < 125) return null;

  const closes = wig20Bars.map((b) => b.close);
  const current = closes[closes.length - 1];
  const sma125 = average(closes.slice(-125));
  const deviation = ((current - sma125) / sma125) * 100;
  const score = normalize(deviation, -16, 16);

  return {
    name: "Momentum rynku",
    value: Math.round(score),
    label: getLabel(score),
    description: `Porównuje kurs indeksu WIG20TR (ETFBW20TR) do średniej 125-sesyjnej. Odchylenie: ${deviation >= 0 ? "+" : ""}${deviation.toFixed(2)}%.`,
    details: {
      wig20: round2(current),
      sma125: round2(sma125),
      deviation: round2(deviation),
      benchmark: "WIG20TR",
    },
  };
}

/**
 * 2. Szerokość rynku (20%)
 * Percentage of WIG140 companies trading above their 50-session SMA.
 */
function calcMarketBreadth(stockSlices) {
  let aboveSMA50 = 0;
  let total = 0;

  for (const bars of stockSlices) {
    if (bars.length < 50) continue;
    total++;
    const recent50 = bars.slice(-50);
    const sma50 = average(recent50.map((b) => b.close));
    const current = recent50[recent50.length - 1].close;
    if (current > sma50) aboveSMA50++;
  }

  if (total < 20) return null;

  const percent = (aboveSMA50 / total) * 100;
  const score = Math.max(0, Math.min(100, percent));

  return {
    name: "Szerokość rynku",
    value: Math.round(score),
    label: getLabel(score),
    description: `Odsetek spółek WIG140 notowanych powyżej średniej 50-sesyjnej. Obecnie ${aboveSMA50} z ${total} spółek (${percent.toFixed(1)}%).`,
    details: { above: aboveSMA50, total, pct: round2(percent) },
  };
}

/**
 * 3. Zmienność rynku (15%)
 * Annualized 20-session volatility of WIG20TR vs trailing 1-year (252d) volatility.
 * Direction-aware: elevated volatility during a 20d rally is damped (35% weight on excess > 1.0)
 * so strong bull surges aren't misclassified as panic.
 * Inverted symmetric normalization: ratio 1.55 -> 0, 1.00 -> 50, 0.45 -> 100.
 */
function calcVolatility(wig20Bars) {
  if (!wig20Bars || wig20Bars.length < 60) return null;

  const closes = wig20Bars.map((b) => b.close);
  const returns = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }

  const recent20 = returns.slice(-20);
  const currentVol = sampleStdDev(recent20) * Math.sqrt(252) * 100;
  const yearReturns = returns.slice(-252);
  const yearVol = sampleStdDev(yearReturns) * Math.sqrt(252) * 100;

  if (yearVol <= 0) return null;

  const rawRatio = currentVol / yearVol;
  const ret20d = ((closes[closes.length - 1] / closes[Math.max(0, closes.length - 21)] - 1) * 100);
  const effectiveRatio = rawRatio > 1 && ret20d > 0 ? 1 + (rawRatio - 1) * 0.35 : rawRatio;

  // Symmetric log-ratio scale: ratio 1.00 -> 50, ~1.73x (+0.55) -> 0, ~0.58x (-0.55) -> 100
  const score = normalize(Math.log(Math.max(0.2, effectiveRatio)), 0.55, -0.55);

  return {
    name: "Zmienność rynku",
    value: Math.round(score),
    label: getLabel(score),
    description: `Zmienność 20-sesyjna WIG20TR względem średniej rocznej (z korektą kierunku trendu). Bieżąca: ${currentVol.toFixed(1)}%, roczna: ${yearVol.toFixed(1)}%.`,
    details: {
      vol20d: round2(currentVol),
      volYear: round2(yearVol),
      ratio: round2(rawRatio),
    },
  };
}

/**
 * 4. Nowe szczyty vs dołki (15%)
 * Mutually exclusive count of WIG140 stocks within 5% of their 52-week high vs 52-week low,
 * with Laplace smoothing (+2/+4) so 1-stock edge cases never jump artificially to 0 or 100.
 */
function calcHighLowIndex(stockSlices) {
  let newHighs = 0;
  let newLows = 0;
  let eligible = 0;

  for (const bars of stockSlices) {
    if (bars.length < 100) continue;
    eligible++;
    const window = bars.slice(-252);
    const current = window[window.length - 1].close;
    let high52 = -Infinity;
    let low52 = Infinity;
    for (const b of window) {
      if (b.high > high52) high52 = b.high;
      if (b.low < low52) low52 = b.low;
    }
    if (high52 <= 0 || low52 <= 0) continue;

    const nearHigh = current >= high52 * 0.95;
    const nearLow = current <= low52 * 1.05;

    if (nearHigh && nearLow) {
      // Narrow 52w range (<10%): classify by which extreme is closer, never double-count
      const distHigh = (high52 - current) / high52;
      const distLow = (current - low52) / low52;
      if (distHigh < distLow) newHighs++;
      else if (distLow < distHigh) newLows++;
    } else if (nearHigh) {
      newHighs++;
    } else if (nearLow) {
      newLows++;
    }
  }

  if (eligible < 20) return null;

  const score = ((newHighs + 2) / (newHighs + newLows + 4)) * 100;

  return {
    name: "Nowe szczyty vs dołki",
    value: Math.round(score),
    label: getLabel(score),
    description: `Relacja spółek WIG140 blisko 52-tygodniowych maksimów do tych blisko minimów (±5%). Obecnie ${newHighs} blisko szczytów i ${newLows} blisko dołków.`,
    details: { highs: newHighs, lows: newLows, total: eligible },
  };
}

/**
 * 5. Siła wolumenu / obrotu (10%)
 * Value-weighted turnover in PLN (close * volume) on up-days vs down-days across WIG140
 * over the trailing 30 sessions. Symmetric share: 35% -> 0, 50% -> 50, 65% -> 100.
 */
function calcVolumeStrength(stockSlices) {
  let upTurnover = 0;
  let downTurnover = 0;
  let stocksWithVol = 0;

  for (const bars of stockSlices) {
    const recent = bars.slice(-31);
    if (recent.length < 5) continue;
    let hadVol = false;
    for (let i = 1; i < recent.length; i++) {
      const vol = recent[i].volume || 0;
      if (vol <= 0) continue;
      hadVol = true;
      const turnoverPln = vol * recent[i].close;
      if (recent[i].close > recent[i - 1].close) {
        upTurnover += turnoverPln;
      } else if (recent[i].close < recent[i - 1].close) {
        downTurnover += turnoverPln;
      }
    }
    if (hadVol) stocksWithVol++;
  }

  const totalTurnover = upTurnover + downTurnover;
  if (stocksWithVol < 15 || totalTurnover <= 0) return null;

  const upShare = (upTurnover / totalTurnover) * 100;
  const ratio = upTurnover / Math.max(downTurnover, 1);
  // Symmetric around 50%: 35% -> 0, 50% -> 50, 65% -> 100
  const score = normalize(upShare, 35, 65);

  return {
    name: "Siła wolumenu",
    value: Math.round(score),
    label: getLabel(score),
    description: `Udział wartości obrotu (PLN) w sesjach wzrostowych względem łącznego obrotu WIG140 (30 sesji). Udział popytu: ${upShare.toFixed(1)}%.`,
    details: {
      upTurnover: Math.round(upTurnover),
      downTurnover: Math.round(downTurnover),
      upShare: round2(upShare),
      ratio: round2(ratio),
    },
  };
}

/**
 * 6. Małe vs duże spółki (10%)
 * 20-session relative return of sWIG80TR vs WIG20TR.
 * Symmetric spread [-6pp, +6pp] -> [0, 100].
 */
function calcSmallVsLargeCap(swig80Bars, wig20Bars) {
  if (!swig80Bars || !wig20Bars) return null;
  if (swig80Bars.length < 21 || wig20Bars.length < 21) return null;

  const sPerf = (swig80Bars[swig80Bars.length - 1].close / swig80Bars[swig80Bars.length - 21].close - 1) * 100;
  const wPerf = (wig20Bars[wig20Bars.length - 1].close / wig20Bars[wig20Bars.length - 21].close - 1) * 100;
  const diff = sPerf - wPerf;
  const score = normalize(diff, -10, 10);

  return {
    name: "Małe vs duże spółki",
    value: Math.round(score),
    label: getLabel(score),
    description: `Relatywna siła małych spółek (sWIG80TR) względem blue chipów (WIG20TR) w ostatnich 20 sesjach. sWIG80TR: ${sPerf >= 0 ? "+" : ""}${sPerf.toFixed(1)}%, WIG20TR: ${wPerf >= 0 ? "+" : ""}${wPerf.toFixed(1)}%.`,
    details: {
      swig: round2(sPerf),
      wig20: round2(wPerf),
      diff: round2(diff),
    },
  };
}

/**
 * 7. Popyt na bezpieczne aktywa (10%)
 * 20-session return of WIG20TR vs Polish Safe-Haven Basket:
 *   50% Polish Treasury Bonds (ETFBTBSP.WA, PLN) + 50% Gold in PLN (GC=F × USD/PLN).
 * Symmetric spread [-6pp, +6pp] -> [0, 100].
 */
function calcSafeHavenDemand(wig20Bars, bondsBars, goldPlnBars) {
  if (!wig20Bars || wig20Bars.length < 21) return null;

  const wPerf = (wig20Bars[wig20Bars.length - 1].close / wig20Bars[wig20Bars.length - 21].close - 1) * 100;
  const hasBonds = bondsBars && bondsBars.length >= 21;
  const hasGold = goldPlnBars && goldPlnBars.length >= 21;
  if (!hasBonds && !hasGold) return null;

  const bondsPerf = hasBonds
    ? (bondsBars[bondsBars.length - 1].close / bondsBars[bondsBars.length - 21].close - 1) * 100
    : null;
  const goldPerf = hasGold
    ? (goldPlnBars[goldPlnBars.length - 1].close / goldPlnBars[goldPlnBars.length - 21].close - 1) * 100
    : null;

  const safePerf =
    hasBonds && hasGold ? 0.5 * bondsPerf + 0.5 * goldPerf : hasBonds ? bondsPerf : goldPerf;
  const diff = wPerf - safePerf;
  const score = normalize(diff, -10, 10);

  return {
    name: "Popyt na bezpieczne aktywa",
    value: Math.round(score),
    label: getLabel(score),
    description: `Porównanie stopy zwrotu WIG20TR (20 sesji) do koszyka bezpiecznych przystani w PLN (50% obligacje skarbowe TBSP + 50% złoto w PLN). WIG20TR: ${wPerf >= 0 ? "+" : ""}${wPerf.toFixed(1)}%, Safe Haven: ${safePerf >= 0 ? "+" : ""}${safePerf.toFixed(1)}%.`,
    details: {
      wig20: round2(wPerf),
      safe: round2(safePerf),
      bonds: bondsPerf != null ? round2(bondsPerf) : null,
      goldPln: goldPerf != null ? round2(goldPerf) : null,
      diff: round2(diff),
    },
  };
}

// ─── Composite Aggregation for a Given Session Date ──────────────────────────

function computeSnapshotForDate(asOfDate, data) {
  const wig20Slice = sliceUpTo(data.wig20tr, asOfDate);
  const swig80Slice = sliceUpTo(data.swig80tr, asOfDate);
  const bondsSlice = sliceUpTo(data.bondsPln, asOfDate);
  const goldPlnSlice = sliceUpTo(data.goldPln, asOfDate);

  // Only include stocks that actually have recent data near asOfDate
  const stockSlices = [];
  for (const bars of Object.values(data.stockHistories)) {
    const sl = sliceUpTo(bars, asOfDate);
    if (sl.length >= 25) stockSlices.push(sl);
  }

  const indicators = [
    calcMomentum(wig20Slice),
    calcMarketBreadth(stockSlices),
    calcVolatility(wig20Slice),
    calcHighLowIndex(stockSlices),
    calcVolumeStrength(stockSlices),
    calcSmallVsLargeCap(swig80Slice, wig20Slice),
    calcSafeHavenDemand(wig20Slice, bondsSlice, goldPlnSlice),
  ];

  const valid = indicators.filter(Boolean);
  if (valid.length === 0) return null;

  const totalWeight = valid.reduce((sum, ind) => sum + (WEIGHTS[ind.name] || 0), 0);
  if (totalWeight <= 0) return null;

  let weightedSum = 0;
  for (const ind of valid) {
    weightedSum += ind.value * ((WEIGHTS[ind.name] || 0) / totalWeight);
  }
  const index = Math.round(weightedSum);

  return {
    date: asOfDate,
    value: index,
    label: getLabel(index),
    color: getColor(index),
    indicators: valid.map((ind) => ({
      name: ind.name,
      value: ind.value,
      label: ind.label,
      description: ind.description,
      weight: WEIGHTS[ind.name] || 0,
      details: ind.details || null,
    })),
    indicatorsUsed: valid.length,
    updatedAt: `${asOfDate}T17:15:00.000Z`,
  };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const backfillArg = process.argv.find((a) => a.startsWith("--backfill"));
  const backfillDays = backfillArg
    ? parseInt(backfillArg.split("=")[1] || "255", 10)
    : 0;
  const fetchRange = backfillDays > 0 ? "2y" : "1y";

  log(
    backfillDays > 0
      ? `Starting GPW Fear & Greed BACKFILL for last ${backfillDays} GPW trading sessions (range=${fetchRange})...`
      : "Starting GPW Fear & Greed daily calculation..."
  );
  const startTime = Date.now();

  const wig140 = loadWIG140Tickers();
  log(`Loaded ${wig140.length} WIG140 constituents`);

  // Fetch benchmarks sequentially with short stagger to avoid Yahoo 429 burst limits
  log("Fetching GPW ETF benchmarks, gold, and USD/PLN...");
  const wig20tr = await fetchYFChart(BENCHMARKS.wig20tr, "2y", "1d");
  await sleep(250);
  const swig80tr = await fetchYFChart(BENCHMARKS.swig80tr, "2y", "1d");
  await sleep(250);
  const bondsPln = await fetchYFChart(BENCHMARKS.bondsPln, "2y", "1d");
  await sleep(250);
  const goldUsd = await fetchYFChart(BENCHMARKS.goldUsd, "2y", "1d");
  await sleep(250);
  const usdPln = await fetchYFChart(BENCHMARKS.usdPln, "2y", "1d");

  const goldPln = buildGoldPlnSeries(goldUsd, usdPln);

  log(
    `  WIG20TR: ${wig20tr?.length ?? 0} | sWIG80TR: ${swig80tr?.length ?? 0} | TBSP Bonds: ${bondsPln?.length ?? 0} | Gold(PLN): ${goldPln?.length ?? 0}`
  );

  if (!wig20tr || wig20tr.length < 130) {
    log("ERROR: Primary WIG20TR benchmark unavailable — aborting without corrupting history");
    process.exit(1);
  }

  log(`Fetching ${wig140.length} WIG140 stock histories (${fetchRange})...`);
  const stockHistories = await fetchStockHistories(wig140, fetchRange);
  log(`  Got histories for ${Object.keys(stockHistories).length}/${wig140.length} stocks`);

  const dataset = { wig20tr, swig80tr, bondsPln, goldPln, stockHistories };

  if (backfillDays > 0) {
    // Use real GPW trading session dates from ETFBW20TR.WA (zero weekends/holidays!)
    const allDates = wig20tr.map((b) => b.date);
    // Ensure at least 125 prior sessions exist for SMA125 & 52w range
    const earliestValidIdx = Math.min(Math.max(125, allDates.length - backfillDays), allDates.length - 1);
    const targetDates = allDates.slice(earliestValidIdx);

    const rebuilt = [];
    for (const d of targetDates) {
      const snap = computeSnapshotForDate(d, dataset);
      if (snap && snap.indicatorsUsed >= 6) {
        rebuilt.push(snap);
      }
    }
    if (rebuilt.length === 0) {
      log("ERROR: Backfill produced 0 valid snapshots");
      process.exit(1);
    }
    // Stamp the very latest entry with current real calculation timestamp
    rebuilt[rebuilt.length - 1].updatedAt = new Date().toISOString();

    writeFileSync(HISTORY_PATH, JSON.stringify(rebuilt, null, 2) + "\n");
    const last = rebuilt[rebuilt.length - 1];
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    log(`\n  ═══ Backfill COMPLETE: ${rebuilt.length} real GPW sessions (${rebuilt[0].date} .. ${last.date}) ═══`);
    log(`  Latest: ${last.date} -> ${last.value} (${last.label}), ${last.indicatorsUsed}/7 indicators`);
    for (const ind of last.indicators) {
      log(`    - ${ind.name}: ${ind.value} (${ind.label})`);
    }
    log(`  Took ${elapsed}s. Written to ${HISTORY_PATH}`);
    return;
  }

  // Daily mode: compute for the latest actual GPW trading date from WIG20TR
  const sessionDate = wig20tr[wig20tr.length - 1].date;
  const snapshot = computeSnapshotForDate(sessionDate, dataset);
  if (!snapshot || snapshot.indicatorsUsed < 5) {
    log(
      `ERROR: Only ${snapshot?.indicatorsUsed ?? 0}/7 indicators succeeded for ${sessionDate} — refusing to write degraded entry`
    );
    process.exit(1);
  }
  snapshot.updatedAt = new Date().toISOString();

  log(`\n  ═══ GPW Fear & Greed Index (${sessionDate}): ${snapshot.value} (${snapshot.label}) — ${snapshot.indicatorsUsed}/7 ═══`);
  for (const ind of snapshot.indicators) {
    log(`    - ${ind.name}: ${ind.value} (${ind.label})`);
  }

  let history = [];
  if (existsSync(HISTORY_PATH)) {
    try {
      history = JSON.parse(readFileSync(HISTORY_PATH, "utf-8"));
      if (!Array.isArray(history)) history = [];
    } catch {
      history = [];
    }
  }

  history = history.filter((h) => h.date !== sessionDate);
  history.push(snapshot);
  history.sort((a, b) => a.date.localeCompare(b.date));
  if (history.length > 730) history = history.slice(-730);

  writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2) + "\n");
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  log(`Done! History now has ${history.length} entries. Took ${elapsed}s.`);
}

// Run only when executed directly
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error("[F&G] Fatal error:", err);
    process.exit(1);
  });
}
