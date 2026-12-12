import { useState, useEffect, useMemo, useRef } from "react";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import CompanyMonogram from "./CompanyMonogram.jsx";
import Icon from "./edukacja/Icon.jsx";

const POPULAR_TICKERS = ["PKO", "PKN", "EBP", "CDR", "LPP", "KGH", "DNP", "ALE", "XTB", "DIA", "ZAB", "SNT"];

export default function MobileSearchModal({
  open,
  onClose,
  allInstruments,
  prices,
  changes,
  theme,
  onSelectStock,
  onNavigate,
  onSelectTab,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = prevOverflow;
      clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const popularStocks = useMemo(() => {
    const map = new Map((allInstruments || []).map((s) => [s.ticker, s]));
    return POPULAR_TICKERS.map((t) => map.get(t)).filter(Boolean);
  }, [allInstruments]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches = (allInstruments || []).filter(
      (s) =>
        (s.ticker || "").toLowerCase().includes(q) ||
        (s.name || "").toLowerCase().includes(q)
    );
    matches.sort((a, b) => {
      const at = (a.ticker || "").toLowerCase();
      const bt = (b.ticker || "").toLowerCase();
      if (at === q && bt !== q) return -1;
      if (bt === q && at !== q) return 1;
      if (at.startsWith(q) && !bt.startsWith(q)) return -1;
      if (bt.startsWith(q) && !at.startsWith(q)) return 1;
      return (b.cap || 0) - (a.cap || 0);
    });
    return matches.slice(0, 25);
  }, [query, allInstruments]);

  if (!open) return null;

  const handlePickStock = (stock) => {
    onClose();
    onSelectStock(stock);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 5500,
        background: theme.bgPage,
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--font-ui)",
      }}
    >
      {/* Top Search Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 12px",
          background: theme.bgCard,
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: theme.bgInput || theme.bgCardAlt,
            border: `1px solid ${theme.accent}`,
            borderRadius: 4,
            padding: "0 10px",
            height: 40,
          }}
        >
          <Icon name="search" size={16} color={theme.textMuted} />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj spółki, tickera lub waluty..."
            style={{
              flex: 1,
              minWidth: 0,
              border: "none",
              outline: "none",
              background: "transparent",
              color: theme.textBright,
              fontSize: 16, // Prevents iOS Safari auto-zoom
              fontFamily: "var(--font-ui)",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Wyczyść"
              style={{
                background: "transparent",
                border: "none",
                color: theme.textMuted,
                cursor: "pointer",
                padding: 4,
                display: "inline-flex",
              }}
            >
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            color: theme.textSecondary,
            fontSize: 14,
            fontWeight: 600,
            padding: "8px 6px",
            cursor: "pointer",
            fontFamily: "var(--font-ui)",
            flexShrink: 0,
          }}
        >
          Anuluj
        </button>
      </div>

      {/* Results / Empty State */}
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "12px" }}>
        {!query.trim() ? (
          <>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: theme.textSecondary,
                marginBottom: 10,
              }}
            >
              Popularne na GPW
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>
              {popularStocks.map((s) => {
                const p = prices?.[s.ticker];
                const ch = changes?.[s.ticker]?.change24h ?? 0;
                return (
                  <button
                    key={s.ticker}
                    type="button"
                    onClick={() => handlePickStock(s)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      padding: "10px 10px",
                      background: theme.bgCard,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 4,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <CompanyMonogram ticker={s.ticker} size={24} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                          {s.ticker}
                        </div>
                        <div style={{ fontSize: 10, color: theme.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {s.name}
                        </div>
                      </div>
                    </div>
                    {p != null && (
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                          {fmt(p)}
                        </div>
                        <div style={{ fontSize: 10, fontWeight: 600, color: changeColor(ch, theme), fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                          {changeFmt(ch)}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: theme.textSecondary,
                marginBottom: 10,
              }}
            >
              Szybki dostęp
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                { label: "Screener spółek", icon: "sliders", onClick: () => { onSelectTab?.("screener"); onNavigate?.("/"); } },
                { label: "Indeksy GPW", icon: "chart-bar", onClick: () => onNavigate?.("/indeksy") },
                { label: "Kalendarz dywidend", icon: "calendar", onClick: () => onNavigate?.("/dywidendy") },
                { label: "Fear & Greed Index", icon: "activity", onClick: () => onNavigate?.("/fear-greed") },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => { onClose(); item.onClick(); }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "11px 12px",
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 4,
                    color: theme.textBright,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "var(--font-ui)",
                    textAlign: "left",
                  }}
                >
                  <Icon name={item.icon} size={15} color={theme.accent} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : results.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px", color: theme.textSecondary, fontSize: 13 }}>
            Brak wyników dla „{query}”
          </div>
        ) : (
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflow: "hidden" }}>
            {results.map((s, idx) => {
              const p = prices?.[s.ticker];
              const ch = changes?.[s.ticker]?.change24h ?? 0;
              return (
                <div
                  key={s.ticker}
                  onClick={() => handlePickStock(s)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "11px 12px",
                    borderBottom: idx < results.length - 1 ? `1px solid ${theme.border}` : "none",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                    <CompanyMonogram ticker={s.ticker} size={28} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: 13, color: theme.textBright, fontFamily: "var(--font-mono)" }}>
                          {s.ticker}
                        </span>
                        {s.index && (
                          <span style={{
                            fontSize: 9,
                            fontWeight: 600,
                            color: theme.textMuted,
                            background: theme.bgCardAlt,
                            border: `1px solid ${theme.border}`,
                            borderRadius: 3,
                            padding: "1px 4px",
                          }}>
                            {s.index}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: theme.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {s.name}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: theme.textBright, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                      {p ? `${fmt(p)} ${s.unit || "zł"}` : "—"}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: p ? changeColor(ch, theme) : theme.textMuted, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                      {p ? changeFmt(ch) : "—"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
