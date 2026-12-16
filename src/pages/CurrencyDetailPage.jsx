import { useEffect, useState, useMemo } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getCurrencyBySlug, getConversionBySlug, CURRENCY_PAGES } from "../data/currencies-meta.js";
import { fetchHistory, fetchNbpRates, fetchStooq } from "../lib/api.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import LargeChart from "../components/LargeChart.jsx";

export default function CurrencyDetailPage({ theme, isConversion = false }) {
  const { slug, amountSlug } = useParams();
  const conv = isConversion ? getConversionBySlug(amountSlug) : null;
  const currency = isConversion
    ? (conv ? getCurrencyBySlug(conv.parentSlug) : null)
    : getCurrencyBySlug(slug);

  const [quote, setQuote] = useState(null);
  const [history, setHistory] = useState(null);
  const [nbp, setNbp] = useState(null);
  const [calcAmount, setCalcAmount] = useState(conv?.amount || 100);

  useEffect(() => {
    if (!currency) return;
    let cancelled = false;
    setCalcAmount(conv?.amount || 100);
    Promise.all([
      fetchStooq(currency.stooq),
      fetchHistory(currency.stooq),
      fetchNbpRates(),
    ]).then(([q, h, n]) => {
      if (!cancelled) {
        setQuote(q);
        setHistory(h?.prices || []);
        setNbp(n);
      }
    });
    return () => { cancelled = true; };
  }, [currency, conv?.amount]);

  const nbpEntry = useMemo(
    () => (currency ? (nbp?.ratesA || []).find((r) => r.code === currency.code) || null : null),
    [nbp, currency]
  );

  const pageTitle = currency
    ? (conv
      ? `Ile to ${conv.amount} ${conv.code} na PLN? Przelicznik ${conv.code}/PLN | WIGmarkets.pl`
      : currency.seoTitle)
    : "";
  const pageDesc = currency
    ? (conv
      ? `Sprawdź ile złotych kosztuje ${conv.amount} ${conv.code} według aktualnego kursu ${currency.pairName} i tabeli średniej NBP.`
      : currency.seoDescription)
    : "";
  const pagePath = currency ? (conv ? `/waluty/przelicznik/${conv.slug}` : `/waluty/${currency.slug}`) : "/waluty";

  useSEO(currency ? { path: pagePath, title: pageTitle, description: pageDesc } : null);

  if (!currency) return <Navigate to="/waluty" replace />;

  const liveRate = quote?.close ?? nbpEntry?.mid ?? null;

  const tableAmounts = [1, 5, 10, 50, 100, 500, 1000, 5000];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: pageTitle,
    url: `${SITE_URL}${pagePath}`,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/waluty" style={{ color: theme.textSecondary, textDecoration: "none" }}>Waluty</Link>
        {" / "}
        {currency.pairName}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 6px" }}>
            {conv ? `${conv.amount} ${conv.code} na PLN — przelicznik i kurs ${currency.pairName}` : `${currency.name} (${currency.pairName}) — kurs na żywo i NBP`}
          </h1>
          <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0, maxWidth: 720, lineHeight: 1.55 }}>
            {currency.description}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 30, fontWeight: 700, color: theme.textBright, fontVariantNumeric: "tabular-nums" }}>
            {liveRate != null ? fmt(liveRate, 4) : "b.d."}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: quote?.change24h != null ? changeColor(quote.change24h, theme) : theme.textMuted }}>
            {quote?.change24h != null ? `24h: ${changeFmt(quote.change24h)}` : "Kurs orientacyjny"}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
          <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase" }}>Kurs Forex</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {quote?.close != null ? fmt(quote.close, 4) : "b.d."}
          </div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
          <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase" }}>Kurs średni NBP (Tabela A)</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {nbpEntry?.mid != null ? `${fmt(nbpEntry.mid, 4)} zł` : "b.d."}
          </div>
        </div>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
          <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase" }}>Przelicznik szybki</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
            {liveRate != null ? `${calcAmount} ${currency.code} = ${fmt(calcAmount * liveRate, 2)} zł` : "b.d."}
          </div>
        </div>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 18, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>Wykres kursu {currency.pairName}</h2>
        {history && history.length > 1 ? (
          <LargeChart data={history.slice(-90)} color={quote?.change24h >= 0 ? theme.green : theme.red} theme={theme} unit="" />
        ) : (
          <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: theme.textMuted, fontSize: 13 }}>
            Ładowanie wykresu historycznego…
          </div>
        )}
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 18, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Tabela przeliczeń {currency.code} na PLN
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, fontSize: 13 }}>
          <span>Własna kwota ({currency.code}):</span>
          <input
            type="number"
            min={0}
            value={calcAmount}
            onChange={(e) => setCalcAmount(Math.max(0, Number(e.target.value) || 0))}
            style={{ width: 120, padding: "6px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontFamily: "var(--font-mono)" }}
          />
          <strong style={{ fontFamily: "var(--font-mono)", color: theme.textBright }}>
            = {liveRate != null ? `${fmt(calcAmount * liveRate, 2)} zł` : "b.d."}
          </strong>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Kwota w {currency.code}</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Wartość wg Forex</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Wartość wg NBP</th>
              </tr>
            </thead>
            <tbody>
              {tableAmounts.map((amt) => (
                <tr key={amt} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "8px 10px", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{amt} {currency.code}</td>
                  <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textBright }}>
                    {quote?.close != null ? `${fmt(amt * quote.close, 2)}` : "b.d."}
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>
                    {nbpEntry?.mid != null ? `${fmt(amt * nbpEntry.mid, 2)} zł` : "b.d."}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {CURRENCY_PAGES.filter((c) => c.slug !== currency.slug).map((c) => (
          <Link
            key={c.slug}
            to={`/waluty/${c.slug}`}
            style={{
              padding: "6px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
              borderRadius: 4, fontSize: 12.5, color: theme.textBright, textDecoration: "none",
            }}
          >
            {c.pairName}
          </Link>
        ))}
      </div>
    </div>
  );
}
