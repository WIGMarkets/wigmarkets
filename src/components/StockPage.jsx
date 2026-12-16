import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { fetchHistory, fetchHourly, fetchFundamentals, fetchIntraday } from "../lib/api.js";
import { ANALYSES } from "../data/analyses.js";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { fmt, changeFmt, changeColor, calculateRSI, calculateSMA, calculateMACD, isForex, isCommodity } from "../lib/formatters.js";
import { SITE_URL, setPageSEO } from "../lib/seo.js";
import { SECTOR_AVERAGES } from "../data/constants.js";
import { DIVIDENDS } from "../data/dividends.js";
import { getByTicker } from "../data/gpw-companies.js";
// Lazy-loaded to avoid bundling 144 kB JSON in main chunk
let _companyDescsCache = null;
const getCompanyDescriptions = () => {
  if (!_companyDescsCache) {
    _companyDescsCache = import("../data/company-descriptions.json").then(m => m.default);
  }
  return _companyDescsCache;
};
import LargeChart from "./LargeChart.jsx";
import FinancialBarChart from "./FinancialBarChart.jsx";
import StockLogo from "./StockLogo.jsx";
import CompanyMonogram from "./CompanyMonogram.jsx";
import WatchStar from "./WatchStar.jsx";
import ProfitCalculatorModal from "./ProfitCalculatorModal.jsx";
import Icon from "./edukacja/Icon.jsx";
import StockSubNav from "./stock/StockSubNav.jsx";
import CommunityPulse from "./CommunityPulse.jsx";

function fmtVol(v) {
  if (!v) return "b.d.";
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)} mld`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)} mln`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)} tys`;
  return `${Math.round(v)}`;
}

/* ─── Linear Technical Consensus Bar (FT / Koyfin style) ─ */
function SignalGauge({ score, label, color, theme }) {
  const s = Math.max(0, Math.min(1, score));
  const pct = Math.round(s * 100);
  const zones = [
    { min: 0, max: 35, width: "35%", color: theme.red },
    { min: 35, max: 65, width: "30%", color: theme.warning },
    { min: 65, max: 100, width: "35%", color: theme.green },
  ];
  return (
    <div style={{ padding: "6px 0 12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 15, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-ui)" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
          {label}
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: theme.textMuted, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
          {pct}/100
        </span>
      </div>
      <div style={{ position: "relative", width: "100%", marginBottom: 6 }}>
        <div style={{ display: "flex", gap: 2, width: "100%", height: 6 }}>
          {zones.map((z, idx) => {
            const active = idx === zones.length - 1 ? pct >= z.min && pct <= z.max : pct >= z.min && pct < z.max;
            return (
              <div key={z.min} style={{ width: z.width, height: "100%", borderRadius: 1, background: active ? z.color : theme.bgElevated, opacity: active ? 0.85 : 1 }} />
            );
          })}
        </div>
        <div style={{ position: "absolute", left: `calc(${pct}% - 1px)`, top: -4, width: 2, height: 14, background: theme.textBright }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>
        <span>Negatywny</span>
        <span>Neutralny</span>
        <span>Pozytywny</span>
      </div>
    </div>
  );
}

/* ─── Inline mini-sparkline for similar stocks ────────── */
function MiniSparkline({ data, color, width = 60, height = 24 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * (height - 2) - 1}`).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block", flexShrink: 0 }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────── */
/* ─── MAIN COMPONENT ─────────────────────────────────── */
/* ─────────────────────────────────────────────────────── */

