import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../../lib/seo.js";
import { CALCULATORS_CATALOG, getCalculatorBySlug } from "../../config/calculators.js";

export default function CalculatorShell({ slug, theme, children }) {
  const meta = getCalculatorBySlug(slug);
  const path = meta?.path || `/kalkulatory/${slug}`;
  const title = meta?.seoTitle || `${meta?.title || "Kalkulator"} | WIGmarkets.pl`;
  const description = meta?.seoDescription || meta?.shortDesc || "";

  useSEO({ path, title, description });

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: meta?.title || "Kalkulator finansowy",
      description,
      url: `${SITE_URL}${path}`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Kalkulatory", item: `${SITE_URL}/kalkulatory` },
        { "@type": "ListItem", position: 3, name: meta?.title || slug, item: `${SITE_URL}${path}` },
      ],
    },
    ...(meta?.faq?.length
      ? [{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: meta.faq.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }]
      : []),
  ];

  const others = CALCULATORS_CATALOG.filter((c) => c.slug !== slug);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/kalkulatory" style={{ color: theme.textSecondary, textDecoration: "none" }}>Kalkulatory</Link>
        {" / "}
        {meta?.title}
      </div>

      <h1 style={{ fontSize: 27, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        {meta?.title}
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6, maxWidth: 780 }}>
        {meta?.shortDesc}
      </p>

      {children}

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
        <div style={{ marginBottom: 6 }}>
          <strong style={{ color: theme.textBright }}>Stan parametrów:</strong>{" "}
          {meta?.dataAsOf || "grudzień 2026 (stan na 16.12.2026)"}
          {meta?.sources?.length > 0 && (
            <>
              {" · "}
              <strong style={{ color: theme.textBright }}>Oficjalne źródła:</strong>{" "}
              {meta.sources.map((src, idx) => (
                <span key={src.url}>
                  {idx > 0 ? ", " : ""}
                  <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>
                    {src.label}
                  </a>
                </span>
              ))}
            </>
          )}
        </div>
        <strong style={{ color: theme.textBright }}>Zastrzeżenie:</strong> Wyniki kalkulatora mają charakter wyłącznie orientacyjny i edukacyjny. Nie stanowią porady inwestycyjnej, doradztwa podatkowego ani prawnego, ani oferty zawarcia umowy w rozumieniu art. 66 Kodeksu cywilnego. Przed podjęciem decyzji finansowych lub złożeniem deklaracji podatkowej zweryfikuj aktualne przepisy, tabele opłat i prowizji oraz dane w oficjalnych źródłach.
      </aside>

      {meta?.faq?.length > 0 && (
        <section style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20, marginTop: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Najczęstsze pytania (FAQ)</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {meta.faq.map((f) => (
              <div key={f.question} style={{ borderBottom: `1px solid ${theme.border}`, paddingBottom: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: theme.textBright, marginBottom: 4 }}>{f.question}</div>
                <div style={{ fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.55 }}>{f.answer}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Pozostałe kalkulatory WIGmarkets.pl</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10 }}>
          {others.map((c) => (
            <Link
              key={c.slug}
              to={c.path}
              style={{
                padding: 12, background: theme.bgCard, border: `1px solid ${theme.border}`,
                borderRadius: 4, textDecoration: "none", color: "inherit",
              }}
            >
              <div style={{ fontSize: 11, color: theme.accent, fontWeight: 600, marginBottom: 4 }}>{c.category}</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: theme.textBright }}>{c.title}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
