import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { Routes, Route, useNavigate, useLocation, useParams, Navigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { DARK_THEME, LIGHT_THEME } from "./lib/themes.js";
import { fetchBulk, fetchIndices, fetchDynamicList } from "./lib/api.js";
import { STOCKS, COMMODITIES, FOREX } from "./data/stocks.js";
import { GPW_COMPANIES } from "./data/gpw-companies.js";
import { loadAlerts, usePriceAlerts } from "./hooks/usePriceAlerts.js";
import { useIsMobile } from "./hooks/useIsMobile.js";
import HomePage from "./pages/HomePage.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import Breadcrumbs from "./components/layout/Breadcrumbs.jsx";
import MobileBottomNav from "./components/layout/MobileBottomNav.jsx";
import MobileSearchModal from "./components/MobileSearchModal.jsx";
import MarqueeTicker from "./components/MarqueeTicker.jsx";

const GPW_BY_TICKER = Object.fromEntries(GPW_COMPANIES.map(c => [c.ticker, c]));

// ── Lazy-loaded pages (code splitting) ──────────────────────────────────────

const LazyStockPageRoute = lazy(() =>
  import("./pages/StockDetailPage.jsx").then(m => ({ default: m.StockPageRoute }))
);
const LazyEdukacjaSlugRoute = lazy(() => import("./pages/EdukacjaSlugPage.jsx"));
const LazyDividendPage = lazy(() => import("./components/DividendPage.jsx"));
const LazyFearGreedPage = lazy(() => import("./components/FearGreedPage.jsx"));
const LazyNewsPage = lazy(() => import("./components/NewsPage.jsx"));
const LazyPortfolioPage = lazy(() => import("./components/PortfolioPage.jsx"));
const LazyEdukacjaHome = lazy(() => import("./components/edukacja/EdukacjaHome.jsx"));
const LazyGlossaryList = lazy(() => import("./pages/GlossaryList.jsx"));
const LazyGlossaryTerm = lazy(() => import("./pages/GlossaryTerm.jsx"));
const LazyRankingsPage = lazy(() => import("./pages/RankingsPage.jsx"));
const LazyRankingDetailPage = lazy(() => import("./pages/RankingDetailPage.jsx"));
const LazyHeatmapPage = lazy(() => import("./pages/HeatmapPage.jsx"));
const LazyIndeksyPage = lazy(() => import("./pages/IndeksyPage.jsx"));
const LazyIndexDetailPage = lazy(() => import("./pages/IndexDetailPage.jsx"));
const LazyStockAnalysisPage = lazy(() => import("./pages/StockAnalysisPage.jsx"));
const LazyAnalysesListPage = lazy(() => import("./pages/AnalysesListPage.jsx"));
const LazyTaxCalculatorPage = lazy(() => import("./pages/TaxCalculatorPage.jsx"));
const LazySessionsArchivePage = lazy(() => import("./pages/SessionsArchivePage.jsx"));
const LazySessionDetailPage = lazy(() => import("./pages/SessionDetailPage.jsx"));

function PageFallback() {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 300, opacity: 0.5 }}>
      <div style={{
        width: 28, height: 28, border: "3px solid var(--border)",
        borderTopColor: "var(--accent)", borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
      }} />
    </div>
  );
}

