import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { US_STOCKS } from "../data/us-stocks.js";
import { fetchBulk } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";

export default function UsStocksPage({ theme }) {
  const [quotes, setQuotes] = useState({});
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("Wszystkie");

  useSEO({
    path: "/akcje-usa",
    title: "Akcje USA i światowe (S&P 500, Nasdaq) — notowania (opóźnione) | WIGmarkets.pl",
    description: "Notowania 50 najpopularniejszych akcji z USA i Europy (Nvidia, Apple, Microsoft, Amazon, Tesla, ASML, Novo Nordisk) z opisami po polsku.",
  });

  useEffect(() => {
    let cancelled = false;
    fetchBulk(US_STOCKS.map((s) => s.stooq)).then((d) => {
      if (!cancelled && d) setQuotes(d);
    });
    return () => { cancelled = true; };
  }, []);

  const sectors = useMemo(() => ["Wszystkie", ...new Set(US_STOCKS.map((s) => s.sector))], []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return US_STOCKS.filter((s) => {
      if (sector !== "Wszystkie" && s.sector !== sector) return false;
      if (q && !`${s.ticker} ${s.name} ${s.sector}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [query, sector]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Najpopularniejsze akcje USA i Europy",
    url: `${SITE_URL}/akcje-usa`,
    itemListElement: US_STOCKS.slice(0, 30).map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${s.name} (${s.ticker})`,
      url: `${SITE_URL}/akcje-usa/${s.ticker}`,
    })),
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Akcje USA i EU
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Akcje USA i spółki globalne ({US_STOCKS.length})
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 18px", lineHeight: 1.6 }}>
        Najpopularniejsze spółki z giełd NASDAQ i NYSE wybierane przez inwestorów z Polski.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
        <input
          type="search"
          placeholder="Szukaj spółki (np. NVDA, Apple, Microsoft)…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: "1 1 260px", padding: "9px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13.5 }}
        />
        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          style={{ padding: "9px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
        >
          {sectors.map((sec) => <option key={sec} value={sec}>{sec}</option>)}
        </select>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Spółka</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Giełda</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Sektor</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Kurs (USD)</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Zmiana 24h</th>
              <th style={{ textAlign: "right", padding: "12px 14px" }}>Zmiana 7d</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => {
              const q = quotes[s.stooq];
              return (
                <tr key={s.ticker} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "12px 14px" }}>
                    <Link to={`/akcje-usa/${s.ticker}`} style={{ textDecoration: "none", color: "inherit" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{s.ticker}</div>
                      <div style={{ fontSize: 12, color: theme.textSecondary }}>{s.name}</div>
                    </Link>
                  </td>
                  <td style={{ padding: "12px 10px", fontSize: 12, color: theme.textMuted }}>{s.exchange}</td>
                  <td style={{ padding: "12px 10px", fontSize: 12, color: theme.textSecondary }}>{s.sector}</td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>
                    {q?.close != null ? `${fmt(q.close)} USD` : "b.d."}
                  </td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: q?.change24h != null ? changeColor(q.change24h, theme) : theme.textMuted }}>
                    {q?.change24h != null ? changeFmt(q.change24h) : "b.d."}
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", fontFamily: "var(--font-mono)", color: q?.change7d != null ? changeColor(q.change7d, theme) : theme.textMuted }}>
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
