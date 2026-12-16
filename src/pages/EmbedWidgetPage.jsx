import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fetchFearGreed, fetchDynamicList } from "../lib/api.js";
import { LIGHT_THEME, DARK_THEME } from "../lib/themes.js";
import { fmt, changeFmt } from "../lib/formatters.js";
import { getLabel, getColor } from "../components/FearGreedGauge.jsx";

export default function EmbedWidgetPage({ type = "fear-greed" }) {
  const [searchParams] = useSearchParams();
  const isDark = searchParams.get("theme") === "dark";
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  const [fg, setFg] = useState(null);
  const [stocks, setStocks] = useState([]);

  useSEO({
    path: `/embed/${type}`,
    title: type === "fear-greed" ? "Widget GPW Fear & Greed Index — WIGmarkets.pl" : "Widget Heatmapa GPW — WIGmarkets.pl",
    description: "Embedowalny widget WIGmarkets.pl.",
    robots: "noindex, follow",
  });

  useEffect(() => {
    let cancelled = false;
    if (type === "fear-greed") {
      fetchFearGreed().then((d) => { if (!cancelled && d) setFg(d); });
    } else {
      fetchDynamicList().then((d) => {
        if (!cancelled && d?.stocks) {
          const quotes = d.quotes || {};
          const top20 = [...d.stocks]
            .sort((a, b) => (b.cap || 0) - (a.cap || 0))
            .slice(0, 20)
            .map((s) => ({ ...s, change24h: quotes[s.ticker]?.change24h ?? 0, close: quotes[s.ticker]?.close ?? null }));
          setStocks(top20);
        }
      });
    }
    return () => { cancelled = true; };
  }, [type]);

  const val = fg?.current?.value ?? null;
  const label = val != null ? getLabel(val) : (fg?.current?.label || "Ładowanie…");
  const valColor = val == null ? theme.textMuted : getColor(val, isDark);

  return (
    <div style={{ background: theme.bgCard, color: theme.text, fontFamily: "var(--font-ui)", padding: 14, minHeight: "100vh", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between", border: `1px solid ${theme.border}` }}>
      {type === "fear-greed" ? (
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textMuted, marginBottom: 8 }}>
            GPW Fear &amp; Greed Index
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
            <span>100 · Chciwość</span>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textMuted, marginBottom: 8 }}>
            Heatmapa Top 20 GPW (24h)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4 }}>
            {stocks.map((s) => {
              const up = (s.change24h ?? 0) >= 0;
              return (
                <a
                  key={s.ticker}
                  href={`${SITE_URL}/spolka/${s.ticker}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "6px 5px",
                    borderRadius: 3,
                    background: up ? theme.greenBg : theme.redBg,
                    border: `1px solid ${theme.border}`,
                    textDecoration: "none",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: theme.textBright }}>{s.ticker}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 600, color: up ? theme.green : theme.red }}>
                    {changeFmt(s.change24h)}
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ marginTop: 12, paddingTop: 8, borderTop: `1px solid ${theme.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: theme.textMuted }}>
        <span>Dane rynkowe GPW</span>
        <a
          href={`${SITE_URL}/${type === "fear-greed" ? "fear-greed" : "heatmapa"}`}
          target="_blank"
          rel="noopener"
          style={{ color: theme.accent, fontWeight: 600, textDecoration: "none" }}
        >
          Powered by WIGmarkets.pl
        </a>
      </div>
    </div>
  );
}
