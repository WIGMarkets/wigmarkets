import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import { fetchBulk, fetchRedditTrends, fetchFearGreed } from "../lib/api.js";
import { COMMODITIES, FOREX } from "../data/stocks.js";
import { FEAR_HISTORY_YEAR } from "../data/constants.js";
import { EDITORIAL_NEWS } from "../data/editorial-news.js";
import { ESPI_SEED } from "../data/espi-seed.js";
import StockTableRow from "../components/market/StockTableRow.jsx";

import Heatmap from "../components/Heatmap.jsx";
import SessionStats from "../components/SessionStats.jsx";
import FearGauge from "../components/FearGauge.jsx";
import StockModal from "../components/StockModal.jsx";
import StockLogo from "../components/StockLogo.jsx";
import MarketOverviewCards from "../components/MarketOverviewCards.jsx";
import IndeksyView from "../components/IndeksyView.jsx";
import WorldIndicesView from "../components/WorldIndicesView.jsx";

import ScreenerView from "../components/ScreenerView.jsx";
import SkeletonRow from "../components/SkeletonRow.jsx";
import ToastContainer from "../components/ToastContainer.jsx";
import Icon from "../components/edukacja/Icon.jsx";

import FilterDropdown from "../components/ui/FilterDropdown.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { useSEO } from "../lib/seo.js";

