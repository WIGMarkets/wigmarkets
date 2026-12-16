import { useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { GPW_COMPANIES } from "../data/gpw-companies.js";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fmt, fmtCap, changeFmt, changeColor } from "../lib/formatters.js";

export const POPULAR_COMPARE_PAIRS = [
  { pair: "pko-vs-peo", label: "PKO BP vs Bank Pekao" },
  { pair: "pkn-vs-kgh", label: "PKN Orlen vs KGHM" },
  { pair: "cdr-vs-11b", label: "CD Projekt vs 11 bit studios" },
  { pair: "dnp-vs-zab", label: "Dino Polska vs Żabka" },
  { pair: "lpp-vs-mdv", label: "LPP vs Modivo (CCC)" },
  { pair: "ebp-vs-ing", label: "Erste Bank Polska vs ING BSK" },
  { pair: "xtb-vs-gpw", label: "XTB vs GPW" },
  { pair: "alr-vs-mbk", label: "Alior Bank vs mBank" },
  { pair: "pge-vs-tpe", label: "PGE vs Tauron" },
  { pair: "ale-vs-pzu", label: "Allegro vs PZU" },
  { pair: "acp-vs-cdr", label: "Asseco Poland vs CD Projekt" },
  { pair: "bdx-vs-dom", label: "Budimex vs Dom Development" },
];

