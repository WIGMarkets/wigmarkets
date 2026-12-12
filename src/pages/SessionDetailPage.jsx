import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useIsMobile } from "../hooks/useIsMobile.js";
import {
  getAdjacentSessions,
  loadFullSession,
  formatPolishDate,
  formatShortDate,
} from "../content/sesje/sessions.js";
import { SITE_URL, DEFAULT_OG_IMAGE, setPageSEO } from "../lib/seo.js";
import { fmt } from "../lib/formatters.js";
import Breadcrumbs from "../components/edukacja/Breadcrumbs.jsx";
import FAQSection from "../components/edukacja/FAQSection.jsx";
import Icon from "../components/edukacja/Icon.jsx";
import CopySocialButton from "../components/sesje/CopySocialButton.jsx";
import SessionBreadthCard from "../components/sesje/SessionBreadthCard.jsx";
import SessionMoversTable from "../components/sesje/SessionMoversTable.jsx";

const INDEX_CARDS = [
  { key: "WIG20", slug: "wig20", label: "WIG20" },
  { key: "WIG", slug: "wig", label: "WIG" },
  { key: "mWIG40", slug: "mwig40", label: "mWIG40" },
  { key: "sWIG80", slug: "swig80", label: "sWIG80" },
];

function fmtSignedPct(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n > 0 ? "+" : ""}${fmt(n, 2)}%`;
}

function fmtSignedPts(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n > 0 ? "+" : ""}${fmt(n, 2)} pkt`;
}