export default function HomePage({
  theme, darkMode, setDarkMode, bgGradient,
  prices, setPrices, changes, setChanges,
  watchlist, toggleWatch,
  liveStocks, allInstruments,
  indices, worldIndices,
  alerts, setAlerts,
  tab: tabProp, setTab: setTabProp, viewMode, setViewMode,
}) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const tab = tabProp;
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("cap");
  const [sortDir, setSortDir] = useState("desc");
  const [filter, setFilter] = useState("all");
  const [indexFilter, setIndexFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [redditData, setRedditData] = useState({ ranked: [], postsScanned: 0, loading: false });
  const [selected, setSelected] = useState(null);
  const [watchFilter, setWatchFilter] = useState(false);
  const setTab = useCallback((t) => {
    setTabProp(t);
    setPage(1);
    setFilter("all");
    setIndexFilter("all");
    setWatchFilter(t === "watchlist");
  }, [setTabProp]);
  const [hoveredRow, setHoveredRow] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showPE, setShowPE] = useState(false);
  const [showDiv, setShowDiv] = useState(false);
  const [fgData, setFgData] = useState(null);
  const [moversTab, setMoversTab] = useState("gainers");
  const searchRef = useRef(null);
  const PER_PAGE = 20;

  const navigateToStock = useCallback((stock) => {
    navigate(`/spolka/${stock.ticker}`);
  }, [navigate]);

  // Set home page title/meta
  useSEO({
    path: "/",
    title: "WIGmarkets.pl — Notowania GPW na żywo, kursy akcji i WIG20",
    description: `Kompleksowy portal giełdowy z notowaniami ${liveStocks.length} spółek GPW, walutami NBP, ETF-ami, analizą fundamentalną i techniczną oraz GPW Fear & Greed Index.`,
  });

  // Fetch Fear & Greed data
  useEffect(() => {
    fetchFearGreed().then(data => { if (data) setFgData(data); });
  }, []);

  // Refresh active data based on tab
  useEffect(() => {
    const activeData = tab === "watchlist" ? allInstruments : tab === "forex" ? FOREX : (tab === "akcje" || tab === "screener" || tab === "popularne") ? liveStocks : COMMODITIES;
    const symbols = activeData.map(item => item.stooq || item.ticker.toLowerCase());
    const fetchAll = async () => {
      const bulk = await fetchBulk(symbols);
      const newPrices = {};
      const newChanges = {};
      for (const item of activeData) {
        const sym = item.stooq || item.ticker.toLowerCase();
        const data = bulk[sym];
        if (data?.close) {
          newPrices[item.ticker] = data.close;
          newChanges[item.ticker] = { change24h: data.change24h ?? 0, change7d: data.change7d ?? 0, volume: data.volume ?? 0, sparkline: data.sparkline ?? null };
        }
      }
      if (Object.keys(newPrices).length) {
        setPrices(prev => ({ ...prev, ...newPrices }));
        setChanges(prev => ({ ...prev, ...newChanges }));
      }
    };
    fetchAll();
    const interval = setInterval(fetchAll, 60000);
    return () => clearInterval(interval);
  }, [tab, liveStocks]);

  // Reddit trends
  useEffect(() => {
    if (tab !== "popularne") return;
    const tickers = liveStocks.map(s => s.ticker);
    const load = () =>
      fetchRedditTrends(tickers).then(data =>
        setRedditData({ ...data, loading: false })
      );
    setRedditData(d => ({ ...d, loading: true }));
    load();
    const interval = setInterval(load, 300_000);
    return () => clearInterval(interval);
  }, [tab]);

  const activeData = tab === "watchlist" ? allInstruments : tab === "forex" ? FOREX : (tab === "akcje" || tab === "screener" || tab === "popularne") ? liveStocks : COMMODITIES;
  const sectors = useMemo(() => ["all", ...Array.from(new Set(activeData.map(s => s.sector).filter(Boolean))).sort()], [activeData]);
  const sectorOptions = useMemo(() => {
    const counts = {};
    for (const s of activeData) { if (s.sector) counts[s.sector] = (counts[s.sector] || 0) + 1; }
    return sectors.map(s => ({
      id: s,
      label: s === "all" ? "Wszystkie sektory" : s,
      count: s === "all" ? null : counts[s] || 0,
    }));
  }, [sectors, activeData]);

  const indexOptions = useMemo(() => {
    const counts = { WIG20: 0, mWIG40: 0, sWIG80: 0, WIG: 0 };
    for (const s of liveStocks) {
      if (counts[s.index] !== undefined) counts[s.index]++;
    }
    return [
      { id: "all", label: "Wszystkie", count: liveStocks.length },
      { id: "WIG20", label: "WIG20", count: counts.WIG20 },
      { id: "mWIG40", label: "mWIG40", count: counts.mWIG40 },
      { id: "sWIG80", label: "sWIG80", count: counts.sWIG80 },
      { id: "WIG", label: "Pozostałe WIG", count: counts.WIG },
    ];
  }, [liveStocks]);

  const sortOptions = useMemo(() => [
    { id: "cap:desc", label: "Sortuj: Kapitalizacja" },
    { id: "change24h:desc", label: "Sortuj: Wzrosty 24h" },
    { id: "change24h:asc", label: "Sortuj: Spadki 24h" },
    { id: "price:desc", label: "Sortuj: Kurs (najw.)" },
    { id: "volume:desc", label: "Sortuj: Obrót" },
    { id: "pe:asc", label: "Sortuj: C/Z (najniższe)" },
    { id: "div:desc", label: "Sortuj: Dywidenda %" },
  ], []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return activeData
      .filter(s => (tab !== "watchlist" && !watchFilter) || watchlist.has(s.ticker))
      .filter(s => tab !== "akcje" || indexFilter === "all" || s.index === indexFilter)
      .filter(s => filter === "all" || s.sector === filter)
      .filter(s => (s.name || "").toLowerCase().includes(q) || (s.ticker || "").toLowerCase().includes(q))
      .sort((a, b) => {
        let av = a[sortBy] ?? 0, bv = b[sortBy] ?? 0;
        if (sortBy === "price")     { av = prices[a.ticker] || 0; bv = prices[b.ticker] || 0; }
        if (sortBy === "change24h") { av = changes[a.ticker]?.change24h ?? 0; bv = changes[b.ticker]?.change24h ?? 0; }
        if (sortBy === "change7d")  { av = changes[a.ticker]?.change7d  ?? 0; bv = changes[b.ticker]?.change7d  ?? 0; }
        if (sortBy === "volume")    { av = (changes[a.ticker]?.volume ?? 0) * (prices[a.ticker] || 0); bv = (changes[b.ticker]?.volume ?? 0) * (prices[b.ticker] || 0); }
        if (sortBy === "pe")        { av = a.pe > 0 ? a.pe : (sortDir === "asc" ? 1e9 : -1); bv = b.pe > 0 ? b.pe : (sortDir === "asc" ? 1e9 : -1); }
        if (sortBy === "div")       { av = a.div ?? 0; bv = b.div ?? 0; }
        return sortDir === "desc" ? bv - av : av - bv;
      });
  }, [activeData, tab, indexFilter, filter, search, sortBy, sortDir, prices, changes, watchFilter, watchlist]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    enabled: true,
    onSlash: () => searchRef.current?.focus(),
    onEsc: () => {
      if (selected)  { setSelected(null); return; }
      if (search)    { setSearch(""); return; }
      searchRef.current?.blur();
    },
    onDown: () => setHoveredRow(r => Math.min(r + 1, visible.length - 1)),
    onUp:   () => setHoveredRow(r => Math.max(r - 1, 0)),
    onEnter: () => { const s = visible[hoveredRow]; if (s) navigateToStock(s); },
    onHelp: () => setShowShortcuts(s => !s),
  });

  const handleSort = (col) => { if (sortBy === col) setSortDir(d => d === "desc" ? "asc" : "desc"); else { setSortBy(col); setSortDir("desc"); } };
  const col = (label, key, right = true) => (
    <th onClick={() => handleSort(key)} style={{ padding: isMobile ? "10px 8px" : "11px 16px", textAlign: right ? "right" : "left", fontSize: 10, color: sortBy === key ? theme.textBright : theme.textSecondary, cursor: "pointer", whiteSpace: "nowrap", userSelect: "none", borderBottom: sortBy === key ? `2px solid ${theme.accentLine || theme.accent}` : `1px solid ${theme.border}`, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-ui)", transition: "color 0.15s, border-color 0.15s", background: theme.bgCardAlt }}>
      {label}{" "}
      {sortBy === key
        ? (sortDir === "desc" ? <Icon name="chevron-down" size={12} /> : <Icon name="chevron-up" size={12} />)
        : <Icon name="chevrons-up-down" size={10} style={{ opacity: 0.35 }} />}
    </th>
  );

  const activeMoversPool = useMemo(() =>
    liveStocks.filter(s => prices[s.ticker] > 0 && changes[s.ticker]?.change24h != null && changes[s.ticker].change24h !== 0),
    [liveStocks, prices, changes]
  );
  const topGainers = useMemo(() =>
    [...activeMoversPool].sort((a, b) => (changes[b.ticker]?.change24h ?? 0) - (changes[a.ticker]?.change24h ?? 0)).slice(0, 5),
    [changes, activeMoversPool]
  );
  const topLosers = useMemo(() =>
    [...activeMoversPool].sort((a, b) => (changes[a.ticker]?.change24h ?? 0) - (changes[b.ticker]?.change24h ?? 0)).slice(0, 5),
    [changes, activeMoversPool]
  );
  const popularStocks = useMemo(() =>
    redditData.ranked
      .map(({ ticker, mentions }) => {
        const stock = liveStocks.find(s => s.ticker === ticker);
        return stock ? { ...stock, mentions } : null;
      })
      .filter(Boolean),
    [redditData.ranked, liveStocks]
  );
  const topMovers = useMemo(() =>
    [...liveStocks]
      .filter(s => (changes[s.ticker]?.change24h ?? 0) !== 0)
      .sort((a, b) => Math.abs(changes[b.ticker]?.change24h ?? 0) - Math.abs(changes[a.ticker]?.change24h ?? 0))
      .slice(0, 12)
      .map(s => ({ ...s, mentions: null })),
    [changes, liveStocks]
  );

  const fgValue = fgData?.current?.value ?? FEAR_HISTORY_YEAR[FEAR_HISTORY_YEAR.length - 1];
  const fgHistory = fgData?.history?.slice(-30).map(h => h.value) ?? null;
  const fgComponents = fgData?.current?.indicators ?? null;
  const fgHistorical = fgData?.historical ?? null;

  return (
    <div style={{ color: theme.text, fontFamily: "var(--font-ui)" }}>

      {selected && <StockModal stock={selected} price={prices[selected.ticker]} change24h={changes[selected.ticker]?.change24h ?? 0} change7d={changes[selected.ticker]?.change7d ?? 0} onClose={() => setSelected(null)} theme={theme} />}

      {/* Shortcuts help modal */}
      {showShortcuts && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setShowShortcuts(false)}>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 28, minWidth: 300 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: 15, color: theme.textBright, marginBottom: 18 }}>Skróty klawiszowe</div>
            {[
              ["/  lub  f", "Fokus na wyszukiwarkę"],
              ["Esc", "Zamknij / wyczyść"],
              ["j  /  Down", "Następny wiersz"],
              ["k  /  Up", "Poprzedni wiersz"],
              ["Enter", "Otwórz podświetlony instrument"],
              ["?", "Pokaż / ukryj ten panel"],
            ].map(([key, desc]) => (
              <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${theme.bgCardAlt}`, fontSize: 13 }}>
                <kbd style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 5, padding: "2px 8px", fontFamily: "monospace", fontSize: 12, color: theme.textBright }}>{key}</kbd>
                <span style={{ color: theme.textSecondary }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Market Overview Dashboard */}
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: isMobile ? "12px 12px 0" : "18px 24px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <h1 style={{ fontSize: isMobile ? 16 : 18, fontWeight: 700, color: theme.textBright, margin: 0, letterSpacing: "-0.01em", fontFamily: "var(--font-ui)" }}>
            Notowania GPW — przegląd rynku akcji
          </h1>
          <span style={{ fontSize: 12, color: theme.textSecondary, fontFamily: "var(--font-ui)", fontVariantNumeric: "tabular-nums" }}>
            Warszawa · {liveStocks.length} spółek notowanych
          </span>
        </div>
        <MarketOverviewCards
          indices={indices}
          topGainers={topGainers}
          topLosers={topLosers}
          changes={changes}
          prices={prices}
          navigateToStock={navigateToStock}
          navigateToFearGreed={() => setTab("indeksy")}
          theme={theme}
          isMobile={isMobile}
        />
      </div>

      <div style={{ padding: isMobile ? "12px 12px 0" : "18px 24px 0", maxWidth: 1400, margin: "0 auto" }}>
        {/* Editorial underline tabs + view toggles (no floating card, no icon-itis) */}
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          gap: 12, marginBottom: 16, flexWrap: "nowrap",
          overflowX: "auto", WebkitOverflowScrolling: "touch",
          msOverflowStyle: "none", scrollbarWidth: "none",
          borderBottom: `1px solid ${theme.border}`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 14 : 22, flexShrink: 0 }}>
            {[
              ["akcje", "Akcje GPW"],
              ["popularne", "Popularne"],
              ["screener", "Screener"],
              ["watchlist", `Obserwowane${watchlist.size ? ` (${watchlist.size})` : ""}`],
            ].map(([key, label]) => {
              const active = tab === key;
              return (
                <button key={key} onClick={() => setTab(key)}
                  style={{
                    padding: "10px 2px",
                    border: "none",
                    borderBottom: active ? `2px solid ${theme.accentLine || theme.accent}` : "2px solid transparent",
                    marginBottom: -1,
                    background: "transparent",
                    color: active ? theme.textBright : theme.textSecondary,
                    fontSize: 13, fontWeight: active ? 600 : 500,
                    cursor: "pointer", fontFamily: "var(--font-ui)",
                    flexShrink: 0, transition: "color 0.15s, border-color 0.15s",
                    whiteSpace: "nowrap",
                  }}
                >{label}</button>
              );
            })}
            {!isMobile && (
              <>
                <span style={{ width: 1, height: 14, background: theme.border, margin: "0 2px" }} />
                {[
                  { to: "/etf", label: "ETF-y" },
                  { to: "/akcje-usa", label: "Akcje USA" },
                  { to: "/waluty", label: "Waluty NBP" },
                ].map(ext => (
                  <Link
                    key={ext.to}
                    to={ext.to}
                    style={{
                      padding: "10px 2px",
                      fontSize: 13,
                      fontWeight: 500,
                      color: theme.textSecondary,
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }}
                  >
                    {ext.label}
                  </Link>
                ))}
              </>
            )}
          </div>

          {/* View mode toggle (table/heatmap) */}
          {(tab === "akcje" || tab === "watchlist") && !isMobile && (
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, paddingBottom: 6, flexShrink: 0 }}>
              <div style={{
                display: "flex", borderRadius: 4,
                background: theme.bgCard, overflow: "hidden",
                border: `1px solid ${theme.border}`,
              }}>
                {[["table", "Tabela"], ["heatmap", "Heatmapa"]].map(([key, label]) => (
                  <button key={key} onClick={() => setViewMode(key)} style={{
                    padding: "5px 12px", border: "none",
                    background: viewMode === key ? theme.accentSolid : "transparent",
                    color: viewMode === key ? theme.accentText : theme.textSecondary,
                    fontSize: 12, cursor: "pointer", fontFamily: "inherit",
                    fontWeight: viewMode === key ? 600 : 500, whiteSpace: "nowrap",
                  }}>{label}</button>
                ))}
              </div>
              <Link to="/heatmapa" style={{
                padding: "5px 10px", borderRadius: 4,
                border: `1px solid ${theme.border}`,
                background: theme.bgCard,
                color: theme.textSecondary,
                fontSize: 12, textDecoration: "none",
                fontFamily: "var(--font-ui)",
                display: "inline-flex", alignItems: "center", gap: 4,
                transition: "color 0.15s, border-color 0.15s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={e => { e.currentTarget.style.color = theme.accent; e.currentTarget.style.borderColor = theme.accent; }}
              onMouseLeave={e => { e.currentTarget.style.color = theme.textSecondary; e.currentTarget.style.borderColor = theme.border; }}
              >
                Pełny ekran ↗
              </Link>
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", display: isMobile ? "block" : "grid", gridTemplateColumns: (tab === "screener" || tab === "forex" || tab === "indeksy" || tab === "swiatowe") ? "1fr" : "minmax(0, 1fr) 320px", gap: 20, padding: isMobile ? "0 12px" : "0 24px", marginBottom: 32 }}>
        {tab === "screener" ? (
          <ScreenerView stocks={liveStocks} prices={prices} changes={changes} theme={theme} onSelect={navigateToStock} />
        ) : tab === "indeksy" ? (
          <IndeksyView indices={indices} theme={theme} isMobile={isMobile} />
        ) : tab === "swiatowe" ? (
          <WorldIndicesView worldIndices={worldIndices} gpwIndices={indices} theme={theme} isMobile={isMobile} />
        ) : (<>
        <div>
          {/* Popularne tab */}
          {tab === "popularne" && (() => {
            const isReddit = popularStocks.length > 0;
            const displayStocks = isReddit ? popularStocks : topMovers;
            return (
            <div>
              <div style={{ marginBottom: 16, fontSize: 12, color: theme.textSecondary }}>
                {isReddit
                  ? `Trendy z Reddit (r/inwestowanie, r/gielda) · ${redditData.postsScanned} postów`
                  : "Najbardziej aktywne spółki dziś"}
              </div>
              {displayStocks.length === 0 && (
                <div style={{ textAlign: "center", padding: 48, color: theme.textSecondary }}>Ładowanie danych...</div>
              )}
              {displayStocks.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(3, 1fr)", gap: isMobile ? 10 : 16 }}>
                  {displayStocks.map((s, i) => {
                    const price = prices[s.ticker];
                    const c24h = changes[s.ticker]?.change24h ?? 0;
                    return (
                      <div key={s.ticker} onClick={() => navigateToStock(s)}
                        style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: isMobile ? 12 : 16, cursor: "pointer", position: "relative", transition: "border-color 0.15s" }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = theme.borderHover || theme.accent; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = theme.border; }}
                      >
                        <div style={{ position: "absolute", top: 10, right: 12, fontSize: 11, color: theme.textMuted, fontWeight: 600, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>#{i + 1}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                          <StockLogo ticker={s.ticker} size={32} sector={s.sector} />
                          <div>
                            <div style={{ fontWeight: 700, color: theme.textBright, fontSize: 14, fontFamily: "var(--font-mono)" }}>{s.ticker}</div>
                            <div style={{ fontSize: 11, color: theme.textSecondary }}>{s.sector}</div>
                          </div>
                        </div>
                        <div style={{ fontSize: isMobile ? 11 : 12, color: theme.textSecondary, marginBottom: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ fontWeight: 600, color: theme.textBright, fontSize: 13, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{fmt(price)} zł</div>
                          <span style={{ fontSize: 12, fontWeight: 600, color: changeColor(c24h, theme), fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{changeFmt(c24h)}</span>
                        </div>
                        {s.mentions !== null && (
                          <div style={{ marginTop: 8, fontSize: 11, fontWeight: 600, color: theme.textSecondary }}>
                            {`${s.mentions} ${s.mentions === 1 ? "wzmianka" : s.mentions < 5 ? "wzmianki" : "wzmianek"} na Reddit`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            );
          })()}

          {/* Heatmap view */}
          {viewMode === "heatmap" && tab === "akcje" && !isMobile && (
            <Heatmap stocks={liveStocks} prices={prices} changes={changes} theme={theme} onSelect={navigateToStock} />
          )}

          {tab === "watchlist" && watchlist.size === 0 && (
            <div style={{ textAlign: "center", padding: "60px 0", color: theme.textSecondary }}>
              <div style={{ marginBottom: 14, color: "#ffd700" }}><Icon name="star" size={36} /></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: theme.text, marginBottom: 8 }}>Lista obserwowanych jest pusta</div>
              <div style={{ fontSize: 13 }}>Kliknij gwiazdkę przy instrumencie w zakładce Akcje, Surowce lub Forex</div>
            </div>
          )}
          {tab !== "popularne" && (tab !== "watchlist" || watchlist.size > 0) && (<>
          {/* Index quick-filter bar */}
          {tab === "akcje" && (
            <div style={{
              display: "flex",
              gap: 6,
              marginBottom: 10,
              overflowX: "auto",
              WebkitOverflowScrolling: "touch",
              scrollbarWidth: "none",
              paddingBottom: 2,
            }}>
              {indexOptions.map((opt) => {
                const active = indexFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { setIndexFilter(opt.id); setPage(1); }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: isMobile ? "5px 10px" : "5px 11px",
                      borderRadius: 4,
                      border: `1px solid ${active ? theme.accentSolid : theme.borderInput}`,
                      background: active ? theme.accentSolid : theme.bgCard,
                      color: active ? theme.accentText : theme.textSecondary,
                      fontSize: 12,
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                      fontFamily: "var(--font-ui)",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      transition: "all 0.15s",
                    }}
                  >
                    <span>{opt.label}</span>
                    <span style={{
                      fontSize: 10,
                      opacity: active ? 0.85 : 0.65,
                      fontFamily: "var(--font-mono)",
                      fontVariantNumeric: "tabular-nums",
                    }}>
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Controls */}
          <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", gap: 8, marginBottom: 12 }}>
            <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
              <input ref={searchRef} value={search} onChange={e => { setSearch(e.target.value); setPage(1); setHoveredRow(0); }} placeholder={isMobile ? "Szukaj spółki lub tickera..." : "Szukaj... (/ aby otworzyć)"}
                onFocus={e => { e.target.style.borderColor = theme.accent; }}
                onBlur={e => { e.target.style.borderColor = theme.borderInput; }}
                style={{ width: "100%", height: isMobile ? 40 : 38, background: theme.bgInput || theme.bgCard, border: `1px solid ${theme.borderInput}`, borderRadius: 4, padding: search ? "0 34px 0 12px" : "0 12px", color: theme.text, fontSize: isMobile ? 16 : 13, outline: "none", fontFamily: "var(--font-ui)", transition: "border-color 0.15s" }} />
              {search && (
                <button
                  type="button"
                  onClick={() => { setSearch(""); setPage(1); }}
                  aria-label="Wyczyść wyszukiwanie"
                  style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: theme.textMuted, cursor: "pointer", padding: 4, display: "inline-flex" }}
                >
                  <Icon name="x" size={15} />
                </button>
              )}
            </div>
            {isMobile ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <FilterDropdown options={sectorOptions} value={filter} onChange={v => { setFilter(v); setPage(1); }} theme={theme} minWidth={180} align="left" />
                <FilterDropdown
                  options={sortOptions}
                  value={`${sortBy}:${sortDir}`}
                  onChange={v => {
                    const [k, d] = v.split(":");
                    setSortBy(k);
                    setSortDir(d);
                    setPage(1);
                  }}
                  theme={theme}
                  minWidth={180}
                  align="right"
                />
              </div>
            ) : (
              <>
                <div style={{ width: 200, flexShrink: 0 }}>
                  <FilterDropdown options={sectorOptions} value={filter} onChange={v => { setFilter(v); setPage(1); }} theme={theme} minWidth={220} />
                </div>
                {tab === "akcje" && (
                  <>
                    <button onClick={() => setShowPE(v => !v)} style={{ padding: "8px 14px", borderRadius: 4, border: `1px solid ${showPE ? theme.accentSolid : theme.borderInput}`, background: showPE ? theme.accentSolid : "transparent", color: showPE ? theme.accentText : theme.textSecondary, fontSize: 12, fontWeight: showPE ? 600 : 500, cursor: "pointer", fontFamily: "var(--font-ui)", whiteSpace: "nowrap", transition: "all 0.15s" }}>P/E</button>
                    <button onClick={() => setShowDiv(v => !v)} style={{ padding: "8px 14px", borderRadius: 4, border: `1px solid ${showDiv ? theme.accentSolid : theme.borderInput}`, background: showDiv ? theme.accentSolid : "transparent", color: showDiv ? theme.accentText : theme.textSecondary, fontSize: 12, fontWeight: showDiv ? 600 : 500, cursor: "pointer", fontFamily: "var(--font-ui)", whiteSpace: "nowrap", transition: "all 0.15s" }}>Dyw %</button>
                  </>
                )}
              </>
            )}
          </div>

          {/* Table */}
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflow: "hidden" }}>
            <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: isMobile ? 12 : 13, minWidth: isMobile ? "auto" : 600 }}>
                <thead style={{ position: "sticky", top: 0, zIndex: 2, background: theme.bgCardAlt }}>
                  <tr>
                    <th style={{ padding: isMobile ? "9px 4px 9px 8px" : "11px 10px", borderBottom: `1px solid ${theme.border}`, width: isMobile ? 32 : 56, background: theme.bgCardAlt }}></th>
                    <th style={{ padding: isMobile ? "9px 6px" : "11px 16px", textAlign: "left", fontSize: 10, color: theme.textSecondary, borderBottom: `1px solid ${theme.border}`, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-ui)", background: theme.bgCardAlt }}>{isMobile ? "Spółka" : "Instrument"}</th>
                    {isMobile ? (
                      <th style={{ padding: "9px 10px 9px 6px", textAlign: "right", fontSize: 10, color: theme.textSecondary, borderBottom: `1px solid ${theme.border}`, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-ui)", background: theme.bgCardAlt, whiteSpace: "nowrap" }}>Kurs / 24h</th>
                    ) : (
                      <>
                        {col("Kurs", "price")}
                        {col("24h %", "change24h")}
                        {col("7d %", "change7d")}
                        {(tab === "akcje" || tab === "screener") && col("Kapitalizacja", "cap")}
                        {tab !== "screener" && col("Obrót", "volume")}
                        {(tab === "akcje") && showPE && col("P/E", "pe")}
                        {(tab === "akcje") && showDiv && col("Dyw %", "div")}
                        <th style={{ padding: "11px 16px", textAlign: "right", fontSize: 10, color: theme.textSecondary, borderBottom: `1px solid ${theme.border}`, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--font-ui)", background: theme.bgCardAlt }}>7D</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(prices).length === 0 ? (
                    Array.from({ length: Math.min(visible.length || 10, 10) }, (_, i) => (
                      <SkeletonRow key={i} theme={theme} isMobile={isMobile} tab={tab} showPE={showPE} showDiv={showDiv} />
                    ))
                  ) : visible.length === 0 ? (
                    <tr>
                      <td colSpan={isMobile ? 3 : 10} style={{ textAlign: "center", padding: "36px 16px", color: theme.textSecondary, fontSize: 13 }}>
                        Brak instrumentów spełniających wybrane kryteria
                      </td>
                    </tr>
                  ) : (
                    visible.map((s, i) => (
                      <StockTableRow key={s.ticker} s={s} i={i} rank={(page - 1) * PER_PAGE + i + 1}
                        isMobile={isMobile} tab={tab} theme={theme}
                        currentPrice={prices[s.ticker]} stockChange={changes[s.ticker]}
                        isWatched={watchlist.has(s.ticker)} toggleWatch={toggleWatch}
                        navigateToStock={navigateToStock} setSelected={setSelected}
                        isKeyboardActive={i === hoveredRow} onHover={setHoveredRow}
                        showPE={showPE} showDiv={showDiv}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${theme.border}`, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 11, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>
                <span>{(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} z {filtered.length}</span>
                {tab === "akcje" && (
                  <Link to="/spolki" style={{ color: theme.accent, textDecoration: "none", fontWeight: 600 }}>
                    Pełna lista spółek A–Z →
                  </Link>
                )}
              </div>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} theme={theme} />
            </div>
          </div>
          </>)}

          {/* Puls dnia: Depesze + ESPI */}
          {tab === "akcje" && (
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16, marginTop: 20 }}>
              <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${theme.border}` }}>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary }}>Depesze rynkowe</span>
                  <Link to="/wiadomosci" style={{ fontSize: 12, fontWeight: 600, color: theme.accent, textDecoration: "none" }}>Wszystkie →</Link>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {EDITORIAL_NEWS.slice(0, 4).map(art => (
                    <Link key={art.slug} to={`/wiadomosci/${art.slug}`} style={{ textDecoration: "none", color: "inherit", borderBottom: `1px solid ${theme.border}`, paddingBottom: 8 }}>
                      <div style={{ fontSize: 10.5, color: theme.accent, fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>{art.category}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, lineHeight: 1.35 }}>{art.title}</div>
                    </Link>
                  ))}
                </div>
              </div>

              <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${theme.border}` }}>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary }}>Komunikaty ESPI / EBI</span>
                  <Link to="/espi" style={{ fontSize: 12, fontWeight: 600, color: theme.accent, textDecoration: "none" }}>Strumień ESPI →</Link>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {ESPI_SEED.slice(0, 4).map(item => (
                    <Link key={item.id} to={`/espi/${item.slug}`} style={{ textDecoration: "none", color: "inherit", borderBottom: `1px solid ${theme.border}`, paddingBottom: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: theme.textMuted, marginBottom: 2 }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{item.ticker || "GPW"}</span>
                        <span>{item.dateFormatted}</span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, lineHeight: 1.35 }}>{item.title}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Desktop sidebar / Mobile below-table section */}
        {!isMobile && tab !== "forex" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* 1. Moja Watchlista */}
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 8, borderBottom: `1px solid ${theme.border}` }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary }}>
                  Moja Watchlista ({watchlist.size})
                </span>
                <button type="button" onClick={() => setTab("watchlist")} style={{ background: "none", border: "none", padding: 0, fontSize: 12, fontWeight: 600, color: theme.accent, cursor: "pointer" }}>
                  Pokaż →
                </button>
              </div>
              {watchlist.size > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[...watchlist].slice(0, 5).map(t => {
                    const p = prices[t];
                    const ch = changes[t]?.change24h ?? 0;
                    return (
                      <Link key={t} to={`/spolka/${t}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", fontSize: 13 }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{t}</span>
                        <span style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", display: "flex", gap: 8 }}>
                          <span style={{ color: theme.textBright }}>{p != null ? `${fmt(p)} zł` : "—"}</span>
                          <span style={{ color: changeColor(ch, theme), fontWeight: 600 }}>{changeFmt(ch)}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 1.5 }}>
                  Kliknij gwiazdkę przy wybranej spółce, aby śledzić jej kurs w tym miejscu.
                </div>
              )}
            </div>

            {/* 2. Liderzy sesji (24h) */}
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary }}>Liderzy 24h</span>
                <div style={{ display: "inline-flex", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
                  {[["gainers", "Wzrosty"], ["losers", "Spadki"]].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setMoversTab(k)}
                      style={{
                        padding: "3px 8px", border: "none", borderRadius: 3, fontSize: 11, fontWeight: 600, cursor: "pointer",
                        background: moversTab === k ? theme.accentSolid : "transparent",
                        color: moversTab === k ? theme.accentText : theme.textSecondary,
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(moversTab === "gainers" ? topGainers : topLosers).slice(0, 5).map(s => {
                  const ch = changes[s.ticker]?.change24h ?? 0;
                  return (
                    <Link key={s.ticker} to={`/spolka/${s.ticker}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", fontSize: 13 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{s.ticker}</span>
                        <span style={{ fontSize: 11.5, color: theme.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 120 }}>{s.name}</span>
                      </span>
                      <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: changeColor(ch, theme), fontVariantNumeric: "tabular-nums" }}>
                        {changeFmt(ch)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <FearGauge value={fgValue} history={fgHistory} components={fgComponents} historical={fgHistorical} isMobile={false} theme={theme} />

            {/* 4. Szybkie narzędzia */}
            <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: theme.textSecondary, marginBottom: 10 }}>
                Szybkie narzędzia
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  { to: "/kalkulator-ike-ikze-oki", label: "IKE / IKZE / OKI" },
                  { to: "/waluty", label: "Kursy NBP" },
                  { to: "/dywidendy", label: "Dywidendy" },
                  { to: "/obligacje", label: "Obligacje" },
                ].map(tl => (
                  <Link
                    key={tl.to}
                    to={tl.to}
                    style={{
                      padding: "8px 10px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
                      borderRadius: 4, fontSize: 12, fontWeight: 600, color: theme.textBright, textDecoration: "none", textAlign: "center",
                    }}
                  >
                    {tl.label}
                  </Link>
                ))}
              </div>
            </div>

            <SessionStats liveStocks={liveStocks} prices={prices} changes={changes} theme={theme} onSelect={navigateToStock} />
          </div>
        )}
        {isMobile && tab !== "forex" && tab !== "screener" && tab !== "indeksy" && tab !== "swiatowe" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
            <FearGauge value={fgValue} history={fgHistory} components={fgComponents} historical={fgHistorical} isMobile={true} theme={theme} />
            <SessionStats liveStocks={liveStocks} prices={prices} changes={changes} theme={theme} onSelect={navigateToStock} />
          </div>
        )}
        </>)}
      </div>

      <ToastContainer theme={theme} />
    </div>
  );
}
