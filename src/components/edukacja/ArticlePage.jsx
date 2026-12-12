import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import { getArticleBySlug, getArticlesBySlug, loadFullArticle } from "../../content/edukacja/articles.js";
import Breadcrumbs from "./Breadcrumbs.jsx";
import TOC, { buildTOC } from "./TOC.jsx";
import SectionRenderer from "./SectionRenderer.jsx";
import FAQSection from "./FAQSection.jsx";
import CTABox from "./CTABox.jsx";
import SocialShare from "./SocialShare.jsx";
import RelatedArticles from "./RelatedArticles.jsx";
import ArticleIllustration from "./ArticleIllustration.jsx";
import Icon from "./Icon.jsx";

const CATEGORY_LABELS = { podstawy: "Podstawy", analiza: "Analiza", strategia: "Strategia" };
const CATEGORY_COLORS = { podstawy: "#3b82f6", analiza: "#22c55e", strategia: "#f0883e" };

function injectSchema(article) {
  ["article-schema", "faq-schema", "breadcrumb-schema"].forEach(id => document.getElementById(id)?.remove());
  const baseUrl = window.location.origin;
  const articleUrl = `${baseUrl}/edukacja/${article.slug}`;

  const addScript = (id, data) => {
    const s = document.createElement("script");
    s.id = id;
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  };

  addScript("article-schema", {
    "@context": "https://schema.org", "@type": "Article",
    headline: article.title, description: article.metaDescription,
    image: article.featuredImage ? `${baseUrl}${article.featuredImage}` : undefined,
    url: articleUrl, datePublished: article.publishDate, dateModified: article.updatedDate,
    author: { "@type": "Organization", name: article.author },
    publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: baseUrl },
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
  });

  if (article.faq?.length > 0) {
    addScript("faq-schema", {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: article.faq.map(f => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
    });
  }

  addScript("breadcrumb-schema", {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Strona główna", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Edukacja", item: `${baseUrl}/edukacja` },
      { "@type": "ListItem", position: 3, name: CATEGORY_LABELS[article.category] || article.category, item: `${baseUrl}/edukacja/${article.category}` },
      { "@type": "ListItem", position: 4, name: article.title, item: articleUrl },
    ],
  });
}

function updateOGTags(article) {
  const baseUrl = window.location.origin;
  const url = `${baseUrl}/edukacja/${article.slug}`;
  const setMeta = (prop, content, attr = "property") => {
    let el = document.querySelector(`meta[${attr}="${prop}"]`);
    if (!el) { el = document.createElement("meta"); el.setAttribute(attr, prop); document.head.appendChild(el); }
    el.setAttribute("content", content);
  };
  setMeta("og:title", article.metaTitle);
  setMeta("og:description", article.metaDescription);
  setMeta("og:url", url);
  setMeta("og:type", "article");
  if (article.featuredImage) setMeta("og:image", `${baseUrl}${article.featuredImage}`);
  setMeta("twitter:card", "summary_large_image", "name");
  setMeta("twitter:title", article.metaTitle, "name");
  setMeta("twitter:description", article.metaDescription, "name");
  let canonical = document.querySelector("link[rel='canonical']");
  if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
  canonical.href = url;
}

