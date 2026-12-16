import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useIsMobile } from "../../hooks/useIsMobile.js";

const SUB_LABELS = {
  analiza: "Analiza fundamentalna",
  dywidenda: "Dywidenda",
  "wyniki-finansowe": "Wyniki finansowe",
  "analiza-techniczna": "Analiza techniczna",
  wiadomosci: "Wiadomości i ESPI",
};

export default memo(function Breadcrumbs({ theme, allInstruments }) {
  const location = useLocation();
  const isMobile = useIsMobile();

  if (!location.pathname.startsWith("/spolka/")) return null;

  const parts = location.pathname.split("/").filter(Boolean);
  const ticker = parts[1]?.toUpperCase();
  const subtab = parts[2]?.toLowerCase();
  const stock = (allInstruments || []).find(s => s.ticker === ticker);
  const label = stock ? `${stock.ticker} — ${stock.name}` : ticker || "Spółka";
  const subLabel = subtab ? (SUB_LABELS[subtab] || subtab) : null;

  return (
    <nav aria-label="Breadcrumb" style={{ width: "100%", maxWidth: 1280, margin: "0 auto", padding: isMobile ? "10px 12px 0" : "14px 24px 0" }}>
      <ol style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-start", gap: 6, listStyle: "none", margin: 0, padding: 0, fontSize: 13, color: theme.textMuted }}>
        <li style={{ display: "flex", alignItems: "center" }}>
          <Link
            to="/"
            style={{ color: theme.textSecondary, textDecoration: "none", padding: "4px 0", transition: "color 0.15s" }}
          >
            Strona główna
          </Link>
        </li>
        <li style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: theme.textMuted, fontSize: 11 }}>/</span>
          <Link
            to="/spolki"
            style={{ color: theme.textSecondary, textDecoration: "none", padding: "4px 0", transition: "color 0.15s" }}
          >
            Spółki GPW
          </Link>
        </li>
        <li style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: theme.textMuted, fontSize: 11 }}>/</span>
          {subLabel ? (
            <Link to={`/spolka/${ticker}`} style={{ color: theme.textSecondary, textDecoration: "none", padding: "4px 0" }}>
              {label}
            </Link>
          ) : (
            <span style={{ color: theme.textMuted }}>{label}</span>
          )}
        </li>
        {subLabel && (
          <li style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ color: theme.textMuted, fontSize: 11 }}>/</span>
            <span style={{ color: theme.textMuted }}>{subLabel}</span>
          </li>
        )}
      </ol>
    </nav>
  );
});
