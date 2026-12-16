import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getEtfBySlug, ETFS } from "../data/etfs.js";
import { fetchStooq } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import InteractiveChartCard from "../components/InteractiveChartCard.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

export default function EtfDetailPage({ theme }) {
  const { slug } = useParams();
  const etf = getEtfBySlug(slug);

  const [quote, setQuote] = useState(null);

  useSEO(etf ? {
    path: `/etf/${etf.slug}`,
    title: `${etf.ticker} — ${etf.name} | kurs, TER, ISIN | WIGmarkets.pl`,
    description: `${etf.name} (${etf.ticker}, ISIN ${etf.isin}): opłata roczna TER ${etf.ter}%, indeks ${etf.indexTracked}, wykres notowań i dostępność w Polsce.`,
  } : null);

  useEffect(() => {
    if (!etf) return;
    let cancelled = false;
    fetchStooq(etf.stooq).then((q) => {
      if (!cancelled) setQuote(q);
    });
    return () => { cancelled = true; };
  }, [etf]);

  if (!etf) return <NotFoundPage theme={theme} />;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${etf.name} (${etf.ticker})`,
    description: etf.description,
    url: `${SITE_URL}/etf/${etf.slug}`,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/etf" style={{ color: theme.textSecondary, textDecoration: "none" }}>Fundusze ETF</Link>
        {" / "}
        {etf.ticker}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 12, fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.accent, marginBottom: 4 }}>
            {etf.ticker} · {etf.isin}
          </div>
          <h1 style={{ fontSize: 25, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
            {etf.name}
          </h1>
          <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0, maxWidth: 740, lineHeight: 1.6 }}>
            {etf.description}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700, color: theme.textBright }}>
            {quote?.close != null ? `${fmt(quote.close)} ${etf.currency}` : "b.d."}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: quote?.change24h != null ? changeColor(quote.change24h, theme) : theme.textMuted }}>
            {quote?.change24h != null ? `24h: ${changeFmt(quote.change24h)}` : ""}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 20 }}>
        {[
          { label: "Koszt roczny (TER)", value: `${fmt(etf.ter, 2)}%` },
          { label: "Dywidendy", value: etf.distribution === "Acc" ? "Akumulujący (Acc)" : "Dystrybucyjny (Dist)" },
          { label: "Śledzony indeks", value: etf.indexTracked },
          { label: "Dostawca", value: etf.provider },
          { label: "Domicyl / Waluta", value: `${etf.domicile} · ${etf.currency}` },
          { label: "Replikacja", value: etf.replication },
        ].map((m) => (
          <div key={m.label} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
            <div style={{ fontSize: 11, color: theme.textMuted }}>{m.label}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{m.value}</div>
          </div>
        ))}
      </div>

      <InteractiveChartCard
        symbol={etf.stooq}
        title={`Wykres notowań ${etf.ticker}`}
        assetLabel={etf.ticker}
        unit={etf.currency}
        theme={theme}
        defaultRange="1R"
        enableBenchmark
        benchmarkSymbol="sp500"
        benchmarkLabel="S&P 500"
        fallbackChange24h={quote?.change24h}
        cardStyle={{ marginBottom: 20 }}
      />

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 18, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>Gdzie kupić {etf.ticker} w Polsce?</h2>
        <p style={{ fontSize: 13.5, color: theme.textSecondary, margin: "0 0 10px", lineHeight: 1.6 }}>
          Przykładowe domy maklerskie udostępniające ten fundusz (zestawienie przykładowe, niewyczerpujące): <strong>{etf.brokersPL.join(", ")}</strong>. Przed zawarciem transakcji zweryfikuj aktualną ofertę brokera oraz oficjalny dokument KID (Key Information Document) emitenta.
        </p>
        <p style={{ fontSize: 11.5, color: theme.textMuted, margin: "0 0 10px", lineHeight: 1.5 }}>
          Stan parametrów funduszu (TER, ISIN, replikacja): grudzień 2026 (16.12.2026) — dane mają charakter orientacyjny, a notowania mogą być opóźnione o min. 15 minut. Oficjalne informacje sprawdzaj w dokumencie KID emitenta oraz na{" "}
          <a href="https://www.gpw.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GPW.pl</a>. Materiał nie stanowi rekomendacji inwestycyjnej ani oferty w rozumieniu art. 66 KC.
        </p>
        <Link to="/kalkulator-ike-ikze-oki" style={{ fontSize: 13, fontWeight: 600, color: theme.accent, textDecoration: "none" }}>
          Oblicz oszczędność podatkową na IKE / IKZE / OKI →
        </Link>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ETFS.filter((x) => x.slug !== etf.slug).slice(0, 8).map((x) => (
          <Link
            key={x.slug}
            to={`/etf/${x.slug}`}
            style={{
              padding: "6px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, fontSize: 12.5, color: theme.textBright, textDecoration: "none", fontFamily: "var(--font-mono)",
            }}
          >
            {x.ticker}
          </Link>
        ))}
      </div>
    </div>
  );
}
