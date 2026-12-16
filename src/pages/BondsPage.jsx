import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { TREASURY_BONDS, BONDS_EMISSION_MONTH } from "../data/bonds.js";
import { fmt } from "../lib/formatters.js";

export default function BondsPage({ theme }) {
  useSEO({
    path: "/obligacje",
    title: "Obligacje Skarbowe 2026/2027 — EDO, COI, TOS, ROR oprocentowanie | WIGmarkets.pl",
    description: "Pełne zestawienie detalicznych obligacji Skarbu Państwa (EDO, COI, TOS, DOR, ROR, OTS, ROS, ROD): aktualne oprocentowanie, marże ponad inflację i koszty wykupu.",
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Detaliczne Obligacje Skarbowe",
    url: `${SITE_URL}/obligacje`,
    itemListElement: TREASURY_BONDS.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.name,
      url: `${SITE_URL}/obligacje/${b.series}`,
    })),
  };

  return (
    <div style={{ maxWidth: 1150, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Obligacje skarbowe
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
            Detaliczne Obligacje Skarbowe (EDO, COI, TOS, ROR)
          </h1>
          <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0, maxWidth: 740, lineHeight: 1.6 }}>
            Porównanie wszystkich 8 serii obligacji Skarbu Państwa (emisja: {BONDS_EMISSION_MONTH}) pod kątem oprocentowania w 1. okresie, marży, kapitalizacji oraz opłaty za przedterminowy wykup.
          </p>
        </div>
        <Link
          to="/kalkulatory/obligacje-skarbowe"
          style={{
            padding: "10px 16px", background: theme.accentSolid, color: theme.accentText,
            borderRadius: 4, fontSize: 13, fontWeight: 600, textDecoration: "none",
          }}
        >
          Otwórz kalkulator obligacji →
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {TREASURY_BONDS.map((b) => (
          <Link
            key={b.series}
            to={`/obligacje/${b.series}`}
            style={{
              display: "block", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, padding: 18, textDecoration: "none", color: "inherit",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 17, fontWeight: 700, color: theme.textBright }}>{b.code}</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 700, color: theme.green }}>
                {fmt(b.firstYearRate, 2)}%
              </span>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright, marginBottom: 6 }}>{b.name}</div>
            <div style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 1.5, marginBottom: 10 }}>{b.rateType}</div>
            <div style={{ fontSize: 12, color: theme.textMuted, borderTop: `1px solid ${theme.border}`, paddingTop: 8 }}>
              Marża: {b.marginPct > 0 ? `+${fmt(b.marginPct, 2)}%` : "brak"} · Wykup: {fmt(b.earlyRedemptionFee, 2)} zł/szt.
            </div>
          </Link>
        ))}
      </div>

      <aside style={{ marginTop: 22, padding: "12px 16px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, fontSize: 12, color: theme.textSecondary, lineHeight: 1.6 }}>
        <strong style={{ color: theme.textBright }}>Źródło i zastrzeżenie:</strong> Parametry orientacyjne na podstawie listów emisyjnych Ministerstwa Finansów (emisja: {BONDS_EMISSION_MONTH}). Warunki kolejnych emisji mogą ulegać zmianie co miesiąc — aktualne oferty i oficjalne listy emisyjne sprawdzaj na{" "}
        <a href="https://www.obligacjeskarbowe.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>obligacjeskarbowe.pl</a>{" "}
        oraz u dystrybutorów (PKO BP i Bank Pekao S.A.). Treść ma charakter wyłącznie informacyjny.
      </aside>
    </div>
  );
}