export default function ArticlePage({ theme }) {
  const navigate = useNavigate();
  const { slug } = useParams();
  const isMobile = useIsMobile();
  const onNavigateArticle = useCallback((s) => navigate(`/edukacja/${s}`), [navigate]);

  // Metadata is available synchronously from the lightweight index
  const meta = getArticleBySlug(slug);

  // Full article content (sections, faq) is loaded async
  const [fullArticle, setFullArticle] = useState(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setFullArticle(null);
    loadFullArticle(slug).then(data => {
      if (!cancelled) setFullArticle(data);
    });
    return () => { cancelled = true; };
  }, [slug]);

  // SEO: set meta tags from lightweight metadata (instant, no waiting for full article)
  useEffect(() => {
    if (!meta) return;
    document.title = meta.metaTitle;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", meta.metaDescription);
    updateOGTags(meta);
    window.scrollTo(0, 0);
  }, [meta]);

  // Schema injection — needs full article for FAQ schema
  useEffect(() => {
    if (!fullArticle) return;
    injectSchema(fullArticle);
    return () => { ["article-schema", "faq-schema", "breadcrumb-schema"].forEach(id => document.getElementById(id)?.remove()); };
  }, [fullArticle]);

  if (!meta) {
    return (
      <div style={{ minHeight: "50vh", color: theme.text, fontFamily: "var(--font-ui)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, padding: 16 }}>
        <div style={{ color: theme.textSecondary }}><Icon name="search" size={48} /></div>
        <div style={{ fontSize: 20, fontWeight: 700, color: theme.textBright }}>Artykuł nie znaleziony</div>
        <div style={{ fontSize: 14, color: theme.textSecondary }}>Artykuł o podanym adresie nie istnieje.</div>
        <button onClick={() => navigate("/edukacja")} style={{ padding: "12px 24px", background: theme.accent, color: "#000", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", minHeight: 48 }}>Wróć do edukacji</button>
      </div>
    );
  }

  const catColor = CATEGORY_COLORS[meta.category] || "#3b82f6";
  const catLabel = CATEGORY_LABELS[meta.category] || meta.category;
  const tocItems = buildTOC(fullArticle?.sections || []);
  const relatedArticles = getArticlesBySlug(meta.relatedSlugs || []);

  const handleNavigate = useCallback((path) => {
    if (!path) return;
    if (path === "/screener") {
      navigate("/", { state: { tab: "screener" } });
    } else {
      navigate(path);
    }
  }, [navigate]);

  return (
    <div style={{ color: theme.text, fontFamily: "var(--font-ui)", overflowX: "hidden" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "16px" : "24px", boxSizing: "border-box", width: "100%" }}>

        <Breadcrumbs
          theme={theme}
          items={[
            { label: "Strona główna", href: "/", onClick: () => navigate("/") },
            { label: "Edukacja", href: "/edukacja", onClick: () => navigate("/edukacja") },
            { label: catLabel, href: `/edukacja/${meta.category}`, onClick: () => navigate(`/edukacja/${meta.category}`) },
            { label: meta.title.length > 40 ? meta.title.slice(0, 37) + "…" : meta.title },
          ]}
        />

        {/* Main layout: article + TOC sidebar */}
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 260px", gap: isMobile ? 0 : 32, alignItems: "start" }}>

          <article style={{ minWidth: 0, overflowX: "hidden" }}>
            {/* Article illustration */}
            <div style={{ marginBottom: 20, borderRadius: 12, overflow: "hidden", border: `1px solid ${theme.border}` }}>
              <ArticleIllustration slug={slug} style={{ width: "100%", height: "auto", display: "block" }} />
            </div>

            {/* Category badge */}
            <div style={{ marginBottom: 12 }}>
              <span style={{
                background: `${catColor}20`, color: catColor,
                fontSize: 12, fontWeight: 700, padding: "4px 12px",
                borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.5px",
              }}>{catLabel}</span>
            </div>

            {/* Title H1 */}
            <h1 style={{ fontSize: isMobile ? 24 : 36, fontWeight: 900, color: theme.textBright, margin: "0 0 16px", lineHeight: 1.25 }}>
              {meta.title}
            </h1>

            {/* Meta info */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: isMobile ? 8 : 16, marginBottom: 24, paddingBottom: 16, borderBottom: `1px solid ${theme.border}`, fontSize: 13, color: theme.textSecondary }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Icon name="user" size={14} /> {meta.author}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Icon name="calendar" size={14} /> {meta.publishDate}</span>
              {meta.updatedDate && meta.updatedDate !== meta.publishDate && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Icon name="refresh-cw" size={14} /> {meta.updatedDate}</span>}
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Icon name="clock" size={14} /> {meta.readingTime} min</span>
            </div>

            {/* Content loading or article body */}
            {!fullArticle ? (
              <div style={{ display: "flex", justifyContent: "center", padding: "48px 0", opacity: 0.5 }}>
                <div style={{
                  width: 28, height: 28, border: "3px solid rgba(255,255,255,0.1)",
                  borderTopColor: "#3b82f6", borderRadius: "50%",
                  animation: "spin 0.7s linear infinite",
                }} />
              </div>
            ) : (
              <>
                {/* Mobile TOC — collapsed by default */}
                {isMobile && <TOC items={tocItems} theme={theme} isMobile={true} />}

                {/* Article body */}
                <SectionRenderer sections={fullArticle.sections} theme={theme} onNavigate={handleNavigate} isMobile={isMobile} />

                {/* CTA box */}
                <CTABox ctaType={fullArticle.ctaType} ctaText={fullArticle.ctaText} ctaLink={fullArticle.ctaLink} theme={theme} onNavigate={handleNavigate} isMobile={isMobile} />

                {/* FAQ */}
                <FAQSection items={fullArticle.faq} theme={theme} isMobile={isMobile} />
              </>
            )}

            {/* Social share */}
            <SocialShare title={meta.title} theme={theme} />

            {/* Related articles */}
            <RelatedArticles articles={relatedArticles} theme={theme} onNavigate={onNavigateArticle} isMobile={isMobile} />
          </article>

          {/* Desktop TOC sidebar */}
          {!isMobile && (
            <aside>
              <TOC items={tocItems} theme={theme} isMobile={false} />
            </aside>
          )}

        </div>
      </div>
    </div>
  );
}
