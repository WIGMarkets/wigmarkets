import { useState, useEffect, useMemo } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { GPW_COMPANIES } from "../data/gpw-companies.js";
import { DIVIDENDS } from "../data/dividends.js";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fetchHistory, fetchFundamentals, fetchMarketNews, fetchEspiFilings } from "../lib/api.js";
import { fmt, changeFmt, changeColor, calculateRSI, calculateSMA, calculateMACD } from "../lib/formatters.js";
import StockSubNav from "../components/stock/StockSubNav.jsx";
import StockLogo from "../components/StockLogo.jsx";
import FinancialBarChart from "../components/FinancialBarChart.jsx";
import InteractiveChartCard from "../components/InteractiveChartCard.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

const VALID_TABS = new Set(["dywidenda", "wyniki-finansowe", "analiza-techniczna", "wiadomosci"]);
const CURRENT_YEAR = new Date().getFullYear();

export default function StockSubPage({ theme, prices = {}, changes = {}, liveStocks = [] }) {
  const { ticker, subtab } = useParams();
  const upper = ticker?.toUpperCase();
  const tab = subtab?.toLowerCase();
  const isLegacy = upper === "CCC" || upper === "SPL";
  const isValidTab = VALID_TABS.has(tab);

  const company = useMemo(
    () => liveStocks.find((s) => s.ticker === upper) || GPW_COMPANIES.find((c) => c.ticker === upper) || null,
    [liveStocks, upper]
  );

  const sym = company ? (company.stooq || upper.toLowerCase()) : "";
  const price = prices[upper] ?? null;
  const c24h = changes[upper]?.change24h ?? null;

  const [history, setHistory] = useState(null);
  const [fundamentals, setFundamentals] = useState(null);
  const [news, setNews] = useState([]);
  const [espi, setEspi] = useState([]);
  const [divShares, setDivShares] = useState(100);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company || !isValidTab || isLegacy) return;
    let cancelled = false;
    setLoading(true);
    if (tab === "analiza-techniczna") {
      fetchHistory(sym).then((d) => {
        if (!cancelled) { setHistory(d?.prices || []); setLoading(false); }
      });
    } else if (tab === "wyniki-finansowe") {
      fetchFundamentals(sym).then((d) => {
        if (!cancelled) { setFundamentals(d); setLoading(false); }
      });
    } else if (tab === "wiadomosci") {
      Promise.all([
        fetchMarketNews(`${company.name} ${upper} GPW`, 15),
        fetchEspiFilings(upper, 15),
      ]).then(([n, e]) => {
        if (!cancelled) {
          setNews(n?.articles || []);
          setEspi(e?.items || []);
          setLoading(false);
        }
      });
    } else {
      setLoading(false);
    }
    return () => { cancelled = true; };
  }, [sym, tab, company, upper, isValidTab, isLegacy]);

  const divRows = useMemo(
    () => DIVIDENDS.filter((d) => d.ticker === upper).sort((a, b) => String(b.exDate).localeCompare(String(a.exDate))),
    [upper]
  );
  const latestDiv = divRows[0] || null;

  const rsi = useMemo(() => calculateRSI(history), [history]);
  const closes = useMemo(() => (history ? history.map((p) => p.close) : []), [history]);
  const sma50 = useMemo(() => calculateSMA(closes, 50), [closes]);
  const sma200 = useMemo(() => calculateSMA(closes, 200), [closes]);
  const macd = useMemo(() => calculateMACD(history), [history]);

  const compName = company?.name || upper;
  const seoMeta = {
    dywidenda: {
      title: `${compName} (${upper}) dywidenda ${CURRENT_YEAR} — historia wypłat | WIGmarkets.pl`,
      description: `Sprawdź dywidendę spółki ${compName} (${upper}): wysokość wypłaty na akcję, stopa dywidendy, dzień ustalenia i wypłaty oraz historia dywidend GPW.`,
      h1: `${compName} (${upper}) — dywidenda i historia wypłat`,
    },
    "wyniki-finansowe": {
      title: `${compName} (${upper}) wyniki finansowe — przychody, zysk | WIGmarkets.pl`,
      description: `Wyniki finansowe ${compName} (${upper}): przychody roczne, zysk netto, EBITDA, EPS, wartość księgowa oraz wskaźniki zadłużenia na GPW.`,
      h1: `${compName} (${upper}) — wyniki finansowe`,
    },
    "analiza-techniczna": {
      title: `${compName} (${upper}) analiza techniczna — RSI, SMA, MACD | WIGmarkets.pl`,
      description: `Analiza techniczna akcji ${compName} (${upper}) na GPW: wskaźnik RSI(14), średnie kroczące SMA50 i SMA200, MACD oraz sygnały trendu.`,
      h1: `${compName} (${upper}) — analiza techniczna`,
    },
    wiadomosci: {
      title: `${compName} (${upper}) wiadomości i ESPI/EBI | WIGmarkets.pl`,
      description: `Najnowsze wiadomości rynkowe oraz oficjalne komunikaty ESPI/EBI dla spółki ${compName} (${upper}) notowanej na GPW w Warszawie.`,
      h1: `${compName} (${upper}) — wiadomości i komunikaty ESPI`,
    },
  }[tab] || { title: "", description: "", h1: "" };

  const shouldNoIndex = tab === "dywidenda" && !latestDiv;

  useSEO(company && isValidTab && !isLegacy ? {
    path: `/spolka/${upper}/${tab}`,
    title: seoMeta.title,
    description: seoMeta.description,
    image: `${SITE_URL}/api/og?type=stock&ticker=${upper}`,
    robots: shouldNoIndex ? "noindex, follow" : undefined,
  } : null);

  if (upper === "CCC") return <Navigate to={`/spolka/MDV/${tab || ""}`} replace />;
  if (upper === "SPL") return <Navigate to={`/spolka/EBP/${tab || ""}`} replace />;
  if (!isValidTab || !company) return <NotFoundPage theme={theme} />;

  const cardStyle = {
    background: theme.bgCard,
    border: `1px solid ${theme.border}`,
    borderRadius: 4,
    padding: 20,
    marginBottom: 18,
  };

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "18px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <StockLogo ticker={upper} size={38} sector={company.sector} />
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: theme.textBright, margin: 0 }}>{seoMeta.h1}</h1>
            <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>{upper}</span>
              {" · GPW · "}
              {company.sector}
              {company.index ? ` · ${company.index}` : ""}
            </div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: theme.textBright, fontVariantNumeric: "tabular-nums" }}>
            {price != null ? `${fmt(price)} zł` : "b.d."}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: c24h != null ? changeColor(c24h, theme) : theme.textMuted }}>
            {c24h != null ? changeFmt(c24h) : "b.d."}
          </div>
        </div>
      </div>

      <StockSubNav ticker={upper} activeTab={tab} theme={theme} />

      {tab === "dywidenda" && (
        <>
          <div style={cardStyle}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
              Podsumowanie dywidendowe {upper}
            </h2>
            {latestDiv ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 16 }}>
                  <MetricBox label="Ostatnia dywidenda" value={`${fmt(latestDiv.divPerShare)} zł`} theme={theme} />
                  <MetricBox label="Stopa dywidendy" value={`${fmt(latestDiv.divYield, 1)}%`} theme={theme} />
                  <MetricBox label="Dzień dywidendy" value={latestDiv.exDate} theme={theme} />
                  <MetricBox label="Dzień wypłaty" value={latestDiv.payDate || "b.d."} theme={theme} />
                  <MetricBox label="Seria wypłat" value={`${latestDiv.streak || 1} lat`} theme={theme} />
                  <MetricBox label="Status" value={latestDiv.status || "b.d."} theme={theme} />
                </div>

                <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14, marginTop: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, marginBottom: 8 }}>
                    Szybki kalkulator dochodu z dywidendy {upper}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      Liczba akcji:
                      <input
                        type="number"
                        min={1}
                        value={divShares}
                        onChange={(e) => setDivShares(Math.max(1, Number(e.target.value) || 0))}
                        style={{
                          width: 96, padding: "6px 8px", borderRadius: 4,
                          border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
                          fontFamily: "var(--font-mono)",
                        }}
                      />
                    </label>
                    <span>
                      Brutto: <strong style={{ fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(divShares * latestDiv.divPerShare)} zł</strong>
                    </span>
                    <span>
                      Netto (po 19% Belki): <strong style={{ fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(divShares * latestDiv.divPerShare * 0.81)} zł</strong>
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0 }}>
                Spółka {company.name} ({upper}) nie posiada w bieżącej bazie zarejestrowanych wypłat dywidendy za okres 2025–2026.{" "}
                <Link to="/dywidendy" style={{ color: theme.accent }}>Zobacz pełny kalendarz dywidend GPW</Link>.
              </p>
            )}
          </div>

          {latestDiv?.history?.length > 0 && (
            <div style={cardStyle}>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
                Historia dywidend {company.name}
              </h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                      <th style={{ textAlign: "left", padding: "8px 10px" }}>Rok obrotowy</th>
                      <th style={{ textAlign: "right", padding: "8px 10px" }}>Dywidenda / akcję</th>
                      <th style={{ textAlign: "right", padding: "8px 10px" }}>Stopa dywidendy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestDiv.history.map((h) => (
                      <tr key={h.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                        <td style={{ padding: "10px", fontFamily: "var(--font-mono)" }}>{h.year}</td>
                        <td style={{ padding: "10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(h.amount)} zł</td>
                        <td style={{ padding: "10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(h.yield, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "wyniki-finansowe" && (
        <div style={cardStyle}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>
            Dane fundamentalne i sprawozdawcze {upper}
          </h2>
          {loading ? (
            <p style={{ fontSize: 14, color: theme.textMuted }}>Ładowanie danych finansowych…</p>
          ) : fundamentals?.annual?.length > 0 ? (
            <>
              <div style={{ marginBottom: 20 }}>
                <FinancialBarChart annual={fundamentals.annual} theme={theme} />
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                      <th style={{ textAlign: "left", padding: "8px 10px" }}>Rok</th>
                      <th style={{ textAlign: "right", padding: "8px 10px" }}>Przychody (mln zł)</th>
                      <th style={{ textAlign: "right", padding: "8px 10px" }}>EBITDA (mln zł)</th>
                      <th style={{ textAlign: "right", padding: "8px 10px" }}>Zysk netto (mln zł)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fundamentals.annual.map((row) => (
                      <tr key={row.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                        <td style={{ padding: "10px", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{row.year}</td>
                        <td style={{ padding: "10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{row.revenue != null ? fmt(row.revenue, 0) : "b.d."}</td>
                        <td style={{ padding: "10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{row.ebitda != null ? fmt(row.ebitda, 0) : "b.d."}</td>
                        <td style={{ padding: "10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textBright }}>{row.netIncome != null ? fmt(row.netIncome, 0) : "b.d."}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p style={{ fontSize: 14, color: theme.textSecondary, margin: 0 }}>
              Szczegółowe dane roczne są chwilowo niedostępne dla {upper}. Sprawdź{" "}
              <Link to={`/spolka/${upper}`} style={{ color: theme.accent }}>główny profil spółki</Link> lub{" "}
              <Link to="/kalendarz-wynikow" style={{ color: theme.accent }}>kalendarz publikacji wyników</Link>.
            </p>
          )}
        </div>
      )}

      {tab === "analiza-techniczna" && (
        <>
          <InteractiveChartCard
            symbol={sym}
            title={`Wykres techniczny ${upper}`}
            assetLabel={upper}
            unit="zł"
            theme={theme}
            defaultRange="1R"
            defaultIndicators={{ ema20: true, sma50: true, rsi: true }}
            enableBenchmark
            benchmarkSymbol="wig20"
            benchmarkLabel="WIG20"
            fallbackChange24h={c24h}
            cardStyle={{ marginBottom: 18 }}
          />
          <div style={cardStyle}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>
              Wskaźniki analizy technicznej (interwał dzienny)
            </h2>
            {loading ? (
              <p style={{ fontSize: 14, color: theme.textMuted }}>Obliczanie wskaźników technicznych…</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <MetricBox
                  label="RSI (14)"
                  value={rsi != null ? fmt(rsi, 1) : "b.d."}
                  sub={rsi != null ? (rsi > 70 ? "Wykupienie" : rsi < 30 ? "Wyprzedanie" : "Strefa neutralna") : ""}
                  theme={theme}
                />
                <MetricBox
                  label="SMA 50"
                  value={sma50 != null ? `${fmt(sma50)} zł` : "b.d."}
                  sub={price && sma50 ? (price >= sma50 ? "Kurs powyżej SMA50" : "Kurs poniżej SMA50") : ""}
                  theme={theme}
                />
                <MetricBox
                  label="SMA 200"
                  value={sma200 != null ? `${fmt(sma200)} zł` : "b.d."}
                  sub={price && sma200 ? (price >= sma200 ? "Trend długoterminowy wzrostowy" : "Kurs poniżej SMA200") : ""}
                  theme={theme}
                />
                <MetricBox
                  label="MACD (12, 26, 9)"
                  value={macd?.histogram != null ? fmt(macd.histogram, 2) : "b.d."}
                  sub={macd?.histogram != null ? (macd.histogram >= 0 ? "Histogram dodatni" : "Histogram ujemny") : ""}
                  theme={theme}
                />
              </div>
            )}
            <p style={{ fontSize: 12, color: theme.textMuted, marginTop: 16, marginBottom: 0 }}>
              Wskaźniki obliczane na podstawie historycznych cen zamknięcia. Nie stanowią rekomendacji inwestycyjnej.{" "}
              <Link to="/metodologia" style={{ color: theme.accent }}>Zobacz metodologię</Link>.
            </p>
          </div>
        </>
      )}

      {tab === "wiadomosci" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
          <div style={cardStyle}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
              Komunikaty ESPI / EBI ({upper})
            </h2>
            {loading ? (
              <p style={{ fontSize: 13, color: theme.textMuted }}>Ładowanie komunikatów…</p>
            ) : espi.length > 0 ? (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {espi.map((item) => {
                  const safeLink = /^https?:\/\//i.test(item.link || "") ? item.link : "";
                  return (
                    <li key={item.id || item.title} style={{ paddingBottom: 10, borderBottom: `1px solid ${theme.border}` }}>
                      <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 3 }}>{item.dateFormatted || item.dateISO}</div>
                      {safeLink ? (
                        <a href={safeLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright, textDecoration: "none", lineHeight: 1.4 }}>
                          {item.title} ↗
                        </a>
                      ) : (
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright, lineHeight: 1.4 }}>{item.title}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p style={{ fontSize: 13, color: theme.textSecondary }}>
                Brak najnowszych komunikatów dla {upper}.{" "}
                <Link to="/espi" style={{ color: theme.accent }}>Przejdź do pełnego strumienia ESPI/EBI</Link>.
              </p>
            )}
          </div>

          <div style={cardStyle}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
              Wiadomości rynkowe o {company.name}
            </h2>
            {loading ? (
              <p style={{ fontSize: 13, color: theme.textMuted }}>Ładowanie wiadomości…</p>
            ) : news.length > 0 ? (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {news.map((n) => (
                  <li key={n.link || n.title} style={{ paddingBottom: 10, borderBottom: `1px solid ${theme.border}` }}>
                    <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 3 }}>{n.source} · {n.dateFormatted || n.dateISO}</div>
                    <a href={/^https?:\/\//i.test(n.link || "") ? n.link : "#"} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright, textDecoration: "none", lineHeight: 1.4 }}>
                      {n.title}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: 13, color: theme.textSecondary }}>Brak świeżych wiadomości medialnych dla {upper}.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value, sub, theme }) {
  return (
    <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: "12px 14px" }}>
      <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: theme.textSecondary, marginTop: 3 }}>{sub}</div>}
    </div>
  );
}
