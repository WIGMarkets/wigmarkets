import { memo } from "react";
import { Link } from "react-router-dom";
import WIGMarketsLogo from "../WIGMarketsLogo.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const FOOTER_COLUMNS = [
  {
    title: "Rynki",
    links: [
      { to: "/", label: "Akcje GPW" },
      { to: "/spolki", label: "Spółki GPW A–Z" },
      { to: "/indeksy", label: "Indeksy giełdowe" },
      { to: "/heatmapa", label: "Heatmapa GPW" },
      { to: "/sektory", label: "Sektory GPW" },
      { to: "/waluty", label: "Waluty i kursy NBP" },
      { to: "/surowce", label: "Surowce" },
      { to: "/etf", label: "Fundusze ETF" },
      { to: "/akcje-usa", label: "Akcje USA i EU" },
      { to: "/obligacje", label: "Obligacje skarbowe" },
      { to: "/finanse-osobiste", label: "Finanse osobiste" },
    ],
  },
  {
    title: "Narzędzia i Kalendarze",
    links: [
      { to: "/screener", label: "Screener GPW" },
      { to: "/porownaj", label: "Porównywarka spółek" },
      { to: "/kalkulatory", label: "Kalkulatory finansowe" },
      { to: "/kalkulator-ike-ikze-oki", label: "Kalkulator IKE/IKZE/OKI" },
      { to: "/dywidendy", label: "Kalendarz dywidend" },
      { to: "/kalendarz-wynikow", label: "Kalendarz wyników" },
      { to: "/kalendarz-makro", label: "Kalendarz makro" },
      { to: "/ipo", label: "Kalendarz IPO" },
      { to: "/fear-greed", label: "Indeks Nastrojów Rynku" },
      { to: "/widgety", label: "Widgety na stronę" },
    ],
  },
  {
    title: "Analizy i Wiedza",
    links: [
      { to: "/podsumowanie-sesji", label: "Podsumowanie sesji" },
      { to: "/espi", label: "Komunikaty ESPI / EBI" },
      { to: "/wiadomosci", label: "Wiadomości rynkowe" },
      { to: "/analizy", label: "Analizy fundamentalne" },
      { to: "/rankingi", label: "Rankingi spółek GPW" },
      { to: "/raporty", label: "Raporty rynkowe" },
      { to: "/edukacja", label: "Edukacja inwestycyjna" },
      { to: "/edukacja/slowniczek", label: "Słowniczek giełdowy" },
    ],
  },
  {
    title: "Popularne spółki",
    links: [
      { to: "/spolka/PKN", label: "PKN Orlen (PKN)" },
      { to: "/spolka/PKO", label: "PKO BP (PKO)" },
      { to: "/spolka/KGH", label: "KGHM Polska Miedź (KGH)" },
      { to: "/spolka/CDR", label: "CD Projekt (CDR)" },
      { to: "/spolka/DNP", label: "Dino Polska (DNP)" },
      { to: "/spolka/LPP", label: "LPP S.A. (LPP)" },
      { to: "/spolka/ALE", label: "Allegro.eu (ALE)" },
      { to: "/spolka/PZU", label: "PZU S.A. (PZU)" },
    ],
  },
  {
    title: "O portalu",
    links: [
      { to: "/o-nas", label: "O WIGmarkets.pl" },
      { to: "/redakcja", label: "Zespół merytoryczny" },
      { to: "/metodologia", label: "Metodologia danych" },
      { to: "/kontakt", label: "Kontakt" },
      { to: "/polityka-prywatnosci", label: "Polityka prywatności" },
      { to: "/regulamin", label: "Regulamin serwisu" },
    ],
  },
];

export default memo(function Footer({ theme }) {
  const isMobile = useIsMobile();

  return (
    <footer
      style={{
        background: theme.bgCard,
        borderTop: `1px solid ${theme.border}`,
        padding: isMobile ? "32px 16px calc(84px + env(safe-area-inset-bottom, 0px))" : "44px 24px 28px",
        fontFamily: "var(--font-ui)",
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(5, minmax(0, 1fr))",
            gap: isMobile ? "24px 16px" : "24px 28px",
            paddingBottom: 28,
            borderBottom: `1px solid ${theme.border}`,
          }}
        >
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: theme.textMuted,
                  marginBottom: 12,
                }}
              >
                {col.title}
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                {col.links.map((item) => (
                  <li key={item.to + item.label}>
                    <Link
                      to={item.to}
                      style={{
                        fontSize: 13,
                        color: theme.textSecondary,
                        textDecoration: "none",
                        lineHeight: 1.4,
                      }}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: isMobile ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 12,
            paddingTop: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link to="/" style={{ textDecoration: "none", display: "inline-flex" }}>
              <WIGMarketsLogo size="small" theme={theme} />
            </Link>
            <span style={{ fontSize: 12, color: theme.textMuted }}>
              &copy; {new Date().getFullYear()} WIGmarkets.pl · Dane orientacyjne (opóźnione min. 15 min)
            </span>
          </div>
          <div style={{ fontSize: 11, color: theme.textMuted, lineHeight: 1.55, maxWidth: 700 }}>
            Treści i notowania publikowane w serwisie mają charakter wyłącznie informacyjno-edukacyjny, są opóźnione o co najmniej 15 minut i nie stanowią rekomendacji inwestycyjnej (MAR / KNF) ani porady podatkowej. WIGmarkets.pl jest serwisem niezależnym i nie jest powiązany z GPW S.A., GPW Benchmark S.A., KNF ani CNN. Wykresy:{" "}
            <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" style={{ color: theme.textSecondary, textDecoration: "underline" }}>
              TradingView Lightweight Charts
            </a>{" "}
            (Apache 2.0).{" "}
            <Link to="/regulamin" style={{ color: theme.textSecondary, textDecoration: "none" }}>
              Regulamin i licencje
            </Link>
            {" · "}
            <Link to="/polityka-prywatnosci" style={{ color: theme.textSecondary, textDecoration: "none" }}>
              Prywatność
            </Link>
            {" · "}
            <a href="/sitemap.xml" style={{ color: theme.textSecondary, textDecoration: "none" }}>
              Mapa strony
            </a>
            {" · "}
            <a href="/rss.xml" style={{ color: theme.textSecondary, textDecoration: "none" }}>
              RSS
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
});
