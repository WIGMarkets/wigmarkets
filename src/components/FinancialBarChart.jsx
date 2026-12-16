import { memo, useState, useMemo } from "react";

function fmtPlnMln(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  if (Math.abs(n) >= 1000) {
    return `${(n / 1000).toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mld`;
  }
  return `${n.toLocaleString("pl-PL", { maximumFractionDigits: 0 })} mln`;
}

export default memo(function FinancialBarChart({ annual, data: dataProp, theme }) {
  const [mode, setMode] = useState("rev_net"); // "rev_net" | "ebitda"
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const rows = useMemo(() => {
    const src = annual || dataProp || [];
    const filtered = src.filter(d => d.revenue != null || d.netIncome != null || d.ebitda != null).slice(0, 5).reverse();
    return filtered.map((d, idx) => {
      const prev = idx > 0 ? filtered[idx - 1] : null;
      const revYoY = prev?.revenue && d.revenue != null ? ((d.revenue - prev.revenue) / Math.abs(prev.revenue)) * 100 : null;
      const netMargin = d.revenue && d.netIncome != null ? (d.netIncome / d.revenue) * 100 : null;
      return { ...d, revYoY, netMargin };
    });
  }, [annual, dataProp]);

  if (rows.length === 0) {
    return (
      <div style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center", padding: "32px 0" }}>
        Brak danych historycznych
      </div>
    );
  }

  const W = 600, H = 220, padL = 12, padR = 38, padT = 30, padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = rows.length;
  const groupW = chartW / n;
  const barW = Math.min(groupW * 0.30, 40);

  const maxBar = Math.max(
    ...rows.flatMap(d => mode === "rev_net" ? [d.revenue ?? 0, Math.abs(d.netIncome ?? 0)] : [Math.abs(d.ebitda ?? 0)]),
    1
  );

  const margins = rows.map(r => r.netMargin).filter(v => v != null);
  const minMargin = margins.length ? Math.min(0, ...margins) : 0;
  const maxMargin = margins.length ? Math.max(10, ...margins) : 20;
  const marginRange = maxMargin - minMargin || 1;
  const marginY = (m) => padT + chartH - ((m - minMargin) / marginRange) * chartH;

  const barAccent = theme.accent || "#1E3A5F";
  const barGreen = theme.green || "#059669";
  const barRed = theme.red || "#DC2626";
  const hovered = hoveredIdx != null ? rows[hoveredIdx] : null;

  const marginLinePts = mode === "rev_net"
    ? rows.map((d, i) => d.netMargin != null ? `${padL + i * groupW + groupW / 2},${marginY(d.netMargin)}` : null).filter(Boolean).join(" ")
    : "";

  return (
    <div>
      {/* Controls + active year readout */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
        <div style={{ display: "inline-flex", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
          {[
            { key: "rev_net", label: "Przychody i Zysk" },
            { key: "ebitda", label: "EBITDA" },
          ].map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMode(t.key)}
              style={{
                padding: "4px 10px",
                border: "none",
                borderRadius: 3,
                background: mode === t.key ? theme.accentSolid : "transparent",
                color: mode === t.key ? theme.accentText : theme.textSecondary,
                fontSize: 11.5,
                fontWeight: mode === t.key ? 600 : 500,
                cursor: "pointer",
                fontFamily: "var(--font-ui)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", color: theme.textSecondary, fontVariantNumeric: "tabular-nums" }}>
          {hovered ? (
            <>
              <strong style={{ color: theme.textBright }}>{hovered.year}</strong>
              {hovered.revenue != null && ` · Przych.: ${fmtPlnMln(hovered.revenue)} zł`}
              {hovered.netIncome != null && ` · Zysk: ${fmtPlnMln(hovered.netIncome)} zł`}
              {hovered.netMargin != null && ` · Marża: ${hovered.netMargin.toFixed(1)}%`}
              {hovered.revYoY != null && ` (${hovered.revYoY >= 0 ? "+" : ""}${hovered.revYoY.toFixed(1)}% r/r)`}
            </>
          ) : (
            <span>Najedź na rok, aby zobaczyć marżę i dynamikę r/r</span>
          )}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }} onMouseLeave={() => setHoveredIdx(null)}>
        {/* Legend */}
        {mode === "rev_net" ? (
          <>
            <rect x={padL} y={8} width={9} height={9} fill={barAccent} opacity="0.85" rx="2" />
            <text x={padL + 13} y={16} fill={theme.textSecondary} fontSize="9.5" fontFamily="var(--font-ui)">Przychody</text>
            <rect x={padL + 84} y={8} width={9} height={9} fill={barGreen} opacity="0.85" rx="2" />
            <text x={padL + 97} y={16} fill={theme.textSecondary} fontSize="9.5" fontFamily="var(--font-ui)">Zysk netto</text>
            <line x1={padL + 168} y1={12.5} x2={padL + 182} y2={12.5} stroke="#D97706" strokeWidth="2" />
            <text x={padL + 186} y={16} fill={theme.textSecondary} fontSize="9.5" fontFamily="var(--font-ui)">Marża netto %</text>
          </>
        ) : (
          <>
            <rect x={padL} y={8} width={9} height={9} fill={barAccent} opacity="0.85" rx="2" />
            <text x={padL + 13} y={16} fill={theme.textSecondary} fontSize="9.5" fontFamily="var(--font-ui)">EBITDA (mln/mld zł)</text>
          </>
        )}

        {/* Right axis margin ticks in rev_net mode */}
        {mode === "rev_net" && margins.length > 0 && [minMargin, (minMargin + maxMargin) / 2, maxMargin].map((mv, idx) => (
          <text key={idx} x={W - 4} y={marginY(mv) + 3} textAnchor="end" fill={theme.textMuted} fontSize="8.5" fontFamily="var(--font-mono)">
            {mv.toFixed(0)}%
          </text>
        ))}

        {rows.map((d, i) => {
          const cx = padL + i * groupW + groupW / 2;
          const isHov = hoveredIdx === i;

          if (mode === "ebitda") {
            const ebH = d.ebitda != null ? Math.max(3, (Math.abs(d.ebitda) / maxBar) * chartH) : 0;
            const ebCol = (d.ebitda ?? 0) >= 0 ? barAccent : barRed;
            return (
              <g key={d.year} onMouseEnter={() => setHoveredIdx(i)} style={{ cursor: "pointer" }}>
                <rect x={padL + i * groupW} y={padT} width={groupW} height={chartH} fill={isHov ? theme.bgCardAlt : "transparent"} rx="3" />
                {d.ebitda != null && (
                  <>
                    <rect x={cx - barW * 0.7} y={padT + chartH - ebH} width={barW * 1.4} height={ebH} fill={ebCol} opacity={isHov ? 1 : 0.85} rx="2" />
                    <text x={cx} y={padT + chartH - ebH - 5} textAnchor="middle" fill={theme.textSecondary} fontSize="8" fontFamily="var(--font-mono)">{fmtPlnMln(d.ebitda)}</text>
                  </>
                )}
                <text x={cx} y={H - 6} textAnchor="middle" fill={isHov ? theme.textBright : theme.textSecondary} fontSize="10" fontWeight={isHov ? "700" : "400"} fontFamily="var(--font-mono)">{d.year}</text>
              </g>
            );
          }

          const revH = d.revenue != null ? Math.max(3, (Math.abs(d.revenue) / maxBar) * chartH) : 0;
          const netH = d.netIncome != null ? Math.max(3, (Math.abs(d.netIncome) / maxBar) * chartH) : 0;
          const netColor = (d.netIncome ?? 0) >= 0 ? barGreen : barRed;
          const gap = 3;

          return (
            <g key={d.year} onMouseEnter={() => setHoveredIdx(i)} style={{ cursor: "pointer" }}>
              <rect x={padL + i * groupW} y={padT} width={groupW} height={chartH} fill={isHov ? theme.bgCardAlt : "transparent"} rx="3" />
              {d.revenue != null && (
                <>
                  <rect x={cx - barW - gap} y={padT + chartH - revH} width={barW} height={revH} fill={barAccent} opacity={isHov ? 1 : 0.85} rx="2" />
                  <text x={cx - barW / 2 - gap} y={padT + chartH - revH - 5} textAnchor="middle" fill={theme.textSecondary} fontSize="7.5" fontFamily="var(--font-mono)">{fmtPlnMln(d.revenue)}</text>
                </>
              )}
              {d.netIncome != null && (
                <>
                  <rect x={cx + gap} y={padT + chartH - netH} width={barW} height={netH} fill={netColor} opacity={isHov ? 1 : 0.85} rx="2" />
                  <text x={cx + barW / 2 + gap} y={padT + chartH - netH - 5} textAnchor="middle" fill={theme.textSecondary} fontSize="7.5" fontFamily="var(--font-mono)">{fmtPlnMln(d.netIncome)}</text>
                </>
              )}
              <text x={cx} y={H - 6} textAnchor="middle" fill={isHov ? theme.textBright : theme.textSecondary} fontSize="10" fontWeight={isHov ? "700" : "400"} fontFamily="var(--font-mono)">{d.year}</text>
            </g>
          );
        })}

        {/* Net margin overlay line */}
        {mode === "rev_net" && marginLinePts && (
          <>
            <polyline points={marginLinePts} fill="none" stroke="#D97706" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {rows.map((d, i) => d.netMargin != null && (
              <circle
                key={`m-${d.year}`}
                cx={padL + i * groupW + groupW / 2}
                cy={marginY(d.netMargin)}
                r={hoveredIdx === i ? 4.5 : 3}
                fill="#D97706"
                stroke={theme.bgCard}
                strokeWidth="1.5"
              />
            ))}
          </>
        )}
      </svg>
    </div>
  );
})
