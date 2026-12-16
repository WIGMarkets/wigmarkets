import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { PERSONAL_FINANCE_DATA } from "../data/personal-finance.js";
import { fmt } from "../lib/formatters.js";

export default function PersonalFinancePage({ theme }) {
  useSEO({
    path: "/finanse-osobiste",
    title: "Finanse osobiste — stopy NBP, WIBOR, lokaty i obligacje | WIGmarkets.pl",
    description: "Aktualne stopy procentowe NBP, stawki WIBOR 3M/6M i POLSTR oraz porównanie bezpiecznych form oszczędzania: lokat, kont oszczędnościowych i obligacji skarbowych.",
  });

  const cardStyle = {
    background: theme.bgCard,
    border: `1px solid ${theme.border}`,
    borderRadius: 4,
    padding: 20,
    marginBottom: 20,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Finanse osobiste
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Finanse osobiste — stopy NBP, WIBOR i oszczędzanie
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6 }}>
        Kluczowe wskaźniki stóp procentowych w Polsce (aktualizacja: {PERSONAL_FINANCE_DATA.lastUpdated}) oraz porównanie bezpiecznych produktów oszczędnościowych.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 20 }}>
        <section style={cardStyle}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Stopy procentowe NBP</h2>
          {PERSONAL_FINANCE_DATA.nbpRates.map((r) => (
            <div key={r.name} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright }}>{r.name}</div>
                <div style={{ fontSize: 11.5, color: theme.textMuted }}>{r.note}</div>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright }}>
                {fmt(r.value, 2)}%
              </div>
            </div>
          ))}
        </section>

        <section style={cardStyle}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Stawki rynku międzybankowego (WIBOR / POLSTR)</h2>
          {PERSONAL_FINANCE_DATA.moneyMarketRates.map((r) => (
            <div key={r.name} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright }}>{r.name}</div>
                <div style={{ fontSize: 11.5, color: theme.textMuted }}>{r.note}</div>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright }}>
                {fmt(r.value, 2)}%
              </div>
            </div>
          ))}
        </section>
      </div>

      <section style={cardStyle}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Porównanie wybranych form lokowania kapitału (dane orientacyjne)
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                <th style={{ textAlign: "left", padding: "10px 8px" }}>Produkt</th>
                <th style={{ textAlign: "left", padding: "10px 8px" }}>Oprocentowanie</th>
                <th style={{ textAlign: "left", padding: "10px 8px" }}>Podatek</th>
                <th style={{ textAlign: "left", padding: "10px 8px" }}>Charakterystyka ryzyka</th>
              </tr>
            </thead>
            <tbody>
              {PERSONAL_FINANCE_DATA.savingsComparison.map((row) => (
                <tr key={row.product} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "10px 8px", fontWeight: 600 }}>
                    <Link to={row.link} style={{ color: theme.accent, textDecoration: "none" }}>{row.product}</Link>
                  </td>
                  <td style={{ padding: "10px 8px", color: theme.textBright }}>{row.rateRange}</td>
                  <td style={{ padding: "10px 8px", color: theme.textSecondary }}>{row.tax}</td>
                  <td style={{ padding: "10px 8px", color: theme.textSecondary }}>{row.risk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <aside style={{ padding: "12px 16px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, fontSize: 12, color: theme.textSecondary, lineHeight: 1.6 }}>
        <strong style={{ color: theme.textBright }}>Źródła i zastrzeżenie:</strong> Podane wartości mają charakter wyłącznie orientacyjny i edukacyjny (stan na {PERSONAL_FINANCE_DATA.lastUpdated}). Oficjalne stopy procentowe publikuje Narodowy Bank Polski (<a href="https://nbp.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>nbp.pl</a>), a wskaźniki referencyjne WIBOR i POLSTR — GPW Benchmark S.A. (<a href="https://gpwbenchmark.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>gpwbenchmark.pl</a>). Nazwy WIBOR i POLSTR są zastrzeżonymi znakami towarowymi GPW Benchmark S.A. Treść nie stanowi rekomendacji ani oferty w rozumieniu art. 66 KC.
      </aside>
    </div>
  );
}
