import { useParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getEditorialNewsBySlug, EDITORIAL_NEWS } from "../data/editorial-news.js";
import { getAuthorBySlug, buildAuthorJsonLd, buildPublisherJsonLd } from "../config/editorial.js";
import NotFoundPage from "./NotFoundPage.jsx";

export default function NewsArticlePage({ theme }) {
  const { slug } = useParams();
  const article = getEditorialNewsBySlug(slug);

  const author = article ? getAuthorBySlug(article.authorSlug) : null;
  const ogImage = article
    ? `${SITE_URL}/api/og?type=article&title=${encodeURIComponent(article.title)}&category=${encodeURIComponent(article.category)}`
    : undefined;

  useSEO(article ? {
    path: `/wiadomosci/${article.slug}`,
    title: `${article.title} | WIGmarkets.pl`,
    description: article.summary,
    image: ogImage,
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.publishedAt,
  } : null);

  if (!article) return <NotFoundPage theme={theme} />;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: article.title,
      description: article.summary,
      image: ogImage,
      datePublished: article.publishedAt,
      dateModified: article.publishedAt,
      inLanguage: "pl-PL",
      author: buildAuthorJsonLd(author),
      publisher: buildPublisherJsonLd(),
      mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/wiadomosci/${article.slug}` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Wiadomości", item: `${SITE_URL}/wiadomosci` },
        { "@type": "ListItem", position: 3, name: article.title, item: `${SITE_URL}/wiadomosci/${article.slug}` },
      ],
    },
  ];

  const related = EDITORIAL_NEWS.filter((n) => n.slug !== article.slug).slice(0, 4);

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/wiadomosci" style={{ color: theme.textSecondary, textDecoration: "none" }}>Wiadomości</Link>
        {" / "}
        {article.category}
      </div>

      <article style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 26, marginBottom: 24 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.accent, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
          {article.category}
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 12px", lineHeight: 1.25 }}>
          {article.title}
        </h1>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: theme.textMuted, paddingBottom: 14, marginBottom: 18, borderBottom: `1px solid ${theme.border}` }}>
          <Link to={`/autor/${author.slug}`} style={{ color: theme.textBright, textDecoration: "none", fontWeight: 600 }}>
            {author.name}
          </Link>
          <span>{new Date(article.publishedAt).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}</span>
        </div>

        <p style={{ fontSize: 15.5, fontWeight: 500, color: theme.textBright, lineHeight: 1.65, margin: "0 0 18px" }}>
          {article.summary}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {article.paragraphs.map((p) => (
            <p key={p} style={{ fontSize: 14.5, color: theme.textSecondary, lineHeight: 1.7, margin: 0 }}>{p}</p>
          ))}
        </div>

        {article.tickers?.length > 0 && (
          <div style={{ marginTop: 22, paddingTop: 16, borderTop: `1px solid ${theme.border}`, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: theme.textMuted }}>Powiązane instrumenty:</span>
            {article.tickers.map((t) => (
              <Link
                key={t}
                to={t.startsWith("ETFB") ? `/etf/${t.toLowerCase()}` : `/spolka/${t}`}
                style={{
                  fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700,
                  padding: "4px 10px", borderRadius: 4, background: theme.bgCardAlt,
                  border: `1px solid ${theme.border}`, color: theme.textBright, textDecoration: "none",
                }}
              >
                {t}
              </Link>
            ))}
          </div>
        )}
      </article>

      <section>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Kolejne depesze redakcyjne</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
          {related.map((r) => (
            <Link
              key={r.slug}
              to={`/wiadomosci/${r.slug}`}
              style={{
                padding: 14, background: theme.bgCard, border: `1px solid ${theme.border}`,
                borderRadius: 4, textDecoration: "none", color: theme.textBright, fontSize: 13.5, fontWeight: 600, lineHeight: 1.4,
              }}
            >
              {r.title}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
