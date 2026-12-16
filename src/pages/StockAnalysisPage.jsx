import { useEffect } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useAnalysis } from "../hooks/useAnalysis.js";
import { SITE_URL, setPageSEO } from "../lib/seo.js";
import { getAuthorForAnalysis, buildAuthorJsonLd, buildPublisherJsonLd } from "../config/editorial.js";
import AnalysisHeader from "../components/analysis/AnalysisHeader.jsx";
import AnalysisSection from "../components/analysis/AnalysisSection.jsx";
import AnalysisTOC from "../components/analysis/AnalysisTOC.jsx";
import KeyMetricsTable from "../components/analysis/KeyMetricsTable.jsx";

function AnalysisSkeleton({ theme }) {
  const bar = (w, h = 14) => (
    <div style={{
      width: w, height: h, borderRadius: 6,
      background: theme.bgElevated, animation: "pulse 1.5s ease-in-out infinite",
    }} />
  );
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px" }}>
      {bar("120px", 12)}
      <div style={{ height: 16 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: theme.bgElevated }} />
        <div>{bar("100px")}</div>
      </div>
      {bar("80%", 28)}
      <div style={{ height: 12 }} />
      {bar("60%", 28)}
      <div style={{ height: 24 }} />
      {bar("100%", 80)}
      <div style={{ height: 32 }} />
      {[1,2,3].map(i => (
        <div key={i} style={{ marginBottom: 32 }}>
          {bar("40%", 20)}
          <div style={{ height: 12 }} />
          {bar("100%", 60)}
        </div>
      ))}
    </div>
  );
}

export default function StockAnalysisPage({ theme }) {
  const { ticker } = useParams();
  const { analysis, loading, error } = useAnalysis(ticker?.toUpperCase());

  useEffect(() => {
    if (!analysis) return;

    const pageUrl = `${SITE_URL}/spolka/${analysis.ticker}/analiza`;
    const seoTitle = analysis.seo?.title || `${analysis.name} — analiza fundamentalna | WIGmarkets.pl`;
    const seoDesc = analysis.seo?.description || analysis.summary;

    setPageSEO({
      path: `/spolka/${analysis.ticker}/analiza`,
      title: /WIGmarkets/i.test(seoTitle) ? seoTitle : `${seoTitle} | WIGmarkets.pl`,
      description: seoDesc,
      type: "article",
      image: `${SITE_URL}/api/og?type=stock&ticker=${analysis.ticker}`,
      publishedTime: analysis.publishedAt,
      modifiedTime: analysis.updatedAt || analysis.publishedAt,
    });

    const authorObj = getAuthorForAnalysis();
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: analysis.title,
      description: analysis.summary,
      image: `${SITE_URL}/api/og?type=stock&ticker=${analysis.ticker}`,
      url: pageUrl,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      author: buildAuthorJsonLd(authorObj),
      datePublished: analysis.publishedAt,
      dateModified: analysis.updatedAt || analysis.publishedAt,
      publisher: buildPublisherJsonLd(),
    };

    const prev = document.getElementById("schema-stock-analysis");
    if (prev) prev.remove();
    const script = document.createElement("script");
    script.id = "schema-stock-analysis";
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      document.getElementById("schema-stock-analysis")?.remove();
    };
  }, [analysis]);

  if (loading) return <AnalysisSkeleton theme={theme} />;
  if (error || !analysis) return <Navigate to={`/spolka/${ticker}`} replace />;

  return (
    <>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px 64px" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 280px",
          gap: 32,
          alignItems: "start",
        }}>
          {/* Main content */}
          <div style={{ minWidth: 0 }}>
            <AnalysisHeader analysis={analysis} theme={theme} />
            {analysis.sections.map(section => (
              <AnalysisSection key={section.id} section={section} theme={theme} />
            ))}
            <div style={{
              marginTop: 28,
              padding: "14px 16px",
              background: theme.bgCardAlt || theme.bgElevated,
              border: `1px solid ${theme.border}`,
              borderRadius: 4,
              fontSize: 12,
              lineHeight: 1.6,
              color: theme.textMuted,
              fontFamily: "var(--font-ui)",
            }}>
              <strong style={{ color: theme.textSecondary }}>Zastrzeżenie prawne:</strong> Powyższy materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy (dane historyczne oraz orientacyjne wskaźniki aktualne na dzień publikacji opracowania: {analysis.updatedAt || analysis.publishedAt}). Nie zawiera rekomendacji inwestycyjnej, oceny wartości godziwej ani porady inwestycyjnej w rozumieniu rozporządzenia MAR (UE) nr 596/2014 ani Ustawy o obrocie instrumentami finansowymi. Przed podjęciem decyzji inwestycyjnej zweryfikuj aktualne raporty okresowe i bieżące emitenta w systemie ESPI KNF.
            </div>
          </div>

          {/* Sidebar */}
          <aside style={{
            position: "sticky", top: 80,
            display: "flex", flexDirection: "column", gap: 16,
          }}
            className="analysis-sidebar"
          >
            <KeyMetricsTable metrics={analysis.currentMetrics} theme={theme} />
            <AnalysisTOC sections={analysis.sections} theme={theme} />
          </aside>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .analysis-sidebar { display: none !important; }
          div[style*="grid-template-columns: 1fr 280px"] {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </>
  );
}
