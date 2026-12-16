import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { CALCULATORS_CATALOG } from "../config/calculators.js";
import Icon from "../components/edukacja/Icon.jsx";

export default function CalculatorsHubPage({ theme }) {
  useSEO({
    path: "/kalkulatory",
    title: "Kalkulatory finansowe i giełdowe — IKE, obligacje, kredyt, PIT-38 | WIGmarkets.pl",
    description: "Darmowe kalkulatory inwestora i finansów osobistych: IKE/IKZE/OKI 2027, obligacje skarbowe, procent składany, podatek Belki PIT-38, kredyt hipoteczny, dywidendy i inflacja.",
  });

  const categories = [...new Set(CALCULATORS_CATALOG.map((c) => c.category))];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Kalkulatory finansowe WIGmarkets.pl",
    url: `${SITE_URL}/kalkulatory`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: CALCULATORS_CATALOG.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.title,
        url: `${SITE_URL}${c.path}`,
      })),
    },
  };

  return (
    <div style={{ maxWidth: 1150, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Kalkulatory
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Kalkulatory finansowe i inwestycyjne ({CALCULATORS_CATALOG.length})
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 26px", lineHeight: 1.6, maxWidth: 760 }}>
        Zestaw bezpłatnych narzędzi do obliczeń podatkowych, obligacji skarbowych, kredytów hipotecznych, dywidend i procentu składanego.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {categories.map((cat) => (
          <section key={cat}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>{cat}</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
              {CALCULATORS_CATALOG.filter((c) => c.category === cat).map((c) => (
                <Link
                  key={c.slug}
                  to={c.path}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 4,
                    padding: 18,
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <Icon name="calculator" size={17} style={{ color: theme.accent }} />
                      <span style={{ fontSize: 15, fontWeight: 700, color: theme.textBright }}>{c.title}</span>
                    </div>
                    <p style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.55, margin: "0 0 12px" }}>
                      {c.shortDesc}
                    </p>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: theme.accent, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    Otwórz kalkulator <Icon name="arrow-right" size={14} />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <aside
        role="note"
        style={{
          marginTop: 26,
          padding: "12px 16px",
          background: theme.bgCardAlt,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          fontSize: 12,
          color: theme.textSecondary,
          lineHeight: 1.6,
        }}
      >
        <strong style={{ color: theme.textBright }}>Stan parametrów (16.12.2026) i źródła:</strong> Stawki podatkowe, limity IKE/IKZE/OKI, oprocentowanie obligacji skarbowych oraz wskaźniki makro używane w kalkulatorach odzwierciedlają stan na grudzień 2026 r. Przed podjęciem decyzji zweryfikuj bieżące dane w oficjalnych źródłach:{" "}
        <a href="https://www.podatki.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>podatki.gov.pl</a>,{" "}
        <a href="https://www.obligacjeskarbowe.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>obligacjeskarbowe.pl</a>,{" "}
        <a href="https://nbp.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>nbp.pl</a>,{" "}
        <a href="https://stat.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>stat.gov.pl</a> oraz{" "}
        <a href="https://www.gov.pl/web/rodzina" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>gov.pl/web/rodzina</a>.
      </aside>
    </div>
  );
}