export default function CompareStocksPage({ theme, liveStocks = [], prices = {}, changes = {} }) {
  const { pair } = useParams();
  const navigate = useNavigate();

  const parsed = useMemo(() => {
    if (!pair) return ["PKO", "PEO"];
    const m = pair.toUpperCase().split("-VS-");
    if (m.length === 2 && m[0] && m[1]) return m;
    return ["PKO", "PEO"];
  }, [pair]);

  const [tickerA, setTickerA] = useState(parsed[0]);
  const [tickerB, setTickerB] = useState(parsed[1]);

  const stockMap = useMemo(() => {
    const map = new Map(GPW_COMPANIES.map((c) => [c.ticker, { ...c }]));
    for (const s of liveStocks) {
      map.set(s.ticker, { ...(map.get(s.ticker) || {}), ...s });
    }
    return map;
  }, [liveStocks]);

  const a = stockMap.get(parsed[0]) || stockMap.get("PKO");
  const b = stockMap.get(parsed[1]) || stockMap.get("PEO");

  const canonicalPairs = useMemo(() => new Set(POPULAR_COMPARE_PAIRS.map(p => p.pair)), []);
  const pairLower = pair ? pair.toLowerCase() : null;
  const isCanonicalPair = !pairLower || canonicalPairs.has(pairLower);

  const rawPairTitle = `${a.name} (${a.ticker}) vs ${b.name} (${b.ticker}) | WIGmarkets.pl`;
  const pairTitle = rawPairTitle.length <= 65
    ? rawPairTitle
    : `${a.ticker} vs ${b.ticker} — porównanie spółek GPW | WIGmarkets.pl`;

  useSEO({
    path: pairLower ? `/porownaj/${pairLower}` : "/porownaj",
    title: pairLower
      ? pairTitle
      : "Porównywarka spółek GPW — zestawienie 1 na 1 | WIGmarkets.pl",
    description: pairLower
      ? `Porównanie akcji ${a.name} (${a.ticker}) i ${b.name} (${b.ticker}): kurs, zmiana 24h/7d, kapitalizacja, wskaźnik P/E oraz stopa dywidendy.`
      : "Porównaj dwie dowolne spółki z GPW w Warszawie obok siebie: kursy, kapitalizacja, P/E, dywidendy i stopy zwrotu.",
    robots: isCanonicalPair ? undefined : "noindex, follow",
  });

  const handleCompare = (nextA, nextB) => {
    setTickerA(nextA);
    setTickerB(nextB);
    navigate(`/porownaj/${nextA.toLowerCase()}-vs-${nextB.toLowerCase()}`);
  };

  const rows = [
    {
      label: "Kurs akcji",
      va: prices[a.ticker] != null ? `${fmt(prices[a.ticker])} zł` : "b.d.",
      vb: prices[b.ticker] != null ? `${fmt(prices[b.ticker])} zł` : "b.d.",
    },
    {
      label: "Zmiana 24h",
      va: changes[a.ticker]?.change24h != null ? changeFmt(changes[a.ticker].change24h) : "b.d.",
      vb: changes[b.ticker]?.change24h != null ? changeFmt(changes[b.ticker].change24h) : "b.d.",
      ca: changes[a.ticker]?.change24h != null ? changeColor(changes[a.ticker].change24h, theme) : theme.textMuted,
      cb: changes[b.ticker]?.change24h != null ? changeColor(changes[b.ticker].change24h, theme) : theme.textMuted,
    },
    {
      label: "Zmiana 7d",
      va: changes[a.ticker]?.change7d != null ? changeFmt(changes[a.ticker].change7d) : "b.d.",
      vb: changes[b.ticker]?.change7d != null ? changeFmt(changes[b.ticker].change7d) : "b.d.",
      ca: changes[a.ticker]?.change7d != null ? changeColor(changes[a.ticker].change7d, theme) : theme.textMuted,
      cb: changes[b.ticker]?.change7d != null ? changeColor(changes[b.ticker].change7d, theme) : theme.textMuted,
    },
    {
      label: "Kapitalizacja",
      va: a.cap > 0 ? fmtCap(a.cap) : "b.d.",
      vb: b.cap > 0 ? fmtCap(b.cap) : "b.d.",
    },
    {
      label: "Wskaźnik P/E (C/Z)",
      va: a.pe != null ? `${fmt(a.pe, 1)}x` : "b.d.",
      vb: b.pe != null ? `${fmt(b.pe, 1)}x` : "b.d.",
    },
    {
      label: "Stopa dywidendy",
      va: a.div != null ? `${fmt(a.div, 2)}%` : "b.d.",
      vb: b.div != null ? `${fmt(b.div, 2)}%` : "b.d.",
    },
    { label: "Sektor", va: a.sector || "GPW", vb: b.sector || "GPW" },
    { label: "Indeks", va: a.index || "WIG", vb: b.index || "WIG" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${a.name} vs ${b.name}`,
    url: `${SITE_URL}${pair ? `/porownaj/${pair.toLowerCase()}` : "/porownaj"}`,
  };

  const selectStyle = {
    padding: "9px 12px",
    borderRadius: 4,
    border: `1px solid ${theme.borderInput}`,
    background: theme.bgInput,
    color: theme.textBright,
    fontFamily: "var(--font-ui)",
    fontSize: 13,
    minWidth: 220,
  };

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Porównywarka spółek
      </div>

      <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        {a.name} ({a.ticker}) vs {b.name} ({b.ticker})
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 20px", lineHeight: 1.6 }}>
        Bezpośrednie zestawienie wyceny, kapitalizacji, dynamiki kursu oraz dywidend dwóch spółek notowanych na GPW.
      </p>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16, marginBottom: 20, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <select value={tickerA} onChange={(e) => handleCompare(e.target.value, tickerB)} style={selectStyle}>
          {GPW_COMPANIES.map((c) => (
            <option key={c.ticker} value={c.ticker}>{c.ticker} — {c.name}</option>
          ))}
        </select>
        <span style={{ fontWeight: 700, color: theme.textMuted, fontSize: 13 }}>vs</span>
        <select value={tickerB} onChange={(e) => handleCompare(tickerA, e.target.value)} style={selectStyle}>
          {GPW_COMPANIES.map((c) => (
            <option key={c.ticker} value={c.ticker}>{c.ticker} — {c.name}</option>
          ))}
        </select>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto", marginBottom: 28 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, background: theme.bgCardAlt }}>
              <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, color: theme.textMuted, textTransform: "uppercase" }}>Parametr</th>
              <th style={{ textAlign: "right", padding: "12px 16px" }}>
                <Link to={`/spolka/${a.ticker}`} style={{ color: theme.textBright, textDecoration: "none" }}>{a.name} ({a.ticker})</Link>
              </th>
              <th style={{ textAlign: "right", padding: "12px 16px" }}>
                <Link to={`/spolka/${b.ticker}`} style={{ color: theme.textBright, textDecoration: "none" }}>{b.name} ({b.ticker})</Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "12px 16px", color: theme.textSecondary }}>{r.label}</td>
                <td style={{ padding: "12px 16px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: r.ca || theme.textBright }}>{r.va}</td>
                <td style={{ padding: "12px 16px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: r.cb || theme.textBright }}>{r.vb}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Popularne porównania spółek GPW
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
          {POPULAR_COMPARE_PAIRS.map((p) => (
            <Link
              key={p.pair}
              to={`/porownaj/${p.pair}`}
              style={{
                padding: "10px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
                borderRadius: 4, textDecoration: "none", color: theme.textBright, fontSize: 13, fontWeight: 500,
              }}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
