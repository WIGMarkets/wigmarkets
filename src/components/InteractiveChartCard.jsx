import { useState, useEffect, useMemo, useCallback } from "react";
import { fetchHistory, fetchHourly, fetchIntraday } from "../lib/api.js";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { changeFmt } from "../lib/formatters.js";
import {
  CHART_RANGES,
  filterBarsByRange,
  computeSmaSeries,
  computeEmaSeries,
  computeRsiSeries,
  alignBenchmarkComparison,
  getPricePrecision,
  fmtPolishDate,
  fmtShortMonthYear,
} from "../lib/chartUtils.js";
import LargeChart from "./LargeChart.jsx";
import Icon from "./edukacja/Icon.jsx";

function fmtRangeVal(v, precision, unit) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const num = Number(v).toLocaleString("pl-PL", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
  return unit ? `${num} ${unit}` : num;
}

/**
 * Unified, institutional interactive chart card used across Stocks, Indices,
 * Currencies, Commodities, ETFs, and US Stocks.
 * Supports: 1D / 1W / 1M / 3M / YTD / 1R / 5R / MAX, Line & Candles, LOG scale,
 * EMA 20, SMA 50, SMA 200, synchronized RSI (14) sub-panel, Benchmark % comparison,
 * full mobile parity, and real viewport fullscreen with Escape handling.
 */
