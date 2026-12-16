import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { getCommodityBySlug, COMMODITY_PAGES } from "../data/commodities-meta.js";
import { fetchStooq } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import InteractiveChartCard from "../components/InteractiveChartCard.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

export default function CommodityDetailPage({ theme }) {
  const { slug } = useParams();
  const item = getCommodityBySlug(slug);

  const [quote, setQuote] = useState(null);
  const [usdPln, setUsdPln] = useState(null);

  useSEO(item ? {
    path: `/surowce/${item.slug}`,
    title: item.seoTitle,
    description: item.seoDescription,
  } : null);

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    Promise.all([fetchStooq(item.stooq), fetchStooq("usdpln")]).then(([q, fx]) => {
      if (!cancelled) {
        setQuote(q);
        setUsdPln(fx?.close ?? null);
      }
    });
    return () => { cancelled = true; };
  }, [item]);

  if (!item) return <NotFoundPage theme={theme} />;

  const plnPrice = quote?.close != null && usdPln != null ? quote.close * usdPln : null;

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/surowce" style={{ color: theme.textSecondary, textDecoration: "none" }}>Surowce</Link>
        {" / "}
        {item.name}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 6px" }}>
            {item.name} ({item.ticker}) — cena i wykres (dane opóźnione)
          </h1>
          <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0, maxWidth: 720, lineHeight: 1.55 }}>
            {item.description}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700, color: theme.textBright }}>
            {quote?.close != null ? `${fmt(quote.close)} ${item.unit}` : "b.d."}
          </div>
          {plnPrice != null && (
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: theme.textSecondary }}>
              ok. {fmt(plnPrice, 2)} zł ({item.unit.replace("USD", "PLN")})
            </div>
          )}
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: quote?.change24h != null ? changeColor(quote.change24h, theme) : theme.textMuted }}>
            {quote?.change24h != null ? `24h: ${changeFmt(quote.change24h)}` : ""}
          </div>
        </div>
      </div>

      <InteractiveChartCard
        symbol={item.stooq}
        title={`Wykres notowań ${item.name}`}
        assetLabel={item.ticker}
        unit={item.unit}
        theme={theme}
        defaultRange="3M"
        fallbackChange24h={quote?.change24h}
        cardStyle={{ marginBottom: 20 }}
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {COMMODITY_PAGES.filter((c) => c.slug !== item.slug).map((c) => (
          <Link
            key={c.slug}
            to={`/surowce/${c.slug}`}
            style={{
              padding: "6px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, fontSize: 12.5, color: theme.textBright, textDecoration: "none",
            }}
          >
            {c.name} ({c.ticker})
          </Link>
        ))}
      </div>
    </div>
  );
}