function StockRedirect() {
  const { ticker } = useParams();
  return <Navigate to={`/spolka/${ticker}`} replace />;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");

  // Hydrate prices & changes from screener localStorage cache so the first
  // render already shows data (eliminates "0.00%" flash in top gainers/losers).
  const [prices, setPrices] = useState(() => {
    try {
      const raw = localStorage.getItem("wm_cache_screener_v2");
      if (!raw) return {};
      const { data } = JSON.parse(raw);
      if (!data?.quotes) return {};
      const p = {};
      for (const [ticker, q] of Object.entries(data.quotes)) {
        if (q?.close) p[ticker] = q.close;
      }
      return p;
    } catch { return {}; }
  });
  const [changes, setChanges] = useState(() => {
    try {
      const raw = localStorage.getItem("wm_cache_screener_v2");
      if (!raw) return {};
      const { data } = JSON.parse(raw);
      if (!data?.quotes) return {};
      const c = {};
      for (const [ticker, q] of Object.entries(data.quotes)) {
        if (q?.close) {
          c[ticker] = {
            change24h: q.change24h ?? 0,
            volume: q.volume ?? 0,
            sparkline: q.sparkline ?? null,
            change7d: q.change7d ?? 0,
          };
        }
      }
      return c;
    } catch { return {}; }
  });
  const [indices, setIndices] = useState(() => {
    try {
      const raw = localStorage.getItem("wm_cache_indices");
      if (!raw) return [];
      const { data } = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  });
  const [worldIndices, setWorldIndices] = useState([]);
  const [watchlist, setWatchlist] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("watchlist") || "[]")); } catch { return new Set(); }
  });
  const [alerts, setAlerts] = useState(loadAlerts);
  const [liveStocks, setLiveStocks] = useState(() => {
    try {
      const raw = localStorage.getItem("wm_cache_screener_v2");
      if (!raw) return STOCKS;
      const { data } = JSON.parse(raw);
      if (!data?.stocks?.length) return STOCKS;
      // Only use cached stocks if they have real cap data (not stale zero-cap format)
      const hasCaps = data.stocks.some(s => s.cap > 0);
      if (!hasCaps) return STOCKS;
      // Sort by cap descending — matches the default table sort so there's no visual jump
      return data.stocks
        .map(s => ({ ...s, index: s.index || GPW_BY_TICKER[s.ticker]?.index || "WIG" }))
        .sort((a, b) => (b.cap || 0) - (a.cap || 0));
    } catch { return STOCKS; }
  });
  const allInstruments = useMemo(() => [...liveStocks, ...COMMODITIES, ...FOREX], [liveStocks]);

  // Lifted from HomePage / Navbar so MobileBottomNav & MobileSearchModal share them
  const isMobile = useIsMobile();
  const [tab, setTab] = useState("akcje");
  const [viewMode, setViewMode] = useState("table");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const theme = darkMode ? DARK_THEME : LIGHT_THEME;
  const bgGradient = theme.bgPage;

  usePriceAlerts(prices, setAlerts);

  // Theme persistence
  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    document.body.style.background = theme.bgPage;
    document.body.style.color = theme.text;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme.bgPage);
  }, [darkMode, theme.bgPage, theme.text]);

  const toggleWatch = useCallback((ticker) => {
    setWatchlist(prev => {
      const next = new Set(prev);
      next.has(ticker) ? next.delete(ticker) : next.add(ticker);
      localStorage.setItem("watchlist", JSON.stringify([...next]));
      return next;
    });
  }, []);

  useEffect(() => {
    if (location.state?.tab) {
      setTab(location.state.tab);
    }
  }, [location.state]);

  // Load dynamic stock list from /api/gpw-screener on mount + auto-refresh every 2 min
  const applyScreenerData = useCallback((data) => {
    if (!data) return;
    // Ensure index membership is attached and sort by cap descending before setting state
    const sorted = (data.stocks || [])
      .map(s => ({ ...s, index: s.index || GPW_BY_TICKER[s.ticker]?.index || "WIG" }))
      .sort((a, b) => (b.cap || 0) - (a.cap || 0));
    setLiveStocks(sorted);
    const newPrices = {};
    const screenerQuotes = {};
    for (const [ticker, q] of Object.entries(data.quotes || {})) {
      if (q?.close) {
        newPrices[ticker] = q.close;
        screenerQuotes[ticker] = q;
      }
    }
    if (Object.keys(newPrices).length) {
      setPrices(prev => ({ ...prev, ...newPrices }));
      setChanges(prev => {
        const merged = { ...prev };
        for (const [ticker, q] of Object.entries(screenerQuotes)) {
          merged[ticker] = {
            ...(prev[ticker] || {}),
            change24h: q.change24h ?? 0,
            volume: q.volume ?? 0,
            sparkline: q.sparkline ?? prev[ticker]?.sparkline ?? null,
            change7d: q.change7d || prev[ticker]?.change7d || 0,
          };
        }
        return merged;
      });
    }
  }, []);

  useEffect(() => {
    fetchDynamicList().then(applyScreenerData);
    const interval = setInterval(() => {
      fetchDynamicList().then(applyScreenerData);
    }, 120_000); // 2 minutes
    return () => clearInterval(interval);
  }, [applyScreenerData]);

  // Refresh GPW indices — uses dedicated /api/indices endpoint
  // with retry logic and host failover (query1 → query2)
  const indicesLoaded = useRef(false);
  useEffect(() => {
    const load = async () => {
      const data = await fetchIndices();
      if (data.length > 0) {
        setIndices(data);
        indicesLoaded.current = true;
      }
    };
    load();
    const interval = setInterval(load, 60000);
    // Timeout: if indices haven't loaded after 15s, set fallback data
    const timeout = setTimeout(() => {
      if (!indicesLoaded.current) {
        setIndices([
          { name: "WIG20", value: null, change24h: null, sparkline: [] },
          { name: "WIG", value: null, change24h: null, sparkline: [] },
          { name: "mWIG40", value: null, change24h: null, sparkline: [] },
          { name: "sWIG80", value: null, change24h: null, sparkline: [] },
        ]);
      }
    }, 15000);
    return () => { clearInterval(interval); clearTimeout(timeout); };
  }, []);

  // World indices
  useEffect(() => {
    const worldDefs = [
      { name: "S&P 500",    stooq: "sp500"  },
      { name: "NASDAQ",     stooq: "nasdaq" },
      { name: "Dow Jones",  stooq: "djia"   },
      { name: "DAX",        stooq: "dax"    },
      { name: "FTSE 100",   stooq: "ftse"   },
      { name: "CAC 40",     stooq: "cac40"  },
      { name: "Nikkei 225", stooq: "nikkei" },
      { name: "Hang Seng",  stooq: "hsi"    },
    ];
    const loadWorld = async () => {
      const symbols = worldDefs.map(d => d.stooq);
      const bulk = await fetchBulk(symbols);
      const built = worldDefs.map(({ name, stooq }) => {
        const d = bulk[stooq];
        if (!d?.close) return { name, value: null, change24h: null, sparkline: [] };
        return {
          name,
          value:     d.close,
          change24h: d.change24h ?? null,
          sparkline: (d.sparkline || []).map(c => ({ close: c })),
        };
      });
      if (built.some(i => i.value !== null)) setWorldIndices(built);
    };
    loadWorld();
    const worldInterval = setInterval(loadWorld, 60000);
    return () => clearInterval(worldInterval);
  }, []);

  const navigateToStock = useCallback((stock) => {
    navigate(`/spolka/${stock.ticker}`);
  }, [navigate]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar
        theme={theme} darkMode={darkMode} setDarkMode={setDarkMode}
        watchlist={watchlist} alerts={alerts} setAlerts={setAlerts}
        tab={tab} setTab={setTab} setViewMode={setViewMode}
        prices={prices} allInstruments={allInstruments}
        drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen}
        onOpenMobileSearch={() => setMobileSearchOpen(true)}
      />
      <MarqueeTicker
        stocks={[...liveStocks, ...COMMODITIES, ...FOREX]}
        prices={prices} changes={changes} theme={theme}
        onSelect={navigateToStock}
      />
      <Breadcrumbs theme={theme} allInstruments={allInstruments} />
      <div style={{ flex: 1 }}>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/spolka/:ticker/analiza" element={<LazyStockAnalysisPage theme={theme} />} />
            <Route path="/analizy" element={<LazyAnalysesListPage theme={theme} />} />
            <Route path="/stock/:ticker" element={<StockRedirect />} />
            <Route path="/spolka/:ticker" element={
              <LazyStockPageRoute prices={prices} changes={changes} theme={theme}
                watchlist={watchlist} toggleWatch={toggleWatch}
                liveStocks={liveStocks} allInstruments={allInstruments} />
            } />
            <Route path="/dywidendy" element={<LazyDividendPage theme={theme} />} />
            <Route path="/fear-greed" element={<ErrorBoundary><LazyFearGreedPage theme={theme} /></ErrorBoundary>} />
            <Route path="/indeksy" element={<LazyIndeksyPage theme={theme} indices={indices} worldIndices={worldIndices} />} />
            <Route path="/indeksy/:slug" element={<LazyIndexDetailPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/indeks" element={<Navigate to="/fear-greed" replace />} />
            <Route path="/wiadomosci" element={<LazyNewsPage theme={theme} />} />
            <Route path="/portfolio" element={<LazyPortfolioPage theme={theme} prices={prices} allInstruments={allInstruments} />} />
            <Route path="/rankingi" element={<LazyRankingsPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/rankingi/:slug" element={<LazyRankingDetailPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/heatmapa" element={<LazyHeatmapPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} setPrices={setPrices} setChanges={setChanges} />} />
            <Route path="/kalkulator-ike-ikze-oki" element={<LazyTaxCalculatorPage theme={theme} />} />
            <Route path="/podsumowanie-sesji" element={<LazySessionsArchivePage theme={theme} />} />
            <Route path="/podsumowanie-sesji/:date" element={<LazySessionDetailPage theme={theme} />} />
            <Route path="/edukacja" element={<LazyEdukacjaHome theme={theme} />} />
            <Route path="/edukacja/slowniczek" element={<LazyGlossaryList theme={theme} />} />
            <Route path="/edukacja/slowniczek/:slug" element={<LazyGlossaryTerm theme={theme} />} />
            <Route path="/edukacja/:slug" element={<LazyEdukacjaSlugRoute theme={theme} />} />
            <Route path="/" element={
              <HomePage
                theme={theme} darkMode={darkMode} setDarkMode={setDarkMode} bgGradient={bgGradient}
                prices={prices} setPrices={setPrices} changes={changes} setChanges={setChanges}
                watchlist={watchlist} toggleWatch={toggleWatch}
                liveStocks={liveStocks} allInstruments={allInstruments}
                indices={indices} worldIndices={worldIndices}
                alerts={alerts} setAlerts={setAlerts}
                tab={tab} setTab={setTab} viewMode={viewMode} setViewMode={setViewMode}
              />
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <Footer theme={theme} />
      {isMobile && (
        <MobileBottomNav
          theme={theme}
          currentPath={location.pathname}
          currentTab={tab}
          drawerOpen={drawerOpen}
          onSelectTab={(t) => { setTab(t); if (t !== "akcje") setViewMode("table"); }}
          onNavigate={navigate}
          onOpenDrawer={() => setDrawerOpen(true)}
        />
      )}
      {isMobile && (
        <MobileSearchModal
          open={mobileSearchOpen}
          onClose={() => setMobileSearchOpen(false)}
          allInstruments={allInstruments}
          prices={prices}
          changes={changes}
          theme={theme}
          onSelectStock={navigateToStock}
          onNavigate={navigate}
          onSelectTab={setTab}
        />
      )}
      <Analytics />
    </div>
  );
}
