// Shared chart utilities: true calendar-date slicing, technical indicator series
// (EMA 20, SMA 50, SMA 200, Wilder RSI 14), synchronized benchmark alignment,
// precision formatting, and safe RGBA conversion.

export const CHART_RANGES = ["1D", "1W", "1M", "3M", "YTD", "1R", "5R", "MAX"];

/** Format YYYY-MM-DD from UTC Date parts without timezone drift. */
function fmtIsoDate(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse "YYYY-MM-DD" to UTC Date. */
function parseIsoDate(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}/.test(str)) return new Date();
  const [y, m, d] = str.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Compute exact calendar cutoff date string ("YYYY-MM-DD") for a chart range. */
export function getRangeCutoffDate(lastDateStr, range) {
  if (range === "MAX") return null;
  const ref = parseIsoDate(lastDateStr);
  if (range === "YTD") {
    return `${ref.getUTCFullYear()}-01-01`;
  }
  const d = new Date(ref.getTime());
  switch (range) {
    case "1D":
      d.setUTCDate(d.getUTCDate() - 1);
      break;
    case "1W":
    case "5D":
      d.setUTCDate(d.getUTCDate() - 7);
      break;
    case "1M":
      d.setUTCMonth(d.getUTCMonth() - 1);
      break;
    case "3M":
      d.setUTCMonth(d.getUTCMonth() - 3);
      break;
    case "6M":
      d.setUTCMonth(d.getUTCMonth() - 6);
      break;
    case "1R":
      d.setUTCFullYear(d.getUTCFullYear() - 1);
      break;
    case "5R":
      d.setUTCFullYear(d.getUTCFullYear() - 5);
      break;
    default:
      d.setUTCMonth(d.getUTCMonth() - 3);
  }
  return fmtIsoDate(d);
}

/** Filter daily/weekly bars strictly by calendar dates (never by trading-day count). */
export function filterBarsByRange(bars, range) {
  if (!Array.isArray(bars) || bars.length === 0) return [];
  if (range === "MAX") return bars;
  const lastDate = bars[bars.length - 1]?.date;
  const cutoff = getRangeCutoffDate(lastDate, range);
  if (!cutoff) return bars;
  const filtered = bars.filter((b) => b.date >= cutoff);
  if (filtered.length >= 2) return filtered;
  // Early January YTD or sparse asset edge case: include previous anchor bar
  return bars.slice(-Math.min(bars.length, 5));
}

/** Strict 52-week high/low computed only from the last 365 calendar days. */
export function compute52wStats(bars) {
  if (!Array.isArray(bars) || bars.length < 2) return { high: null, low: null };
  const lastDate = bars[bars.length - 1]?.date;
  const cutoff = getRangeCutoffDate(lastDate, "1R");
  const windowBars = cutoff ? bars.filter((b) => b.date >= cutoff) : bars;
  const source = windowBars.length >= 2 ? windowBars : bars;
  let high = -Infinity;
  let low = Infinity;
  for (const b of source) {
    const h = Number(b.high ?? b.close);
    const l = Number(b.low ?? b.close);
    if (!Number.isNaN(h) && h > high) high = h;
    if (!Number.isNaN(l) && l < low) low = l;
  }
  if (!Number.isFinite(high) || !Number.isFinite(low)) return { high: null, low: null };
  return { high, low };
}

/**
 * Compute Simple Moving Average series over full warm-up bars, clipped to visible startDate.
 */
export function computeSmaSeries(fullBars, period, startDate = null) {
  if (!Array.isArray(fullBars) || fullBars.length < period) return [];
  const out = [];
  let sum = 0;
  for (let i = 0; i < fullBars.length; i++) {
    const c = Number(fullBars[i]?.close);
    if (Number.isNaN(c)) continue;
    sum += c;
    if (i >= period) sum -= Number(fullBars[i - period]?.close) || 0;
    if (i >= period - 1) {
      const b = fullBars[i];
      if (!startDate || !b.date || b.date >= startDate) {
        const pt = { date: b.date, value: sum / period };
        if (b.time) pt.time = b.time;
        out.push(pt);
      }
    }
  }
  return out;
}

/**
 * Compute Exponential Moving Average series (e.g. EMA 20) over full warm-up bars,
 * seeded with the initial period SMA and clipped to visible startDate.
 */
