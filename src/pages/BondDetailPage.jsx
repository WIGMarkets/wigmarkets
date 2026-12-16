import { useParams, Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { getBondBySeries, TREASURY_BONDS, BONDS_EMISSION_MONTH } from "../data/bonds.js";
import { fmt } from "../lib/formatters.js";
import NotFoundPage from "./NotFoundPage.jsx";

export default function BondDetailPage({ theme }) {
  const { series } = useParams();
  const bond = getBondBySeries(series);

  useSEO(bond ? {
    path: `/obligacje/${bond.series}`,
    title: `${bond.code} — ${bond.name} | oprocentowanie, zasady, kalkulator | WIGmarkets.pl`,
    description: `${bond.name}: oprocentowanie w 1. roku ${fmt(bond.firstYearRate, 2)}%, ${bond.rateType}, opłata za przedterminowy wykup ${fmt(bond.earlyRedemptionFee, 2)} zł.`,
  } : null);

  if (!bond) return <NotFoundPage theme={theme} />;

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/obligacje" style={{ color: theme.textSecondary, textDecoration: "none" }}>Obligacje skarbowe</Link>
        {" / "}
        {bond.code}
      </div>

      <h1 style={{ fontSize: 27, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
        {bond.name}
      </h1>
      <p style={{ fontSize: 14.5, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 22px" }}>
        {bond.description}
      </p>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20, marginBottom: 20 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Parametry serii {bond.code} (emisja: {BONDS_EMISSION_MONTH})</h2>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <tbody>
            {[
              ["Okres oszczędzania", `${bond.durationYears} lat`],
              ["Oprocentowanie w 1. okresie", `${fmt(bond.firstYearRate, 2)}%`],
              ["Konstrukcja oprocentowania", bond.rateType],
              ["Marża ponad inflację / stopę", bond.marginPct > 0 ? `+${fmt(bond.marginPct, 2)} p.p.` : "Brak"],
              ["Kapitalizacja odsetek", bond.capitalization],
              ["Opłata za przedterminowy wykup", `${fmt(bond.earlyRedemptionFee, 2)} zł od 1 obligacji (100 zł)`],
              ["Cena emisyjna 1 obligacji", `${bond.minInvestment} zł`],
            ].map(([k, v]) => (
              <tr key={k} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "10px 8px", color: theme.textSecondary }}>{k}</td>
                <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 600, color: theme.textBright }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12, fontSize: 11.5, color: theme.textMuted, lineHeight: 1.55 }}>
          Dane orientacyjne dla emisji: {BONDS_EMISSION_MONTH}. Przed zakupem zweryfikuj obowiązujący list emisyjny Ministerstwa Finansów na{" "}
          <a href="https://www.obligacjeskarbowe.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>obligacjeskarbowe.pl</a>{" "}
          (dystrybucja: PKO BP i Bank Pekao S.A.).
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
        <Link
          to={`/kalkulatory/obligacje-skarbowe?series=${bond.series}`}
          style={{
            padding: "10px 18px", background: theme.accentSolid, color: theme.accentText,
            borderRadius: 4, fontSize: 13.5, fontWeight: 600, textDecoration: "none",
          }}
        >
          Symuluj zysk z {bond.code} w kalkulatorze →
        </Link>
        <Link
          to="/kalkulator-ike-ikze-oki"
          style={{
            padding: "10px 18px", background: theme.bgCard, border: `1px solid ${theme.border}`,
            color: theme.textBright, borderRadius: 4, fontSize: 13.5, fontWeight: 600, textDecoration: "none",
          }}
        >
          Porównaj z IKE / IKZE / OKI
        </Link>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {TREASURY_BONDS.filter((b) => b.series !== bond.series).map((b) => (
          <Link
            key={b.series}
            to={`/obligacje/${b.series}`}
            style={{
              padding: "6px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, fontSize: 12.5, color: theme.textBright, textDecoration: "none", fontFamily: "var(--font-mono)",
            }}
          >
            {b.code}
          </Link>
        ))}
      </div>
    </div>
  );
}
