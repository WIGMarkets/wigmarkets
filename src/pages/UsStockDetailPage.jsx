import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getUsStockByTicker, US_STOCKS } from "../data/us-stocks.js";
import { fetchStooq, fetchHistory, fetchFundamentals } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import LargeChart from "../components/LargeChart.jsx";
import CommunityPulse from "../components/CommunityPulse.jsx";

export default function UsStockDetailPage({ theme }) {
  const { ticker } = useParams();
  const stock = getUsStockByTicker(ticker);

  const [quote, setQuote] = useState(null);
  const [usdPln, setUsdPln] = useState(null);
  const [history, setHistory] = useState(null);
  const [fundamentals, setFundamentals] = useState(null);

  useSEO(stock ? {
    path: `/akcje-usa/${stock.ticker}`,
    title: `${stock.name} (${stock.ticker}) — kurs akcji USA, wykres i wycena | WIGmarkets.pl`,
    description: `Aktualny kurs akcji ${stock.name} (${stock.ticker}) na giełdzie ${stock.exchange} w USD i przeliczeniu na PLN, wykres historyczny oraz wskaźniki P/E i kapitalizacja.`,
  } : null);

  useEffect(() => {
    if (!stock) return;
    let cancelled = false;
    Promise.all([
      fetchStooq(stock.stooq),
      fetchStooq("usdpln"),
      fetchHistory(stock.stooq),
      fetchFundamentals(stock.stooq),
    ]).then(([q, fx, h, f]) => {
      if (!cancelled) {
        setQuote(q);
        setUsdPln(fx?.close ?? null);
        setHistory(h?.prices || []);
        setFundamentals(f);
      }
    });
    return () => { cancelled = true; };
  }, [stock]);

  if (!stock) return <Navigate to="/akcje-usa" replace />;

  const qData = fundamentals?.quote || {};
  const plnPrice = quote?.close != null && usdPln != null ? quote.close * usdPln : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Corporation",
    name: stock.name,
    tickerSymbol: `${stock.exchange}:${stock.ticker}`,
    url: `${SITE_URL}/akcje-usa/${stock.ticker}`,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/akcje-usa" style={{ color: theme.textSecondary, textDecoration: "none" }}>Akcje USA</Link>
        {" / "}
        {stock.ticker}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 12, fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.accent, marginBottom: 4 }}>
            {stock.exchange}:{stock.ticker} · {stock.sector}
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 6px" }}>
            {stock.name} ({stock.ticker}) — kurs akcji i analiza
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700, color: theme.textBright }}>
            {quote?.close != null ? `${fmt(quote.close)} USD` : "b.d."}
          </div>
          {plnPrice != null && (
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: theme.textSecondary }}>
              ok. {fmt(plnPrice, 2)} zł (przy USD/PLN {fmt(usdPln, 2)})
            </div>
          )}
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: quote?.change24h != null ? changeColor(quote.change24h, theme) : theme.textMuted }}>
            {quote?.change24h != null ? `24h: ${changeFmt(quote.change24h)}` : ""}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 20 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
          <div style={{ fontSize: 11, color: theme.textMuted }}>Kapitalizacja (USD)</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {qData.marketCap ? `${fmt(qData.marketCap / 1e9, 1)} mld $` : "b.d."}
          </div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
          <div style={{ fontSize: 11, color: theme.textMuted }}>Wskaźnik P/E</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {qData.trailingPE != null ? `${fmt(qData.trailingPE, 1)}x` : "b.d."}
          </div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
          <div style={{ fontSize: 11, color: theme.textMuted }}>Zakres 52 tyg.</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {qData.fiftyTwoWeekLow != null && qData.fiftyTwoWeekHigh != null
              ? `${fmt(qData.fiftyTwoWeekLow)} – ${fmt(qData.fiftyTwoWeekHigh)}`
              : "b.d."}
          </div>
        </div>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 18, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Wykres kursu {stock.ticker} (USD)</h2>
        {history && history.length > 1 ? (
          <LargeChart data={history.slice(-90)} color={quote?.change24h >= 0 ? theme.green : theme.red} theme={theme} unit="USD" />
        ) : (
          <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: theme.textMuted, fontSize: 13 }}>
            Ładowanie wykresu…
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {US_STOCKS.filter((x) => x.ticker !== stock.ticker).slice(0, 10).map((x) => (
          <Link
            key={x.ticker}
            to={`/akcje-usa/${x.ticker}`}
            style={{
              padding: "6px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, fontSize: 12.5, color: theme.textBright, textDecoration: "none", fontFamily: "var(--font-mono)",
            }}
          >
            {x.ticker}
          </Link>
        ))}
      </div>

      <CommunityPulse symbol={stock.ticker} name={stock.name} theme={theme} />
    </div>
  );
}
