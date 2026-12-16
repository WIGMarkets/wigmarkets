import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { EARNINGS_CALENDAR } from "../data/calendars.js";

export default function EarningsCalendarPage({ theme }) {
  const [market, setMarket] = useState("Wszystkie");
  const [query, setQuery] = useState("");

  useSEO({
    path: "/kalendarz-wynikow",
    title: "Kalendarz wyników finansowych GPW i USA — terminy raportów | WIGmarkets.pl",
    description: "Harmonogram publikacji raportów kwartalnych i rocznych spółek GPW (PKN, PKO, KGHM, Dino, CD Projekt) oraz Big Tech USA (Nvidia, Apple, Microsoft).",
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EARNINGS_CALENDAR.filter((e) => {
      if (market !== "Wszystkie" && e.market !== market) return false;
      if (q && !`${e.ticker} ${e.symbol} ${e.sector}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [market, query]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Kalendarz wyników finansowych GPW i USA",
    url: `${SITE_URL}/kalendarz-wynikow`,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Kalendarz wyników
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Kalendarz wyników finansowych GPW i USA
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 20px", lineHeight: 1.6 }}>
        Orientacyjne zestawienie spodziewanych terminów publikacji sprawozdań okresowych wybranych spółek z GPW oraz rynku amerykańskiego. Oficjalne i wiążące harmonogramy publikacji raportów emitenci ogłaszają w systemie{" "}
        <a href="https://espi.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>ESPI KNF</a>{" "}
        oraz na stronach relacji inwestorskich.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
        {["Wszystkie", "GPW", "USA"].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMarket(m)}
            style={{
              padding: "7px 14px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${market === m ? theme.accent : theme.border}`,
              background: market === m ? theme.accentBg : theme.bgCard,
              color: market === m ? theme.textBright : theme.textSecondary,
            }}
          >
            {m}
          </button>
        ))}
        <input
          type="search"
          placeholder="Szukaj spółki lub sektora…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: "1 1 220px", padding: "8px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
        />
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Data</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Spółka</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Rynek</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Sektor</th>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Raport</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={`${item.date}-${item.symbol}`} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "12px 14px", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{item.date}</td>
                <td style={{ padding: "12px 10px" }}>
                  <Link
                    to={item.market === "GPW" ? `/spolka/${item.symbol}/wyniki-finansowe` : `/akcje-usa/${item.symbol}`}
                    style={{ color: theme.textBright, fontWeight: 700, textDecoration: "none" }}
                  >
                    {item.ticker} <span style={{ fontFamily: "var(--font-mono)", color: theme.accent }}>({item.symbol})</span>
                  </Link>
                </td>
                <td style={{ padding: "12px 10px", fontSize: 12, color: theme.textSecondary }}>{item.market}</td>
                <td style={{ padding: "12px 10px", fontSize: 12.5, color: theme.textSecondary }}>{item.sector}</td>
                <td style={{ padding: "12px 14px", fontWeight: 500, color: theme.textBright }}>{item.report}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <aside role="note" style={{ marginTop: 18, padding: "12px 16px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, fontSize: 12, color: theme.textSecondary, lineHeight: 1.6 }}>
        <strong style={{ color: theme.textBright }}>Stan harmonogramu (16.12.2026) i oficjalne źródła:</strong> Daty mają charakter orientacyjny i mogą zostać zmienione przez emitentów. Wiążące terminy publikacji raportów okresowych sprawdzaj w systemie{" "}
        <a href="https://espi.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>ESPI KNF</a> (GPW) oraz w bazie{" "}
        <a href="https://www.sec.gov/edgar/searchedgar/companysearch" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>SEC EDGAR</a> (spółki USA).
      </aside>
    </div>
  );
}
