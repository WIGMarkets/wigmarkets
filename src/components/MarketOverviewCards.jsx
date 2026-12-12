import { memo, useState, useMemo, useRef, useEffect } from "react";
import CompanyMonogram from "./CompanyMonogram.jsx";

const fmtIdx = v =>
  v != null ? v.toLocaleString("pl-PL", { maximumFractionDigits: 2 }) : "—";

const fmtIdxChange = v =>
  v != null ? `${v >= 0 ? "+" : ""}${v.toFixed(2)}%` : "—";

const fmt2 = v =>
  v != null
    ? v.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "—";

function IndexSparkline({ prices, trend, height = 30, gradId, theme }) {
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
          el.style.transition = "stroke-dashoffset 800ms ease-out";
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
              <stop offset="0%"   stopColor={color} stopOpacity="0.10" />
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

const MoverRow = memo(function MoverRow({ s, i, isGainer, change24h, price, theme, onSelect }) {
  const color = isGainer ? theme.green : theme.red;
  return (
    <div
      onClick={e => { e.stopPropagation(); onSelect(s); }}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "6px 0",
        borderBottom: i < 2 ? `1px solid ${theme.border}` : "none",
        cursor: "pointer",
        transition: "opacity 0.15s",
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = "0.78"; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}
    >
      <span style={{
        fontSize: 10, fontWeight: 600, color: theme.textMuted,
        fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", width: 14, textAlign: "left",
      }}>{i + 1}.</span>
      <CompanyMonogram ticker={s.ticker} size={24} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 700, fontSize: 12, color: theme.textBright,
          fontFamily: "var(--font-mono)", lineHeight: 1.2,
        }}>{s.ticker}</div>
        <div style={{
          fontSize: 11, color: theme.textSecondary,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{s.name}</div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{
          fontSize: 12, fontWeight: 700, color,
          fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
        }}>{isGainer ? "+" : ""}{change24h.toFixed(2)}%</div>
        <div style={{
          fontSize: 11, color: theme.textSecondary,
          fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
        }}>{fmt2(price)} zł</div>
      </div>
    </div>
  );
});

