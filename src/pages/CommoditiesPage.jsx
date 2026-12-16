import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { COMMODITY_PAGES } from "../data/commodities-meta.js";
import { fetchBulk } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";

export default function CommoditiesPage({ theme }) {
  const [quotes, setQuotes] = useState({});

  useSEO({
    path: "/surowce",
    title: "Surowce — notowania złota, srebra, ropy WTI, gazu i miedzi | WIGmarkets.pl",
    description: "Aktualne ceny surowców na rynkach światowych: złoto, srebro, ropa naftowa WTI, gaz ziemny, miedź, platyna, pallad oraz surowce rolne.",
  });

  useEffect(() => {
    let cancelled = false;
    fetchBulk(COMMODITY_PAGES.map((c) => c.stooq)).then((d) => {
      if (!cancelled && d) setQuotes(d);
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{ maxWidth: 1150, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Surowce
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Notowania surowców (dane opóźnione)
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6 }}>
        Bieżące kursy metali szlachetnych, surowców energetycznych, miedzi oraz surowców rolnych.
      </p>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 16px" }}>Surowiec</th>
              <th style={{ textAlign: "left", padding: "12px 12px" }}>Kategoria</th>
              <th style={{ textAlign: "right", padding: "12px 12px" }}>Kurs</th>
              <th style={{ textAlign: "right", padding: "12px 12px" }}>Zmiana 24h</th>
              <th style={{ textAlign: "right", padding: "12px 16px" }}>Zmiana 7d</th>
            </tr>
          </thead>
          <tbody>
            {COMMODITY_PAGES.map((c) => {
              const q = quotes[c.stooq];
              return (
                <tr key={c.slug} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "12px 16px" }}>
                    <Link to={`/surowce/${c.slug}`} style={{ textDecoration: "none", color: theme.textBright, fontWeight: 600 }}>
                      <span style={{ fontFamily: "var(--font-mono)", marginRight: 8 }}>{c.ticker}</span>
                      <span>{c.name}</span>
                    </Link>
                  </td>
                  <td style={{ padding: "12px 12px", color: theme.textSecondary, fontSize: 12.5 }}>{c.sector}</td>
                  <td style={{ padding: "12px 12px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>
                    {q?.close != null ? `${fmt(q.close)} ${c.unit}` : "b.d."}
                  </td>
                  <td style={{ padding: "12px 12px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: q?.change24h != null ? changeColor(q.change24h, theme) : theme.textMuted }}>
                    {q?.change24h != null ? changeFmt(q.change24h) : "b.d."}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", fontFamily: "var(--font-mono)", color: q?.change7d != null ? changeColor(q.change7d, theme) : theme.textMuted }}>
                    {q?.change7d != null ? changeFmt(q.change7d) : "b.d."}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
