import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchHistory, fetchHourly, fetchIntraday } from "../lib/api.js";
import { useIsMobile } from "../hooks/useIsMobile.js";
import { fmt, changeFmt, changeColor, isForex, isCommodity } from "../lib/formatters.js";
import { filterBarsByRange } from "../lib/chartUtils.js";
import MiniChart from "./MiniChart.jsx";
import Icon from "./edukacja/Icon.jsx";
import CompanyMonogram from "./CompanyMonogram.jsx";

export default function StockModal({ stock, price, change24h, change7d, onClose, theme }) {
  const navigate = useNavigate();
  const [history, setHistory] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [intraday, setIntraday] = useState(null);
  const [range, setRange] = useState("1M");
  const [chartType, setChartType] = useState("line");
  const isMobile = useIsMobile();
  const [news, setNews] = useState(null);
  const color = changeColor(change24h, theme);
  const color7d = changeColor(change7d, theme);

  const sym = stock.stooq || stock.ticker.toLowerCase();

  useEffect(() => {
    let cancelled = false;
    setHistory(null);
    setNews(null);
    fetchHistory(sym).then(d => { if (!cancelled) setHistory(d?.prices || null); });
    fetch(`/api/news?q=${encodeURIComponent(stock.name || stock.ticker)}`)
      .then(r => r.json())
      .then(d => { if (!cancelled) setNews((d?.articles || d?.items || []).slice(0, 5)); })
      .catch(() => { if (!cancelled) setNews([]); });
    return () => { cancelled = true; };
  }, [stock.ticker, stock.name, sym]);

  useEffect(() => {
    if (range !== "1W") return;
    setHourly(null);
    fetchHourly(sym).then(d => setHourly(d?.prices || []));
  }, [range, sym]);

  useEffect(() => {
    if (range !== "1D") return;
    setIntraday(null);
    fetchIntraday(sym).then(d => setIntraday(d?.prices || []));
  }, [range, sym]);

  const filteredHistory = useMemo(() => {
    if (!history) return [];
    return filterBarsByRange(history, range);
  }, [history, range]);

  const chartData   = range === "1D" ? (intraday?.length >= 2 ? intraday : filteredHistory)
                    : range === "1W" ? (hourly?.length >= 2 ? hourly : filteredHistory)
                    : filteredHistory;
  const isIntraday  = (range === "1D" && intraday?.length >= 2) || (range === "1W" && hourly?.length >= 2);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 8 : 24 }} onClick={onClose}>
      <div style={{ background: theme.bgCard, border: `1px solid ${theme.borderInput}`, borderRadius: 6, padding: isMobile ? 20 : 28, width: "100%", maxWidth: 720, maxHeight: "95vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <CompanyMonogram ticker={stock.ticker} sector={stock.sector} size={44} />
            <div>
              <div style={{ fontWeight: 800, fontSize: isMobile ? 16 : 20, color: theme.textBright }}>{stock.ticker}</div>
              <div style={{ fontSize: 11, color: theme.textSecondary }}>{stock.name} · {stock.sector}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: theme.bgCardAlt, border: "none", borderRadius: 8, color: theme.textSecondary, width: 32, height: 32, fontSize: 18, cursor: "pointer" }}>×</button>
        </div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: isMobile ? 28 : 36, fontWeight: 800, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{fmt(price)} {stock.unit || "zł"}</div>
          <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <span style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${theme.border}`, background: theme.bgCardAlt, color, fontWeight: 700, fontSize: 13, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>24h: {changeFmt(change24h)}</span>
            <span style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${theme.border}`, background: theme.bgCardAlt, color: color7d, fontWeight: 700, fontSize: 13, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>7d: {changeFmt(change7d)}</span>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {["1D", "1W", "1M", "3M", "1R"].map(r => (
              <button key={r} onClick={() => setRange(r)} style={{ padding: "4px 12px", borderRadius: 4, border: "1px solid", borderColor: range === r ? theme.accentSolid : theme.borderInput, background: range === r ? theme.accentSolid : "transparent", color: range === r ? theme.accentText : theme.textSecondary, fontSize: 12, fontWeight: range === r ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>{r}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {[{ key: "line", label: "Linia" }, { key: "candle", label: "Świece" }].map(({ key, label }) => (
              <button key={key} onClick={() => setChartType(key)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid", borderColor: chartType === key ? theme.accentSolid : theme.borderInput, background: chartType === key ? theme.accentSolid : "transparent", color: chartType === key ? theme.accentText : theme.textSecondary, fontSize: 11, fontWeight: chartType === key ? 600 : 500, cursor: "pointer", fontFamily: "inherit" }}>{label}</button>
            ))}
          </div>
        </div>
        <div style={{ background: theme.bgPage, borderRadius: 6, border: `1px solid ${theme.border}`, padding: "12px 8px", marginBottom: 20 }}>
          <MiniChart data={chartData} color={color} type={chartType} isIntraday={isIntraday} theme={theme} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          {[
            ...(!isForex(stock) && !isCommodity(stock) ? [
              ["Kapitalizacja", stock.cap ? `${fmt(stock.cap, 0)} mln zł` : "—"],
              ["C/Z (P/E)", stock.pe > 0 ? fmt(stock.pe) : "—"],
              ["Dywidenda", stock.div > 0 ? `${fmt(stock.div)}%` : "Brak"],
            ] : []),
            ["Sektor", stock.sector],
          ].map(([label, val]) => (
            <div key={label} style={{ background: theme.bgCardAlt, borderRadius: 6, padding: "12px 14px" }}>
              <div style={{ fontSize: 11, color: theme.textSecondary, marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.textBright }}>{val}</div>
            </div>
          ))}
        </div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: theme.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 }}>Najnowsze wiadomości</div>
          {news === null && <div style={{ color: theme.textSecondary, fontSize: 12, padding: "12px 0" }}>Ładowanie wiadomości...</div>}
          {news !== null && news.length === 0 && <div style={{ color: theme.textSecondary, fontSize: 12, padding: "12px 0" }}>Brak wiadomości.</div>}
          {news !== null && news.filter(item => /^https?:\/\//i.test(item.link || "")).map((item, i) => (
            <a key={i} href={item.link} target="_blank" rel="noopener noreferrer"
              style={{ display: "block", textDecoration: "none", padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
              <div style={{ fontSize: 13, color: theme.textBright, lineHeight: 1.4, marginBottom: 4 }}>{item.title}</div>
              <div style={{ display: "flex", gap: 12, fontSize: 11, color: theme.textSecondary }}>
                {item.source && <span>{item.source}</span>}
                {item.pubDate && <span>{new Date(item.pubDate).toLocaleDateString("pl-PL")}</span>}
              </div>
            </a>
          ))}
        </div>
        <button onClick={() => { onClose(); navigate(`/spolka/${stock.ticker}`); }} style={{ display: "block", width: "100%", padding: "12px 0", borderRadius: 10, border: "none", background: theme.accent, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", transition: "opacity 0.15s", letterSpacing: "0.01em" }}>
          Szczegóły spółki <Icon name="arrow-right" size={14} />
        </button>
      </div>
    </div>
  );
}