export default function MarketOverviewCards({
  indices, topGainers, topLosers,
  changes, prices,
  navigateToStock, navigateToFearGreed,
  theme, isMobile,
}) {
  const [mobileMoverTab, setMobileMoverTab] = useState("gainers");
  const wig20 = indices.find(i => i.name === "WIG20") ?? null;
  const wig   = indices.find(i => i.name === "WIG")   ?? null;
  const top3G = topGainers.slice(0, 3);
  const top3L = topLosers.slice(0, 3);

  const changesLoaded = Object.keys(changes).length > 0
    && (top3G.some(s => changes[s.ticker]?.change24h !== 0 || prices[s.ticker] != null)
        || top3L.some(s => changes[s.ticker]?.change24h !== 0 || prices[s.ticker] != null));

  const ACCENT_UP   = theme.green;
  const ACCENT_DOWN = theme.red;

  const labelStyle = {
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: theme.textSecondary,
    fontWeight: 700,
    fontFamily: "var(--font-ui)",
    marginBottom: isMobile ? 4 : 8,
  };

  const idxValueStyle = {
    fontSize: isMobile ? 17 : 22,
    fontWeight: 700,
    color: theme.textBright,
    fontFamily: "var(--font-mono)",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.1,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const sectionPad = isMobile ? "10px 12px" : "14px 18px";

  const renderSkeletonMovers = () => (
    [0, 1, 2].map(i => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: i < 2 ? `1px solid ${theme.border}` : "none" }}>
        <div style={{ width: 24, height: 24, borderRadius: 4, background: theme.bgCardAlt, animation: "pulse 1.8s ease-in-out infinite" }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: 44, height: 11, borderRadius: 3, background: theme.bgCardAlt, marginBottom: 4, animation: "pulse 1.8s ease-in-out infinite" }} />
          <div style={{ width: 76, height: 9, borderRadius: 3, background: theme.bgCardAlt, animation: "pulse 1.8s ease-in-out infinite", animationDelay: "0.2s" }} />
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ width: 48, height: 11, borderRadius: 3, background: theme.bgCardAlt, marginBottom: 4, marginLeft: "auto", animation: "pulse 1.8s ease-in-out infinite" }} />
          <div style={{ width: 54, height: 9, borderRadius: 3, background: theme.bgCardAlt, marginLeft: "auto", animation: "pulse 1.8s ease-in-out infinite", animationDelay: "0.2s" }} />
        </div>
      </div>
    ))
  );

  return (
    <>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.85; }
        }
      `}</style>

      {/* Unified Institutional Market Strip */}
      <div style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "1.35fr 1fr 1fr",
        overflow: "hidden",
      }}>

        {/* Section 1: WIG20 + WIG */}
        <div
          onClick={navigateToFearGreed}
          style={{
            padding: sectionPad,
            borderRight: isMobile ? "none" : `1px solid ${theme.border}`,
            borderBottom: isMobile ? `1px solid ${theme.border}` : "none",
            cursor: "pointer",
            minWidth: 0,
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: isMobile ? 12 : 16, height: "100%" }}>
            {/* WIG20 */}
            <div style={{ paddingRight: isMobile ? 10 : 14, borderRight: `1px solid ${theme.border}`, minWidth: 0 }}>
              <div style={labelStyle}>WIG20</div>
              {wig20?.value != null ? (
                <>
                  <div style={idxValueStyle}>{fmtIdx(wig20.value)}</div>
                  {wig20.change24h != null && (
                    <div style={{
                      fontSize: 12, fontWeight: 600, marginTop: 4,
                      color: wig20.change24h >= 0 ? ACCENT_UP : ACCENT_DOWN,
                      fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
                    }}>
                      {fmtIdxChange(wig20.change24h)}
                    </div>
                  )}
                  <IndexSparkline
                    prices={wig20.sparkline ?? null}
                    trend={wig20.change24h ?? 0}
                    height={isMobile ? 22 : 32}
                    gradId="ovspWIG20"
                    theme={theme}
                  />
                </>
              ) : wig20 !== null ? (
                <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 8 }}>Dane chwilowo niedostępne</div>
              ) : (
                <>
                  <div style={{ height: isMobile ? 20 : 24, borderRadius: 4, background: theme.bgCardAlt, marginBottom: 6, animation: "pulse 1.8s ease-in-out infinite" }} />
                  <div style={{ fontSize: 11, color: theme.textMuted }}>Ładowanie danych...</div>
                </>
              )}
            </div>

            {/* WIG */}
            <div style={{ minWidth: 0 }}>
              <div style={labelStyle}>WIG</div>
              {wig?.value != null ? (
                <>
                  <div style={idxValueStyle}>{fmtIdx(wig.value)}</div>
                  {wig.change24h != null && (
                    <div style={{
                      fontSize: 12, fontWeight: 600, marginTop: 4,
                      color: wig.change24h >= 0 ? ACCENT_UP : ACCENT_DOWN,
                      fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
                    }}>
                      {fmtIdxChange(wig.change24h)}
                    </div>
                  )}
                  <IndexSparkline
                    prices={wig.sparkline ?? null}
                    trend={wig.change24h ?? 0}
                    height={isMobile ? 22 : 32}
                    gradId="ovspWIG"
                    theme={theme}
                  />
                </>
              ) : wig !== null ? (
                <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 8 }}>Dane chwilowo niedostępne</div>
              ) : (
                <>
                  <div style={{ height: isMobile ? 20 : 24, borderRadius: 4, background: theme.bgCardAlt, marginBottom: 6, animation: "pulse 1.8s ease-in-out infinite" }} />
                  <div style={{ fontSize: 11, color: theme.textMuted }}>Ładowanie danych...</div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile: Single compact tabbed Top Wzrost / Top Spadek panel */}
        {isMobile ? (
          <div style={{ padding: sectionPad, minWidth: 0 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 8,
            }}>
              <div style={{
                display: "inline-flex",
                background: theme.bgCardAlt,
                border: `1px solid ${theme.border}`,
                borderRadius: 4,
                padding: 2,
              }}>
                {[
                  ["gainers", "Top wzrost"],
                  ["losers", "Top spadek"],
                ].map(([key, label]) => {
                  const active = mobileMoverTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMobileMoverTab(key)}
                      style={{
                        padding: "4px 10px",
                        border: "none",
                        borderRadius: 3,
                        background: active ? theme.accentSolid : "transparent",
                        color: active ? theme.accentText : theme.textSecondary,
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                        cursor: "pointer",
                        fontFamily: "var(--font-ui)",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <span style={{ fontSize: 10, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>24h</span>
            </div>
            {changesLoaded ? (
              (mobileMoverTab === "gainers" ? top3G : top3L).map((s, i) => (
                <MoverRow
                  key={s.ticker} s={s} i={i} isGainer={mobileMoverTab === "gainers"}
                  change24h={changes[s.ticker]?.change24h ?? 0}
                  price={prices[s.ticker]} theme={theme} onSelect={navigateToStock}
                />
              ))
            ) : renderSkeletonMovers()}
          </div>
        ) : (
          <>
            {/* Section 2: Top wzrost */}
            <div
              onClick={changesLoaded && top3G[0] ? () => navigateToStock(top3G[0]) : undefined}
              style={{
                padding: sectionPad,
                borderRight: `1px solid ${theme.border}`,
                cursor: changesLoaded && top3G[0] ? "pointer" : "default",
                minWidth: 0,
              }}
            >
              <div style={labelStyle}>Top wzrost</div>
              {changesLoaded && top3G.length > 0 ? (
                top3G.map((s, i) => (
                  <MoverRow
                    key={s.ticker} s={s} i={i} isGainer={true}
                    change24h={changes[s.ticker]?.change24h ?? 0}
                    price={prices[s.ticker]} theme={theme} onSelect={navigateToStock}
                  />
                ))
              ) : renderSkeletonMovers()}
            </div>

            {/* Section 3: Top spadek */}
            <div
              onClick={changesLoaded && top3L[0] ? () => navigateToStock(top3L[0]) : undefined}
              style={{
                padding: sectionPad,
                cursor: changesLoaded && top3L[0] ? "pointer" : "default",
                minWidth: 0,
              }}
            >
              <div style={labelStyle}>Top spadek</div>
              {changesLoaded && top3L.length > 0 ? (
                top3L.map((s, i) => (
                  <MoverRow
                    key={s.ticker} s={s} i={i} isGainer={false}
                    change24h={changes[s.ticker]?.change24h ?? 0}
                    price={prices[s.ticker]} theme={theme} onSelect={navigateToStock}
                  />
                ))
              ) : renderSkeletonMovers()}
            </div>
          </>
        )}

      </div>
    </>
  );
}
