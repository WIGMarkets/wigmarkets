// Gradient color scale & squarified treemap layout shared by Heatmap and HeatmapPage

export const GAP = 1;

function lerpColor(a, b, t) {
  const parse = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${bl})`;
}

export function heatColor(pct) {
  const v = Math.max(-5, Math.min(5, pct));
  if (Math.abs(v) < 0.15) return "#1a1a2e";
  if (v > 0) {
    const t = v / 5;
    if (t <= 0.2) return lerpColor("#1a1a2e", "#0d4a2b", t / 0.2);
    if (t <= 0.6) return lerpColor("#0d4a2b", "#15803d", (t - 0.2) / 0.4);
    return lerpColor("#15803d", "#22c55e", (t - 0.6) / 0.4);
  }
  const t = Math.abs(v) / 5;
  if (t <= 0.2) return lerpColor("#1a1a2e", "#4a0d0d", t / 0.2);
  if (t <= 0.6) return lerpColor("#4a0d0d", "#991b1b", (t - 0.2) / 0.4);
  return lerpColor("#991b1b", "#dc2626", (t - 0.6) / 0.4);
}

export function textAlpha(pct) {
  return Math.abs(pct) < 0.5 ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.95)";
}

// Squarified treemap layout — fills entire rectangle with zero gaps in coverage
export function squarify(items, x, y, w, h, weightKey = "weight") {
  if (!items.length) return [];
  const rects = [];
  let remaining = [...items];
  let cx = x, cy = y, cw = w, ch = h;

  while (remaining.length) {
    const total = remaining.reduce((a, s) => a + s[weightKey], 0);
    if (total <= 0) break;
    const isWide = cw >= ch;
    const side = isWide ? ch : cw;
    const row = [remaining[0]];
    let rowSum = remaining[0][weightKey];

    for (let i = 1; i < remaining.length; i++) {
      const nextSum = rowSum + remaining[i][weightKey];
      const rowFrac = rowSum / total;
      const nextFrac = nextSum / total;
      const rowThick = rowFrac * (isWide ? cw : ch);
      const nextThick = nextFrac * (isWide ? cw : ch);
      const worstCur = row.reduce((worst, s) => {
        const len = (s[weightKey] / rowSum) * side;
        return Math.max(worst, Math.max(rowThick / len, len / rowThick));
      }, 0);
      const worstNext = [...row, remaining[i]].reduce((worst, s) => {
        const len = (s[weightKey] / nextSum) * side;
        return Math.max(worst, Math.max(nextThick / len, len / nextThick));
      }, 0);
      if (worstNext <= worstCur) { row.push(remaining[i]); rowSum = nextSum; } else break;
    }

    const thick = (rowSum / total) * (isWide ? cw : ch);
    let offset = 0;
    for (const s of row) {
      const len = (s[weightKey] / rowSum) * side;
      rects.push({
        ...s,
        rx: isWide ? cx : cx + offset,
        ry: isWide ? cy + offset : cy,
        rw: isWide ? thick : len,
        rh: isWide ? len : thick,
      });
      offset += len;
    }
    remaining = remaining.slice(row.length);
    if (isWide) { cx += thick; cw -= thick; } else { cy += thick; ch -= thick; }
  }
  return rects;
}
