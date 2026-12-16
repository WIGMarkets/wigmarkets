import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { getSectorBySlug, getAllSectors, isIndexableSector } from "../data/sectors.js";
import { fmt, fmtCap, changeFmt, changeColor } from "../lib/formatters.js";
import StockLogo from "../components/StockLogo.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

export default function SectorDetailPage({ theme, liveStocks = [], prices = {}, changes = {} }) {
  const { slug } = useParams();
  const sector = getSectorBySlug(slug);

  useSEO(sector ? {
    path: `/sektory/${sector.slug}`,
    title: `Sektor ${sector.name} GPW — lista spółek | WIGmarkets.pl`,
    description: `Wszystkie spółki z sektora ${sector.name} na GPW (${sector.companies.length} firm): aktualne kursy, kapitalizacja, wskaźnik P/E oraz stopa dywidendy.`,
    robots: isIndexableSector(sector) ? undefined : "noindex, follow",
  } : null);

  const rows = useMemo(() => {
    if (!sector) return [];
    const byTicker = new Map(liveStocks.map((s) => [s.ticker, s]));
    return sector.companies
      .map((c) => {
        const live = byTicker.get(c.ticker) || {};
        return {
          ...c,
          cap: live.cap || 0,
          pe: live.pe ?? null,
          div: live.div ?? null,
          price: prices[c.ticker] ?? null,
          change24h: changes[c.ticker]?.change24h ?? null,
        };
      })
      .sort((a, b) => (b.cap || 0) - (a.cap || 0));
  }, [sector, liveStocks, prices, changes]);

  if (!sector) return <NotFoundPage theme={theme} />;

  const totalCap = rows.reduce((acc, r) => acc + (r.cap || 0), 0);
  const peList = rows.filter((r) => r.pe > 0 && r.pe < 100).map((r) => r.pe);
  const avgPe = peList.length ? peList.reduce((a, b) => a + b, 0) / peList.length : null;
  const otherSectors = getAllSectors().filter((s) => s.slug !== sector.slug).slice(0, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Spółki GPW z sektora ${sector.name}`,
    url: `${SITE_URL}/sektory/${sector.slug}`,
    itemListElement: rows.slice(0, 30).map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${r.name} (${r.ticker})`,
      url: `${SITE_URL}/spolka/${r.ticker}`,
    })),
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
        {" / "}
        <Link to="/sektory" style={{ color: theme.textSecondary, textDecoration: "none" }}>Sektory</Link>
        {" / "}
        {sector.name}
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
        Sektor {sector.name} — spółki GPW ({rows.length})
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.6, margin: "0 0 20px", maxWidth: 860 }}>
        {sector.description}
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <Stat label="Liczba spółek" value={String(rows.length)} theme={theme} />
        <Stat label="Łączna kapitalizacja" value={totalCap > 0 ? fmtCap(totalCap) : "b.d."} theme={theme} />
        <Stat label="Średnie P/E" value={avgPe != null ? `${fmt(avgPe, 1)}x` : "b.d."} theme={theme} />
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto", marginBottom: 28 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Spółka</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Indeks</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Kurs</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Zmiana 24h</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Kapitalizacja</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>P/E</th>
              <th style={{ textAlign: "right", padding: "12px 14px" }}>Dywidenda</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ticker} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "12px 14px" }}>
                  <Link to={`/spolka/${r.ticker}`} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit" }}>
                    <StockLogo ticker={r.ticker} size={28} sector={r.sector} />
                    <div>
                      <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{r.ticker}</div>
                      <div style={{ fontSize: 12, color: theme.textSecondary }}>{r.name}</div>
                    </div>
                  </Link>
                </td>
                <td style={{ padding: "12px 10px", fontSize: 12, color: theme.textMuted }}>{r.index}</td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>
                  {r.price != null ? `${fmt(r.price)} zł` : "b.d."}
                </td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: r.change24h != null ? changeColor(r.change24h, theme) : theme.textMuted }}>
                  {r.change24h != null ? changeFmt(r.change24h) : "b.d."}
                </td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>
                  {r.cap > 0 ? fmtCap(r.cap) : "b.d."}
                </td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>
                  {r.pe != null ? `${fmt(r.pe, 1)}x` : "b.d."}
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>
                  {r.div != null ? `${fmt(r.div, 1)}%` : "b.d."}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>Pozostałe sektory GPW</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {otherSectors.map((s) => (
            <Link
              key={s.slug}
              to={`/sektory/${s.slug}`}
              style={{
                padding: "7px 12px", background: theme.bgCard, border: `1px solid ${theme.border}`,
                borderRadius: 4, fontSize: 13, color: theme.textBright, textDecoration: "none",
              }}
            >
              {s.name} ({s.companies.length})
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, theme }) {
  return (
    <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: "10px 14px" }}>
      <div style={{ fontSize: 11, color: theme.textMuted }}>{label}</div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright }}>{value}</div>
    </div>
  );
}
