import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { PUBLISHER, AUTHORS, buildPublisherJsonLd } from "../config/editorial.js";
import { GPW_COMPANIES } from "../data/gpw-companies.js";
import Icon from "../components/edukacja/Icon.jsx";

export default function AboutPage({ theme }) {
  useSEO({
    path: "/o-nas",
    title: "O WIGmarkets.pl — misja, standardy i źródła | WIGmarkets.pl",
    description: `Poznaj WIGmarkets.pl: niezależny polski portal giełdowy z notowaniami ${GPW_COMPANIES.length} spółek GPW, kursami NBP, ETF-ami, analizami i kalkulatorami.`,
  });

  const cardStyle = {
    background: theme.bgCard,
    border: `1px solid ${theme.border}`,
    borderRadius: 4,
    padding: 24,
    marginBottom: 20,
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "O WIGmarkets.pl",
    url: `${SITE_URL}/o-nas`,
    mainEntity: {
      ...buildPublisherJsonLd(),
      email: PUBLISHER.email,
      foundingDate: String(PUBLISHER.foundedYear),
      description: PUBLISHER.mission,
      address: {
        "@type": "PostalAddress",
        addressLocality: PUBLISHER.city,
        addressCountry: "PL",
      },
    },
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / O nas
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
        O portalu WIGmarkets.pl
      </h1>
      <p style={{ fontSize: 15, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 24px" }}>
        {PUBLISHER.mission}
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Spółki GPW", value: String(GPW_COMPANIES.length) },
          { label: "Waluty i surowce", value: "61+" },
          { label: "ETF-y i akcje USA", value: "75+" },
          { label: "Kalkulatory i poradniki", value: "58+" },
        ].map((stat) => (
          <div key={stat.label} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: "16px 18px" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 24, fontWeight: 700, color: theme.textBright, fontVariantNumeric: "tabular-nums" }}>
              {stat.value}
            </div>
            <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={cardStyle}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
            Standardy merytoryczne i weryfikacja danych
          </h2>
          <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 14px" }}>
            {PUBLISHER.editorialPolicy}
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/metodologia" style={{ fontSize: 13, fontWeight: 600, color: theme.accent, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon name="clipboard-list" size={15} /> Metodologia wyliczeń i źródła
            </Link>
            <Link to="/redakcja" style={{ fontSize: 13, fontWeight: 600, color: theme.accent, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon name="user" size={15} /> Poznaj zespół merytoryczny
            </Link>
          </div>
        </div>

        <div style={cardStyle}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>
            Zespół merytoryczny ({AUTHORS.length})
          </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
          {AUTHORS.map((a) => (
            <Link
              key={a.slug}
              to={`/autor/${a.slug}`}
              style={{
                display: "block",
                padding: 16,
                background: theme.bgCardAlt,
                border: `1px solid ${theme.border}`,
                borderRadius: 4,
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: theme.textBright, marginBottom: 4 }}>{a.name}</div>
              <div style={{ fontSize: 12, color: theme.accent, fontWeight: 600, marginBottom: 8 }}>{a.role}</div>
              <div style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 1.5 }}>{a.bio}</div>
            </Link>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12, color: theme.textMuted, lineHeight: 1.6 }}>
        Zastrzeżenie: WIGmarkets.pl jest niezależnym portalem informacyjno-edukacyjnym niepowiązanym z GPW S.A., GPW Benchmark S.A., KNF ani CNN. Publikowane notowania są opóźnione o min. 15 minut i wraz z opracowaniami nie stanowią rekomendacji inwestycyjnych w rozumieniu rozporządzenia MAR ani doradztwa inwestycyjnego KNF. Dane administratora dostępne są na stronie <Link to="/kontakt" style={{ color: theme.accent }}>Kontakt</Link>.
      </div>
    </div>
  );
}
