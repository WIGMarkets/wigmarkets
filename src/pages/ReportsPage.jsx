import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getReports, getReportBySlug } from "../data/reports.js";
import { getAuthorBySlug, buildAuthorJsonLd, buildPublisherJsonLd } from "../config/editorial.js";
import NotFoundPage from "./NotFoundPage.jsx";

export default function ReportsPage({ theme }) {
  const { slug } = useParams();
  const [copied, setCopied] = useState(false);
  const report = slug ? getReportBySlug(slug) : null;

  useSEO(
    slug
      ? (report
        ? {
            path: `/raporty/${report.slug}`,
            title: `${report.title} | WIGmarkets.pl`,
            description: report.summary,
            type: "article",
            publishedTime: report.publishedAt,
            modifiedTime: report.publishedAt,
          }
        : null)
      : {
          path: "/raporty",
          title: "Raporty rynkowe GPW — dane i statystyki | WIGmarkets.pl",
          description: "Autorskie raporty danych z polskiego rynku akcji: raport dywidendowy GPW, barometr nastrojów Fear & Greed oraz mapa sektorowa 391 spółek.",
        }
  );

  if (slug) {
    if (!report) return <NotFoundPage theme={theme} />;
    const author = getAuthorBySlug(report.authorSlug);
    const pageUrl = `${SITE_URL}/raporty/${report.slug}`;
    const citationHtml = `<p>Źródło: <a href="${pageUrl}">${report.title} — WIGmarkets.pl</a></p>`;

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Report",
      headline: report.title,
      description: report.summary,
      datePublished: report.publishedAt,
      url: pageUrl,
      author: buildAuthorJsonLd(author),
      publisher: buildPublisherJsonLd(),
    };

    return (
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

        <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
          <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
          {" / "}
          <Link to="/raporty" style={{ color: theme.textSecondary, textDecoration: "none" }}>Raporty</Link>
          {" / "}
          Raport
        </div>

        <article style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 24, marginBottom: 22 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 10px", lineHeight: 1.3 }}>
            {report.title}
          </h1>
          <div style={{ fontSize: 12.5, color: theme.textMuted, marginBottom: 16 }}>
            Autor: <Link to={`/autor/${author.slug}`} style={{ color: theme.textBright, textDecoration: "none", fontWeight: 600 }}>{author.name}</Link>
            {" · "}
            Data publikacji: {report.publishedAt}
          </div>
          <p style={{ fontSize: 15, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 18px" }}>{report.summary}</p>

          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>Kluczowe wnioski</h2>
          <ul style={{ margin: "0 0 22px", paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
            {report.highlights.map((h) => (
              <li key={h} style={{ fontSize: 14, color: theme.textBright, lineHeight: 1.55 }}>{h}</li>
            ))}
          </ul>

          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>{report.tableTitle}</h2>
          <div style={{ overflowX: "auto", marginBottom: 22 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                  {report.tableHeaders.map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "9px 10px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.tableRows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ padding: "9px 10px", fontFamily: cIdx > 0 ? "var(--font-mono)" : "inherit", color: cIdx === 0 ? theme.textBright : theme.textSecondary }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: theme.textBright, marginBottom: 6 }}>
              Cytuj ten raport (dla mediów i blogów)
            </div>
            <pre style={{ margin: "0 0 8px", fontSize: 11.5, fontFamily: "var(--font-mono)", whiteSpace: "pre-wrap", color: theme.textSecondary }}>
              {citationHtml}
            </pre>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(citationHtml);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              style={{
                padding: "6px 12px", borderRadius: 4, border: `1px solid ${theme.border}`,
                background: theme.bgCard, color: theme.textBright, fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}
            >
              {copied ? "Skopiowano cytowanie" : "Kopiuj kod cytowania"}
            </button>
          </div>
        </article>
      </div>
    );
  }

  const reports = getReports();

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Raporty rynkowe
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Raporty rynkowe WIGmarkets.pl
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6 }}>
        Opracowania statystyczne oparte na danych GPW, dywidendach i autorskim indeksie sentymentu — gotowe do cytowania w mediach i analizach.
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        {reports.map((r) => (
          <Link
            key={r.slug}
            to={`/raporty/${r.slug}`}
            style={{
              display: "block", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, padding: 20, textDecoration: "none", color: "inherit",
            }}
          >
            <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 4 }}>{r.publishedAt}</div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, margin: "0 0 6px" }}>{r.title}</h2>
            <p style={{ fontSize: 13.5, color: theme.textSecondary, margin: 0, lineHeight: 1.55 }}>{r.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
