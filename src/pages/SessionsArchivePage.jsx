import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { SESSIONS, formatPolishDate, formatShortDate } from "../content/sesje/sessions.js";
import { SITE_URL, useSEO } from "../lib/seo.js";
import { fmt } from "../lib/formatters.js";
import Breadcrumbs from "../components/edukacja/Breadcrumbs.jsx";
import Icon from "../components/edukacja/Icon.jsx";

function fmtSignedPct(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n > 0 ? "+" : ""}${fmt(n, 2)}%`;
}

function IndexPill({ label, data, theme }) {
  const chg = data?.changePct;
  const color = chg > 0 ? theme.green : chg < 0 ? theme.red : theme.textSecondary;
  const bg = chg > 0 ? theme.greenBg : chg < 0 ? theme.redBg : theme.bgCardAlt;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 6,
        background: bg,
        border: `1px solid ${theme.border}`,
        fontSize: 12,
      }}
    >
      <span style={{ color: theme.textSecondary, fontWeight: 600 }}>{label}</span>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontVariantNumeric: "tabular-nums",
          fontWeight: 700,
          color,
        }}
      >
        {fmtSignedPct(chg)}
      </span>
    </div>
  );
}

export default function SessionsArchivePage({ theme }) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  useSEO({
    path: "/podsumowanie-sesji",
    title: "Podsumowanie sesji GPW — archiwum sesji — WIGmarkets.pl",
    description:
      "Codzienne podsumowania sesji Giełdy Papierów Wartościowych w Warszawie: zmiany WIG20, WIG, mWIG40, sWIG80, szerokość rynku, top 5 wzrostów, spadków i liderzy obrotów.",
  });

  useEffect(() => {
    ["sessions-list-schema", "sessions-breadcrumb-schema"].forEach((id) =>
      document.getElementById(id)?.remove()
    );

    const addScript = (id, data) => {
      const s = document.createElement("script");
      s.id = id;
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(data);
      document.head.appendChild(s);
    };

    addScript("sessions-list-schema", {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Podsumowanie sesji GPW — archiwum sesji",
      url: `${SITE_URL}/podsumowanie-sesji`,
      inLanguage: "pl-PL",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: SESSIONS.map((s, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: s.title,
          url: `${SITE_URL}/podsumowanie-sesji/${s.date}`,
        })),
      },
    });

    addScript("sessions-breadcrumb-schema", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Podsumowanie sesji GPW",
          item: `${SITE_URL}/podsumowanie-sesji`,
        },
      ],
    });

    return () => {
      ["sessions-list-schema", "sessions-breadcrumb-schema"].forEach((id) =>
        document.getElementById(id)?.remove()
      );
    };
  }, []);

  const latest = SESSIONS[0] || null;
  const archive = SESSIONS.slice(1);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "20px 16px 48px" : "32px 20px 64px" }}>
      <Breadcrumbs
        theme={theme}
        items={[
          { label: "Strona główna", href: "/", onClick: () => navigate("/") },
          { label: "Podsumowanie sesji GPW" },
        ]}
      />

      <header style={{ marginBottom: 28 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: theme.textSecondary,
            marginBottom: 8,
          }}
        >
          Raporty dzienne GPW
        </div>
        <h1
          style={{
            margin: "0 0 10px",
            fontSize: isMobile ? 24 : 30,
            fontWeight: 800,
            color: theme.textBright,
            fontFamily: "var(--font-ui)",
            lineHeight: 1.2,
          }}
        >
          Podsumowanie sesji GPW
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: theme.textSecondary, lineHeight: 1.6, maxWidth: 760 }}>
          Codzienne raporty z zamknięcia Giełdy Papierów Wartościowych w Warszawie: notowania głównych
          indeksów (WIG20, WIG, mWIG40, sWIG80), szerokość rynku, liderzy wzrostów, spadków oraz spółki o
          najwyższych obrotach.
        </p>
      </header>

      {!latest ? (
        <section
          style={{
            background: theme.bgCard,
            border: `1px solid ${theme.border}`,
            borderRadius: 12,
            padding: isMobile ? 20 : 32,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, color: theme.accent }}>
            <Icon name="clock" size={22} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: theme.textBright }}>
              Pierwszy raport pojawi się po najbliższym zamknięciu sesji
            </h2>
          </div>
          <p style={{ margin: "0 0 20px", fontSize: 14, color: theme.textSecondary, lineHeight: 1.6 }}>
            Automatyczny generator publikuje podsumowanie każdej sesji GPW w dni robocze (poniedziałek–piątek)
            po zamknięciu rynku około godziny 17:20 CET. W międzyczasie możesz sprawdzić bieżące dane rynkowe:
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {[
              { href: "/indeksy", label: "Indeksy GPW", icon: "list" },
              { href: "/heatmapa", label: "Heatmapa rynku", icon: "grid" },
              { href: "/rankingi", label: "Rankingi spółek", icon: "trophy" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    navigate(item.href);
                  }
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: theme.bgCardAlt,
                  border: `1px solid ${theme.borderInput}`,
                  color: theme.textBright,
                  textDecoration: "none",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Latest session highlight */}
          <section style={{ marginBottom: 32 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: theme.accent,
                marginBottom: 10,
              }}
            >
              Najnowsza sesja
            </div>
            <a
              href={`/podsumowanie-sesji/${latest.date}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate(`/podsumowanie-sesji/${latest.date}`);
                }
              }}
              style={{
                display: "block",
                textDecoration: "none",
                background: theme.bgCard,
                border: `1px solid ${theme.borderInput}`,
                borderRadius: 12,
                padding: isMobile ? 18 : 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <h2 style={{ margin: 0, fontSize: isMobile ? 18 : 22, fontWeight: 800, color: theme.textBright }}>
                  {latest.title || `Podsumowanie sesji GPW — ${formatPolishDate(latest.date)}`}
                </h2>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 12,
                    color: theme.textMuted,
                  }}
                >
                  {formatShortDate(latest.date)}
                </span>
              </div>

              {latest.summary && (
                <p style={{ margin: "0 0 16px", fontSize: 14, color: theme.textSecondary, lineHeight: 1.6 }}>
                  {latest.summary}
                </p>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                <IndexPill label="WIG20" data={latest.wig20} theme={theme} />
                <IndexPill label="WIG" data={latest.wig} theme={theme} />
                <IndexPill label="mWIG40" data={latest.mwig40} theme={theme} />
                <IndexPill label="sWIG80" data={latest.swig80} theme={theme} />
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 16,
                  fontSize: 12,
                  color: theme.textSecondary,
                  alignItems: "center",
                }}
              >
                {latest.breadth && (
                  <span>
                    Szerokość:{" "}
                    <strong style={{ color: theme.green, fontFamily: "var(--font-mono)" }}>
                      {latest.breadth.advancing}↑
                    </strong>{" "}
                    /{" "}
                    <strong style={{ color: theme.red, fontFamily: "var(--font-mono)" }}>
                      {latest.breadth.declining}↓
                    </strong>
                  </span>
                )}
                {latest.topGainer && (
                  <span>
                    Lider:{" "}
                    <strong style={{ color: theme.green, fontFamily: "var(--font-mono)" }}>
                      {latest.topGainer.ticker} ({fmtSignedPct(latest.topGainer.changePct)})
                    </strong>
                  </span>
                )}
                {latest.topLoser && (
                  <span>
                    Najsłabsza:{" "}
                    <strong style={{ color: theme.red, fontFamily: "var(--font-mono)" }}>
                      {latest.topLoser.ticker} ({fmtSignedPct(latest.topLoser.changePct)})
                    </strong>
                  </span>
                )}
                <span
                  style={{
                    marginLeft: "auto",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: theme.accent,
                    fontWeight: 600,
                  }}
                >
                  Czytaj pełny raport <Icon name="arrow-right" size={14} />
                </span>
              </div>
            </a>
          </section>

          {/* Archive list */}
          {archive.length > 0 && (
            <section>
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: theme.textBright,
                  margin: "0 0 14px",
                }}
              >
                Archiwum sesji ({archive.length})
              </h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
                  gap: 14,
                }}
              >
                {archive.map((item) => (
                  <a
                    key={item.date}
                    href={`/podsumowanie-sesji/${item.date}`}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        navigate(`/podsumowanie-sesji/${item.date}`);
                      }
                    }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      textDecoration: "none",
                      background: theme.bgCard,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 12,
                      padding: 18,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: theme.textBright }}>
                        {formatPolishDate(item.date)}
                      </span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: theme.textMuted }}>
                        {formatShortDate(item.date)}
                      </span>
                    </div>
                    {item.summary && (
                      <p style={{ margin: 0, fontSize: 13, color: theme.textSecondary, lineHeight: 1.5 }}>
                        {item.summary}
                      </p>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      <IndexPill label="WIG20" data={item.wig20} theme={theme} />
                      <IndexPill label="mWIG40" data={item.mwig40} theme={theme} />
                      <IndexPill label="sWIG80" data={item.swig80} theme={theme} />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <p
        style={{
          marginTop: 40,
          fontSize: 11,
          color: theme.textMuted,
          lineHeight: 1.5,
          fontStyle: "italic",
        }}
      >
        Powyższe podsumowania sesji mają charakter wyłącznie informacyjny i statystyczny. Nie stanowią
        rekomendacji inwestycyjnej w rozumieniu przepisów prawa.
      </p>
    </div>
  );
}