export function computeEmaSeries(fullBars, period = 20, startDate = null) {
  if (!Array.isArray(fullBars) || fullBars.length < period) return [];
  const k = 2 / (period + 1);
  let seedSum = 0;
  for (let i = 0; i < period; i++) {
    seedSum += Number(fullBars[i]?.close) || 0;
  }
  let ema = seedSum / period;
  const out = [];

  for (let i = period - 1; i < fullBars.length; i++) {
    if (i > period - 1) {
      const c = Number(fullBars[i]?.close);
      if (Number.isNaN(c)) continue;
      ema = c * k + ema * (1 - k);
    }
    const b = fullBars[i];
    if (!startDate || !b.date || b.date >= startDate) {
      const pt = { date: b.date, value: ema };
      if (b.time) pt.time = b.time;
      out.push(pt);
    }
  }
  return out;
}

/**
 * Compute Wilder's Relative Strength Index (RSI 14) series over full warm-up bars,
 * clipped to visible startDate. Returns points in range [0, 100].
 */
export function computeRsiSeries(fullBars, period = 14, startDate = null) {
  if (!Array.isArray(fullBars) || fullBars.length <= period) return [];
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = (Number(fullBars[i]?.close) || 0) - (Number(fullBars[i - 1]?.close) || 0);
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;

  const out = [];
  const pushPoint = (bar, ag, al) => {
    const rsi = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    if (!startDate || !bar.date || bar.date >= startDate) {
      const pt = { date: bar.date, value: Number(rsi.toFixed(2)) };
      if (bar.time) pt.time = bar.time;
      out.push(pt);
    }
  };

  pushPoint(fullBars[period], avgGain, avgLoss);

  for (let i = period + 1; i < fullBars.length; i++) {
    const diff = (Number(fullBars[i]?.close) || 0) - (Number(fullBars[i - 1]?.close) || 0);
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
    pushPoint(fullBars[i], avgGain, avgLoss);
  }
  return out;
}

/**
 * Synchronize primary asset and benchmark series onto their common overlap start date
 * so both start at exact 0.00% even for recent IPOs or different trading calendars.
 */
export function alignBenchmarkComparison(primaryBars, benchBars) {
  if (!Array.isArray(primaryBars) || primaryBars.length < 2) return null;
  if (!Array.isArray(benchBars) || benchBars.length < 2) return null;

  const startPrimary = primaryBars[0]?.date;
  const startBench = benchBars[0]?.date;
  if (!startPrimary || !startBench) return null;

  const commonStart = startPrimary > startBench ? startPrimary : startBench;
  const pSlice = primaryBars.filter((b) => b.date >= commonStart && b.close > 0);
  const bSlice = benchBars.filter((b) => b.date >= commonStart && b.close > 0);
  if (pSlice.length < 2 || bSlice.length < 2) return null;

  const pBase = Number(pSlice[0].close);
  const bBase = Number(bSlice[0].close);
  if (!pBase || !bBase) return null;

  const primaryPct = pSlice.map((b) => ({
    date: b.date,
    value: ((Number(b.close) - pBase) / pBase) * 100,
  }));
  const benchPct = bSlice.map((b) => ({
    date: b.date,
    value: ((Number(b.close) - bBase) / bBase) * 100,
  }));

  return {
    commonStart,
    primaryPct,
    benchPct,
    primaryTotalPct: primaryPct[primaryPct.length - 1].value,
    benchTotalPct: benchPct[benchPct.length - 1].value,
  };
}

/** Convert any CSS color (6-char hex, 3-char hex, rgb, rgba) safely to rgba(). */
export function toRgba(color, alpha = 1) {
  if (!color || typeof color !== "string") return `rgba(34, 197, 94, ${alpha})`;
  const c = color.trim();
  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex.split("").map((ch) => ch + ch).join("");
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
    }
  }
  const rgbMatch = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
  }
  return `rgba(34, 197, 94, ${alpha})`;
}

/** Determine appropriate decimal precision for price axis and OHLCV legend. */
export function getPricePrecision(bars, unit = "zł") {
  if (!Array.isArray(bars) || bars.length === 0) return { precision: 2, minMove: 0.01 };
  const sample = Number(bars[bars.length - 1]?.close ?? bars[0]?.close);
  if (!Number.isFinite(sample) || sample <= 0) return { precision: 2, minMove: 0.01 };
  const isForexLike = unit === "" && sample < 25;
  if (isForexLike || sample < 1) return { precision: 4, minMove: 0.0001 };
  if (sample >= 10000) return { precision: 0, minMove: 1 };
  return { precision: 2, minMove: 0.01 };
}

/** Format Polish date label from "YYYY-MM-DD" without UTC-day shifting. */
export function fmtPolishDate(isoDate, includeYear = true) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return isoDate || "";
  const dt = parseIsoDate(isoDate);
  return dt.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

/** Format "MM.YYYY" short debut date label for MAX range badge. */
export function fmtShortMonthYear(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return "";
  const [y, m] = isoDate.slice(0, 10).split("-");
  return `${m}.${y}`;
}
