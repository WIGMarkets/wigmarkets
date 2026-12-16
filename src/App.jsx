import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { Routes, Route, useNavigate, useLocation, useParams, Navigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { DARK_THEME, LIGHT_THEME } from "./lib/themes.js";
import { fetchBulk, fetchIndices, fetchDynamicList } from "./lib/api.js";
import { STOCKS, COMMODITIES, FOREX } from "./data/stocks.js";
import { GPW_COMPANIES } from "./data/gpw-companies.js";
import { loadAlerts, usePriceAlerts } from "./hooks/usePriceAlerts.js";
import { useIsMobile } from "./hooks/useIsMobile.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import Breadcrumbs from "./components/layout/Breadcrumbs.jsx";
import MarqueeTicker from "./components/MarqueeTicker.jsx";

const LazyMobileBottomNav = lazy(() => import("./components/layout/MobileBottomNav.jsx"));
const LazyMobileSearchModal = lazy(() => import("./components/MobileSearchModal.jsx"));
const LazyGlobalSearchModal = lazy(() => import("./components/GlobalSearchModal.jsx"));

const GPW_BY_TICKER = Object.fromEntries(GPW_COMPANIES.map(c => [c.ticker, c]));

// Parse screener localStorage cache ONCE instead of 3 synchronous JSON.parse calls during mount
function readInitialScreenerCache() {
  const prices = {};
  const changes = {};
  let liveStocks = STOCKS;
  try {
    const raw = localStorage.getItem("wm_cache_screener_v2");
    if (!raw) return { prices, changes, liveStocks };
    const { data } = JSON.parse(raw);
    if (data?.quotes) {
      for (const [ticker, q] of Object.entries(data.quotes)) {
        if (q?.close) {
          prices[ticker] = q.close;
          changes[ticker] = {
            change24h: q.change24h ?? 0,
            volume: q.volume ?? 0,
            sparkline: q.sparkline ?? null,
            change7d: q.change7d ?? 0,
          };
        }
      }
    }
    if (data?.stocks?.length && data.stocks.some(s => s.cap > 0)) {
      liveStocks = data.stocks
        .map(s => ({ ...s, index: s.index || GPW_BY_TICKER[s.ticker]?.index || "WIG" }))
        .sort((a, b) => (b.cap || 0) - (a.cap || 0));
    }
  } catch {
    // ignore corrupted localStorage
  }
  return { prices, changes, liveStocks };
}

// ── Lazy-loaded pages (code splitting — HomePage is lazy so content/calculator routes skip dashboard bundle)
const LazyHomePage = lazy(() => import("./pages/HomePage.jsx"));
const LazyStocksDirectoryPage = lazy(() => import("./pages/StocksDirectoryPage.jsx"));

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
const LazyNotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));
const LazyAboutPage = lazy(() => import("./pages/AboutPage.jsx"));
const LazyEditorialPage = lazy(() => import("./pages/EditorialPage.jsx"));
const LazyMethodologyPage = lazy(() => import("./pages/MethodologyPage.jsx"));
const LazyLegalPage = lazy(() => import("./pages/LegalPage.jsx"));
const LazyStockSubPage = lazy(() => import("./pages/StockSubPage.jsx"));
const LazySectorsPage = lazy(() => import("./pages/SectorsPage.jsx"));
const LazySectorDetailPage = lazy(() => import("./pages/SectorDetailPage.jsx"));
const LazyCompareStocksPage = lazy(() => import("./pages/CompareStocksPage.jsx"));
const LazyCurrenciesPage = lazy(() => import("./pages/CurrenciesPage.jsx"));
const LazyCurrencyDetailPage = lazy(() => import("./pages/CurrencyDetailPage.jsx"));
const LazyCommoditiesPage = lazy(() => import("./pages/CommoditiesPage.jsx"));
const LazyCommodityDetailPage = lazy(() => import("./pages/CommodityDetailPage.jsx"));
const LazyScreenerPage = lazy(() => import("./pages/ScreenerPage.jsx"));
const LazyEspiPage = lazy(() => import("./pages/EspiPage.jsx"));
const LazyNewsArticlePage = lazy(() => import("./pages/NewsArticlePage.jsx"));
const LazyEtfListPage = lazy(() => import("./pages/EtfListPage.jsx"));
const LazyEtfDetailPage = lazy(() => import("./pages/EtfDetailPage.jsx"));
const LazyUsStocksPage = lazy(() => import("./pages/UsStocksPage.jsx"));
const LazyUsStockDetailPage = lazy(() => import("./pages/UsStockDetailPage.jsx"));
const LazyBondsPage = lazy(() => import("./pages/BondsPage.jsx"));
const LazyBondDetailPage = lazy(() => import("./pages/BondDetailPage.jsx"));
const LazyPersonalFinancePage = lazy(() => import("./pages/PersonalFinancePage.jsx"));
const LazyCalculatorsHubPage = lazy(() => import("./pages/CalculatorsHubPage.jsx"));
const LazyBondsCalcPage = lazy(() => import("./pages/calculators/BondsCalculatorPage.jsx"));
const LazyCompoundCalcPage = lazy(() => import("./pages/calculators/CompoundInterestPage.jsx"));
const LazyBelkaCalcPage = lazy(() => import("./pages/calculators/BelkaTaxPage.jsx"));
const LazyMortgageCalcPage = lazy(() => import("./pages/calculators/MortgageCalculatorPage.jsx"));
const LazyDividendCalcPage = lazy(() => import("./pages/calculators/DividendCalcPage.jsx"));
const LazyDepositVsBondsPage = lazy(() => import("./pages/calculators/DepositVsBondsPage.jsx"));
const LazyInflationCalcPage = lazy(() => import("./pages/calculators/InflationCalculatorPage.jsx"));
const LazyEarningsCalPage = lazy(() => import("./pages/EarningsCalendarPage.jsx"));
const LazyMacroCalPage = lazy(() => import("./pages/MacroCalendarPage.jsx"));
const LazyIpoCalPage = lazy(() => import("./pages/IpoCalendarPage.jsx"));
const LazyEmbedWidgetPage = lazy(() => import("./pages/EmbedWidgetPage.jsx"));
const LazyWidgetsPage = lazy(() => import("./pages/WidgetsPage.jsx"));
const LazyReportsPage = lazy(() => import("./pages/ReportsPage.jsx"));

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

  // Hydrate prices, changes & liveStocks from screener localStorage cache in ONE JSON.parse
  const initialCacheRef = useRef(null);
  if (initialCacheRef.current === null) {
    initialCacheRef.current = readInitialScreenerCache();
  }
  const [prices, setPrices] = useState(() => initialCacheRef.current.prices);
  const [changes, setChanges] = useState(() => initialCacheRef.current.changes);
  const [indices, setIndices] = useState(() => {
    try {
      const raw = localStorage.getItem("wm_cache_indices_v2");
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
  const [liveStocks, setLiveStocks] = useState(() => initialCacheRef.current.liveStocks);
  const allInstruments = useMemo(() => [...liveStocks, ...COMMODITIES, ...FOREX], [liveStocks]);

  // Lifted from HomePage / Navbar so MobileBottomNav & MobileSearchModal share them
  const isMobile = useIsMobile();
  const [tab, setTab] = useState("akcje");
  const [viewMode, setViewMode] = useState("table");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const theme = darkMode ? DARK_THEME : LIGHT_THEME;
  const bgGradient = theme.bgPage;

  usePriceAlerts(prices, setAlerts);

  // Global search shortcuts (Cmd+K / Ctrl+K / '/')
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobalSearchOpen(o => !o);
      } else if (e.key === "/" && !inInput && !isMobile) {
        e.preventDefault();
        setGlobalSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobile]);

  const isContentOnlyRoute = useMemo(() => {
    const p = location.pathname;
    return (
      p.startsWith("/edukacja") ||
      p.startsWith("/kalkulator") ||
      p.startsWith("/obligacje") ||
      p.startsWith("/o-nas") ||
      p.startsWith("/redakcja") ||
      p.startsWith("/autor") ||
      p.startsWith("/metodologia") ||
      p.startsWith("/kontakt") ||
      p.startsWith("/polityka-prywatnosci") ||
      p.startsWith("/regulamin") ||
      p.startsWith("/raporty") ||
      p.startsWith("/ipo") ||
      p.startsWith("/kalendarz-")
    );
  }, [location.pathname]);

  // Fetch key macro anchors (EURPLN, USDPLN, Gold) once for top market tape (deferred on pure content routes for CWV)
  useEffect(() => {
    let cancelled = false;
    const run = () => {
      fetchBulk(["eurpln", "usdpln", "xau"]).then((bulk) => {
        if (cancelled || !bulk) return;
        const map = { eurpln: "EURPLN", usdpln: "USDPLN", xau: "XAU" };
        const np = {};
        const nc = {};
        for (const [sym, ticker] of Object.entries(map)) {
          const d = bulk[sym];
          if (d?.close) {
            np[ticker] = d.close;
            nc[ticker] = { change24h: d.change24h ?? 0, change7d: d.change7d ?? 0 };
          }
        }
        if (Object.keys(np).length) {
          setPrices(prev => ({ ...np, ...prev }));
          setChanges(prev => ({ ...nc, ...prev }));
        }
      });
    };
    if (isContentOnlyRoute) {
      const t = setTimeout(run, 2500);
      return () => { cancelled = true; clearTimeout(t); };
    }
    run();
    return () => { cancelled = true; };
  }, [isContentOnlyRoute]);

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
    if (isContentOnlyRoute) return;
    fetchDynamicList().then(applyScreenerData);
    const interval = setInterval(() => {
      if (document.hidden) return;
      fetchDynamicList().then(applyScreenerData);
    }, 120_000); // 2 minutes
    return () => clearInterval(interval);
  }, [applyScreenerData, isContentOnlyRoute]);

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
    if (isContentOnlyRoute) {
      const deferTimer = setTimeout(load, 2000);
      return () => clearTimeout(deferTimer);
    }
    load();
    const interval = setInterval(() => {
      if (document.hidden) return;
      load();
    }, 60000);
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
  }, [isContentOnlyRoute]);

  // World indices
  useEffect(() => {
    if (isContentOnlyRoute) return;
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
    const worldInterval = setInterval(() => {
      if (document.hidden) return;
      loadWorld();
    }, 60000);
    return () => clearInterval(worldInterval);
  }, [isContentOnlyRoute]);

  const navigateToStock = useCallback((stock) => {
    navigate(`/spolka/${stock.ticker}`);
  }, [navigate]);
  const openMobileSearch = useCallback(() => setMobileSearchOpen(true), []);
  const closeMobileSearch = useCallback(() => setMobileSearchOpen(false), []);
  const openGlobalSearch = useCallback(() => setGlobalSearchOpen(true), []);
  const closeGlobalSearch = useCallback(() => setGlobalSearchOpen(false), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const handleMobileSelectTab = useCallback((t) => {
    setTab(t);
    if (t !== "akcje") setViewMode("table");
  }, []);

  const isEmbed = location.pathname.startsWith("/embed/");

  if (isEmbed) {
    return (
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/embed/fear-greed" element={<LazyEmbedWidgetPage type="fear-greed" />} />
          <Route path="/embed/heatmapa" element={<LazyEmbedWidgetPage type="heatmapa" />} />
          <Route path="*" element={<LazyNotFoundPage theme={theme} />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <a href="#main-content" className="skip-link">Przejdź do głównej treści</a>
      <Navbar
        theme={theme} darkMode={darkMode} setDarkMode={setDarkMode}
        watchlist={watchlist} alerts={alerts} setAlerts={setAlerts}
        tab={tab} setTab={setTab} setViewMode={setViewMode}
        prices={prices} allInstruments={allInstruments}
        drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen}
        onOpenMobileSearch={openMobileSearch}
        onOpenGlobalSearch={openGlobalSearch}
      />
      <MarqueeTicker
        indices={indices}
        worldIndices={worldIndices}
        prices={prices}
        changes={changes}
        theme={theme}
      />
      <Breadcrumbs theme={theme} allInstruments={allInstruments} />
      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/spolki" element={<LazyStocksDirectoryPage theme={theme} />} />
            <Route path="/spolka/:ticker/analiza" element={<LazyStockAnalysisPage theme={theme} />} />
            <Route path="/spolka/:ticker/:subtab" element={<LazyStockSubPage theme={theme} prices={prices} changes={changes} liveStocks={liveStocks} />} />
            <Route path="/analizy" element={<LazyAnalysesListPage theme={theme} />} />
            <Route path="/stock/:ticker" element={<StockRedirect />} />
            <Route path="/spolka/:ticker" element={
              <LazyStockPageRoute prices={prices} changes={changes} theme={theme}
                watchlist={watchlist} toggleWatch={toggleWatch}
                liveStocks={liveStocks} allInstruments={allInstruments} />
            } />
            <Route path="/dywidendy" element={<LazyDividendPage theme={theme} />} />
            <Route path="/dywidendy/:year" element={<LazyDividendPage theme={theme} />} />
            <Route path="/fear-greed" element={<ErrorBoundary><LazyFearGreedPage theme={theme} /></ErrorBoundary>} />
            <Route path="/indeksy" element={<LazyIndeksyPage theme={theme} indices={indices} worldIndices={worldIndices} />} />
            <Route path="/indeksy/:slug" element={<LazyIndexDetailPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/indeks" element={<Navigate to="/fear-greed" replace />} />
            <Route path="/wiadomosci" element={<LazyNewsPage theme={theme} />} />
            <Route path="/wiadomosci/:slug" element={<LazyNewsArticlePage theme={theme} />} />
            <Route path="/espi" element={<LazyEspiPage theme={theme} />} />
            <Route path="/espi/:slug" element={<LazyEspiPage theme={theme} />} />
            <Route path="/portfolio" element={<LazyPortfolioPage theme={theme} prices={prices} allInstruments={allInstruments} />} />
            <Route path="/rankingi" element={<LazyRankingsPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/rankingi/:slug" element={<LazyRankingDetailPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/heatmapa" element={<LazyHeatmapPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} setPrices={setPrices} setChanges={setChanges} />} />
            <Route path="/sektory" element={<LazySectorsPage theme={theme} liveStocks={liveStocks} changes={changes} />} />
            <Route path="/sektory/:slug" element={<LazySectorDetailPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/porownaj" element={<LazyCompareStocksPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/porownaj/:pair" element={<LazyCompareStocksPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/screener" element={<LazyScreenerPage theme={theme} liveStocks={liveStocks} prices={prices} changes={changes} />} />
            <Route path="/waluty" element={<LazyCurrenciesPage theme={theme} mode="hub" />} />
            <Route path="/waluty/kursy-nbp" element={<LazyCurrenciesPage theme={theme} mode="nbp" />} />
            <Route path="/waluty/kalkulator-walutowy" element={<LazyCurrenciesPage theme={theme} mode="calc" />} />
            <Route path="/waluty/przelicznik/:amountSlug" element={<LazyCurrencyDetailPage theme={theme} isConversion={true} />} />
            <Route path="/waluty/:slug" element={<LazyCurrencyDetailPage theme={theme} isConversion={false} />} />
            <Route path="/surowce" element={<LazyCommoditiesPage theme={theme} />} />
            <Route path="/surowce/:slug" element={<LazyCommodityDetailPage theme={theme} />} />
            <Route path="/etf" element={<LazyEtfListPage theme={theme} />} />
            <Route path="/etf/:slug" element={<LazyEtfDetailPage theme={theme} />} />
            <Route path="/akcje-usa" element={<LazyUsStocksPage theme={theme} />} />
            <Route path="/akcje-usa/:ticker" element={<LazyUsStockDetailPage theme={theme} />} />
            <Route path="/obligacje" element={<LazyBondsPage theme={theme} />} />
            <Route path="/obligacje/:series" element={<LazyBondDetailPage theme={theme} />} />
            <Route path="/finanse-osobiste" element={<LazyPersonalFinancePage theme={theme} />} />
            <Route path="/kalkulator-ike-ikze-oki" element={<LazyTaxCalculatorPage theme={theme} />} />
            <Route path="/kalkulatory" element={<LazyCalculatorsHubPage theme={theme} />} />
            <Route path="/kalkulatory/obligacje-skarbowe" element={<LazyBondsCalcPage theme={theme} />} />
            <Route path="/kalkulatory/procent-skladany" element={<LazyCompoundCalcPage theme={theme} />} />
            <Route path="/kalkulatory/podatek-belki-pit-38" element={<LazyBelkaCalcPage theme={theme} />} />
            <Route path="/kalkulatory/kredyt-hipoteczny" element={<LazyMortgageCalcPage theme={theme} />} />
            <Route path="/kalkulatory/dywidendowy" element={<LazyDividendCalcPage theme={theme} />} />
            <Route path="/kalkulatory/lokata-vs-obligacje" element={<LazyDepositVsBondsPage theme={theme} />} />
            <Route path="/kalkulatory/inflacja" element={<LazyInflationCalcPage theme={theme} />} />
            <Route path="/kalendarz-wynikow" element={<LazyEarningsCalPage theme={theme} />} />
            <Route path="/kalendarz-makro" element={<LazyMacroCalPage theme={theme} />} />
            <Route path="/ipo" element={<LazyIpoCalPage theme={theme} />} />
            <Route path="/widgety" element={<LazyWidgetsPage theme={theme} />} />
            <Route path="/raporty" element={<LazyReportsPage theme={theme} />} />
            <Route path="/raporty/:slug" element={<LazyReportsPage theme={theme} />} />
            <Route path="/o-nas" element={<LazyAboutPage theme={theme} />} />
            <Route path="/redakcja" element={<LazyEditorialPage theme={theme} />} />
            <Route path="/autor/:slug" element={<LazyEditorialPage theme={theme} />} />
            <Route path="/metodologia" element={<LazyMethodologyPage theme={theme} />} />
            <Route path="/kontakt" element={<LazyLegalPage theme={theme} pageKey="kontakt" />} />
            <Route path="/polityka-prywatnosci" element={<LazyLegalPage theme={theme} pageKey="polityka-prywatnosci" />} />
            <Route path="/regulamin" element={<LazyLegalPage theme={theme} pageKey="regulamin" />} />
            <Route path="/podsumowanie-sesji" element={<LazySessionsArchivePage theme={theme} />} />
            <Route path="/podsumowanie-sesji/:date" element={<LazySessionDetailPage theme={theme} />} />
            <Route path="/edukacja" element={<LazyEdukacjaHome theme={theme} />} />
            <Route path="/edukacja/slowniczek" element={<LazyGlossaryList theme={theme} />} />
            <Route path="/edukacja/slowniczek/:slug" element={<LazyGlossaryTerm theme={theme} />} />
            <Route path="/edukacja/obligacje-skarbowe-2026" element={<Navigate to="/edukacja/obligacje-skarbowe" replace />} />
            <Route path="/edukacja/:slug" element={<LazyEdukacjaSlugRoute theme={theme} />} />
            <Route path="/" element={
              <LazyHomePage
                theme={theme} darkMode={darkMode} setDarkMode={setDarkMode} bgGradient={bgGradient}
                prices={prices} setPrices={setPrices} changes={changes} setChanges={setChanges}
                watchlist={watchlist} toggleWatch={toggleWatch}
                liveStocks={liveStocks} allInstruments={allInstruments}
                indices={indices} worldIndices={worldIndices}
                alerts={alerts} setAlerts={setAlerts}
                tab={tab} setTab={setTab} viewMode={viewMode} setViewMode={setViewMode}
              />
            } />
            <Route path="*" element={<LazyNotFoundPage theme={theme} />} />
          </Routes>
        </Suspense>
      </main>
      <Footer theme={theme} />
      {isMobile && (
        <Suspense fallback={null}>
          <LazyMobileBottomNav
            theme={theme}
            currentPath={location.pathname}
            currentTab={tab}
            drawerOpen={drawerOpen}
            onSelectTab={handleMobileSelectTab}
            onNavigate={navigate}
            onOpenDrawer={openDrawer}
          />
        </Suspense>
      )}
      {isMobile && mobileSearchOpen && (
        <Suspense fallback={null}>
          <LazyMobileSearchModal
            open={mobileSearchOpen}
            onClose={closeMobileSearch}
            allInstruments={allInstruments}
            prices={prices}
            changes={changes}
            theme={theme}
            onSelectStock={navigateToStock}
            onNavigate={navigate}
            onSelectTab={setTab}
          />
        </Suspense>
      )}
      {globalSearchOpen && (
        <Suspense fallback={null}>
          <LazyGlobalSearchModal
            open={globalSearchOpen}
            onClose={closeGlobalSearch}
            allInstruments={allInstruments}
            prices={prices}
            changes={changes}
            theme={theme}
          />
        </Suspense>
      )}
      <Analytics />
    </div>
  );
}
