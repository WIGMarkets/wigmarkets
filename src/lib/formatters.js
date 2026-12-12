export const fmt = (n, d = 2) => n?.toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d }) ?? "—";
export const changeColor = (v, theme) =>
  v > 0 ? (theme?.green || "var(--green)")
  : v < 0 ? (theme?.red || "var(--red)")
  : (theme?.textMuted || "var(--text-muted)");
export const changeFmt = (v) => `${v > 0 ? "▲ +" : v < 0 ? "▼ " : ""}${fmt(v)}%`;

export function fmtVolume(v, price) {
  if (!v) return "—";
  const pln = price ? v * price : 0;
  if (pln >= 1e9) return `${(pln / 1e9).toFixed(2)} mld`;
  if (pln >= 1e6) return `${(pln / 1e6).toFixed(1)} mln`;
  if (pln >= 1e3) return `${(pln / 1e3).toFixed(0)} tys`;
  if (pln > 0) return `${Math.round(pln)}`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M szt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K szt`;
  return `${v} szt`;
}

export function fmtCap(cap) {
  if (!cap) return "—";
  if (cap >= 1000) return `${(cap / 1000).toFixed(1)} mld`;
  return `${Math.round(cap)} mln`;
}

export function isForex(stock) {
  return stock.id >= 301 && stock.id <= 400;
}

export function isCommodity(stock) {
  return stock.id >= 201 && stock.id <= 300;
}

export function calculateRSI(prices, period = 14) {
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
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function calculateSMA(closes, period) {
  if (!closes || closes.length < period) return null;
  const slice = closes.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function emaArray(values, period) {
  if (!values || values.length < period) return [];
  const k = 2 / (period + 1);
  const result = [values.slice(0, period).reduce((a, b) => a + b, 0) / period];
  for (let i = period; i < values.length; i++) {
    result.push(values[i] * k + result[result.length - 1] * (1 - k));
  }
  return result;
}

export function calculateMACD(prices) {
  if (!prices || prices.length < 35) return null;
  const closes = prices.map(p => p.close);
  const ema12 = emaArray(closes, 12);
  const ema26 = emaArray(closes, 26);
  if (ema26.length === 0) return null;
  const offset = 14; // 26 - 12
  const macdLine = [];
  for (let i = 0; i < ema26.length; i++) {
    macdLine.push(ema12[i + offset] - ema26[i]);
  }
  if (macdLine.length < 9) return null;
  const signalArr = emaArray(macdLine, 9);
  if (signalArr.length === 0) return null;
  const macd = macdLine[macdLine.length - 1];
  const signal = signalArr[signalArr.length - 1];
  return {
    macd: parseFloat(macd.toFixed(2)),
    signal: parseFloat(signal.toFixed(2)),
    histogram: parseFloat((macd - signal).toFixed(2)),
  };
}
