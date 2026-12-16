import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createChart, ColorType, CrosshairMode, LineStyle, PriceScaleMode } from "lightweight-charts";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { toRgba, getPricePrecision, fmtPolishDate } from "../lib/chartUtils.js";
import Icon from "./edukacja/Icon.jsx";

function fmtVal(v, precision = 2) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  return Number(v).toLocaleString("pl-PL", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}

function fmtSignedPct(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n >= 0 ? "+" : ""}${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

function fmtVol(v) {
  if (!v) return "—";
  if (v >= 1e9) return `${(v / 1e9).toLocaleString("pl-PL", { maximumFractionDigits: 2 })} mld`;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} mln`;
  if (v >= 1e3) return `${(v / 1e3).toLocaleString("pl-PL", { maximumFractionDigits: 0 })} tys.`;
  return `${Math.round(v)}`;
}

/**
 * Convert bar { date, time } into a lightweight-charts time coordinate.
 * Daily/weekly bars use "YYYY-MM-DD" strings (timezone-agnostic).
 * Intraday/hourly bars use Warsaw wall-clock UTC seconds so the X-axis ALWAYS
 * displays exact GPW/Warsaw exchange hours regardless of the visitor's browser timezone.
 */
function parseTimePoint(d, useIntraday, idx) {
  if (useIntraday && d.time) {
    const baseDate = (d.date && /^\d{4}-\d{2}-\d{2}/.test(d.date))
      ? d.date.slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    const timeStr = /^\d{2}:\d{2}$/.test(d.time) ? `${d.time}:00` : d.time.slice(0, 8);
    const ms = Date.parse(`${baseDate}T${timeStr}Z`);
    if (!Number.isNaN(ms)) return Math.floor(ms / 1000);
    return Math.floor(Date.now() / 1000) - (1000 - idx) * 300;
  }
  if (d.date) {
    const iso = String(d.date).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
    const ms = Date.parse(d.date);
    if (!Number.isNaN(ms)) return new Date(ms).toISOString().slice(0, 10);
  }
  return null;
}

function detectEffectiveIntraday(raw, isIntradayProp) {
  if (!Array.isArray(raw) || raw.length < 2) return Boolean(isIntradayProp);
  let withTime = 0;
  for (let i = 0; i < Math.min(raw.length, 10); i++) {
    if (raw[i]?.time) withTime++;
  }
  if (isIntradayProp) {
    // If backend fell back to daily bars (no `time` field), don't break parsing!
    return withTime > 0;
  }
  // Auto-protect if caller forgot isIntraday=true on intraday/hourly bars
  if (withTime >= 2) {
    const firstDate = raw[0]?.date;
    const allSameDateOrMissing = !firstDate || raw.slice(0, 5).some((r, idx) => idx > 0 && r.date === firstDate);
    if (allSameDateOrMissing) return true;
  }
  return false;
}

function normalizeSeries(raw, useIntraday) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  let multiDayIntraday = false;
  if (useIntraday && raw.length >= 2) {
    const d0 = raw[0]?.date;
    const dLast = raw[raw.length - 1]?.date;
    multiDayIntraday = Boolean(d0 && dLast && d0 !== dLast);
  }

  raw.forEach((d, idx) => {
    if (d?.close == null || Number.isNaN(Number(d.close))) return;
    const t = parseTimePoint(d, useIntraday, idx);
    if (t == null) return;
    const close = Number(d.close);
    const open = d.open != null && !Number.isNaN(Number(d.open)) ? Number(d.open) : close;
    const high = d.high != null && !Number.isNaN(Number(d.high)) ? Number(d.high) : Math.max(open, close);
    const low = d.low != null && !Number.isNaN(Number(d.low)) ? Number(d.low) : Math.min(open, close);

    let label = "";
    if (useIntraday) {
      if (d.date && multiDayIntraday) {
        label = `${fmtPolishDate(d.date, false)}, ${d.time || ""}`;
      } else if (d.date) {
        label = `${fmtPolishDate(d.date, false)} · ${d.time || ""}`;
      } else {
        label = d.time || "";
      }
    } else if (d.date) {
      label = fmtPolishDate(d.date, true);
    }

    map.set(t, {
      time: t,
      date: d.date || null,
      open,
      high,
      low,
      close,
      volume: Number(d.volume) || 0,
      label,
    });
  });

  const sorted = [...map.values()].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
  for (let i = 0; i < sorted.length; i++) {
    sorted[i].prevClose = i > 0 ? sorted[i - 1].close : sorted[i].open;
  }
  return sorted;
}

function normalizeOverlay(raw, useIntraday) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  raw.forEach((d, idx) => {
    const val = d?.value ?? d?.close;
    if (val == null || Number.isNaN(Number(val))) return;
    const t = parseTimePoint(d, useIntraday, idx);
    if (t == null) return;
    map.set(t, { time: t, value: Number(val) });
  });
  return [...map.values()].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

function findNearestAtOrBefore(sortedArr, targetTime) {
  if (!sortedArr?.length) return null;
  let lo = 0;
  let hi = sortedArr.length - 1;
  let best = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const t = sortedArr[mid].time;
    if (t === targetTime) return sortedArr[mid];
    if (t < targetTime) {
      best = sortedArr[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

export default memo(function LargeChart({
  data,
  color,
  theme,
  type = "line",
  isIntraday = false,
  unit = "zł",
  assetLabel = "Kurs",
  logScale = false,
  ema20Series = null,
  sma50Series = null,
  sma200Series = null,
  rsiSeries = null,
  benchmarkComparison = null,
  benchmarkData = null,
  benchmarkLabel = "WIG20",
  baselinePrice = null,
  loading = false,
  emptyMessage = null,
  onFallbackRange = null,
  fallbackLabel = null,
  height = null,
}) {
  const isMobile = useIsMobile();
  const mainContainerRef = useRef(null);
  const rsiContainerRef = useRef(null);

  const chartRef = useRef(null);
  const rsiChartRef = useRef(null);
  const seriesRef = useRef({
    main: null,
    mainKind: null, // "area" | "candle" | "benchArea"
    baselineLine: null,
    bench: null,
    ema20: null,
    sma50: null,
    sma200: null,
    volume: null,
    rsi: null,
  });
  const datasetKeyRef = useRef("");
  const syncingRef = useRef(false);
  const totalBarsRef = useRef(0);

  // Refs for hover lookup without recreating chart listeners
  const lookupRef = useRef({
    byTime: new Map(),
    ema20Map: new Map(),
    sma50Map: new Map(),
    sma200Map: new Map(),
    rsiMap: new Map(),
    benchPrimaryArr: [],
    benchOtherArr: [],
  });

  const [hoverTime, setHoverTime] = useState(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [wheelUnlocked, setWheelUnlocked] = useState(false);

  const effectiveIntraday = useMemo(() => detectEffectiveIntraday(data, isIntraday), [data, isIntraday]);
  const normalized = useMemo(() => normalizeSeries(data, effectiveIntraday), [data, effectiveIntraday]);
  const normEma20 = useMemo(() => normalizeOverlay(ema20Series, effectiveIntraday), [ema20Series, effectiveIntraday]);
  const normSma50 = useMemo(() => normalizeOverlay(sma50Series, effectiveIntraday), [sma50Series, effectiveIntraday]);
  const normSma200 = useMemo(() => normalizeOverlay(sma200Series, effectiveIntraday), [sma200Series, effectiveIntraday]);
  const normRsi = useMemo(() => normalizeOverlay(rsiSeries, effectiveIntraday), [rsiSeries, effectiveIntraday]);

  // Synchronized benchmark comparison (preferred) or legacy benchmarkData
  const benchNormalized = useMemo(() => {
    if (benchmarkComparison?.primaryPct?.length >= 2 && benchmarkComparison?.benchPct?.length >= 2) {
      return {
        primary: normalizeOverlay(benchmarkComparison.primaryPct, false),
        other: normalizeOverlay(benchmarkComparison.benchPct, false),
      };
    }
    if (Array.isArray(benchmarkData) && benchmarkData.length >= 2 && normalized.length >= 2) {
      const bNorm = normalizeOverlay(benchmarkData, effectiveIntraday);
      if (bNorm.length >= 2) {
        const pBase = normalized[0].close;
        const bBase = bNorm[0].value;
        if (pBase > 0 && bBase > 0) {
          return {
            primary: normalized.map((d) => ({ time: d.time, value: ((d.close - pBase) / pBase) * 100 })),
            other: bNorm.map((d) => ({ time: d.time, value: ((d.value - bBase) / bBase) * 100 })),
          };
        }
      }
    }
    return null;
  }, [benchmarkComparison, benchmarkData, normalized, effectiveIntraday]);

  const hasBenchmark = Boolean(benchNormalized && benchNormalized.primary.length >= 2 && benchNormalized.other.length >= 2);
  const showRsi = !hasBenchmark && normRsi.length >= 2 && normalized.length >= 2;
  const hasData = normalized.length >= 2;

  const { precision, minMove } = useMemo(() => getPricePrecision(normalized, unit), [normalized, unit]);
  const mainHeight = height || (isMobile ? 270 : 350);
  const rsiHeight = isMobile ? 92 : 108;

  // Keep fast lookup maps updated for crosshair subscriptions
  useEffect(() => {
    lookupRef.current = {
      byTime: new Map(normalized.map((d) => [d.time, d])),
      ema20Map: new Map(normEma20.map((d) => [d.time, d.value])),
      sma50Map: new Map(normSma50.map((d) => [d.time, d.value])),
      sma200Map: new Map(normSma200.map((d) => [d.time, d.value])),
      rsiMap: new Map(normRsi.map((d) => [d.time, d.value])),
      benchPrimaryArr: benchNormalized?.primary || [],
      benchOtherArr: benchNormalized?.other || [],
    };
    totalBarsRef.current = hasBenchmark ? (benchNormalized?.primary?.length || 0) : normalized.length;
  }, [normalized, normEma20, normSma50, normSma200, normRsi, benchNormalized, hasBenchmark]);

  // ── Effect 1: Mount main lightweight-charts instance ONCE ──────────────────
  useEffect(() => {
    const el = mainContainerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth || 600,
      height: mainHeight,
      layout: {
        background: { type: ColorType.Solid, color: theme.bgCard },
        textColor: theme.textMuted,
        fontFamily: "'Noto Sans Mono', 'SF Mono', monospace",
        fontSize: 11,
      },
      localization: {
        locale: "pl-PL",
      },
      rightPriceScale: {
        visible: true,
        minimumWidth: 68,
        borderColor: theme.border,
      },
      leftPriceScale: { visible: false },
      timeScale: {
        borderColor: theme.border,
        timeVisible: false,
        secondsVisible: false,
        rightOffset: 3,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
        horzLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
      },
      handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: false, pinch: true },
    });

    chartRef.current = chart;

    const onCrosshair = (param) => {
      if (!param?.time || !param.point || param.point.x < 0 || param.point.y < 0) {
        setHoverTime(null);
        if (rsiChartRef.current && !syncingRef.current) {
          syncingRef.current = true;
          try { rsiChartRef.current.clearCrosshairPosition(); } catch {}
          syncingRef.current = false;
        }
        return;
      }
      setHoverTime(param.time);
      if (rsiChartRef.current && seriesRef.current.rsi && !syncingRef.current) {
        const rsiVal = lookupRef.current.rsiMap.get(param.time);
        syncingRef.current = true;
        try {
          if (rsiVal != null) {
            rsiChartRef.current.setCrosshairPosition(rsiVal, param.time, seriesRef.current.rsi);
          } else {
            rsiChartRef.current.clearCrosshairPosition();
          }
        } catch {}
        syncingRef.current = false;
      }
    };

    const onLogicalRange = (logicalRange) => {
      if (!logicalRange) return;
      const n = totalBarsRef.current;
      if (n >= 2) {
        const span = logicalRange.to - logicalRange.from;
        const zoomed = span < n - 2 || logicalRange.from > 2 || logicalRange.to < n - 3;
        setIsZoomed(zoomed);
      }
      if (rsiChartRef.current && !syncingRef.current) {
        syncingRef.current = true;
        try { rsiChartRef.current.timeScale().setVisibleLogicalRange(logicalRange); } catch {}
        syncingRef.current = false;
      }
    };

    chart.subscribeCrosshairMove(onCrosshair);
    chart.timeScale().subscribeVisibleLogicalRangeChange(onLogicalRange);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && chartRef.current) {
        chartRef.current.applyOptions({ width: Math.floor(rect.width) });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onLogicalRange);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = {
        main: null,
        mainKind: null,
        baselineLine: null,
        bench: null,
        ema20: null,
        sma50: null,
        sma200: null,
        volume: null,
        rsi: seriesRef.current.rsi,
      };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Effect 2: Update visual options in-place (ZERO chart destruction!) ─────
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const hasVol = normalized.some((d) => d.volume > 0) && !hasBenchmark;

    chart.applyOptions({
      height: mainHeight,
      layout: {
        background: { type: ColorType.Solid, color: theme.bgCard },
        textColor: theme.textMuted,
      },
      grid: {
        vertLines: { color: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)" },
        horzLines: { color: theme.isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.06)" },
      },
      localization: {
        locale: "pl-PL",
        priceFormatter: hasBenchmark
          ? (v) => `${v >= 0 ? "+" : ""}${Number(v).toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
          : (v) => fmtVal(v, precision),
      },
      rightPriceScale: {
        visible: true,
        minimumWidth: 68,
        borderColor: theme.border,
        mode: hasBenchmark
          ? PriceScaleMode.Normal
          : (logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal),
        scaleMargins: { top: 0.11, bottom: hasVol ? 0.24 : 0.08 },
      },
      timeScale: {
        visible: !showRsi,
        borderColor: theme.border,
        timeVisible: effectiveIntraday,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: { color: theme.textMuted, labelBackgroundColor: theme.accentSolid },
        horzLine: { color: theme.textMuted, labelBackgroundColor: theme.accentSolid },
      },
      handleScroll: {
        mouseWheel: false,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: wheelUnlocked,
        pinch: true,
      },
    });
  }, [theme, mainHeight, logScale, hasBenchmark, effectiveIntraday, showRsi, precision, normalized, wheelUnlocked]);

  // ── Effect 3: Sync series data & overlays in-place (preserves zoom/pan!) ───
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const s = seriesRef.current;

    const removeSeries = (key) => {
      if (s[key]) {
        try { chart.removeSeries(s[key]); } catch {}
        s[key] = null;
      }
    };

    if (!hasData) {
      removeSeries("main");
      s.mainKind = null;
      s.baselineLine = null;
      removeSeries("bench");
      removeSeries("ema20");
      removeSeries("sma50");
      removeSeries("sma200");
      removeSeries("volume");
      return;
    }

    const lineColor = color || theme.green;
    const desiredKind = hasBenchmark ? "benchArea" : (type === "candle" ? "candle" : "area");
    const priceFormat = hasBenchmark
      ? { type: "custom", minMove: 0.01, formatter: (v) => `${v >= 0 ? "+" : ""}${Number(v).toFixed(1)}%` }
      : { type: "price", precision, minMove };

    if (s.mainKind !== desiredKind) {
      removeSeries("main");
      s.baselineLine = null;
      if (desiredKind === "candle") {
        s.main = chart.addCandlestickSeries({
          upColor: theme.green,
          downColor: theme.red,
          borderUpColor: theme.green,
          borderDownColor: theme.red,
          wickUpColor: theme.green,
          wickDownColor: theme.red,
          priceFormat,
        });
      } else {
        s.main = chart.addAreaSeries({
          lineColor,
          topColor: toRgba(lineColor, theme.isDark ? 0.22 : 0.16),
          bottomColor: toRgba(lineColor, 0),
          lineWidth: 2,
          priceLineVisible: true,
          lastValueVisible: true,
          priceFormat,
        });
      }
      s.mainKind = desiredKind;
    } else if (s.main) {
      if (desiredKind === "candle") {
        s.main.applyOptions({
          upColor: theme.green,
          downColor: theme.red,
          borderUpColor: theme.green,
          borderDownColor: theme.red,
          wickUpColor: theme.green,
          wickDownColor: theme.red,
          priceFormat,
        });
      } else {
        s.main.applyOptions({
          lineColor,
          topColor: toRgba(lineColor, theme.isDark ? 0.22 : 0.16),
          bottomColor: toRgba(lineColor, 0),
          priceFormat,
        });
      }
    }

    // Set main series data
    if (desiredKind === "benchArea") {
      s.main.setData(benchNormalized.primary);
    } else if (desiredKind === "candle") {
      s.main.setData(normalized.map((d) => ({
        time: d.time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      })));
    } else {
      s.main.setData(normalized.map((d) => ({ time: d.time, value: d.close })));
    }

    // Reference baseline dotted line (0% in benchmark mode, previousClose or first close otherwise)
    if (s.baselineLine && s.main) {
      try { s.main.removePriceLine(s.baselineLine); } catch {}
      s.baselineLine = null;
    }
    const refPrice = hasBenchmark ? 0 : (baselinePrice ?? normalized[0]?.close ?? null);
    if (refPrice != null && s.main) {
      s.baselineLine = s.main.createPriceLine({
        price: refPrice,
        color: theme.textMuted,
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: false,
        title: "",
      });
    }

    // Benchmark line
    if (hasBenchmark) {
      const benchColor = theme.isDark ? "#94A3B8" : "#64748B";
      if (!s.bench) {
        s.bench = chart.addLineSeries({
          color: benchColor,
          lineWidth: 1.75,
          lineStyle: LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: true,
          title: benchmarkLabel,
          priceFormat,
        });
      } else {
        s.bench.applyOptions({ color: benchColor, title: benchmarkLabel, priceFormat });
      }
      s.bench.setData(benchNormalized.other);
    } else {
      removeSeries("bench");
    }

    // EMA 20 overlay
    if (!hasBenchmark && normEma20.length > 0) {
      if (!s.ema20) {
        s.ema20 = chart.addLineSeries({
          color: "#0EA5E9",
          lineWidth: 1.5,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
      }
      s.ema20.setData(normEma20);
    } else {
      removeSeries("ema20");
    }

    // SMA 50 overlay
    if (!hasBenchmark && normSma50.length > 0) {
      if (!s.sma50) {
        s.sma50 = chart.addLineSeries({
          color: "#D97706",
          lineWidth: 1.5,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
      }
      s.sma50.setData(normSma50);
    } else {
      removeSeries("sma50");
    }

    // SMA 200 overlay
    if (!hasBenchmark && normSma200.length > 0) {
      if (!s.sma200) {
        s.sma200 = chart.addLineSeries({
          color: "#6366F1",
          lineWidth: 1.5,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
      }
      s.sma200.setData(normSma200);
    } else {
      removeSeries("sma200");
    }

    // Volume histogram
    const hasVol = normalized.some((d) => d.volume > 0) && !hasBenchmark;
    if (hasVol) {
      if (!s.volume) {
        s.volume = chart.addHistogramSeries({
          priceFormat: { type: "volume" },
          priceScaleId: "volume",
          lastValueVisible: false,
          priceLineVisible: false,
        });
        chart.priceScale("volume").applyOptions({
          scaleMargins: { top: 0.80, bottom: 0 },
        });
      }
      const upVol = theme.isDark ? "rgba(34,197,94,0.34)" : "rgba(5,150,105,0.26)";
      const downVol = theme.isDark ? "rgba(239,68,68,0.34)" : "rgba(220,38,38,0.26)";
      s.volume.setData(normalized.map((d) => ({
        time: d.time,
        value: d.volume,
        color: d.close >= d.open ? upVol : downVol,
      })));
    } else {
      removeSeries("volume");
    }

    // Fit content ONLY when the underlying dataset/range changes (not on SMA/EMA/theme toggle!)
    const firstT = hasBenchmark ? benchNormalized.primary[0]?.time : normalized[0]?.time;
    const lastT = hasBenchmark ? benchNormalized.primary[benchNormalized.primary.length - 1]?.time : normalized[normalized.length - 1]?.time;
    const barCount = hasBenchmark ? benchNormalized.primary.length : normalized.length;
    const nextDatasetKey = `${firstT}|${lastT}|${barCount}|${hasBenchmark ? "b" : "p"}|${effectiveIntraday ? "i" : "d"}`;

    if (datasetKeyRef.current !== nextDatasetKey) {
      datasetKeyRef.current = nextDatasetKey;
      setHoverTime(null);
      setIsZoomed(false);
      chart.timeScale().fitContent();
    }
  }, [
    hasData,
    normalized,
    normEma20,
    normSma50,
    normSma200,
    benchNormalized,
    hasBenchmark,
    benchmarkLabel,
    baselinePrice,
    color,
    theme,
    type,
    effectiveIntraday,
    precision,
    minMove,
  ]);

  // ── Effect 4: Synchronized RSI (14) sub-panel below main chart ─────────────
  useEffect(() => {
    const el = rsiContainerRef.current;
    if (!showRsi || !el) {
      if (rsiChartRef.current) {
        rsiChartRef.current.remove();
        rsiChartRef.current = null;
        seriesRef.current.rsi = null;
      }
      return;
    }

    const rsiChart = createChart(el, {
      width: el.clientWidth || 600,
      height: rsiHeight,
      layout: {
        background: { type: ColorType.Solid, color: theme.bgCard },
        textColor: theme.textMuted,
        fontFamily: "'Noto Sans Mono', 'SF Mono', monospace",
        fontSize: 10,
      },
      localization: {
        locale: "pl-PL",
        priceFormatter: (v) => Number(v).toFixed(0),
      },
      grid: {
        vertLines: { color: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)" },
        horzLines: { color: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)" },
      },
      rightPriceScale: {
        visible: true,
        minimumWidth: 68,
        borderColor: theme.border,
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      leftPriceScale: { visible: false },
      timeScale: {
        visible: true,
        borderColor: theme.border,
        timeVisible: effectiveIntraday,
        secondsVisible: false,
        rightOffset: 3,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
        horzLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
      },
      handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: false, pinch: true },
    });

    const rsiLine = rsiChart.addLineSeries({
      color: "#8B5CF6",
      lineWidth: 1.75,
      priceLineVisible: false,
      lastValueVisible: true,
      autoscaleInfoProvider: () => ({
        priceRange: { minValue: 0, maxValue: 100 },
      }),
    });

    rsiLine.createPriceLine({
      price: 70,
      color: toRgba(theme.red, 0.55),
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });
    rsiLine.createPriceLine({
      price: 50,
      color: toRgba(theme.textMuted, 0.35),
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      axisLabelVisible: false,
      title: "",
    });
    rsiLine.createPriceLine({
      price: 30,
      color: toRgba(theme.green, 0.55),
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: "",
    });

    // Pad with whitespace points matching `normalized` times so logical indices match 1:1
    const rsiValMap = new Map(normRsi.map((d) => [d.time, d.value]));
    const paddedRsi = normalized.map((d) => (
      rsiValMap.has(d.time) ? { time: d.time, value: rsiValMap.get(d.time) } : { time: d.time }
    ));
    rsiLine.setData(paddedRsi);

    rsiChartRef.current = rsiChart;
    seriesRef.current.rsi = rsiLine;

    // Initial sync with main chart's visible logical range
    if (chartRef.current) {
      const mainRange = chartRef.current.timeScale().getVisibleLogicalRange();
      if (mainRange) {
        syncingRef.current = true;
        try { rsiChart.timeScale().setVisibleLogicalRange(mainRange); } catch {}
        syncingRef.current = false;
      } else {
        rsiChart.timeScale().fitContent();
      }
    }

    const onRsiRange = (logicalRange) => {
      if (!logicalRange || syncingRef.current || !chartRef.current) return;
      syncingRef.current = true;
      try { chartRef.current.timeScale().setVisibleLogicalRange(logicalRange); } catch {}
      syncingRef.current = false;
    };

    const onRsiCrosshair = (param) => {
      if (syncingRef.current) return;
      if (!param?.time || !param.point || param.point.x < 0 || param.point.y < 0) {
        setHoverTime(null);
        if (chartRef.current) {
          syncingRef.current = true;
          try { chartRef.current.clearCrosshairPosition(); } catch {}
          syncingRef.current = false;
        }
        return;
      }
      setHoverTime(param.time);
      const bar = lookupRef.current.byTime.get(param.time);
      if (bar && chartRef.current && seriesRef.current.main) {
        syncingRef.current = true;
        try { chartRef.current.setCrosshairPosition(bar.close, param.time, seriesRef.current.main); } catch {}
        syncingRef.current = false;
      }
    };

    rsiChart.timeScale().subscribeVisibleLogicalRangeChange(onRsiRange);
    rsiChart.subscribeCrosshairMove(onRsiCrosshair);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rsiChartRef.current) {
        rsiChartRef.current.applyOptions({ width: Math.floor(rect.width) });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      rsiChart.timeScale().unsubscribeVisibleLogicalRangeChange(onRsiRange);
      rsiChart.unsubscribeCrosshairMove(onRsiCrosshair);
      rsiChart.remove();
      rsiChartRef.current = null;
      seriesRef.current.rsi = null;
    };
  }, [showRsi, normalized, normRsi, theme, rsiHeight, effectiveIntraday]);

  // Sync wheel zoom unlock into RSI pane without recreating it
  useEffect(() => {
    if (rsiChartRef.current) {
      rsiChartRef.current.applyOptions({
        handleScale: { axisPressedMouseMove: true, mouseWheel: wheelUnlocked, pinch: true },
      });
    }
  }, [wheelUnlocked]);

  const handleResetZoom = useCallback(() => {
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
      setIsZoomed(false);
    }
    if (rsiChartRef.current) {
      rsiChartRef.current.timeScale().fitContent();
    }
  }, []);

  // Derive active legend values (hovered bar or latest bar)
  const activeBar = useMemo(() => {
    if (!hasData) return null;
    if (hoverTime != null) {
      return lookupRef.current.byTime.get(hoverTime) || normalized[normalized.length - 1];
    }
    return normalized[normalized.length - 1];
  }, [hasData, hoverTime, normalized]);

  const activeBench = useMemo(() => {
    if (!hasBenchmark || !benchNormalized) return null;
    const t = hoverTime ?? benchNormalized.primary[benchNormalized.primary.length - 1]?.time;
    const pPt = findNearestAtOrBefore(benchNormalized.primary, t);
    const bPt = findNearestAtOrBefore(benchNormalized.other, t);
    if (!pPt || !bPt) return null;
    return {
      label: typeof pPt.time === "string" ? fmtPolishDate(pPt.time, true) : "",
      primaryPct: pPt.value,
      benchPct: bPt.value,
      alpha: pPt.value - bPt.value,
    };
  }, [hasBenchmark, benchNormalized, hoverTime]);

  const activeIndicators = useMemo(() => {
    if (!activeBar) return {};
    const t = activeBar.time;
    return {
      ema20: normEma20.length ? (lookupRef.current.ema20Map.get(t) ?? normEma20[normEma20.length - 1]?.value) : null,
      sma50: normSma50.length ? (lookupRef.current.sma50Map.get(t) ?? normSma50[normSma50.length - 1]?.value) : null,
      sma200: normSma200.length ? (lookupRef.current.sma200Map.get(t) ?? normSma200[normSma200.length - 1]?.value) : null,
      rsi: normRsi.length ? (lookupRef.current.rsiMap.get(t) ?? normRsi[normRsi.length - 1]?.value) : null,
    };
  }, [activeBar, normEma20, normSma50, normSma200, normRsi]);

  const barDeltaPct = activeBar && activeBar.prevClose > 0
    ? ((activeBar.close - activeBar.prevClose) / activeBar.prevClose) * 100
    : null;

  const rsiStatus = activeIndicators.rsi != null
    ? (activeIndicators.rsi >= 70
      ? { label: "Wykupienie", color: theme.red }
      : activeIndicators.rsi <= 30
        ? { label: "Wyprzedanie", color: theme.green }
        : { label: "Neutralny", color: theme.textMuted })
    : null;

  return (
    <div style={{ position: "relative", width: "100%" }}>
      {/* TradingView-style Live OHLCV / Benchmark Legend bar */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: isMobile ? "4px 10px" : "4px 14px",
        minHeight: 24,
        fontSize: 11,
        fontFamily: "var(--font-mono)",
        color: theme.textSecondary,
        padding: "2px 2px 8px",
        fontVariantNumeric: "tabular-nums",
      }}>
        {hasBenchmark && activeBench ? (
          <>
            <span style={{ color: theme.textMuted }}>{activeBench.label}</span>
            <span>
              {assetLabel}{" "}
              <strong style={{ color: activeBench.primaryPct >= 0 ? theme.green : theme.red }}>
                {fmtSignedPct(activeBench.primaryPct)}
              </strong>
            </span>
            <span>
              {benchmarkLabel}{" "}
              <strong style={{ color: activeBench.benchPct >= 0 ? theme.green : theme.red }}>
                {fmtSignedPct(activeBench.benchPct)}
              </strong>
            </span>
            <span>
              Alfa{" "}
              <strong style={{ color: activeBench.alpha >= 0 ? theme.green : theme.red }}>
                {activeBench.alpha >= 0 ? "+" : ""}{activeBench.alpha.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} p.p.
              </strong>
            </span>
          </>
        ) : activeBar ? (
          <>
            <span style={{ color: theme.textMuted }}>{activeBar.label}</span>
            {!isMobile && (
              <>
                <span>O <strong style={{ color: theme.textBright }}>{fmtVal(activeBar.open, precision)}</strong></span>
                <span>H <strong style={{ color: theme.textBright }}>{fmtVal(activeBar.high, precision)}</strong></span>
                <span>L <strong style={{ color: theme.textBright }}>{fmtVal(activeBar.low, precision)}</strong></span>
              </>
            )}
            <span>
              {isMobile ? "Kurs" : "C"}{" "}
              <strong style={{ color: theme.textBright }}>
                {fmtVal(activeBar.close, precision)}{unit ? ` ${unit}` : ""}
              </strong>
            </span>
            {barDeltaPct != null && (
              <span style={{ color: barDeltaPct >= 0 ? theme.green : theme.red, fontWeight: 600 }}>
                ({fmtSignedPct(barDeltaPct)})
              </span>
            )}
            {activeBar.volume > 0 && (
              <span>Vol <strong style={{ color: theme.textBright }}>{fmtVol(activeBar.volume)}</strong></span>
            )}
            {activeIndicators.ema20 != null && (
              <span style={{ color: "#0EA5E9" }}>EMA20 <strong>{fmtVal(activeIndicators.ema20, precision)}</strong></span>
            )}
            {activeIndicators.sma50 != null && (
              <span style={{ color: "#D97706" }}>SMA50 <strong>{fmtVal(activeIndicators.sma50, precision)}</strong></span>
            )}
            {activeIndicators.sma200 != null && (
              <span style={{ color: "#6366F1" }}>SMA200 <strong>{fmtVal(activeIndicators.sma200, precision)}</strong></span>
            )}
          </>
        ) : (
          <span style={{ color: theme.textMuted }}>{loading ? "Pobieranie notowań…" : "Brak danych"}</span>
        )}

        {isZoomed && hasData && (
          <button
            type="button"
            onClick={handleResetZoom}
            title="Resetuj powiększenie wykresu (lub kliknij dwukrotnie)"
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              borderRadius: 3,
              border: `1px solid ${theme.borderInput}`,
              background: theme.bgCardAlt,
              color: theme.textBright,
              fontSize: 10.5,
              fontWeight: 600,
              fontFamily: "var(--font-ui)",
              cursor: "pointer",
            }}
          >
            <Icon name="rotate-ccw" size={11} />
            Resetuj widok
          </button>
        )}
      </div>

      {/* Main Chart Canvas (always mounted — overlays handle loading/empty without flicker) */}
      <div
        style={{ position: "relative", width: "100%" }}
        onPointerDown={() => setWheelUnlocked(true)}
        onPointerLeave={() => setWheelUnlocked(false)}
        onDoubleClick={handleResetZoom}
      >
        <div
          ref={mainContainerRef}
          style={{
            width: "100%",
            height: mainHeight,
            opacity: hasData && !loading ? 1 : 0.15,
            transition: "opacity 0.15s ease",
          }}
        />

        {/* Loading Overlay */}
        {loading && (
          <div style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: toRgba(theme.bgCard, 0.72),
            backdropFilter: "blur(1px)",
            zIndex: 5,
            pointerEvents: "none",
          }}>
            <div style={{
              width: "84%",
              maxWidth: 420,
              height: 4,
              borderRadius: 2,
              background: theme.bgElevated,
              overflow: "hidden",
            }}>
              <div style={{
                width: "40%",
                height: "100%",
                background: theme.accentSolid,
                animation: "wmChartLoad 1.1s ease-in-out infinite",
              }} />
            </div>
            <span style={{ fontSize: 12, color: theme.textSecondary, fontFamily: "var(--font-ui)" }}>
              Ładowanie danych wykresu…
            </span>
            <style>{`
              @keyframes wmChartLoad {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(350%); }
              }
            `}</style>
          </div>
        )}

        {/* Explicit Empty / Error Overlay (never stuck on loading!) */}
        {!loading && !hasData && (
          <div style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            padding: 20,
            textAlign: "center",
            background: theme.bgCard,
            zIndex: 5,
          }}>
            <Icon name="line-chart" size={24} color={theme.textMuted} />
            <div style={{ fontSize: 13, color: theme.textSecondary, fontFamily: "var(--font-ui)", maxWidth: 360 }}>
              {emptyMessage || "Brak danych historycznych dla wybranego zakresu."}
            </div>
            {onFallbackRange && (
              <button
                type="button"
                onClick={onFallbackRange}
                style={{
                  padding: "6px 14px",
                  borderRadius: 4,
                  border: `1px solid ${theme.borderInput}`,
                  background: theme.bgCardAlt,
                  color: theme.textBright,
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: "var(--font-ui)",
                  cursor: "pointer",
                }}
              >
                {fallbackLabel || "Przełącz na zakres 3M"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Synchronized RSI (14) Sub-panel */}
      {showRsi && (
        <div style={{
          borderTop: `1px solid ${theme.border}`,
          marginTop: 2,
          paddingTop: 4,
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 4px 2px",
            fontSize: 10.5,
            fontFamily: "var(--font-mono)",
            fontVariantNumeric: "tabular-nums",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "#8B5CF6", fontWeight: 700 }}>RSI (14)</span>
              {activeIndicators.rsi != null && (
                <>
                  <strong style={{ color: rsiStatus?.color || theme.textBright }}>
                    {activeIndicators.rsi.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  </strong>
                  {rsiStatus && (
                    <span style={{ color: rsiStatus.color, fontFamily: "var(--font-ui)", fontSize: 10 }}>
                      {rsiStatus.label}
                    </span>
                  )}
                </>
              )}
            </div>
            <span style={{ color: theme.textMuted, fontSize: 10 }}>
              70 wykupienie · 30 wyprzedanie
            </span>
          </div>
          <div
            ref={rsiContainerRef}
            style={{ width: "100%", height: rsiHeight }}
            onPointerDown={() => setWheelUnlocked(true)}
            onPointerLeave={() => setWheelUnlocked(false)}
          />
        </div>
      )}
    </div>
  );
});
