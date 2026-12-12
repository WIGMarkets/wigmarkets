import { useMemo } from "react";
import { fmt } from "../lib/formatters.js";
import CompanyMonogram from "./CompanyMonogram.jsx";

export default function SessionStats({ liveStocks, prices, changes, theme, onSelect }) {
  const stats = useMemo(() => {
    let rising = 0, falling = 0, unchanged = 0;
    for (const s of liveStocks) {
      if (!changes[s.ticker]) continue; // skip companies without real data
      const c = changes[s.ticker].change24h ?? 0;
      if (c > 0) rising++;
      else if (c < 0) falling++;
      else unchanged++;
    }
    const total = rising + falling + unchanged;
    const totalCapMln = liveStocks.reduce((a, s) => a + (s.cap || 0), 0);
    const totalTurnover = liveStocks.reduce((a, s) => {
      const vol = changes[s.ticker]?.volume ?? 0;
      const price = prices[s.ticker] ?? 0;
      return a + vol * price;
    }, 0);
    const mostActive = [...liveStocks]
      .map(s => ({ ...s, turnover: (changes[s.ticker]?.volume ?? 0) * (prices[s.ticker] ?? 0) }))
      .sort((a, b) => b.turnover - a.turnover)
      .slice(0, 3);

    return { rising, falling, unchanged, total, totalCapMln, totalTurnover, mostActive };
  }, [liveStocks, changes, prices]);

  const { rising, falling, unchanged, total, totalCapMln, totalTurnover, mostActive } = stats;
  const risingPct = total > 0 ? ((rising / total) * 100) : 0;
  const fallingPct = total > 0 ? ((falling / total) * 100) : 0;

  function fmtTurnover(v) {
    if (v >= 1e9) return `${(v / 1e9).toFixed(2)} mld zł`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)} mln zł`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(0)} tys zł`;
    return "—";
  }

  function fmtTurnoverShort(v) {
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} mld`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)} mln`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(0)} tys`;
    return "—";
  }

  const statRow = (label, value, color) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0" }}>
      <span style={{ fontSize: 12, color: theme.textSecondary, fontFamily: "var(--font-ui)" }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: color || theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );

  return (
    <div style={{
      background: theme.bgCard,
      border: `1px solid ${theme.border}`,
      borderRadius: 4,
      padding: 18,
    }}>
      <div style={{
        fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em",
        textTransform: "uppercase", paddingBottom: 10, marginBottom: 14,
        borderBottom: `1px solid ${theme.border}`,
        fontWeight: 700, fontFamily: "var(--font-ui)",
      }}>
        Statystyki sesji
      </div>

      {/* Progress bar header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: theme.textSecondary, fontFamily: "var(--font-ui)" }}>Spółki rosnące / spadające</span>
        <span style={{ fontSize: 12, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>{rising} / {total}</span>
      </div>

      {/* Progress bar */}
      <div style={{ height: 4, borderRadius: 1, background: theme.bgElevated, overflow: "hidden", display: "flex", marginBottom: 12 }}>
        {risingPct > 0 && (
          <div style={{ width: `${risingPct}%`, background: theme.green, transition: "width 0.3s" }} />
        )}
        {fallingPct > 0 && (
          <div style={{ width: `${fallingPct}%`, background: theme.red, marginLeft: "auto", transition: "width 0.3s" }} />
        )}
      </div>

      {/* Breakdown */}
      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 12 }}>
        {[
          { label: "Wzrosty", count: rising, pct: total > 0 ? (rising / total * 100).toFixed(1) : "0", pctColor: theme.green },
          { label: "Spadki", count: falling, pct: total > 0 ? (falling / total * 100).toFixed(1) : "0", pctColor: theme.red },
          { label: "Bez zmian", count: unchanged, pct: total > 0 ? (unchanged / total * 100).toFixed(1) : "0", pctColor: theme.textMuted },
        ].map(row => (
          <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "3px 0" }}>
            <span style={{ fontSize: 12, color: theme.textSecondary, fontFamily: "var(--font-ui)", flex: 1 }}>{row.label}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", minWidth: 28, textAlign: "right" }}>{row.count}</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: row.pctColor, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", minWidth: 46, textAlign: "right" }}>{row.pct}%</span>
          </div>
        ))}
      </div>

      {/* Separator */}
      <div style={{ borderTop: `1px solid ${theme.border}`, marginBottom: 10 }} />

      {/* Market metrics */}
      {totalTurnover > 0 && statRow("Obrót rynku", fmtTurnover(totalTurnover))}
      {statRow("Kap. łączna", `${fmt(totalCapMln / 1000, 1)} mld zł`, theme.textBright)}

      {/* Separator */}
      {mostActive.length > 0 && mostActive[0].turnover > 0 && (
        <>
          <div style={{ borderTop: `1px solid ${theme.border}`, margin: "10px 0" }} />
          <div style={{ fontSize: 10, color: theme.textSecondary, letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 8, fontWeight: 600, fontFamily: "var(--font-ui)" }}>
            Najbardziej aktywne (obrót)
          </div>
          {mostActive.map((s, i) => (
            <div
              key={s.ticker}
              onClick={() => onSelect?.(s)}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: i < mostActive.length - 1 ? `1px solid ${theme.border}` : "none", cursor: "pointer", transition: "background 0.15s", borderRadius: 4, margin: "0 -4px", paddingLeft: 4, paddingRight: 4 }}
              onMouseEnter={e => e.currentTarget.style.background = theme.bgHover}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <span style={{ fontSize: 11, color: theme.textMuted, fontFamily: "var(--font-mono)", width: 14, textAlign: "right", flexShrink: 0 }}>{i + 1}.</span>
              <CompanyMonogram ticker={s.ticker} size={22} />
              <span style={{ fontSize: 12, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)", flex: 1 }}>{s.ticker}</span>
              <span style={{ fontSize: 11, color: theme.text, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{fmtTurnoverShort(s.turnover)}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
