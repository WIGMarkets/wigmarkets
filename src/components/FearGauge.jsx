import { useNavigate } from "react-router-dom";
import FearGreedGauge from "./FearGreedGauge.jsx";

// Short name mapping
const SHORT_NAMES = {
  "Momentum rynku": "Momentum rynku",
  "Szerokość rynku": "Szerokość rynku",
  "Zmienność rynku": "Zmienność",
  "Zmienność (VIX GPW)": "Zmienność",
  "Nowe szczyty vs dołki": "Nowe szczyty",
  "Nowe szczyty": "Nowe szczyty",
  "Siła wolumenu": "Siła wolumenu",
  "Małe vs duże spółki": "Małe vs duże",
  "Małe vs duże": "Małe vs duże",
  "Popyt na bezpieczne aktywa": "Safe haven",
  "Put/Call ratio": "Put/Call",
};

export default function FearGauge({ value = null, components, historical, theme }) {
  const navigate = useNavigate();

  const compList = Array.isArray(components) ? components : [];

  function diffEl(refVal) {
    if (refVal == null || value == null) return null;
    const diff = value - refVal;
    if (diff === 0) return <span style={{ fontSize: 11, color: theme.textMuted, fontFamily: "var(--font-mono)" }}>0</span>;
    return (
      <span style={{
        fontSize: 11,
        fontWeight: 600,
        color: diff > 0 ? theme.green : theme.red,
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
      }}>
        {diff > 0 ? "+" : ""}{diff}
      </span>
    );
  }

  const barFillColor = theme.isDark ? "#9A9AA6" : "#1E3A5F";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate("/fear-greed")}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("/fear-greed"); } }}
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        padding: 18,
        cursor: "pointer",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = theme.borderHover || theme.accent; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = theme.border; }}
    >
      {/* Header */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingBottom: 10,
        marginBottom: 14,
        borderBottom: `1px solid ${theme.border}`,
      }}>
        <span style={{
          fontSize: 11,
          color: theme.textSecondary,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          fontWeight: 700,
          fontFamily: "var(--font-ui)",
        }}>
          Indeks Nastrojów Rynku
        </span>
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          color: theme.accent,
          fontFamily: "var(--font-ui)",
        }}>
          Szczegóły →
        </span>
      </div>

      {/* Linear Sentiment Instrument */}
      {value != null ? (
        <FearGreedGauge value={value} size={160} animate={true} theme={theme} />
      ) : (
        <div style={{ padding: "18px 0", textAlign: "center", fontSize: 12.5, color: theme.textMuted }}>
          Ładowanie ostatniego odczytu po sesji…
        </div>
      )}

      {/* Historical comparisons */}
      {historical && (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 8,
          borderTop: `1px solid ${theme.border}`,
          borderBottom: `1px solid ${theme.border}`,
          padding: "10px 0",
          margin: "12px 0",
        }}>
          {[
            { label: "Wczoraj", val: historical.yesterday },
            { label: "Tydzień", val: historical.weekAgo },
            { label: "Miesiąc", val: historical.monthAgo },
          ].map(h => (
            <div key={h.label}>
              <div style={{ fontSize: 10, color: theme.textMuted, fontFamily: "var(--font-ui)", marginBottom: 2 }}>{h.label}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                <span style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: theme.textBright,
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                }}>
                  {h.val != null ? h.val : "—"}
                </span>
                {h.val != null && diffEl(h.val)}
              </div>
            </div>
          ))}
        </div>
      )}

      {!historical && <div style={{ borderTop: `1px solid ${theme.border}`, margin: "12px 0" }} />}

      {/* Uniform monochrome sub-indicators */}
      <div>
        {compList.slice(0, 7).map((f) => {
          const fName = f.name || f.label;
          const fVal = f.value != null ? f.value : f.val;
          const shortName = SHORT_NAMES[fName] || fName;
          return (
            <div key={fName} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0" }}>
              <span style={{
                fontSize: 12,
                color: theme.textSecondary,
                fontFamily: "var(--font-ui)",
                flex: 1,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
              }}>
                {shortName}
              </span>
              <div style={{ width: 48, height: 3, background: theme.bgElevated, borderRadius: 0, overflow: "hidden", flexShrink: 0 }}>
                <div style={{
                  width: `${Math.min(100, Math.max(0, fVal))}%`,
                  height: "100%",
                  background: barFillColor,
                  transition: "width 0.4s ease",
                }} />
              </div>
              <span style={{
                fontSize: 11,
                fontWeight: 600,
                color: theme.textBright,
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
                width: 24,
                textAlign: "right",
                flexShrink: 0,
              }}>
                {fVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
