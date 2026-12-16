import { Link, useParams, Navigate } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { AUTHORS, PUBLISHER, findAuthorBySlugStrict, getAuthorForCategory } from "../config/editorial.js";
import articlesMeta from "../content/edukacja/articles-meta.json";
import { ANALYSES } from "../data/analyses.js";
import NotFoundPage from "./NotFoundPage.jsx";

const LEGACY_SLUGS = new Set(["marek-kowalczyk", "anna-zielinska", "tomasz-nowakowski"]);

export default function EditorialPage({ theme }) {
  const { slug } = useParams();
  const isProfile = Boolean(slug);
  const isLegacy = isProfile && LEGACY_SLUGS.has(slug);
  const author = isProfile && !isLegacy ? findAuthorBySlugStrict(slug) : null;
  const isMissing = isProfile && !isLegacy && !author;

  useSEO(
    isMissing || isLegacy
      ? null
      : {
          path: isProfile ? `/autor/${author.slug}` : "/redakcja",
          title: isProfile
            ? `${author.name} | Zespół WIGmarkets.pl`
            : "Zespół merytoryczny i obszary tematyczne | WIGmarkets.pl",
          description: isProfile
            ? author.bio
            : "Poznaj zespół merytoryczny WIGmarkets.pl, standardy weryfikacji źródeł pierwotnych (GPW, ESPI, NBP, GUS) oraz politykę korekt.",
        }
  );

  if (isLegacy) return <Navigate to="/redakcja" replace />;
  if (isMissing) return <NotFoundPage theme={theme} />;

  if (isProfile && author) {
    const authorArticles = articlesMeta.filter((a) => getAuthorForCategory(a.category).slug === author.slug);
    const authorAnalyses = author.slug === AUTHORS[1].slug ? ANALYSES : [];

    const jsonLd = [
      {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url: `${SITE_URL}/autor/${author.slug}`,
        mainEntity: {
          "@type": "Organization",
          name: `${author.name} — WIGmarkets.pl`,
          description: author.bio,
          url: `${SITE_URL}/autor/${author.slug}`,
          parentOrganization: { "@type": "Organization", name: PUBLISHER.name, url: SITE_URL },
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Zespół merytoryczny", item: `${SITE_URL}/redakcja` },
          { "@type": "ListItem", position: 3, name: author.name, item: `${SITE_URL}/autor/${author.slug}` },
        ],
      },
    ];

    return (
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

        <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
          <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
          {" / "}
          <Link to="/redakcja" style={{ color: theme.textSecondary, textDecoration: "none" }}>Zespół merytoryczny</Link>
          {" / "}
          <span>{author.name}</span>
        </nav>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 24, marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 4,
              background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 16, color: theme.textBright,
            }}>
              WM
            </div>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 700, color: theme.textBright, margin: 0 }}>{author.name}</h1>
              <div style={{ fontSize: 13, color: theme.accent, fontWeight: 600, marginTop: 3 }}>{author.role}</div>
            </div>
          </div>

          <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 14px" }}>{author.bio}</p>
          <div style={{ fontSize: 12.5, color: theme.textMuted, marginBottom: 14 }}>
            <strong>Zakres merytoryczny:</strong> {author.credentials}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {author.specialties.map((s) => (
              <span key={s} style={{
                fontSize: 11.5, padding: "4px 10px", borderRadius: 4,
                background: theme.bgCardAlt, border: `1px solid ${theme.border}`, color: theme.textSecondary,
              }}>
                {s}
              </span>
            ))}
          </div>
        </div>

        {authorAnalyses.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
              Opracowania fundamentalne ({authorAnalyses.length})
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10 }}>
              {authorAnalyses.map((an) => (
                <Link
                  key={an.ticker}
                  to={`/spolka/${an.ticker}/analiza`}
                  style={{
                    padding: "12px 14px", background: theme.bgCard, border: `1px solid ${theme.border}`,
                    borderRadius: 4, textDecoration: "none", color: theme.textBright, fontSize: 13.5, fontWeight: 600,
                  }}
                >
                  {an.name} ({an.ticker}) — analiza fundamentalna
                </Link>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
            Artykuły i poradniki ({authorArticles.length})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {authorArticles.map((art) => (
              <Link
                key={art.slug}
                to={`/edukacja/${art.slug}`}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
                  padding: "12px 14px", background: theme.bgCard, border: `1px solid ${theme.border}`,
                  borderRadius: 4, textDecoration: "none", color: theme.textBright, fontSize: 13.5,
                }}
              >
                <span style={{ fontWeight: 600 }}>{art.title}</span>
                <span style={{ fontSize: 12, color: theme.textMuted, fontFamily: "var(--font-mono)", flexShrink: 0 }}>
                  {art.readingTime || 5} min
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / <span>Zespół merytoryczny</span>
      </nav>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
        Zespół merytoryczny WIGmarkets.pl
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 24px" }}>
        {PUBLISHER.editorialPolicy}
      </p>

      <div style={{ display: "grid", gap: 16, marginBottom: 24 }}>
        {AUTHORS.map((a) => (
          <div key={a.slug} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              <div>
                <h2 style={{ fontSize: 19, fontWeight: 700, color: theme.textBright, margin: 0 }}>{a.name}</h2>
                <div style={{ fontSize: 13, color: theme.accent, fontWeight: 600, marginTop: 2 }}>{a.role}</div>
              </div>
              <Link
                to={`/autor/${a.slug}`}
                style={{
                  fontSize: 12.5, fontWeight: 600, color: theme.textBright, textDecoration: "none",
                  padding: "6px 12px", borderRadius: 4, border: `1px solid ${theme.border}`, background: theme.bgCardAlt,
                }}
              >
                Publikacje działu →
              </Link>
            </div>
            <p style={{ fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.6, margin: "0 0 10px" }}>{a.bio}</p>
            <div style={{ fontSize: 12, color: theme.textMuted }}>
              <strong>Zakres:</strong> {a.credentials}
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 22 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
          Polityka korekt i źródła danych
        </h2>
        <p style={{ fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 12px" }}>
          {PUBLISHER.correctionPolicy}
        </p>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.7 }}>
          {PUBLISHER.dataSources.map((src) => (
            <li key={src}>{src}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