export default function StockPage({ stock, prices, changes, theme, watchlist, toggleWatch, liveStocks }) {
  const navigate = useNavigate();
  const [history, setHistory] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [intraday, setIntraday] = useState(null);
  const [range, setRange] = useState("3M");
  const [chartType, setChartType] = useState("line");
  const [fundamentals, setFundamentals] = useState(null);
  const [companyDescs, setCompanyDescs] = useState(null);
  const [fundLoading, setFundLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [showSma50, setShowSma50] = useState(false);
  const [showSma200, setShowSma200] = useState(false);
  const [showWig20, setShowWig20] = useState(false);
  const [wig20History, setWig20History] = useState(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const onScroll = () => setScrolledPastHero(window.scrollY > 220);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!showWig20 || wig20History) return;
    let cancelled = false;
    fetchHistory("wig20").then(d => {
      if (!cancelled && d?.prices) setWig20History(d.prices);
    });
    return () => { cancelled = true; };
  }, [showWig20, wig20History]);

  const currentPrice = prices[stock.ticker];
  const c24h = changes[stock.ticker]?.change24h ?? 0;
  const c7d = changes[stock.ticker]?.change7d ?? 0;
  const volume = changes[stock.ticker]?.volume ?? 0;
  const color = c24h >= 0 ? theme.green : theme.red;

  const sym = stock.stooq || stock.ticker.toLowerCase();
  const isStock = !isForex(stock) && !isCommodity(stock);
  const stockName = stock.name || stock.ticker;
  const stockSector = stock.sector || "GPW";
  const gpwInfo = isStock ? getByTicker(stock.ticker) : null;

  // ─── Lazy-load company descriptions ──────────────────
  useEffect(() => {
    getCompanyDescriptions().then(setCompanyDescs);
  }, []);

  // ─── Data fetching (parallel) ────────────────────────
  useEffect(() => {
    let cancelled = false;
    setHistory(null);
    setHourly(null);
    setIntraday(null);
    setFundamentals(null);
    setFundLoading(true);
    fetchHistory(sym).then(d => { if (!cancelled) setHistory(d?.prices || null); });
    if (isStock) {
      fetchFundamentals(sym)
        .then(d => { if (!cancelled) { setFundamentals(d); setFundLoading(false); } })
        .catch(() => { if (!cancelled) { setFundamentals(null); setFundLoading(false); } });
    } else {
      setFundLoading(false);
    }
    return () => { cancelled = true; };
  }, [stock.ticker, stock.stooq, sym, isStock]);

  useEffect(() => {
    if (range !== "1W") return;
    let cancelled = false;
    setHourly(null);
    fetchHourly(sym).then(d => { if (!cancelled) setHourly(d?.prices || []); });
    return () => { cancelled = true; };
  }, [range, sym]);

  useEffect(() => {
    if (range !== "1D") return;
    let cancelled = false;
    setIntraday(null);
    fetchIntraday(sym).then(d => { if (!cancelled) setIntraday(d?.prices || []); });
    return () => { cancelled = true; };
  }, [range, sym]);

  useEffect(() => {
    const kind = isForex(stock) ? "kurs walutowy" : isCommodity(stock) ? "notowania" : "kurs akcji GPW";
    const descData = companyDescs?.[stock.ticker];
    const rawDesc = descData?.description ||
      `Aktualny ${kind} ${stockName} (${stock.ticker}). Wykres, analiza techniczna i fundamentalna. Dane na żywo GPW.`;
    const shortDesc = rawDesc.length > 155
      ? rawDesc.slice(0, rawDesc.lastIndexOf(" ", 153) || 152) + "…"
      : rawDesc;

    setPageSEO({
      path: `/spolka/${stock.ticker}`,
      title: `${stockName} (${stock.ticker}) — ${kind} — WIGmarkets.pl`,
      description: shortDesc,
      image: `${SITE_URL}/api/og?type=stock&ticker=${stock.ticker}`,
    });

    // Schema.org Organization structured data for stock pages
    const prev = document.getElementById("schema-org-stock");
    if (prev) prev.remove();
    if (isStock) {
      const script = document.createElement("script");
      script.id = "schema-org-stock";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": stockName,
        "description": shortDesc,
        "url": `${SITE_URL}/spolka/${stock.ticker}`,
      });
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById("schema-org-stock");
      if (s) s.remove();
    };
  }, [stock, stockName, isStock, companyDescs]);

  // ─── Chart data ──────────────────────────────────────
  const filteredHistory = useMemo(() => {
    if (!history) return [];
    const now = new Date();
    const days = { "1W": 7, "1M": 30, "3M": 90, "1R": 365, "MAX": 9999 };
    if (range === "YTD") {
      const yearStart = `${now.getFullYear()}-01-01`;
      return history.filter(d => d.date >= yearStart);
    }
    return history.slice(-(days[range] || 90));
  }, [history, range]);

  const chartData = range === "1D" ? (intraday ?? []) : range === "1W" ? (hourly ?? filteredHistory) : filteredHistory;
  const isIntraday = range === "1D" || range === "1W";

  const periodReturnPct = useMemo(() => {
    if (!chartData || chartData.length < 2) return null;
    const first = chartData[0]?.close;
    const last = chartData[chartData.length - 1]?.close;
    if (!first || !last) return null;
    return parseFloat((((last - first) / first) * 100).toFixed(2));
  }, [chartData]);

  const chartColor = (periodReturnPct != null ? periodReturnPct >= 0 : c24h >= 0) ? theme.green : theme.red;

  const computeSmaSeries = useCallback((period) => {
    if (!history || history.length < period || isIntraday || !filteredHistory.length) return null;
    const startDate = filteredHistory[0]?.date;
    const out = [];
    let sum = 0;
    for (let i = 0; i < history.length; i++) {
      sum += Number(history[i].close) || 0;
      if (i >= period) sum -= Number(history[i - period].close) || 0;
      if (i >= period - 1 && history[i].date >= startDate) {
        out.push({ date: history[i].date, value: sum / period });
      }
    }
    return out;
  }, [history, isIntraday, filteredHistory]);

  const sma50Series = useMemo(() => (showSma50 ? computeSmaSeries(50) : null), [showSma50, computeSmaSeries]);
  const sma200Series = useMemo(() => (showSma200 ? computeSmaSeries(200) : null), [showSma200, computeSmaSeries]);
  const wig20Benchmark = useMemo(() => {
    if (!showWig20 || !wig20History || isIntraday || !filteredHistory.length) return null;
    const startDate = filteredHistory[0]?.date;
    return wig20History.filter(d => d.date >= startDate);
  }, [showWig20, wig20History, isIntraday, filteredHistory]);

  // ─── Technical indicators ────────────────────────────
  const rsi = useMemo(() => calculateRSI(history), [history]);
  const closes = useMemo(() => history ? history.map(p => p.close) : [], [history]);
  const sma50 = useMemo(() => calculateSMA(closes, 50), [closes]);
  const sma200 = useMemo(() => calculateSMA(closes, 200), [closes]);
  const macd = useMemo(() => calculateMACD(history), [history]);

  // ─── Computed stats ──────────────────────────────────
  const stats52w = useMemo(() => {
    if (!history || history.length < 10) return { high: null, low: null };
    const all = history.map(p => p.close).filter(v => v != null);
    if (all.length === 0) return { high: null, low: null };
    return { high: Math.max(...all), low: Math.min(...all) };
  }, [history]);

  const avgVolume30d = useMemo(() => {
    if (!history || history.length < 5) return null;
    const recent = history.slice(-30).filter(d => d.volume > 0);
    if (recent.length === 0) return null;
    return Math.round(recent.reduce((a, d) => a + d.volume, 0) / recent.length);
  }, [history]);

  const todayOpen = useMemo(() => {
    if (!history || history.length === 0) return null;
    return history[history.length - 1]?.open ?? null;
  }, [history]);

  const todayHighLow = useMemo(() => {
    if (!history || history.length === 0) return { high: null, low: null };
    const last = history[history.length - 1];
    return { high: last?.high ?? null, low: last?.low ?? null };
  }, [history]);

  const change1M = useMemo(() => {
    if (!history || history.length < 22 || !currentPrice) return null;
    const old = history[history.length - 22]?.close;
    return old ? parseFloat(((currentPrice - old) / old * 100).toFixed(2)) : null;
  }, [history, currentPrice]);

  const changeYTD = useMemo(() => {
    if (!history || !currentPrice) return null;
    const yearStart = `${new Date().getFullYear()}-01-01`;
    const first = history.find(d => d.date >= yearStart);
    return first?.close ? parseFloat(((currentPrice - first.close) / first.close * 100).toFixed(2)) : null;
  }, [history, currentPrice]);

  // ─── Technical signal ────────────────────────────────
  const signal = useMemo(() => {
    let buy = 0, sell = 0;
    if (rsi != null) { if (rsi < 30) buy++; else if (rsi > 70) sell++; else { buy += 0.5; sell += 0.5; } }
    if (sma50 != null && currentPrice) { currentPrice > sma50 ? buy++ : sell++; }
    if (sma200 != null && currentPrice) { currentPrice > sma200 ? buy++ : sell++; }
    if (macd) { macd.histogram > 0 ? buy++ : sell++; }
    const total = buy + sell;
    if (total === 0) return null;
    const score = buy / total;
    if (score > 0.6) return { label: "Pozytywny", color: theme.green, score, buy: Math.round(buy), sell: Math.round(sell) };
    if (score < 0.4) return { label: "Negatywny", color: theme.red, score, buy: Math.round(buy), sell: Math.round(sell) };
    return { label: "Neutralny", color: theme.warning, score, buy: Math.round(buy), sell: Math.round(sell) };
  }, [rsi, sma50, sma200, macd, currentPrice, theme.green, theme.red, theme.warning]);

  // ─── Dividends ───────────────────────────────────────
  const stockDividends = useMemo(() => {
    if (!isStock) return [];
    return DIVIDENDS.filter(d => d.ticker === stock.ticker).sort((a, b) => b.year - a.year);
  }, [stock.ticker, isStock]);

  const latestDiv = stockDividends[0] || null;

  // ─── Similar companies ───────────────────────────────
  const similarStocks = useMemo(() => {
    if (!isStock || !liveStocks) return [];
    return liveStocks
      .filter(s => s.sector === stock.sector && s.ticker !== stock.ticker)
      .sort((a, b) => (b.cap || 0) - (a.cap || 0))
      .slice(0, 4);
  }, [stock.ticker, stock.sector, liveStocks, isStock]);

  // ─── Quote data from fundamentals API ────────────────
  const quoteData = fundamentals?.quote || {};
  const apiMarketCap = quoteData.marketCap;
  const api52wLow = quoteData.fiftyTwoWeekLow;
  const api52wHigh = quoteData.fiftyTwoWeekHigh;
  const apiAvgVol = quoteData.averageVolume3M || quoteData.averageVolume;
  const apiPE = quoteData.trailingPE ?? (stock.pe > 0 ? stock.pe : null);
  const apiPB = quoteData.priceToBook ?? (() => {
    const bvps = fundamentals?.current?.bookValue;
    return (bvps && bvps > 0 && currentPrice) ? parseFloat((currentPrice / bvps).toFixed(2)) : null;
  })();
  const turnoverToday = (volume && currentPrice) ? volume * currentPrice : null;
  const w52Low = api52wLow ?? stats52w.low;
  const w52High = api52wHigh ?? stats52w.high;
  const effectiveCap = apiMarketCap ? Math.round(apiMarketCap / 1e6) : (stock.cap || null);
  const effectiveAvgVol = apiAvgVol || avgVolume30d;

  // ─── Valuation vs sector ─────────────────────────────
  const sectorAvg = SECTOR_AVERAGES[stock.sector] || SECTOR_AVERAGES["default"];
  const cur = fundamentals?.current || {};
  const bvps = cur.bookValue ?? null;
  const pb = (bvps && bvps > 0 && currentPrice) ? parseFloat((currentPrice / bvps).toFixed(2)) : null;
  const ebitdaVal = cur.ebitda ?? null;
  const netDebtVal = cur.netDebt ?? null;
  const evEbitda = (() => {
    if (!ebitdaVal || ebitdaVal <= 0 || !stock.cap) return null;
    const ev = stock.cap + (netDebtVal ?? 0);
    const ratio = parseFloat((ev / ebitdaVal).toFixed(1));
    return (ratio > 0 && ratio < 200) ? ratio : null;
  })();
  const pe = stock.pe > 0 ? stock.pe : null;
  const divYield = stock.div > 0 ? stock.div : null;

  const valStatus = (value, sectorVal, higherIsBad) => {
    if (!value || !sectorVal) return null;
    const r = value / sectorVal;
    if (higherIsBad) {
      if (r < 0.8) return { label: "Tania", color: theme.green };
      if (r > 1.2) return { label: "Droga", color: theme.red };
      return { label: "Neutralna", color: theme.warning };
    }
    if (r > 1.2) return { label: "Wysoka", color: theme.green };
    if (r < 0.8) return { label: "Niska", color: theme.red };
    return { label: "Średnia", color: theme.warning };
  };

  const valuations = [
    { label: "C/Z (P/E)", value: pe, unit: "x", sectorVal: sectorAvg.pe, higherIsBad: true, desc: `Śr. sektor: ${sectorAvg.pe ?? "b.d."}x` },
    { label: "C/WK (P/B)", value: pb, unit: "x", sectorVal: sectorAvg.pb, higherIsBad: true, desc: `Śr. sektor: ${sectorAvg.pb ?? "b.d."}x` },
    { label: "EV/EBITDA", value: evEbitda, unit: "x", sectorVal: sectorAvg.evEbitda, higherIsBad: true, desc: sectorAvg.evEbitda ? `Śr. sektor: ${sectorAvg.evEbitda}x` : "Brak danych sektora" },
    { label: "Stopa dywidendy", value: divYield, unit: "%", sectorVal: sectorAvg.div, higherIsBad: false, desc: `Śr. sektor: ${sectorAvg.div ?? 0}%` },
  ];

  const handleNavigatePortfolio = useCallback(() => { navigate("/portfolio"); }, [navigate]);

  // ─── HELPER RENDER FUNCTIONS ─────────────────────────

  const card = (children, extraStyle = {}) => (
    <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? 16 : 20, transition: "border-color 0.15s", ...extraStyle }}>
      {children}
    </div>
  );

  const sectionTitle = (text, rightElement = null) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 14, borderBottom: `1px solid ${theme.border}` }}>
      <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, fontFamily: "var(--font-ui)" }}>{text}</div>
      {rightElement}
    </div>
  );

  const dataRow = (label, value, valueColor = theme.textBright) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: `1px solid ${theme.border}`, fontSize: 13 }}>
      <span style={{ color: theme.textSecondary, fontFamily: "var(--font-ui)" }}>{label}</span>
      <span style={{ fontWeight: 600, color: valueColor, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );

  const changePill = (label, value) => {
    if (value == null) return null;
    return (
      <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5, fontSize: 13, fontWeight: 600, color: changeColor(value, theme), fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 11, color: theme.textMuted, fontFamily: "var(--font-ui)", fontWeight: 500 }}>{label}</span>
        {changeFmt(value)}
      </span>
    );
  };

  const w52Pct = (w52Low != null && w52High != null && currentPrice != null && w52High > w52Low)
    ? Math.min(100, Math.max(0, ((currentPrice - w52Low) / (w52High - w52Low)) * 100))
    : null;

  const keyMetricRows = isStock
    ? [
        { label: "Kapitalizacja", value: effectiveCap ? (effectiveCap >= 1000 ? `${fmt(effectiveCap / 1000, 1)} mld zł` : `${fmt(effectiveCap, 0)} mln zł`) : "b.d." },
        { label: "C/Z (P/E)", value: apiPE != null ? `${fmt(apiPE)}x` : "b.d." },
        { label: "C/WK (P/B)", value: apiPB != null ? `${fmt(apiPB)}x` : "b.d." },
        { label: "Stopa dywidendy", value: divYield != null ? `${fmt(divYield)}%` : "b.d." },
        { label: "Obrót (dziś)", value: turnoverToday ? `${fmtVol(turnoverToday)} zł` : "b.d." },
        { label: "Zakres 52 tyg.", value: (w52Low != null && w52High != null) ? `${fmt(w52Low)} – ${fmt(w52High)}` : "b.d.", rangePct: w52Pct },
        { label: "Otwarcie", value: todayOpen ? `${fmt(todayOpen)} ${stock.unit || "zł"}` : "b.d." },
        { label: "Wolumen", value: fmtVol(volume) },
        { label: "Sektor / Indeks", value: [stockSector, gpwInfo?.index].filter(Boolean).join(" · ") || "b.d.", isText: true },
      ]
    : [
        { label: "Otwarcie", value: todayOpen ? `${fmt(todayOpen)} ${stock.unit || ""}` : "b.d." },
        { label: "Min / Max dziś", value: (todayHighLow.low != null && todayHighLow.high != null) ? `${fmt(todayHighLow.low)} – ${fmt(todayHighLow.high)}` : "b.d." },
        { label: "Zakres 52 tyg.", value: (w52Low != null && w52High != null) ? `${fmt(w52Low)} – ${fmt(w52High)}` : "b.d.", rangePct: w52Pct },
        { label: "Wolumen", value: fmtVol(volume) },
        { label: "Śr. wolumen (30d)", value: effectiveAvgVol ? fmtVol(effectiveAvgVol) : "b.d." },
        { label: "Kategoria", value: stockSector, isText: true },
      ];

  // ─── RENDER ──────────────────────────────────────────

  return (
    <div style={{ color: theme.text, fontFamily: "var(--font-ui)" }}>
      {/* Sticky Stock Header Bar */}
      {scrolledPastHero && !fullscreen && (
        <div style={{
          position: "fixed",
          top: isMobile ? 52 : 56,
          left: 0,
          right: 0,
          zIndex: 45,
          background: theme.bgCard,
          borderBottom: `1px solid ${theme.border}`,
          padding: isMobile ? "8px 12px" : "8px 24px",
        }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 13.5, color: theme.textBright }}>{stock.ticker}</span>
              {!isMobile && (
                <span style={{ fontSize: 13, color: theme.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{stockName}</span>
              )}
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 14, color: theme.textBright, fontVariantNumeric: "tabular-nums" }}>
                {currentPrice ? `${fmt(currentPrice)} ${stock.unit || "zł"}` : "b.d."}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, fontSize: 12.5, color: changeColor(c24h, theme), fontVariantNumeric: "tabular-nums" }}>
                {changeFmt(c24h)}
              </span>
            </div>
            {watchlist && toggleWatch && (
              <button
                onClick={() => toggleWatch(stock.ticker)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5,
                  padding: "4px 10px", borderRadius: 4,
                  border: `1px solid ${watchlist.has(stock.ticker) ? theme.warning : theme.borderInput}`,
                  background: watchlist.has(stock.ticker) ? theme.warningBg : theme.bgCardAlt,
                  color: watchlist.has(stock.ticker) ? theme.warning : theme.textSecondary,
                  fontSize: 11.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                }}
              >
                <WatchStar active={watchlist.has(stock.ticker)} theme={theme} />
                {watchlist.has(stock.ticker) ? "Obserwujesz" : "Obserwuj"}
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: isMobile ? "14px 12px 16px" : "18px 24px 24px" }}>

        {/* ═══ SECTION 2: Compact Institutional Hero ═══ */}
        <div style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          justifyContent: "space-between",
          alignItems: isMobile ? "stretch" : "flex-end",
          gap: isMobile ? 14 : 20,
          marginBottom: isMobile ? 18 : 22,
          paddingBottom: isMobile ? 14 : 18,
          borderBottom: `1px solid ${theme.border}`,
        }}>
          <div>
            {/* Row 1: Logo + Company Name + Clean Meta Line */}
            <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 10 : 12, marginBottom: 12 }}>
              <StockLogo ticker={stock.ticker} size={isMobile ? 36 : 40} sector={stockSector} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h1 style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, color: theme.textBright, margin: 0, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {stockName}
                </h1>
                <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 3 }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>{stock.ticker}</span>
                  {" · GPW · "}
                  {stockSector}
                  {gpwInfo?.index ? ` · ${gpwInfo.index}` : ""}
                </div>
              </div>
            </div>

            {/* Row 2: Neutral Price + Clean Inline Change Readouts */}
            <div style={{ display: "flex", alignItems: isMobile ? "flex-start" : "baseline", gap: isMobile ? 10 : 20, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: isMobile ? 32 : 38, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em", lineHeight: 1 }}>
                  {currentPrice ? fmt(currentPrice) : "b.d."}
                </span>
                <span style={{ fontSize: isMobile ? 14 : 15, color: theme.textMuted, fontWeight: 500 }}>{stock.unit || "zł"}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 12 : 14, flexWrap: "wrap" }}>
                {changePill("24h", c24h)}
                {changePill("7d", c7d)}
                {changePill("1M", change1M)}
                {changePill("YTD", changeYTD)}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{
            display: isMobile ? "grid" : "flex",
            gridTemplateColumns: isMobile ? "repeat(3, 1fr)" : undefined,
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            flexShrink: 0,
          }}>
            {watchlist && toggleWatch && (
              <button onClick={() => toggleWatch(stock.ticker)} style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
                padding: isMobile ? "8px 6px" : "7px 12px", minHeight: isMobile ? 38 : undefined, borderRadius: 4,
                border: `1px solid ${watchlist.has(stock.ticker) ? theme.warning : theme.borderInput}`,
                background: watchlist.has(stock.ticker) ? theme.warningBg : theme.bgCard,
                color: watchlist.has(stock.ticker) ? theme.warning : theme.textSecondary,
                fontSize: 12, cursor: "pointer", fontFamily: "inherit", fontWeight: 600, transition: "all 0.15s",
                whiteSpace: "nowrap",
              }}>
                <WatchStar active={watchlist.has(stock.ticker)} theme={theme} />
                {watchlist.has(stock.ticker) ? "Obserwujesz" : "Obserwuj"}
              </button>
            )}
            <button onClick={handleNavigatePortfolio} style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
              padding: isMobile ? "8px 6px" : "7px 12px", minHeight: isMobile ? 38 : undefined, borderRadius: 4,
              border: `1px solid ${theme.borderInput}`, background: theme.bgCard,
              color: theme.textSecondary, fontSize: 12, cursor: "pointer", fontFamily: "inherit", fontWeight: 600, transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}>
              <Icon name="briefcase" size={13} /> Portfolio
            </button>
            <button onClick={() => setShowCalc(true)} style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
              padding: isMobile ? "8px 6px" : "7px 12px", minHeight: isMobile ? 38 : undefined, borderRadius: 4,
              border: `1px solid ${theme.borderInput}`, background: theme.bgCard,
              color: theme.textSecondary, fontSize: 12, cursor: "pointer", fontFamily: "inherit", fontWeight: 600, transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}>
              <Icon name="calculator" size={13} /> {isMobile ? "Kalkulator" : "Kalkulator P/L"}
            </button>
          </div>
        </div>

        {/* ═══ SECTION 2b: Intent Sub-Navigation (for GPW stocks) ═══ */}
        {isStock && <StockSubNav ticker={stock.ticker} activeTab="overview" theme={theme} />}

        {/* ═══ SECTION 3: Above-the-fold 2-column Chart (69%) + Kluczowe wskaźniki (31%) ═══ */}
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 69fr) minmax(0, 31fr)",
          gap: 20,
          alignItems: "stretch",
          marginBottom: isMobile ? 20 : 24,
        }}>
          {card(
            <>
              {isMobile ? (
                <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${theme.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, fontFamily: "var(--font-ui)" }}>
                      Wykres notowań
                    </div>
                    <div style={{ display: "flex", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                      {[{ key: "line", label: "Linia" }, { key: "candle", label: "Świece" }].map(({ key, label }) => (
                        <button key={key} onClick={() => setChartType(key)} style={{
                          padding: "4px 9px", borderRadius: 3, border: "none",
                          background: chartType === key ? theme.accentSolid : "transparent",
                          color: chartType === key ? theme.accentText : theme.textSecondary,
                          fontSize: 11, cursor: "pointer", fontFamily: "inherit", fontWeight: chartType === key ? 700 : 500,
                        }}>{label}</button>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                    {["1D", "1W", "1M", "3M", "1R", "YTD", "MAX"].map(r => (
                      <button key={r} onClick={() => setRange(r)} style={{
                        padding: "5px 2px", borderRadius: 3, border: "none",
                        background: range === r ? theme.accentSolid : "transparent",
                        color: range === r ? theme.accentText : theme.textSecondary,
                        fontSize: 11, cursor: "pointer", fontFamily: "var(--font-mono)", fontWeight: range === r ? 700 : 500,
                      }}>{r}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 12, borderBottom: `1px solid ${theme.border}`, flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, fontFamily: "var(--font-ui)" }}>
                      Wykres notowań
                    </span>
                    {periodReturnPct != null && (
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: chartColor, fontVariantNumeric: "tabular-nums" }}>
                        {range}: {changeFmt(periodReturnPct)}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {!isIntraday && (
                      <div style={{ display: "flex", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                        {[
                          { key: "sma50", label: "SMA 50", active: showSma50, toggle: () => setShowSma50(v => !v) },
                          { key: "sma200", label: "SMA 200", active: showSma200, toggle: () => setShowSma200(v => !v) },
                          ...(isStock ? [{ key: "wig20", label: "vs WIG20", active: showWig20, toggle: () => setShowWig20(v => !v) }] : []),
                        ].map(ov => (
                          <button key={ov.key} type="button" onClick={ov.toggle} style={{
                            padding: "4px 8px", borderRadius: 3, border: "none",
                            background: ov.active ? theme.accentSolid : "transparent",
                            color: ov.active ? theme.accentText : theme.textSecondary,
                            fontSize: 11, cursor: "pointer", fontFamily: "var(--font-mono)", fontWeight: ov.active ? 700 : 500,
                          }}>{ov.label}</button>
                        ))}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                      {["1D", "1W", "1M", "3M", "1R", "YTD", "MAX"].map(r => (
                        <button key={r} onClick={() => setRange(r)} style={{
                          padding: "4px 9px", borderRadius: 3, border: "none",
                          background: range === r ? theme.accentSolid : "transparent",
                          color: range === r ? theme.accentText : theme.textSecondary,
                          fontSize: 11, cursor: "pointer", fontFamily: "var(--font-mono)", fontWeight: range === r ? 700 : 500, transition: "all 0.15s",
                        }}>{r}</button>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                      {[{ key: "line", label: "Linia" }, { key: "candle", label: "Świece" }].map(({ key, label }) => (
                        <button key={key} onClick={() => setChartType(key)} style={{
                          padding: "4px 9px", borderRadius: 3, border: "none",
                          background: chartType === key ? theme.accentSolid : "transparent",
                          color: chartType === key ? theme.accentText : theme.textSecondary,
                          fontSize: 11, cursor: "pointer", fontFamily: "inherit", fontWeight: chartType === key ? 700 : 500, transition: "all 0.15s",
                        }}>{label}</button>
                      ))}
                    </div>
                    <button onClick={() => setFullscreen(f => !f)} title={fullscreen ? "Zamknij pełny ekran" : "Pełny ekran"} style={{
                      padding: "5px 9px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: "transparent",
                      color: theme.textSecondary, fontSize: 13, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
                    }}>
                      <Icon name={fullscreen ? "x" : "grid"} size={14} />
                    </button>
                  </div>
                </div>
              )}
              <LargeChart
                data={chartData}
                color={chartColor}
                theme={theme}
                type={chartType}
                isIntraday={isIntraday}
                unit={stock.unit || "zł"}
                sma50Series={sma50Series}
                sma200Series={sma200Series}
                benchmarkData={wig20Benchmark}
                benchmarkLabel="WIG20"
                height={fullscreen ? 520 : undefined}
              />
            </>,
            fullscreen ? { position: "fixed", inset: 0, zIndex: 5000, borderRadius: 0, overflow: "auto", marginBottom: 0 } : {}
          )}

          {/* Right column: Compact Key Metrics */}
          {card(
            <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
              <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, fontFamily: "var(--font-ui)", paddingBottom: 10, marginBottom: 8, borderBottom: `1px solid ${theme.border}` }}>
                Kluczowe wskaźniki
              </div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                {keyMetricRows.map((m, idx) => (
                  <div key={m.label} style={{
                    padding: "8px 0",
                    borderBottom: idx < keyMetricRows.length - 1 ? `1px solid ${theme.border}` : "none",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, fontSize: 13 }}>
                      <span style={{ color: theme.textSecondary, fontFamily: "var(--font-ui)", flexShrink: 0 }}>{m.label}</span>
                      <span style={{
                        fontWeight: 600,
                        color: m.value === "b.d." ? theme.textMuted : theme.textBright,
                        fontFamily: m.isText ? "var(--font-ui)" : "var(--font-mono)",
                        fontVariantNumeric: "tabular-nums",
                        textAlign: "right",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>{m.value}</span>
                    </div>
                    {m.rangePct != null && (
                      <div style={{ marginTop: 6, height: 4, background: theme.bgElevated, borderRadius: 2, position: "relative" }}>
                        <div style={{
                          position: "absolute", left: 0, top: 0, bottom: 0,
                          width: `${m.rangePct}%`, background: theme.accent, borderRadius: 2,
                        }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {fullscreen && (
          <button onClick={() => setFullscreen(false)} style={{ position: "fixed", top: 16, right: 16, zIndex: 5001, padding: "8px 16px", borderRadius: 4, border: `1px solid ${theme.border}`, background: theme.bgCard, color: theme.textBright, fontSize: 13, cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>
            Zamknij
          </button>
        )}

        {/* ═══ SECTION 4b: O spółce ═══ */}
        {isStock && (() => {
          const desc = companyDescs?.[stock.ticker];
          if (!desc) return null;
          return (
            <div style={{
              background: theme.bgCard,
              border: `1px solid ${theme.border}`,
              borderRadius: 4,
              padding: isMobile ? 16 : 20,
              marginBottom: isMobile ? 20 : 24,
            }}>
              <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, fontFamily: "var(--font-ui)", paddingBottom: 10, marginBottom: 14, borderBottom: `1px solid ${theme.border}` }}>
                O spółce
              </div>
              <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.7, margin: 0, marginBottom: 14, fontFamily: "var(--font-ui)" }}>
                {desc.description}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>
                  {[
                    desc.sector && `Sektor: ${desc.sector}`,
                    desc.founded && `Założona: ${desc.founded}`,
                    desc.headquarters && desc.headquarters,
                  ].filter(Boolean).join(" · ")}
                </span>
                {desc.indices && desc.indices.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {desc.indices.map(idx => (
                      <span key={idx} style={{
                        fontSize: 11, fontWeight: 600, color: theme.textSecondary,
                        background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
                        borderRadius: 4, padding: "2px 8px", fontFamily: "var(--font-ui)",
                      }}>
                        {idx}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ═══ SECTION 5 + 6: Technical Analysis | Valuation vs Sector ═══ */}
        {isStock && (
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 20 : 24, marginBottom: isMobile ? 20 : 28 }}>

            {/* ─── Technical Analysis ─── */}
            {card(
              <>
                {sectionTitle(
                  "Analiza techniczna",
                  signal && (
                    <span style={{
                      padding: "3px 10px",
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 700,
                      border: `1px solid ${signal.color}`,
                      background: theme.bgCardAlt,
                      color: signal.color,
                      letterSpacing: "0.02em",
                      whiteSpace: "nowrap",
                      fontFamily: "var(--font-ui)",
                    }}>
                      {signal.label} ({signal.buy}/{signal.buy + signal.sell})
                    </span>
                  )
                )}

                {signal ? (
                  <SignalGauge score={signal.score} label={signal.label} color={signal.color} theme={theme} />
                ) : (
                  <div style={{ textAlign: "center", padding: "24px 0", color: theme.textMuted, fontSize: 12, fontStyle: "italic" }}>
                    Oczekiwanie na dane...
                  </div>
                )}
                {signal && (
                  <div style={{
                    background: theme.bgCardAlt,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 4,
                    padding: "10px 12px",
                    marginTop: 8,
                    marginBottom: 16,
                    fontSize: 12,
                    color: theme.textSecondary,
                    lineHeight: 1.55,
                  }}>
                    Ocena techniczna ({signal.buy}/{signal.buy + signal.sell}) jest wyliczana automatycznie na podstawie 4 wskaźników: RSI(14), położenia kursu względem średnich SMA 50 i SMA 200 oraz histogramu MACD ({signal.buy} sygn. popytowe, {signal.sell} sygn. podażowe).
                  </div>
                )}

                {rsi != null && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: theme.textSecondary, fontWeight: 600 }}>RSI (14)</span>
                      <span style={{ fontSize: 18, fontWeight: 700, color: rsi > 70 ? theme.red : rsi < 30 ? theme.green : theme.warning, fontFamily: "var(--font-mono)" }}>{rsi.toFixed(1)}</span>
                    </div>
                    <div style={{ height: 6, background: theme.bgElevated, borderRadius: 4, position: "relative", overflow: "hidden" }}>
                      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 4, width: `${Math.min(Math.max(rsi, 0), 100)}%`, background: `linear-gradient(90deg, ${theme.green}, ${theme.warning}, ${theme.red})`, transition: "width 0.6s ease" }} />
                    </div>
                    <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 6, fontStyle: "italic" }}>
                      {rsi > 70 ? "Wykupiony — potencjalne ryzyko korekty" : rsi < 30 ? "Wyprzedany — potencjalna okazja" : "Strefa neutralna — brak wyraźnego sygnału"}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  {sma50 != null && (() => {
                    const hasPrice = currentPrice != null;
                    const above = hasPrice && currentPrice > sma50;
                    return (
                      <div style={{ padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                          <span style={{ color: theme.textSecondary }}>SMA 50</span>
                          <span style={{ fontWeight: 600, color: !hasPrice ? theme.textBright : above ? theme.green : theme.red, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{fmt(sma50)}{hasPrice ? (above ? " ▲" : " ▼") : ""}</span>
                        </div>
                        {hasPrice && (
                          <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 3, fontStyle: "italic" }}>
                            {above ? "Cena powyżej — krótkoterminowy trend wzrostowy" : "Cena poniżej — krótkoterminowy trend spadkowy"}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {sma200 != null && (() => {
                    const hasPrice = currentPrice != null;
                    const above = hasPrice && currentPrice > sma200;
                    return (
                      <div style={{ padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                          <span style={{ color: theme.textSecondary }}>SMA 200</span>
                          <span style={{ fontWeight: 600, color: !hasPrice ? theme.textBright : above ? theme.green : theme.red, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{fmt(sma200)}{hasPrice ? (above ? " ▲" : " ▼") : ""}</span>
                        </div>
                        {hasPrice && (
                          <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 3, fontStyle: "italic" }}>
                            {above ? "Cena powyżej — długoterminowy trend wzrostowy" : "Cena poniżej — długoterminowy trend spadkowy"}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {macd && (
                    <div style={{ padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                        <span style={{ color: theme.textSecondary }}>MACD</span>
                        <span style={{ fontWeight: 600, color: macd.histogram > 0 ? theme.green : theme.red, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{fmt(macd.macd)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, marginTop: 4 }}>
                        <span style={{ color: theme.textMuted }}>Signal: {fmt(macd.signal)}</span>
                        <span style={{ color: theme.textMuted }}>Histogram: <span style={{ color: macd.histogram > 0 ? theme.green : theme.red, fontWeight: 600 }}>{fmt(macd.histogram)}</span></span>
                      </div>
                      <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 3, fontStyle: "italic" }}>
                        {macd.histogram > 0 ? "Momentum wzrostowe — MACD powyżej linii sygnału" : "Momentum spadkowe — MACD poniżej linii sygnału"}
                      </div>
                    </div>
                  )}
                </div>

                {!sma50 && !macd && !rsi && (
                  <div style={{ fontSize: 12, color: theme.textMuted, textAlign: "center", padding: "16px 0", fontStyle: "italic" }}>
                    Więcej wskaźników wymaga dłuższej historii danych.
                  </div>
                )}

                <div style={{ fontSize: 10, color: theme.textMuted, marginTop: 14, paddingTop: 10, borderTop: `1px solid ${theme.border}` }}>
                  Analiza techniczna nie stanowi rekomendacji inwestycyjnej.
                </div>
              </>
            )}

            {/* ─── Valuation vs Sector ─── */}
            {card(
              <>
                {sectionTitle("Wycena vs sektor",
                  <span style={{ fontSize: 11, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, color: theme.textSecondary, borderRadius: 4, padding: "2px 8px", fontWeight: 600 }}>{stock.sector}</span>
                )}
                <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 16, marginTop: -8 }}>
                  Porównanie do średniej sektorowej GPW
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: isMobile ? 8 : 12 }}>
                  {valuations.map(({ label, value, unit, sectorVal, higherIsBad, desc }) => {
                    const status = valStatus(value, sectorVal, higherIsBad);
                    const pct = (value && sectorVal) ? Math.min(Math.max((value / sectorVal) * 50, 5), 95) : 50;
                    return (
                      <div key={label} style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? "10px 10px" : "12px 14px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 4, marginBottom: 10 }}>
                          <div>
                            <div style={{ fontSize: 10, color: theme.textMuted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
                            <div style={{ fontSize: isMobile ? 16 : 20, fontWeight: 700, color: theme.textBright, marginTop: 2, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                              {value !== null ? `${typeof value === "number" ? (Number.isInteger(value) ? value : value.toFixed(1)) : value}${unit}` : "b.d."}
                            </div>
                          </div>
                          {status && (
                            <div style={{ border: `1px solid ${status.color}`, color: status.color, background: theme.bgCard, borderRadius: 4, padding: "2px 7px", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>
                              {status.label}
                            </div>
                          )}
                        </div>
                        <div style={{ position: "relative", height: 5, background: theme.border, borderRadius: 3, marginBottom: 6 }}>
                          <div style={{ position: "absolute", left: "50%", top: -2, width: 1.5, height: 9, background: theme.textMuted, borderRadius: 1, transform: "translateX(-50%)" }} />
                          {value !== null && sectorVal !== null && (
                            <div style={{ position: "absolute", left: `${pct}%`, top: "50%", width: 9, height: 9, borderRadius: "50%", background: status?.color || theme.accent, border: `2px solid ${theme.bgCard}`, transform: "translate(-50%, -50%)" }} />
                          )}
                        </div>
                        <div style={{ fontSize: 10, color: theme.textMuted, textAlign: "center" }}>{desc}</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* ═══ SECTION 7: Fundamentals ═══ */}
        {isStock && (() => {
          const hasCurData = Object.values(cur).some(v => v !== null);
          const hasAnnual = (fundamentals?.annual || []).some(d => d.revenue !== null || d.netIncome !== null);

          if (fundLoading) {
            return card(
              <>
                {sectionTitle("Dane fundamentalne")}
                <div style={{ color: theme.textMuted, fontSize: 12, padding: "32px 0", textAlign: "center" }}>Ładowanie danych fundamentalnych...</div>
              </>,
              { marginBottom: isMobile ? 20 : 28 }
            );
          }

          return (
            <>
              {card(
                <>
                  {sectionTitle("Dane fundamentalne")}
                  {!hasCurData ? (
                    <div style={{ color: theme.textMuted, fontSize: 12, textAlign: "center", padding: "20px 0" }}>
                      Brak danych fundamentalnych dla tej spółki
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(3, 1fr)", gap: 12 }}>
                      {[
                        { label: "Przychody (TTM)", value: cur.revenue, fmtFn: v => { const abs = Math.abs(v); return abs >= 1000 ? `${(v / 1000).toFixed(1)} mld` : `${v.toFixed(0)} mln`; } },
                        { label: "Zysk netto (TTM)", value: cur.netIncome, fmtFn: v => { const abs = Math.abs(v); return abs >= 1000 ? `${(v / 1000).toFixed(1)} mld` : `${v.toFixed(0)} mln`; }, colorFn: v => v >= 0 ? theme.green : theme.red },
                        { label: "EBITDA", value: cur.ebitda, fmtFn: v => { const abs = Math.abs(v); return abs >= 1000 ? `${(v / 1000).toFixed(1)} mld` : `${v.toFixed(0)} mln`; } },
                        { label: "EPS", value: cur.eps, fmtFn: v => `${v.toFixed(2)} PLN` },
                        { label: "Wart. księgowa/akcję", value: bvps, fmtFn: v => `${v.toFixed(2)} PLN` },
                        { label: "Zadłużenie netto", value: cur.netDebt, fmtFn: v => { const abs = Math.abs(v); return abs >= 1000 ? `${(v / 1000).toFixed(1)} mld` : `${v.toFixed(0)} mln`; } },
                      ].map(({ label, value, fmtFn, colorFn }) => (
                        <div key={label} style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: "12px 14px" }}>
                          <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
                          <div style={{
                            fontSize: 17, fontWeight: 700, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums",
                            color: value != null ? (colorFn ? colorFn(value) : theme.textBright) : theme.textMuted,
                          }}>
                            {value != null ? fmtFn(value) : "b.d."}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>,
                { marginBottom: isMobile ? 16 : 20 }
              )}

              {hasAnnual && card(
                <>
                  {sectionTitle("Przychody i zysk netto")}
                  <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 16, marginTop: -10 }}>Wartości w mln PLN (M) lub mld PLN (B)</div>
                  <div style={{ background: theme.bgPage, border: `1px solid ${theme.border}`, borderRadius: 4, padding: "12px 8px" }}>
                    <FinancialBarChart annual={fundamentals.annual} theme={theme} />
                  </div>
                </>,
                { marginBottom: isMobile ? 20 : 28 }
              )}
            </>
          );
        })()}

        {/* ═══ SECTION 8 + 9: Dividends | Company Profile ═══ */}
        {isStock && (
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 20 : 24, marginBottom: isMobile ? 20 : 28 }}>

            {/* ─── Dividends ─── */}
            {card(
              <>
                {sectionTitle("Dywidendy")}
                {stockDividends.length === 0 ? (
                  <div style={{ fontSize: 12, color: theme.textMuted, padding: "12px 0" }}>
                    Ta spółka nie wypłacała dywidend w ostatnich 5 latach.
                  </div>
                ) : (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: isMobile ? 8 : 10, marginBottom: 16 }}>
                      <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? "10px 10px" : "12px 14px" }}>
                        <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, fontWeight: 600, textTransform: "uppercase" }}>Kwota</div>
                        <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                          {latestDiv.divPerShare > 0 ? `${fmt(latestDiv.divPerShare)} zł` : "b.d."}
                        </div>
                      </div>
                      <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? "10px 10px" : "12px 14px" }}>
                        <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, fontWeight: 600, textTransform: "uppercase" }}>Stopa</div>
                        <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                          {latestDiv.divYield > 0 ? `${fmt(latestDiv.divYield)}%` : "b.d."}
                        </div>
                      </div>
                      <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? "10px 10px" : "12px 14px" }}>
                        <div style={{ fontSize: 10, color: theme.textMuted, marginBottom: 4, fontWeight: 600, textTransform: "uppercase" }}>Streak</div>
                        <div style={{ fontSize: isMobile ? 14 : 16, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                          {latestDiv.streak ? `${latestDiv.streak} lat` : "b.d."}
                        </div>
                      </div>
                    </div>
                    {latestDiv.history && latestDiv.history.length > 0 && (
                      <div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", fontSize: 10, fontWeight: 600, color: theme.textMuted, textTransform: "uppercase", padding: "8px 0", borderBottom: `1px solid ${theme.border}`, letterSpacing: "0.04em" }}>
                          <span>Rok</span><span style={{ textAlign: "right" }}>Kwota</span><span style={{ textAlign: "right" }}>Stopa</span><span style={{ textAlign: "right" }}>Status</span>
                        </div>
                        {latestDiv.history.slice(0, 5).map((h, i) => (
                          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", fontSize: 12, padding: "8px 0", borderBottom: `1px solid ${theme.bgCardAlt}`, color: theme.text }}>
                            <span style={{ fontFamily: "var(--font-mono)" }}>{h.year}</span>
                            <span style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>{h.amount > 0 ? `${fmt(h.amount)} zł` : "b.d."}</span>
                            <span style={{ textAlign: "right", fontFamily: "var(--font-mono)" }}>{h.yield > 0 ? `${fmt(h.yield)}%` : "b.d."}</span>
                            <span style={{ textAlign: "right", color: h.amount > 0 ? theme.green : theme.textMuted, fontSize: 11 }}>{h.amount > 0 ? "Wypłacona" : "Brak"}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
                <div onClick={() => navigate("/dywidendy")} style={{ display: "block", textAlign: "center", color: theme.accent, fontSize: 12, textDecoration: "none", marginTop: 16, fontWeight: 600, cursor: "pointer" }}>
                  Zobacz pełny kalendarz dywidend <Icon name="arrow-right" size={12} />
                </div>
              </>
            )}

            {/* ─── Company Profile ─── */}
            {card(
              <>
                {sectionTitle("Profil spółki")}
                <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  {dataRow("Nazwa pełna", stockName)}
                  {dataRow("Ticker", stock.ticker)}
                  {dataRow("Rynek", "GPW Główny")}
                  {dataRow("Sektor", stockSector)}
                  {gpwInfo?.index && dataRow("Indeks", gpwInfo.index)}
                </div>

                <div style={{ marginTop: 18, padding: "14px 16px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4 }}>
                  <div style={{ fontSize: 10, color: theme.textMuted, fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>Podsumowanie sesji</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 10, color: theme.textMuted }}>Otwarcie</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)" }}>{todayOpen ? fmt(todayOpen) : "b.d."}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: theme.textMuted }}>Wolumen</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)" }}>{fmtVol(volume)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: theme.textMuted }}>Min/Max dziś</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                        {todayHighLow.low != null && todayHighLow.high != null ? `${fmt(todayHighLow.low)} / ${fmt(todayHighLow.high)}` : "b.d."}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: theme.textMuted }}>Śr. wolumen 30d</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)" }}>{effectiveAvgVol ? fmtVol(effectiveAvgVol) : "b.d."}</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Non-stock summary (forex/commodities) */}
        {!isStock && card(
          <>
            {sectionTitle("Podsumowanie")}
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {dataRow("Kurs", currentPrice ? `${fmt(currentPrice)} ${stock.unit || ""}` : "b.d.")}
              {dataRow("Otwarcie", todayOpen ? fmt(todayOpen) : "b.d.")}
              {dataRow("Zmiana 24h", changeFmt(c24h), changeColor(c24h, theme))}
              {dataRow("Zmiana 7d", changeFmt(c7d), changeColor(c7d, theme))}
              {dataRow("Min/Max dziś", todayHighLow.low != null && todayHighLow.high != null ? `${fmt(todayHighLow.low)} / ${fmt(todayHighLow.high)}` : "b.d.")}
              {dataRow("Min/Max 52 tyg.", w52Low != null && w52High != null ? `${fmt(w52Low)} / ${fmt(w52High)}` : "b.d.")}
              {dataRow("Wolumen", fmtVol(volume))}
              {effectiveAvgVol && dataRow("Śr. wolumen (30d)", fmtVol(effectiveAvgVol))}
              {dataRow("Sektor", stockSector, theme.textSecondary)}
            </div>
          </>,
          { marginBottom: isMobile ? 20 : 28 }
        )}

        {/* Non-stock technical indicators */}
        {!isStock && (rsi != null || sma50 != null || macd) && card(
          <>
            {sectionTitle(
              "Wskaźniki techniczne",
              signal && (
                <span style={{
                  padding: "3px 10px", borderRadius: 4, fontSize: 12, fontWeight: 700,
                  border: `1px solid ${signal.color}`, background: theme.bgCardAlt, color: signal.color,
                }}>
                  {signal.label} ({signal.buy}/{signal.buy + signal.sell})
                </span>
              )
            )}
            {signal && <SignalGauge score={signal.score} label={signal.label} color={signal.color} theme={theme} />}
            {signal && (
              <div style={{
                background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4,
                padding: "10px 12px", marginTop: 8, marginBottom: 14, fontSize: 12, color: theme.textSecondary, lineHeight: 1.55,
              }}>
                Ocena techniczna ({signal.buy}/{signal.buy + signal.sell}) jest wyliczana automatycznie na podstawie RSI(14), średnich SMA 50 i SMA 200 oraz histogramu MACD.
              </div>
            )}
            {rsi != null && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: theme.textSecondary, fontWeight: 600 }}>RSI (14)</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: rsi > 70 ? theme.red : rsi < 30 ? theme.green : theme.warning, fontFamily: "var(--font-mono)" }}>{rsi.toFixed(1)}</span>
                </div>
                <div style={{ height: 6, background: theme.bgElevated, borderRadius: 4, position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 4, width: `${Math.min(Math.max(rsi, 0), 100)}%`, background: `linear-gradient(90deg, ${theme.green}, ${theme.warning}, ${theme.red})`, transition: "width 0.6s ease" }} />
                </div>
              </div>
            )}
            {sma50 != null && dataRow("SMA 50", `${fmt(sma50)}${currentPrice != null ? (currentPrice > sma50 ? " ▲" : " ▼") : ""}`, currentPrice == null ? theme.textBright : currentPrice > sma50 ? theme.green : theme.red)}
            {sma200 != null && dataRow("SMA 200", `${fmt(sma200)}${currentPrice != null ? (currentPrice > sma200 ? " ▲" : " ▼") : ""}`, currentPrice == null ? theme.textBright : currentPrice > sma200 ? theme.green : theme.red)}
            {macd && dataRow("MACD", fmt(macd.macd), macd.histogram > 0 ? theme.green : theme.red)}
            <div style={{ fontSize: 10, color: theme.textMuted, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${theme.border}` }}>
              Analiza techniczna nie stanowi rekomendacji inwestycyjnej.
            </div>
          </>,
          { marginBottom: isMobile ? 20 : 28 }
        )}

        {/* ═══ Analysis CTA ═══ */}
        {isStock && ANALYSES.some(a => a.ticker === stock.ticker) && (
          <Link
            to={`/spolka/${stock.ticker}/analiza`}
            style={{ textDecoration: "none", display: "block", marginBottom: isMobile ? 20 : 28 }}
          >
            <div style={{
              background: theme.bgCard,
              border: `1px solid ${theme.border}`,
              borderRadius: 4,
              padding: isMobile ? 16 : 20,
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
              transition: "border-color 0.15s", cursor: "pointer",
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = theme.accent; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = theme.border; }}
            >
              <div>
                <div style={{ fontSize: 11, color: theme.accent, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-ui)", marginBottom: 4 }}>Analiza fundamentalna</div>
                <div style={{ fontSize: 14, color: theme.textBright, fontFamily: "var(--font-ui)", fontWeight: 500 }}>
                  Przeczytaj pełną analizę {stock.ticker} — wycena, dywidenda, ryzyka
                </div>
              </div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </div>
          </Link>
        )}

        {/* ═══ SECTION 10: Similar Stocks ═══ */}
        {isStock && similarStocks.length > 0 && card(
          <>
            {sectionTitle(`Podobne spółki — ${stock.sector}`)}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : `repeat(${Math.min(similarStocks.length, 4)}, 1fr)`, gap: 12 }}>
              {similarStocks.map(s => {
                const p = prices[s.ticker];
                const ch = changes[s.ticker]?.change24h ?? 0;
                const spark = changes[s.ticker]?.sparkline ?? null;
                return (
                  <div key={s.ticker} onClick={() => navigate(`/spolka/${s.ticker}`)}
                    style={{ background: theme.bgCardAlt, borderRadius: 4, padding: "14px 16px", cursor: "pointer", transition: "border-color 0.15s", border: `1px solid ${theme.border}` }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = theme.borderHover || theme.accent; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = theme.border; }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <CompanyMonogram ticker={s.ticker} size={28} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: theme.textBright, fontFamily: "var(--font-mono)" }}>{s.ticker}</div>
                        <div style={{ fontSize: 10, color: theme.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{p ? `${fmt(p)} zł` : "b.d."}</div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: changeColor(ch, theme), fontFamily: "var(--font-mono)" }}>{changeFmt(ch)}</span>
                      </div>
                      <MiniSparkline data={spark} color={changeColor(ch, theme)} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>,
          { marginBottom: isMobile ? 20 : 28 }
        )}

        {/* ═══ SECTION 11: Price History (Collapsible) ═══ */}
        {history && history.length > 0 && card(
          <>
            <div
              onClick={() => setHistoryOpen(o => !o)}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", userSelect: "none" }}>
              <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, fontFamily: "var(--font-ui)" }}>
                Historia cen — ostatnie 10 sesji
              </div>
              <Icon name={historyOpen ? "chevron-up" : "chevron-down"} size={16} color={theme.textSecondary} />
            </div>
            {historyOpen && (
              <div style={{ overflowX: "auto", marginTop: 16 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                  <thead>
                    <tr>
                      {["Data", "Otwarcie", "Najwyższy", "Najniższy", "Zamknięcie", "Wolumen", "Zmiana"].map(h => (
                        <th key={h} style={{ padding: "8px 10px", textAlign: h === "Data" ? "left" : "right", fontSize: 10, color: theme.textMuted, borderBottom: `2px solid ${theme.border}`, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", fontFamily: "var(--font-ui)", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {history.slice(-10).reverse().map((d, i, arr) => {
                      const prevClose = i < arr.length - 1 ? arr[i + 1]?.close : null;
                      const dayChange = prevClose ? ((d.close - prevClose) / prevClose * 100) : null;
                      return (
                        <tr key={d.date} style={{ borderBottom: `1px solid ${theme.bgCardAlt}` }}
                          onMouseEnter={e => { e.currentTarget.style.background = theme.bgCardAlt; }}
                          onMouseLeave={e => { e.currentTarget.style.background = ""; }}>
                          <td style={{ padding: "10px 10px", color: theme.textBright, fontFamily: "var(--font-ui)", fontWeight: 500, whiteSpace: "nowrap" }}>{new Date(d.date).toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.text }}>{d.open != null ? fmt(d.open) : "b.d."}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.text }}>{d.high != null ? fmt(d.high) : "b.d."}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.text }}>{d.low != null ? fmt(d.low) : "b.d."}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.textBright, fontWeight: 700 }}>{fmt(d.close)}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: theme.textSecondary }}>{d.volume ? fmtVol(d.volume) : "b.d."}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: dayChange != null ? changeColor(dayChange, theme) : theme.textMuted, fontWeight: 600 }}>{dayChange != null ? changeFmt(dayChange) : "b.d."}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>,
          { marginBottom: 32 }
        )}

        {isStock && <CommunityPulse symbol={stock.ticker} name={stockName} theme={theme} />}
      </div>

      {showCalc && (
        <ProfitCalculatorModal stock={stock} currentPrice={currentPrice} onClose={() => setShowCalc(false)} theme={theme} />
      )}
    </div>
  );
}
