import { useSEO } from "../lib/seo.js";
import { useAnalysesList } from "../hooks/useAnalysis.js";
import AnalysisCard from "../components/analysis/AnalysisCard.jsx";

function ListSkeleton({ theme, count = 6 }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
      gap: 20,
    }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{
          background: theme.bgCard,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          padding: 20,
          height: 220,
          animation: "pulse 1.5s ease-in-out infinite",
        }} />
      ))}
    </div>
  );
}

export default function AnalysesListPage({ theme }) {
  const { analyses, loading } = useAnalysesList();

  useSEO({
    path: "/analizy",
    title: "Profile fundamentalne spółek GPW — WIGmarkets.pl",
    description: "Opisowe opracowania fundamentalne największych spółek GPW: profil biznesowy, dane historyczne, polityka dywidendowa oraz czynniki ryzyka. Materiały wyłącznie informacyjne.",
  });

  return (
    <>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px 64px" }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{
            fontSize: 28, fontWeight: 700, color: theme.textBright,
            fontFamily: "var(--font-ui)", margin: "0 0 8px",
          }}>
            Profile fundamentalne spółek GPW
          </h1>
          <p style={{
            fontSize: 14, color: theme.textSecondary, fontFamily: "var(--font-ui)",
            margin: "0 0 16px", lineHeight: 1.5,
          }}>
            Przekrojowe opracowania opisowe największych spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie:
            model biznesowy, dane historyczne, polityka dywidendowa oraz główne czynniki ryzyka.
          </p>

          {/* Stats */}
          {analyses.length > 0 && (
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <StatChip label="Opracowania opisowe" value={analyses.length} theme={theme} />
              <StatChip label="Charakter" value="Informacyjno-edukacyjny (bez rekomendacji)" color={theme.accent} theme={theme} />
            </div>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <ListSkeleton theme={theme} />
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
            gap: 20,
          }}>
            {analyses.map(a => (
              <AnalysisCard key={a.ticker} analysis={a} theme={theme} />
            ))}
          </div>
        )}

        {/* Disclaimer */}
        <p style={{
          marginTop: 40, fontSize: 11, color: theme.textMuted,
          fontFamily: "var(--font-ui)", lineHeight: 1.5, fontStyle: "italic",
        }}>
          Powyższe analizy mają charakter wyłącznie informacyjny i edukacyjny. Nie stanowią rekomendacji
          inwestycyjnej w rozumieniu przepisów prawa. Decyzje inwestycyjne podejmowane są na własne ryzyko.
        </p>
      </div>

      <style>{`
        @media (max-width: 480px) {
          div[style*="minmax(360px"] { grid-template-columns: 1fr !important; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </>
  );
}

function StatChip({ label, value, color, theme }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6,
      padding: "4px 12px", borderRadius: 4,
      background: theme.bgElevated,
      border: `1px solid ${theme.border}`,
    }}>
      <span style={{ fontSize: 12, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>{label}:</span>
      <span style={{
        fontSize: 13, fontWeight: 700,
        color: color || theme.textBright,
        fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
      }}>{value}</span>
    </div>
  );
}
