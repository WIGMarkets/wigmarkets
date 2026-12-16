import { Link } from "react-router-dom";
import { ANALYSES } from "../../data/analyses.js";

const ANALYSES_TICKERS = new Set(ANALYSES.map((a) => a.ticker));

export default function StockSubNav({ ticker, activeTab = "overview", theme }) {
  const upper = ticker?.toUpperCase();
  const hasAnalysis = ANALYSES_TICKERS.has(upper);

  const tabs = [
    { key: "overview", label: "Przegląd", to: `/spolka/${upper}` },
    { key: "dywidenda", label: "Dywidenda", to: `/spolka/${upper}/dywidenda` },
    { key: "wyniki-finansowe", label: "Wyniki finansowe", to: `/spolka/${upper}/wyniki-finansowe` },
    { key: "analiza-techniczna", label: "Analiza techniczna", to: `/spolka/${upper}/analiza-techniczna` },
    { key: "wiadomosci", label: "Wiadomości i ESPI", to: `/spolka/${upper}/wiadomosci` },
    ...(hasAnalysis ? [{ key: "analiza", label: "Analiza fundamentalna", to: `/spolka/${upper}/analiza` }] : []),
  ];

  return (
    <nav
      aria-label={`Sekcje spółki ${upper}`}
      style={{
        display: "flex",
        gap: 18,
        overflowX: "auto",
        WebkitOverflowScrolling: "touch",
        borderBottom: `1px solid ${theme.border}`,
        marginBottom: 18,
        scrollbarWidth: "none",
      }}
    >
      {tabs.map((t) => {
        const active = t.key === activeTab;
        return (
          <Link
            key={t.key}
            to={t.to}
            style={{
              padding: "10px 2px",
              fontSize: 13.5,
              fontWeight: active ? 600 : 500,
              color: active ? theme.textBright : theme.textSecondary,
              borderBottom: active ? `2px solid ${theme.accentLine || theme.accent}` : "2px solid transparent",
              textDecoration: "none",
              whiteSpace: "nowrap",
              flexShrink: 0,
              fontFamily: "var(--font-ui)",
            }}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
