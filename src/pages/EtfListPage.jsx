import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { ETFS } from "../data/etfs.js";
import { fetchBulk } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";

const CATEGORIES = ["Wszystkie", "Akcje globalne", "Akcje USA", "GPW Beta ETF", "Rynki wschodzące", "Obligacje", "Surowce", "Dywidendowe"];

export default function EtfListPage({ theme }) {
  const [category, setCategory] = useState("Wszystkie");
  const [distFilter, setDistFilter] = useState("all");
  const [quotes, setQuotes] = useState({});

  useSEO({
    path: "/etf",
    title: "Fundusze ETF dla Polaków — VWCE, CSPX, SXR8, Beta ETF GPW | WIGmarkets.pl",
    description: "Baza najpopularniejszych funduszy ETF UCITS i Beta ETF na GPW: porównanie opłat TER, polityki dywidend (Acc/Dist), kodów ISIN i notowań.",
  });

  useEffect(() => {
    let cancelled = false;
    fetchBulk(ETFS.map((e) => e.stooq)).then((d) => {
      if (!cancelled && d) setQuotes(d);
    });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    return ETFS.filter((e) => {
      if (category !== "Wszystkie" && e.category !== category) return false;
      if (distFilter !== "all" && e.distribution !== distFilter) return false;
      return true;
    }).sort((a, b) => a.ter - b.ter);
  }, [category, distFilter]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Baza funduszy ETF dla inwestorów z Polski",
    url: `${SITE_URL}/etf`,
    itemListElement: ETFS.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${e.ticker} — ${e.name}`,
      url: `${SITE_URL}/etf/${e.slug}`,
    })),
  };

  return (
    <div style={{ maxWidth: 1240, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Fundusze ETF
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Fundusze ETF — UCITS i GPW Beta ETF ({ETFS.length})
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 18px", lineHeight: 1.6 }}>
        Zestawienie najpopularniejszych funduszy ETF dostępnych u polskich brokerów oraz na Giełdzie Papierów Wartościowych w Warszawie (IKE, IKZE, OKI).
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18, alignItems: "center" }}>
        {CATEGORIES.map((c) => {
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              style={{
                padding: "7px 12px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                border: `1px solid ${active ? theme.accent : theme.border}`,
                background: active ? theme.accentBg : theme.bgCard,
                color: active ? theme.textBright : theme.textSecondary,
              }}
            >
              {c}
            </button>
          );
        })}
        <select
          value={distFilter}
          onChange={(e) => setDistFilter(e.target.value)}
          style={{
            marginLeft: "auto", padding: "7px 10px", borderRadius: 4,
            border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 12.5,
          }}
        >
          <option value="all">Dywidendy: Wszystkie</option>
          <option value="Acc">Tylko Akumulujące (Acc)</option>
          <option value="Dist">Tylko Dystrybucyjne (Dist)</option>
        </select>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Ticker / Nazwa</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Kategoria</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>ISIN</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>TER</th>
              <th style={{ textAlign: "center", padding: "12px 10px" }}>Typ</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Kurs</th>
              <th style={{ textAlign: "right", padding: "12px 14px" }}>Zmiana 24h</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => {
              const q = quotes[e.stooq];
              return (
                <tr key={e.slug} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "12px 14px" }}>
                    <Link to={`/etf/${e.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{e.ticker}</div>
                      <div style={{ fontSize: 12, color: theme.textSecondary }}>{e.name}</div>
                    </Link>
                  </td>
                  <td style={{ padding: "12px 10px", fontSize: 12, color: theme.textSecondary }}>{e.category}</td>
                  <td style={{ padding: "12px 10px", fontFamily: "var(--font-mono)", fontSize: 12, color: theme.textMuted }}>{e.isin}</td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>
                    {fmt(e.ter, 2)}%
                  </td>
                  <td style={{ padding: "12px 10px", textAlign: "center", fontSize: 12, fontFamily: "var(--font-mono)" }}>{e.distribution}</td>
                  <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>
                    {q?.close != null ? `${fmt(q.close)} ${e.currency}` : "b.d."}
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: q?.change24h != null ? changeColor(q.change24h, theme) : theme.textMuted }}>
                    {q?.change24h != null ? changeFmt(q.change24h) : "b.d."}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <aside
        role="note"
        style={{
          marginTop: 20,
          padding: "12px 16px",
          background: theme.bgCardAlt,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          fontSize: 12,
          color: theme.textSecondary,
          lineHeight: 1.6,
        }}
      >
        <strong style={{ color: theme.textBright }}>Stan parametrów (16.12.2026) i źródła:</strong> Opłaty TER, kody ISIN oraz polityka dywidend mają charakter orientacyjny (stan na grudzień 2026 r.), a prezentowane notowania mogą być opóźnione o min. 15 minut. Przed zawarciem transakcji zweryfikuj aktualny dokument KID (Key Information Document) emitenta oraz oficjalne dane na{" "}
        <a href="https://www.gpw.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GPW.pl</a>{" "}
        i w rejestrze <a href="https://www.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>KNF</a>. Treść nie stanowi rekomendacji inwestycyjnej.
      </aside>
    </div>
  );
}
