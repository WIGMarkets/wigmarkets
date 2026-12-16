import { memo, useEffect, useMemo, useRef, useState } from "react";
import { createChart, ColorType, CrosshairMode, LineStyle, PriceScaleMode } from "lightweight-charts";
import { useIsMobile } from "../hooks/useIsMobile.js";

function fmtPrice(v, isPctMode = false) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  if (isPctMode) return `${n >= 0 ? "+" : ""}${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  const digits = Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 100 ? 1 : 2;
  return n.toLocaleString("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fmtVol(v) {
  if (!v) return "—";
  if (v >= 1e6) return `${(v / 1e6).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} mln`;
  if (v >= 1e3) return `${(v / 1e3).toLocaleString("pl-PL", { maximumFractionDigits: 0 })} tys.`;
  return `${Math.round(v)}`;
}

function parseTimePoint(d, isIntraday, idx) {
  if (isIntraday && d.time) {
    const baseDate = (d.date && /^\d{4}-\d{2}-\d{2}/.test(d.date))
      ? d.date.slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    const timeStr = /^\d{2}:\d{2}$/.test(d.time) ? `${d.time}:00` : d.time;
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

function normalizeSeries(raw, isIntraday) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  raw.forEach((d, idx) => {
    if (d?.close == null || Number.isNaN(Number(d.close))) return;
    const t = parseTimePoint(d, isIntraday, idx);
    if (t == null) return;
    const close = Number(d.close);
    const open = d.open != null && !Number.isNaN(Number(d.open)) ? Number(d.open) : close;
    const high = d.high != null && !Number.isNaN(Number(d.high)) ? Number(d.high) : Math.max(open, close);
    const low = d.low != null && !Number.isNaN(Number(d.low)) ? Number(d.low) : Math.min(open, close);
    map.set(t, {
      time: t,
      open,
      high,
      low,
      close,
      volume: Number(d.volume) || 0,
      label: isIntraday ? (d.time || "") : (d.date ? new Date(d.date).toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" }) : ""),
    });
  });
  return [...map.values()].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

function normalizeOverlay(raw, isIntraday) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  raw.forEach((d, idx) => {
    const val = d?.value ?? d?.close;
    if (val == null || Number.isNaN(Number(val))) return;
    const t = parseTimePoint(d, isIntraday, idx);
    if (t == null) return;
    map.set(t, { time: t, value: Number(val) });
  });
  return [...map.values()].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
}

export default memo(function LargeChart({
  data,
  color,
  theme,
  type = "line",
  isIntraday = false,
  unit = "zł",
  sma50Series = null,
  sma200Series = null,
  benchmarkData = null,
  benchmarkLabel = "WIG20",
  baselinePrice = null,
  height = null,
}) {
  const isMobile = useIsMobile();
  const containerRef = useRef(null);
  const [hoverPoint, setHoverPoint] = useState(null);

  const normalized = useMemo(() => normalizeSeries(data, isIntraday), [data, isIntraday]);
  const normSma50 = useMemo(() => normalizeOverlay(sma50Series, isIntraday), [sma50Series, isIntraday]);
  const normSma200 = useMemo(() => normalizeOverlay(sma200Series, isIntraday), [sma200Series, isIntraday]);
  const normBench = useMemo(() => normalizeOverlay(benchmarkData, isIntraday), [benchmarkData, isIntraday]);

  const hasBenchmark = normBench.length >= 2;
  const chartHeight = height || (isMobile ? 270 : 350);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || normalized.length < 2) return;

    const chart = createChart(el, {
      width: el.clientWidth || 600,
      height: chartHeight,
      layout: {
        background: { type: ColorType.Solid, color: theme.bgCard },
        textColor: theme.textMuted,
        fontFamily: "'Noto Sans Mono', 'SF Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: theme.isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)" },
        horzLines: { color: theme.isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.06)" },
      },
      rightPriceScale: {
        visible: true,
        borderColor: theme.border,
        mode: hasBenchmark ? PriceScaleMode.Percentage : PriceScaleMode.Normal,
        scaleMargins: { top: 0.12, bottom: normalized.some(d => d.volume > 0) && !hasBenchmark ? 0.24 : 0.08 },
      },
      leftPriceScale: { visible: false },
      timeScale: {
        borderColor: theme.border,
        timeVisible: isIntraday,
        secondsVisible: false,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
        horzLine: { color: theme.textMuted, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.accentSolid },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    const lineColor = color || theme.green;
    let mainSeries;

    if (type === "candle" && !hasBenchmark) {
      mainSeries = chart.addCandlestickSeries({
        upColor: theme.green,
        downColor: theme.red,
        borderUpColor: theme.green,
        borderDownColor: theme.red,
        wickUpColor: theme.green,
        wickDownColor: theme.red,
      });
      mainSeries.setData(normalized.map(d => ({ time: d.time, open: d.open, high: d.high, low: d.low, close: d.close })));
    } else {
      mainSeries = chart.addAreaSeries({
        lineColor,
        topColor: theme.isDark ? `${lineColor}2E` : `${lineColor}24`,
        bottomColor: `${lineColor}00`,
        lineWidth: 2,
        priceLineVisible: true,
        lastValueVisible: true,
      });
      mainSeries.setData(normalized.map(d => ({ time: d.time, value: d.close })));
    }

    if (!hasBenchmark) {
      const refPrice = baselinePrice ?? normalized[0]?.close;
      if (refPrice != null) {
        mainSeries.createPriceLine({
          price: refPrice,
          color: theme.textMuted,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: "",
        });
      }
    }

    if (hasBenchmark) {
      const benchSeries = chart.addLineSeries({
        color: theme.isDark ? "#8BAAD0" : "#64748B",
        lineWidth: 1.5,
        lineStyle: LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: true,
        title: benchmarkLabel,
      });
      benchSeries.setData(normBench);
    }

    if (!hasBenchmark && normSma50.length > 0) {
      const s50 = chart.addLineSeries({
        color: "#D97706",
        lineWidth: 1.5,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      s50.setData(normSma50);
    }

    if (!hasBenchmark && normSma200.length > 0) {
      const s200 = chart.addLineSeries({
        color: "#6366F1",
        lineWidth: 1.5,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      s200.setData(normSma200);
    }

    const hasVol = normalized.some(d => d.volume > 0) && !hasBenchmark;
    if (hasVol) {
      const volSeries = chart.addHistogramSeries({
        priceFormat: { type: "volume" },
        priceScaleId: "volume",
      });
      chart.priceScale("volume").applyOptions({
        scaleMargins: { top: 0.80, bottom: 0 },
      });
      volSeries.setData(normalized.map(d => ({
        time: d.time,
        value: d.volume,
        color: d.close >= d.open
          ? (theme.isDark ? "rgba(34,197,94,0.35)" : "rgba(5,150,105,0.28)")
          : (theme.isDark ? "rgba(239,68,68,0.35)" : "rgba(220,38,38,0.28)"),
      })));
    }

    const byTime = new Map(normalized.map(d => [d.time, d]));
    chart.subscribeCrosshairMove((param) => {
      if (!param?.time || !param.point || param.point.x < 0 || param.point.y < 0) {
        setHoverPoint(null);
        return;
      }
      const match = byTime.get(param.time);
      if (match) setHoverPoint(match);
    });

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        chart.applyOptions({ width: Math.floor(rect.width) });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [normalized, normSma50, normSma200, normBench, hasBenchmark, benchmarkLabel, baselinePrice, color, theme, type, isIntraday, chartHeight]);

  if (!data || normalized.length < 2) {
    return (
      <div style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center", padding: "70px 0", fontFamily: "var(--font-ui)" }}>
        Ładowanie wykresu...
      </div>
    );
  }

  const active = hoverPoint || normalized[normalized.length - 1];

  return (
    <div style={{ position: "relative", width: "100%" }}>
      {/* TradingView-style OHLCV Legend bar */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: isMobile ? 8 : 14,
        fontSize: 11,
        fontFamily: "var(--font-mono)",
        color: theme.textSecondary,
        padding: "2px 4px 8px",
        fontVariantNumeric: "tabular-nums",
      }}>
        <span style={{ color: theme.textMuted }}>{active.label}</span>
        <span>
          O <strong style={{ color: theme.textBright }}>{fmtPrice(active.open)}</strong>
        </span>
        <span>
          H <strong style={{ color: theme.textBright }}>{fmtPrice(active.high)}</strong>
        </span>
        <span>
          L <strong style={{ color: theme.textBright }}>{fmtPrice(active.low)}</strong>
        </span>
        <span>
          C <strong style={{ color: theme.textBright }}>{fmtPrice(active.close)} {unit}</strong>
        </span>
        {active.volume > 0 && (
          <span>
            Vol <strong style={{ color: theme.textBright }}>{fmtVol(active.volume)}</strong>
          </span>
        )}
        {hasBenchmark && (
          <span style={{ color: theme.accent, marginLeft: "auto" }}>
            Tryb % · vs {benchmarkLabel}
          </span>
        )}
      </div>

      <div ref={containerRef} style={{ width: "100%", height: chartHeight }} />
    </div>
  );
})
