import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import Icon from "../components/edukacja/Icon.jsx";

export default function NotFoundPage({ theme }) {
  useSEO({
    path: typeof window !== "undefined" ? window.location.pathname : "/404",
    title: "404 — Strona nie znaleziona | WIGmarkets.pl",
    description: "Strona o podanym adresie nie istnieje lub została przeniesiona. Wróć do notowań GPW, analiz, walut NBP i kalkulatorów finansowych.",
    robots: "noindex, follow",
    noCanonical: true,
  });

  const links = [
    { to: "/", label: "Notowania GPW (391 spółek)", icon: "chart-bar" },
    { to: "/waluty", label: "Kursy walut NBP i Forex", icon: "dollar-sign" },
    { to: "/etf", label: "Baza funduszy ETF", icon: "globe" },
    { to: "/akcje-usa", label: "Akcje USA (S&P 500 / Nasdaq)", icon: "trending-up" },
    { to: "/kalkulatory", label: "Kalkulatory finansowe", icon: "calculator" },
    { to: "/edukacja", label: "Edukacja inwestycyjna", icon: "book-open" },
  ];

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "56px 20px 72px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 4,
        padding: "36px 28px",
        textAlign: "center",
      }}>
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: 48,
          fontWeight: 700,
          color: theme.accent,
          lineHeight: 1,
          marginBottom: 12,
        }}>
          404
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
          Nie znaleziono strony
        </h1>
        <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 auto 28px", maxWidth: 520, lineHeight: 1.6 }}>
          Adres URL jest nieprawidłowy lub strona została przeniesiona pod nowy adres. Wybierz jeden z głównych działów WIGmarkets.pl poniżej.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, textAlign: "left", marginBottom: 28 }}>
          {links.map(item => (
            <Link
              key={item.to}
              to={item.to}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 14px",
                background: theme.bgCardAlt,
                border: `1px solid ${theme.border}`,
                borderRadius: 4,
                color: theme.textBright,
                textDecoration: "none",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <Icon name={item.icon} size={16} style={{ color: theme.accent, flexShrink: 0 }} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 20px",
            background: theme.accentSolid,
            color: theme.accentText,
            borderRadius: 4,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <Icon name="arrow-left" size={15} />
          Wróć na stronę główną
        </Link>
      </div>
    </div>
  );
}
