import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fetchFearGreed } from "../lib/api.js";
import { LIGHT_THEME, DARK_THEME } from "../lib/themes.js";
import { getLabel, getColor } from "../components/FearGreedGauge.jsx";

export default function EmbedWidgetPage({ type = "fear-greed" }) {
  const [searchParams] = useSearchParams();
  const isDark = searchParams.get("theme") === "dark";
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  const [fg, setFg] = useState(null);

  useSEO({
    path: `/embed/${type}`,
    title: "Widget Indeks Nastrojów Rynku Akcji — WIGmarkets.pl",
    description: "Embedowalny widget statystyczny WIGmarkets.pl (wyłącznie informacyjny).",
    robots: "noindex, follow",
  });

  useEffect(() => {
    let cancelled = false;
    if (type === "fear-greed") {
      fetchFearGreed().then((d) => { if (!cancelled && d) setFg(d); });
    }
    return () => { cancelled = true; };
  }, [type]);

  if (type !== "fear-greed") {
    return (
      <div style={{ background: theme.bgCard, color: theme.text, fontFamily: "var(--font-ui)", padding: 16, minHeight: "100vh", boxSizing: "border-box", border: `1px solid ${theme.border}` }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: theme.textBright, marginBottom: 6 }}>
          Widget niedostępny
        </div>
        <p style={{ fontSize: 12, color: theme.textSecondary, margin: 0, lineHeight: 1.5 }}>
          Ze względów licencyjnych redystrybucja notowań pojedynczych spółek w formie widgetów iframe została wyłączona.
          Zobacz pełny przegląd rynku bezpośrednio na{" "}
          <a href={`${SITE_URL}/heatmapa`} target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>
            WIGmarkets.pl
          </a>.
        </p>
      </div>
    );
  }

  const val = fg?.current?.value ?? null;
  const label = val != null ? getLabel(val) : "Ładowanie…";
  const valColor = val == null ? theme.textMuted : getColor(val, isDark);

  return (
    <div style={{ background: theme.bgCard, color: theme.text, fontFamily: "var(--font-ui)", padding: 14, minHeight: "100vh", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between", border: `1px solid ${theme.border}` }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textMuted, marginBottom: 8 }}>
          Indeks Nastrojów Rynku Akcji (EOD)
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 36, fontWeight: 700, color: theme.textBright, lineHeight: 1 }}>
            {val != null ? Math.round(val) : "b.d."}
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: valColor }}>{label}</span>
        </div>
        <div style={{ height: 6, background: theme.bgElevated, borderRadius: 2, position: "relative", overflow: "hidden", marginBottom: 8 }}>
          <div style={{ width: `${Math.max(0, Math.min(100, val ?? 50))}%`, height: "100%", background: valColor }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: theme.textMuted }}>
          <span>0 · Strach</span>
          <span>50 · Neutralny</span>
          <span>100 · Optymizm</span>
        </div>
      </div>

      <div style={{ marginTop: 12, paddingTop: 8, borderTop: `1px solid ${theme.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 10.5, color: theme.textMuted }}>
        <span>Odczyt po sesji · Nie stanowi rekomendacji (MAR)</span>
        <a
          href={`${SITE_URL}/fear-greed`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: theme.accent, fontWeight: 600, textDecoration: "none", flexShrink: 0 }}
        >
          WIGmarkets.pl
        </a>
      </div>
    </div>
  );
}