export default function InteractiveChartCard({
  symbol,
  title = "Wykres notowań",
  assetLabel = "Kurs",
  unit = "zł",
  theme,
  defaultRange = "3M",
  defaultIndicators = null,
  onHistory1yLoaded = null,
  enableBenchmark = false,
  benchmarkSymbol = "wig20",
  benchmarkLabel = "WIG20",
  fallbackChange24h = null,
  onFullscreenChange = null,
  height = null,
  cardStyle = {},
}) {
  const isMobile = useIsMobile();

  const [range, setRange] = useState(defaultRange);
  const [chartType, setChartType] = useState("line");
  const [logScale, setLogScale] = useState(false);
  const [showEma20, setShowEma20] = useState(Boolean(defaultIndicators?.ema20));
  const [showSma50, setShowSma50] = useState(Boolean(defaultIndicators?.sma50));
  const [showSma200, setShowSma200] = useState(Boolean(defaultIndicators?.sma200));
  const [showRsi, setShowRsi] = useState(Boolean(defaultIndicators?.rsi));
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [viewportH, setViewportH] = useState(() => (typeof window !== "undefined" ? window.innerHeight : 800));

  // Per-(symbol, bucket) state map: undefined = not requested, null = loading, false = empty/error, obj = loaded
  const [buckets, setBuckets] = useState({});
  const [benchCache, setBenchCache] = useState({});
  const [retryToken, setRetryToken] = useState(0);

  const key1y = `${symbol}::1y`;
  const key5y = `${symbol}::5y`;
  const keyMax = `${symbol}::max`;
  const keyHourly = `${symbol}::1h`;
  const keyIntraday = `${symbol}::1d`;

  const hist1y = buckets[key1y];
  const hist5y = buckets[key5y];
  const histMax = buckets[keyMax];
  const hourly = buckets[keyHourly];
  const intraday = buckets[keyIntraday];

  const setBucket = useCallback((k, val) => {
    setBuckets((prev) => ({ ...prev, [k]: val }));
  }, []);

  // Fetch 1y base history (deduplicated & cached in src/lib/api.js)
  useEffect(() => {
    if (!symbol) return;
    if (hist1y && hist1y !== false) return;
    let cancelled = false;
    setBucket(key1y, null);
    fetchHistory(symbol, "1y").then((res) => {
      if (cancelled) return;
      const valid = res?.prices?.length >= 2 ? res : false;
      setBucket(key1y, valid);
      if (valid && onHistory1yLoaded) onHistory1yLoaded(valid);
    });
    return () => { cancelled = true; };
  }, [symbol, key1y, onHistory1yLoaded, retryToken, setBucket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lazy-fetch 5y when user clicks 5R
  useEffect(() => {
    if (!symbol || range !== "5R") return;
    if (hist5y && hist5y !== false) return;
    let cancelled = false;
    setBucket(key5y, null);
    fetchHistory(symbol, "5y").then((res) => {
      if (cancelled) return;
      setBucket(key5y, res?.prices?.length >= 2 ? res : false);
    });
    return () => { cancelled = true; };
  }, [symbol, key5y, range, retryToken, setBucket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lazy-fetch MAX when user clicks MAX
  useEffect(() => {
    if (!symbol || range !== "MAX") return;
    if (histMax && histMax !== false) return;
    let cancelled = false;
    setBucket(keyMax, null);
    fetchHistory(symbol, "max").then((res) => {
      if (cancelled) return;
      setBucket(keyMax, res?.prices?.length >= 2 ? res : false);
    });
    return () => { cancelled = true; };
  }, [symbol, keyMax, range, retryToken, setBucket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lazy-fetch 1h bars when user clicks 1W
  useEffect(() => {
    if (!symbol || range !== "1W") return;
    if (hourly && hourly !== false) return;
    let cancelled = false;
    setBucket(keyHourly, null);
    fetchHourly(symbol).then((res) => {
      if (cancelled) return;
      setBucket(keyHourly, res?.prices?.length >= 2 ? res : false);
    });
    return () => { cancelled = true; };
  }, [symbol, keyHourly, range, retryToken, setBucket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lazy-fetch 5m intraday when user clicks 1D
  useEffect(() => {
    if (!symbol || range !== "1D") return;
    if (intraday && intraday !== false) return;
    let cancelled = false;
    setBucket(keyIntraday, null);
    fetchIntraday(symbol).then((res) => {
      if (cancelled) return;
      setBucket(keyIntraday, res?.prices?.length >= 2 ? res : false);
    });
    return () => { cancelled = true; };
  }, [symbol, keyIntraday, range, retryToken, setBucket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lazy-fetch benchmark for the active horizon (1y / 5y / max)
  const activeBenchRange = range === "MAX" ? "max" : range === "5R" ? "5y" : "1y";
  useEffect(() => {
    if (!enableBenchmark || !showBenchmark || !benchmarkSymbol) return;
    if (range === "1D" || range === "1W") return;
    const key = `${benchmarkSymbol}_${activeBenchRange}`;
    if (benchCache[key]) return;
    let cancelled = false;
    fetchHistory(benchmarkSymbol, activeBenchRange).then((res) => {
      if (cancelled) return;
      if (res?.prices?.length >= 2) {
        setBenchCache((prev) => ({ ...prev, [key]: res }));
      }
    });
    return () => { cancelled = true; };
  }, [enableBenchmark, showBenchmark, benchmarkSymbol, activeBenchRange, range, benchCache]);

  // Fullscreen keyboard Escape + body scroll lock + viewport resize
  useEffect(() => {
    if (onFullscreenChange) onFullscreenChange(fullscreen);
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setFullscreen(false); };
    const onResize = () => setViewportH(window.innerHeight);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [fullscreen, onFullscreenChange]);

  // Resolve active dataset, loading state, granularity tag, and intraday flag
  const resolved = useMemo(() => {
    const base1yPrices = hist1y && hist1y !== false ? hist1y.prices : null;

    if (range === "1D") {
      if (intraday === null || intraday === undefined) {
        return { loading: true, visibleBars: [], fullBars: [], isIntraday: true, barInterval: "5m", baseline: null, fallbackNote: null };
      }
      if (intraday && intraday !== false) {
        const isDailyFb = Boolean(intraday.isDailyFallback);
        const prevDailyClose = base1yPrices?.length >= 2 ? base1yPrices[base1yPrices.length - 2]?.close : null;
        return {
          loading: false,
          visibleBars: intraday.prices,
          fullBars: intraday.prices,
          isIntraday: !isDailyFb,
          barInterval: isDailyFb ? "1d" : "5m",
          baseline: intraday.previousClose ?? prevDailyClose ?? intraday.prices[0]?.close ?? null,
          fallbackNote: isDailyFb ? "Sesje dzienne" : null,
        };
      }
      return { loading: false, visibleBars: [], fullBars: [], isIntraday: true, barInterval: "5m", baseline: null, fallbackNote: null };
    }

    if (range === "1W") {
      if (hourly === null || hourly === undefined) {
        return { loading: true, visibleBars: [], fullBars: [], isIntraday: true, barInterval: "1h", baseline: null, fallbackNote: null };
      }
      if (hourly && hourly !== false) {
        const isDailyFb = Boolean(hourly.isDailyFallback);
        return {
          loading: false,
          visibleBars: hourly.prices,
          fullBars: hourly.prices,
          isIntraday: !isDailyFb,
          barInterval: isDailyFb ? "1d" : "1h",
          baseline: hourly.prices[0]?.close ?? null,
          fallbackNote: isDailyFb ? "Sesje dzienne" : null,
        };
      }
      // Clean fallback to daily 1W slice when 1h is unavailable (e.g., illiquid small caps)
      if (base1yPrices) {
        const fb = filterBarsByRange(base1yPrices, "1W");
        return {
          loading: false,
          visibleBars: fb,
          fullBars: base1yPrices,
          isIntraday: false,
          barInterval: "1d",
          baseline: fb[0]?.close ?? null,
          fallbackNote: "Sesje dzienne",
        };
      }
      return { loading: false, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1h", baseline: null, fallbackNote: null };
    }

    if (range === "5R") {
      if (hist5y === null || hist5y === undefined) {
        return { loading: true, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
      }
      const src = (hist5y && hist5y !== false) ? hist5y : (hist1y && hist1y !== false ? hist1y : null);
      if (!src) return { loading: false, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
      const visible = filterBarsByRange(src.prices, "5R");
      return {
        loading: false,
        visibleBars: visible,
        fullBars: src.prices,
        isIntraday: false,
        barInterval: src.barInterval || "1d",
        baseline: visible[0]?.close ?? null,
        fallbackNote: null,
      };
    }

    if (range === "MAX") {
      if (histMax === null || histMax === undefined) {
        return { loading: true, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
      }
      const src = (histMax && histMax !== false)
        ? histMax
        : (hist5y && hist5y !== false ? hist5y : (hist1y && hist1y !== false ? hist1y : null));
      if (!src) return { loading: false, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
      return {
        loading: false,
        visibleBars: src.prices,
        fullBars: src.prices,
        isIntraday: false,
        barInterval: src.barInterval || "1d",
        baseline: src.prices[0]?.close ?? null,
        fallbackNote: null,
      };
    }

    // 1M / 3M / YTD / 1R -> served from base 1y (which includes 2y warm-up buffer)
    if (hist1y === null || hist1y === undefined) {
      return { loading: true, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
    }
    if (!base1yPrices) {
      return { loading: false, visibleBars: [], fullBars: [], isIntraday: false, barInterval: "1d", baseline: null, fallbackNote: null };
    }
    const visible = filterBarsByRange(base1yPrices, range);
    return {
      loading: false,
      visibleBars: visible,
      fullBars: base1yPrices,
      isIntraday: false,
      barInterval: hist1y.barInterval || "1d",
      baseline: visible[0]?.close ?? null,
      fallbackNote: null,
    };
  }, [range, hist1y, hist5y, histMax, hourly, intraday]);

  const isShortRange = range === "1D" || range === "1W";
  const effectiveBenchmarkActive = enableBenchmark && showBenchmark && !isShortRange;

  // Compute indicators over full warm-up buffer, clipped to visible window start
  const visibleStartDate = resolved.visibleBars[0]?.date || null;

  const ema20Series = useMemo(() => {
    if (!showEma20 || effectiveBenchmarkActive || resolved.visibleBars.length < 2) return null;
    if (resolved.isIntraday) return computeEmaSeries(resolved.fullBars, 20, null);
    return computeEmaSeries(resolved.fullBars, 20, visibleStartDate);
  }, [showEma20, effectiveBenchmarkActive, resolved.fullBars, resolved.visibleBars.length, resolved.isIntraday, visibleStartDate]);

  const sma50Series = useMemo(() => {
    if (!showSma50 || effectiveBenchmarkActive || resolved.isIntraday || resolved.visibleBars.length < 2) return null;
    return computeSmaSeries(resolved.fullBars, 50, visibleStartDate);
  }, [showSma50, effectiveBenchmarkActive, resolved.fullBars, resolved.visibleBars.length, resolved.isIntraday, visibleStartDate]);

  const sma200Series = useMemo(() => {
    if (!showSma200 || effectiveBenchmarkActive || resolved.isIntraday || resolved.visibleBars.length < 2) return null;
    return computeSmaSeries(resolved.fullBars, 200, visibleStartDate);
  }, [showSma200, effectiveBenchmarkActive, resolved.fullBars, resolved.visibleBars.length, resolved.isIntraday, visibleStartDate]);

  const rsiSeries = useMemo(() => {
    if (!showRsi || effectiveBenchmarkActive || resolved.visibleBars.length < 15) return null;
    if (resolved.isIntraday) return computeRsiSeries(resolved.fullBars, 14, null);
    return computeRsiSeries(resolved.fullBars, 14, visibleStartDate);
  }, [showRsi, effectiveBenchmarkActive, resolved.fullBars, resolved.visibleBars.length, resolved.isIntraday, visibleStartDate]);

  // Synchronized benchmark comparison
  const benchmarkComparison = useMemo(() => {
    if (!effectiveBenchmarkActive || resolved.visibleBars.length < 2) return null;
    const key = `${benchmarkSymbol}_${activeBenchRange}`;
    const benchRes = benchCache[key];
    if (!benchRes?.prices?.length) return null;
    return alignBenchmarkComparison(resolved.visibleBars, benchRes.prices);
  }, [effectiveBenchmarkActive, resolved.visibleBars, benchmarkSymbol, activeBenchRange, benchCache]);

  // Period return % (uses previousClose baseline on 1D so chart matches 24h header!)
  const periodReturnPct = useMemo(() => {
    if (benchmarkComparison) {
      return parseFloat(benchmarkComparison.primaryTotalPct.toFixed(2));
    }
    const bars = resolved.visibleBars;
    if (!bars || bars.length < 2) return null;
    const refBase = resolved.baseline ?? bars[0]?.close;
    const last = bars[bars.length - 1]?.close;
    if (!refBase || !last) return null;
    return parseFloat((((last - refBase) / refBase) * 100).toFixed(2));
  }, [resolved.visibleBars, resolved.baseline, benchmarkComparison]);

  const chartColor = (periodReturnPct != null ? periodReturnPct >= 0 : (fallbackChange24h ?? 0) >= 0)
    ? theme.green
    : theme.red;

  // Range summary stats (Min / Max / Date span)
  const rangeSummary = useMemo(() => {
    const bars = resolved.visibleBars;
    if (!bars || bars.length < 2) return null;
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const b of bars) {
      const h = Number(b.high ?? b.close);
      const l = Number(b.low ?? b.close);
      if (Number.isFinite(h) && h > maxVal) maxVal = h;
      if (Number.isFinite(l) && l < minVal) minVal = l;
    }
    const { precision } = getPricePrecision(bars, unit);
    return {
      min: Number.isFinite(minVal) ? minVal : null,
      max: Number.isFinite(maxVal) ? maxVal : null,
      firstDate: bars[0]?.date || null,
      lastDate: bars[bars.length - 1]?.date || null,
      precision,
    };
  }, [resolved.visibleBars, unit]);

  const intervalLabel = useMemo(() => {
    if (resolved.fallbackNote) return resolved.fallbackNote;
    if (resolved.barInterval === "1wk") return "1T · tygodniowy";
    if (resolved.barInterval === "1h") return "1H · godzinowy";
    if (resolved.barInterval === "5m") return "5 min · intraday";
    return null;
  }, [resolved.barInterval, resolved.fallbackNote]);

  const handleToggleIndicator = useCallback((setter) => {
    setShowBenchmark(false);
    setter((v) => !v);
  }, []);

  const handleSetChartType = useCallback((nextType) => {
    if (nextType === "candle") setShowBenchmark(false);
    setChartType(nextType);
  }, []);

  const handleToggleLog = useCallback(() => {
    setShowBenchmark(false);
    setLogScale((v) => !v);
  }, []);

  const handleRetryOrFallback = useCallback(() => {
    if (range === "1D" || range === "1W") {
      setRange("1M");
    } else {
      setRetryToken((n) => n + 1);
    }
  }, [range]);

  const computedHeight = fullscreen
    ? Math.max(360, viewportH - (showRsi && !effectiveBenchmarkActive ? 295 : 185))
    : height;

  const pillBtn = (active, disabled = false) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: isMobile ? "4px 7px" : "4px 8px",
    borderRadius: 3,
    border: "none",
    background: active ? theme.accentSolid : "transparent",
    color: active ? theme.accentText : theme.textSecondary,
    opacity: disabled ? 0.45 : 1,
    fontSize: 11,
    cursor: "pointer",
    fontFamily: "var(--font-mono)",
    fontWeight: active ? 700 : 500,
    whiteSpace: "nowrap",
    transition: "background 0.12s, color 0.12s",
  });

  const periodLabel = range === "MAX" && rangeSummary?.firstDate
    ? `MAX (od ${fmtShortMonthYear(rangeSummary.firstDate)})`
    : range;

  return (
    <div style={{
      background: theme.bgCard,
      border: fullscreen ? "none" : `1px solid ${theme.border}`,
      borderRadius: fullscreen ? 0 : 4,
      padding: fullscreen ? (isMobile ? 14 : 24) : (isMobile ? 14 : 20),
      ...(fullscreen ? { position: "fixed", inset: 0, zIndex: 5000, overflowY: "auto" } : {}),
      ...cardStyle,
    }}>
      {/* Row 1: Title, Period Return, Interval Badge + Chart Type / LOG / Fullscreen */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        paddingBottom: 10,
        marginBottom: 10,
        borderBottom: `1px solid ${theme.border}`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{
            fontSize: 11,
            color: theme.textSecondary,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            fontWeight: 700,
            fontFamily: "var(--font-ui)",
          }}>
            {title}
          </span>
          {periodReturnPct != null && (
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              fontWeight: 700,
              color: chartColor,
              fontVariantNumeric: "tabular-nums",
            }}>
              {periodLabel}: {changeFmt(periodReturnPct)}
            </span>
          )}
          {intervalLabel && (
            <span style={{
              fontSize: 10.5,
              fontFamily: "var(--font-mono)",
              color: theme.textMuted,
              background: theme.bgCardAlt,
              border: `1px solid ${theme.border}`,
              borderRadius: 3,
              padding: "1px 6px",
            }}>
              {intervalLabel}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {/* Line / Candles toggle */}
          <div style={{ display: "flex", gap: 2, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 2 }}>
            {[
              { key: "line", label: "Linia" },
              { key: "candle", label: "Świece" },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSetChartType(key)}
                style={{
                  ...pillBtn(chartType === key && !effectiveBenchmarkActive, effectiveBenchmarkActive && key === "candle"),
                  fontFamily: "var(--font-ui)",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* LOG scale toggle */}
          <button
            type="button"
            onClick={handleToggleLog}
            title="Skala logarytmiczna — polecana dla wykresów 5R i MAX"
            style={{
              padding: "5px 8px",
              borderRadius: 4,
              border: `1px solid ${logScale && !effectiveBenchmarkActive ? theme.accentSolid : theme.border}`,
              background: logScale && !effectiveBenchmarkActive ? theme.accentSolid : theme.bgCardAlt,
              color: logScale && !effectiveBenchmarkActive ? theme.accentText : theme.textSecondary,
              opacity: effectiveBenchmarkActive ? 0.45 : 1,
              fontSize: 11,
              fontWeight: logScale && !effectiveBenchmarkActive ? 700 : 600,
              fontFamily: "var(--font-mono)",
              cursor: "pointer",
            }}
          >
            LOG
          </button>

          {/* Fullscreen toggle */}
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            title={fullscreen ? "Zamknij pełny ekran (Esc)" : "Pełny ekran"}
            aria-label={fullscreen ? "Zamknij pełny ekran" : "Pełny ekran"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "5px 8px",
              borderRadius: 4,
              border: `1px solid ${theme.borderInput}`,
              background: fullscreen ? theme.accentSolid : "transparent",
              color: fullscreen ? theme.accentText : theme.textSecondary,
              cursor: "pointer",
            }}
          >
            <Icon name={fullscreen ? "minimize-2" : "maximize-2"} size={14} />
          </button>
        </div>
      </div>

      {/* Row 2: Range Selector (1D .. 5R .. MAX) + Technical Indicators Strip */}
      <div style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        justifyContent: "space-between",
        alignItems: isMobile ? "stretch" : "center",
        gap: 8,
        marginBottom: 8,
      }}>
        {/* 8 Calendar Ranges */}
        <div style={{
          display: isMobile ? "grid" : "inline-flex",
          gridTemplateColumns: isMobile ? "repeat(8, 1fr)" : undefined,
          gap: 2,
          background: theme.bgCardAlt,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          padding: 2,
        }}>
          {CHART_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              style={{
                padding: isMobile ? "5px 2px" : "4px 9px",
                borderRadius: 3,
                border: "none",
                background: range === r ? theme.accentSolid : "transparent",
                color: range === r ? theme.accentText : theme.textSecondary,
                fontSize: 11,
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                fontWeight: range === r ? 700 : 500,
                textAlign: "center",
                transition: "all 0.12s",
              }}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Indicator & Benchmark Toggles (full parity on desktop & mobile) */}
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 2,
          background: theme.bgCardAlt,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          padding: 2,
        }}>
          <button
            type="button"
            onClick={() => handleToggleIndicator(setShowEma20)}
            title="Wykładnicza średnia krocząca 20 okresów"
            style={pillBtn(showEma20 && !effectiveBenchmarkActive, effectiveBenchmarkActive)}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#0EA5E9", flexShrink: 0 }} />
            EMA 20
          </button>

          {!isShortRange && (
            <>
              <button
                type="button"
                onClick={() => handleToggleIndicator(setShowSma50)}
                title="Prosta średnia krocząca 50 okresów"
                style={pillBtn(showSma50 && !effectiveBenchmarkActive, effectiveBenchmarkActive)}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#D97706", flexShrink: 0 }} />
                SMA 50
              </button>
              <button
                type="button"
                onClick={() => handleToggleIndicator(setShowSma200)}
                title="Prosta średnia krocząca 200 okresów"
                style={pillBtn(showSma200 && !effectiveBenchmarkActive, effectiveBenchmarkActive)}
              >
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#6366F1", flexShrink: 0 }} />
                SMA 200
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => handleToggleIndicator(setShowRsi)}
            title="Oscylator RSI (14) w dolnym panelu"
            style={pillBtn(showRsi && !effectiveBenchmarkActive, effectiveBenchmarkActive)}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#8B5CF6", flexShrink: 0 }} />
            RSI
          </button>

          {enableBenchmark && !isShortRange && (
            <button
              type="button"
              onClick={() => setShowBenchmark((v) => !v)}
              title={`Porównaj stopę zwrotu % względem ${benchmarkLabel}`}
              style={pillBtn(showBenchmark)}
            >
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#64748B", flexShrink: 0 }} />
              vs {benchmarkLabel}
            </button>
          )}
        </div>
      </div>

      {/* Interactive Chart Canvas + Synchronized RSI Sub-panel */}
      <LargeChart
        data={resolved.visibleBars}
        color={chartColor}
        theme={theme}
        type={chartType}
        isIntraday={resolved.isIntraday}
        unit={unit}
        assetLabel={assetLabel}
        logScale={logScale}
        ema20Series={ema20Series}
        sma50Series={sma50Series}
        sma200Series={sma200Series}
        rsiSeries={rsiSeries}
        benchmarkComparison={benchmarkComparison}
        benchmarkLabel={benchmarkLabel}
        baselinePrice={resolved.baseline}
        loading={resolved.loading}
        emptyMessage={
          range === "1D"
            ? "Brak notowań śródsesyjnych (1D) dla tego instrumentu — możliwa niska płynność lub przerwa w notowaniach."
            : "Brak danych historycznych dla wybranego zakresu."
        }
        onFallbackRange={handleRetryOrFallback}
        fallbackLabel={range === "1D" || range === "1W" ? "Przełącz na zakres 1M" : "Spróbuj ponownie"}
        height={computedHeight}
      />

      {/* Footer Range Summary Strip */}
      {rangeSummary && !resolved.loading && (
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "6px 14px",
          marginTop: 8,
          paddingTop: 8,
          borderTop: `1px solid ${theme.border}`,
          fontSize: 11,
          fontFamily: "var(--font-mono)",
          color: theme.textMuted,
          fontVariantNumeric: "tabular-nums",
        }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
            {rangeSummary.firstDate && rangeSummary.lastDate && (
              <span>
                Okres: <strong style={{ color: theme.textSecondary }}>{fmtPolishDate(rangeSummary.firstDate)} – {fmtPolishDate(rangeSummary.lastDate)}</strong>
              </span>
            )}
            <span>
              {range === "MAX" ? "Min (ATL)" : "Min"}:{" "}
              <strong style={{ color: theme.textBright }}>{fmtRangeVal(rangeSummary.min, rangeSummary.precision, unit)}</strong>
            </span>
            <span>
              {range === "MAX" ? "Max (ATH)" : "Max"}:{" "}
              <strong style={{ color: theme.textBright }}>{fmtRangeVal(rangeSummary.max, rangeSummary.precision, unit)}</strong>
            </span>
          </div>
          {!isMobile && (
            <span style={{ fontFamily: "var(--font-ui)", fontSize: 10.5 }}>
              Przeciągnij = przesuwanie · Kliknij wykres + kółko = zoom · 2× klik = reset
            </span>
          )}
        </div>
      )}
    </div>
  );
}
