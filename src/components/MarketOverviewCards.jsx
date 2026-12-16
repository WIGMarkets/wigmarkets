import { memo, useMemo, useRef, useEffect } from "react";
import { Link } from "react-router-dom";

const fmtIdx = v =>
  v != null ? v.toLocaleString("pl-PL", { maximumFractionDigits: 2 }) : "b.d.";

const fmtIdxChange = v =>
  v != null ? `${v >= 0 ? "+" : ""}${v.toFixed(2)}%` : "b.d.";

function IndexSparkline({ prices, trend, height = 26, gradId, theme }) {
  const pathRef = useRef(null);
  const color = (trend ?? 0) >= 0 ? (theme?.green || "#059669") : (theme?.red || "#DC2626");

  const { linePath, areaPath } = useMemo(() => {
    if (!prices || prices.length < 2) return { linePath: "", areaPath: "" };
    const vals = prices.slice(-30).map(p => p.close).filter(v => v != null && !isNaN(v));
    if (vals.length < 2) return { linePath: "", areaPath: "" };
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const n = vals.length;
    const pts = vals.map((v, i) => [
      (i / (n - 1)) * 100,
      95 - ((v - min) / range) * 85,
    ]);
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
    const area = `${line} L100,100 L0,100 Z`;
    return { linePath: line, areaPath: area };
  }, [prices]);

  useEffect(() => {
    const el = pathRef.current;
    if (!el || !linePath) return;
    const len = el.getTotalLength();
    el.style.transition = "none";
    el.style.strokeDasharray = `${len}`;
    el.style.strokeDashoffset = `${len}`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (el) {
          el.style.transition = "stroke-dashoffset 700ms ease-out";
          el.style.strokeDashoffset = "0";
        }
      });
    });
  }, [linePath]);

  return (
    <div style={{ height, marginTop: 6, width: "100%" }}>
      {linePath ? (
        <svg width="100%" height={height} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: "block" }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.12" />
              <stop offset="100%" stopColor={color} stopOpacity="0.00" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path
            ref={pathRef}
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0.9"
          />
        </svg>
      ) : null}
    </div>
  );
}

const INDEX_DEFS = [
  { name: "WIG20", slug: "wig20" },
  { name: "WIG", slug: "wig" },
  { name: "mWIG40", slug: "mwig40" },
  { name: "sWIG80", slug: "swig80" },
];

export default memo(function MarketOverviewCards({ indices = [], theme, isMobile }) {
  return (
    <div
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        display: "grid",
        gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
        overflow: "hidden",
      }}
    >
      {INDEX_DEFS.map((def, idx) => {
        const item = indices.find(i => i.name === def.name) || null;
        const up = (item?.change24h ?? 0) >= 0;
        const borderRight = isMobile
          ? (idx % 2 === 0 ? `1px solid ${theme.border}` : "none")
          : (idx < 3 ? `1px solid ${theme.border}` : "none");
        const borderBottom = isMobile && idx < 2 ? `1px solid ${theme.border}` : "none";

        return (
          <Link
            key={def.name}
            to={`/indeksy/${def.slug}`}
            style={{
              display: "block",
              padding: isMobile ? "10px 12px" : "12px 16px",
              borderRight,
              borderBottom,
              textDecoration: "none",
              color: "inherit",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6, marginBottom: 4 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary }}>
                {def.name}
              </span>
              {item?.change24h != null && (
                <span style={{ fontSize: 11.5, fontWeight: 600, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", color: up ? theme.green : theme.red }}>
                  {fmtIdxChange(item.change24h)}
                </span>
              )}
            </div>
            <div style={{ fontSize: isMobile ? 16 : 20, fontWeight: 700, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", color: theme.textBright, lineHeight: 1.1 }}>
              {item?.value != null ? fmtIdx(item.value) : "—"}
            </div>
            <IndexSparkline
              prices={item?.sparkline ?? null}
              trend={item?.change24h ?? 0}
              height={isMobile ? 20 : 24}
              gradId={`ovsp-${def.name}`}
              theme={theme}
            />
          </Link>
        );
      })}
    </div>
  );
})