function injectSessionSchema(session) {
  ["session-news-schema", "session-faq-schema", "session-breadcrumb-schema"].forEach((id) =>
    document.getElementById(id)?.remove()
  );

  const pageUrl = `${SITE_URL}/podsumowanie-sesji/${session.date}`;
  const addScript = (id, data) => {
    const s = document.createElement("script");
    s.id = id;
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  };

  addScript("session-news-schema", {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: session.title,
    description: session.metaDescription,
    url: pageUrl,
    image: DEFAULT_OG_IMAGE,
    datePublished: session.generatedAt || `${session.date}T17:20:00+01:00`,
    dateModified: session.generatedAt || `${session.date}T17:20:00+01:00`,
    inLanguage: "pl-PL",
    author: { "@type": "Organization", name: "Redakcja WIGmarkets" },
    publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
  });

  if (Array.isArray(session.faq) && session.faq.length > 0) {
    addScript("session-faq-schema", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: session.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  addScript("session-breadcrumb-schema", {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Podsumowanie sesji", item: `${SITE_URL}/podsumowanie-sesji` },
      { "@type": "ListItem", position: 3, name: formatPolishDate(session.date), item: pageUrl },
    ],
  });
}

export default function SessionDetailPage({ theme }) {
  const { date } = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setSession(null);

    loadFullSession(date).then((data) => {
      if (cancelled) return;
      if (!data) {
        setNotFound(true);
      } else {
        setSession(data);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [date]);

  useEffect(() => {
    if (!session) return;
    setPageSEO({
      path: `/podsumowanie-sesji/${session.date}`,
      title: session.metaTitle || `${session.title} — WIGmarkets.pl`,
      description: session.metaDescription,
      type: "article",
    });
    injectSessionSchema(session);
    window.scrollTo(0, 0);

    return () => {
      ["session-news-schema", "session-faq-schema", "session-breadcrumb-schema"].forEach((id) =>
        document.getElementById(id)?.remove()
      );
    };
  }, [session]);

  if (loading) {
    return (
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "20px 16px" : "32px 20px" }}>
        <div
          style={{
            height: 160,
            borderRadius: 12,
            background: theme.bgCard,
            border: `1px solid ${theme.border}`,
            opacity: 0.6,
          }}
        />
      </div>
    );
  }

  if (notFound || !session) {
    return (
      <div
        style={{
          minHeight: "50vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: 24,
          textAlign: "center",
        }}
      >
        <div style={{ color: theme.textSecondary }}>
          <Icon name="calendar" size={44} />
        </div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: theme.textBright }}>
          Brak podsumowania dla wybranej daty
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: theme.textSecondary, maxWidth: 460 }}>
          Raport dla daty {date || "b.d."} nie istnieje (dzień bez sesji lub brak archiwum).
        </p>
        <a
          href="/podsumowanie-sesji"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              navigate("/podsumowanie-sesji");
            }
          }}
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            background: theme.accent,
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 14,
            textDecoration: "none",
          }}
        >
          Wróć do archiwum sesji
        </a>
      </div>
    );
  }

  const { prev, next } = getAdjacentSessions(session.date);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "20px 16px 48px" : "32px 20px 64px" }}>
      <Breadcrumbs
        theme={theme}
        items={[
          { label: "Strona główna", href: "/", onClick: () => navigate("/") },
          {
            label: "Podsumowanie sesji",
            href: "/podsumowanie-sesji",
            onClick: () => navigate("/podsumowanie-sesji"),
          },
          { label: formatPolishDate(session.date) },
        ]}
      />

      {/* Header */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: theme.textSecondary,
              marginBottom: 8,
            }}
          >
            <Icon name="calendar" size={14} />
            <span style={{ fontFamily: "var(--font-mono)" }}>{formatShortDate(session.date)}</span>
            <span>·</span>
            <span>Zamknięcie GPW</span>
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: isMobile ? 24 : 30,
              fontWeight: 800,
              color: theme.textBright,
              fontFamily: "var(--font-ui)",
              lineHeight: 1.2,
            }}
          >
            {session.title || `Podsumowanie sesji GPW — ${formatPolishDate(session.date)}`}
          </h1>
        </div>

        <CopySocialButton text={session.socialPost} theme={theme} />
      </header>

      {/* Main GPW indices */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {INDEX_CARDS.map((card) => {
          const item = session.indices?.[card.key];
          const chg = item?.changePct;
          const isUp = chg > 0;
          const isDown = chg < 0;
          const color = isUp ? theme.green : isDown ? theme.red : theme.textSecondary;
          const bg = isUp ? theme.greenBg : isDown ? theme.redBg : theme.bgCardAlt;
          const iconName = isUp ? "trending-up" : isDown ? "trending-down" : "minus";

          return (
            <a
              key={card.key}
              href={`/indeksy/${card.slug}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate(`/indeksy/${card.slug}`);
                }
              }}
              style={{
                display: "block",
                textDecoration: "none",
                background: theme.bgCard,
                border: `1px solid ${theme.border}`,
                borderRadius: 12,
                padding: isMobile ? 14 : 18,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.05em",
                    color: theme.textSecondary,
                  }}
                >
                  {card.label}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "2px 8px",
                    borderRadius: 6,
                    background: bg,
                    color,
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  <Icon name={iconName} size={13} />
                  {fmtSignedPct(chg)}
                </span>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: isMobile ? 20 : 24,
                  fontWeight: 800,
                  color: theme.textBright,
                }}
              >
                {item?.value != null ? fmt(item.value, 2) : "b.d."}
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: 12,
                  color: theme.textMuted,
                }}
              >
                {item?.changePts != null ? fmtSignedPts(item.changePts) : "b.d."}
              </div>
            </a>
          );
        })}
      </section>

      {/* Market breadth & sectors */}
      <SessionBreadthCard
        breadth={session.breadth}
        sectors={session.sectors}
        totalTurnoverPln={session.totalTurnoverPln}
        theme={theme}
        isMobile={isMobile}
      />

      {/* Deterministic commentary */}
      {Array.isArray(session.commentary) && session.commentary.length > 0 && (
        <section
          style={{
            background: theme.bgCard,
            border: `1px solid ${theme.border}`,
            borderRadius: 12,
            padding: isMobile ? 18 : 24,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: theme.textSecondary,
              marginBottom: 12,
            }}
          >
            Przebieg i komentarz sesji
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {session.commentary.map((para, idx) => (
              <p key={idx} style={{ margin: 0, fontSize: 15, color: theme.text, lineHeight: 1.7 }}>
                {para}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Top 5 gainers and losers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <SessionMoversTable
          title="Top 5 wzrostów"
          rows={session.topGainers}
          mode="gainers"
          theme={theme}
        />
        <SessionMoversTable
          title="Top 5 spadków"
          rows={session.topLosers}
          mode="losers"
          theme={theme}
        />
      </div>

      {/* Top turnover */}
      <div style={{ marginBottom: 24 }}>
        <SessionMoversTable
          title="Liderzy obrotów"
          rows={session.topTurnover}
          mode="turnover"
          theme={theme}
        />
      </div>

      {/* Dynamic FAQ */}
      <FAQSection items={session.faq} theme={theme} />

      {/* Adjacent sessions navigation */}
      <nav
        aria-label="Nawigacja między sesjami"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginTop: 36,
          paddingTop: 20,
          borderTop: `1px solid ${theme.border}`,
        }}
      >
        {prev ? (
          <a
            href={`/podsumowanie-sesji/${prev.date}`}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigate(`/podsumowanie-sesji/${prev.date}`);
              }
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: theme.accent,
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <Icon name="arrow-left" size={14} />
            <span>Poprzednia sesja ({formatShortDate(prev.date)})</span>
          </a>
        ) : (
          <span />
        )}

        <a
          href="/podsumowanie-sesji"
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              navigate("/podsumowanie-sesji");
            }
          }}
          style={{
            color: theme.textSecondary,
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Wszystkie sesje
        </a>

        {next ? (
          <a
            href={`/podsumowanie-sesji/${next.date}`}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigate(`/podsumowanie-sesji/${next.date}`);
              }
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: theme.accent,
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>Następna sesja ({formatShortDate(next.date)})</span>
            <Icon name="arrow-right" size={14} />
          </a>
        ) : (
          <span />
        )}
      </nav>

      <p
        style={{
          marginTop: 28,
          fontSize: 11,
          color: theme.textMuted,
          lineHeight: 1.5,
          fontStyle: "italic",
        }}
      >
        Powyższe podsumowanie sesji ma charakter wyłącznie informacyjny i statystyczny. Nie stanowi
        rekomendacji inwestycyjnej w rozumieniu przepisów prawa.
      </p>
    </div>
  );
}
