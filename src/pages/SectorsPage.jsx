import { Link } from "react-router-dom";
import { useMemo } from "react";
import { useSEO } from "../lib/seo.js";
import { getAllSectors } from "../data/sectors.js";
import { fmtCap, changeFmt, changeColor } from "../lib/formatters.js";

export default function SectorsPage({ theme, liveStocks = [], changes = {} }) {
  useSEO({
    path: "/sektory",
    title: "Sektory GPW — przegląd branż i spółek giełdowych | WIGmarkets.pl",
    description: "Zestawienie wszystkich sektorów Giełdy Papierów Wartościowych w Warszawie: banki, gaming, energetyka, IT, przemysł, handel i inne.",
  });

  const sectors = useMemo(() => {
    const base = getAllSectors();
    const byTicker = new Map(liveStocks.map((s) => [s.ticker, s]));
    return base.map((sec) => {
      let totalCap = 0;
      let sumChange = 0;
      let changeCount = 0;
      for (const c of sec.companies) {
        const live = byTicker.get(c.ticker);
        if (live?.cap > 0) totalCap += live.cap;
        const ch = changes[c.ticker]?.change24h;
        if (ch != null) {
          sumChange += ch;
          changeCount++;
        }
      }
      return {
        ...sec,
        totalCap,
        avgChange: changeCount > 0 ? sumChange / changeCount : null,
      };
    });
  }, [liveStocks, changes]);

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Sektory GPW
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Sektory Giełdy Papierów Wartościowych (GPW)
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 24px", lineHeight: 1.6 }}>
        Analiza branżowa {sectors.length} sektorów GPW: liczba spółek, łączna kapitalizacja oraz średnia zmiana dzienna.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {sectors.map((sec) => (
          <Link
            key={sec.slug}
            to={`/sektory/${sec.slug}`}
            style={{
              display: "block",
              background: theme.bgCard,
              border: `1px solid ${theme.border}`,
              borderRadius: 4,
              padding: 18,
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: 0 }}>{sec.name}</h2>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: theme.textMuted }}>
                {sec.companies.length} spółek
              </span>
            </div>
            <p style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 1.5, margin: "0 0 12px" }}>
              {sec.description.slice(0, 125)}…
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, borderTop: `1px solid ${theme.border}`, paddingTop: 10 }}>
              <span style={{ color: theme.textMuted }}>
                Kapitalizacja: <strong style={{ color: theme.textBright, fontFamily: "var(--font-mono)" }}>{sec.totalCap > 0 ? fmtCap(sec.totalCap) : "b.d."}</strong>
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: sec.avgChange != null ? changeColor(sec.avgChange, theme) : theme.textMuted }}>
                {sec.avgChange != null ? changeFmt(sec.avgChange) : "b.d."}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
