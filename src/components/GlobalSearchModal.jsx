import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { US_STOCKS } from "../data/us-stocks.js";
import { ETFS } from "../data/etfs.js";
import { CURRENCY_PAGES } from "../data/currencies-meta.js";
import { COMMODITY_PAGES } from "../data/commodities-meta.js";
import { TREASURY_BONDS } from "../data/bonds.js";
import { CALCULATORS_CATALOG } from "../config/calculators.js";
import articlesMeta from "../content/edukacja/articles-meta.json";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";
import Icon from "./edukacja/Icon.jsx";

export default function GlobalSearchModal({ open, onClose, allInstruments = [], prices = {}, changes = {}, theme }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const staticIndex = useMemo(() => {
    if (!open) return [];
    const items = [];
    for (const s of allInstruments) {
      if (s.sector === "PLN" || s.sector === "Główne" || s.sector === "EUR" || s.sector === "GBP" || s.sector === "Krzyżowe" || s.sector === "Egzotyczne") continue;
      items.push({
        id: `gpw-${s.ticker}`,
        badge: s.ticker,
        title: s.name,
        category: s.index ? `GPW · ${s.index}` : "GPW",
        to: `/spolka/${s.ticker}`,
        ticker: s.ticker,
        searchKey: `${s.ticker} ${s.name} ${s.sector || ""}`.toLowerCase(),
      });
    }
    for (const u of US_STOCKS) {
      items.push({
        id: `us-${u.ticker}`,
        badge: u.ticker,
        title: u.name,
        category: `USA · ${u.exchange}`,
        to: `/akcje-usa/${u.ticker}`,
        searchKey: `${u.ticker} ${u.name} ${u.sector} usa`.toLowerCase(),
      });
    }
    for (const e of ETFS) {
      items.push({
        id: `etf-${e.ticker}`,
        badge: e.ticker,
        title: e.name,
        category: `ETF · TER ${e.ter}%`,
        to: `/etf/${e.slug}`,
        searchKey: `${e.ticker} ${e.name} ${e.isin} etf`.toLowerCase(),
      });
    }
    for (const c of CURRENCY_PAGES) {
      items.push({
        id: `fx-${c.slug}`,
        badge: c.code,
        title: `${c.pairName} — ${c.name}`,
        category: "Waluta / NBP",
        to: `/waluty/${c.slug}`,
        searchKey: `${c.pairName} ${c.code} ${c.name} kurs waluta nbp`.toLowerCase(),
      });
    }
    for (const cm of COMMODITY_PAGES) {
      items.push({
        id: `cm-${cm.slug}`,
        badge: cm.ticker,
        title: cm.name,
        category: "Surowiec",
        to: `/surowce/${cm.slug}`,
        searchKey: `${cm.ticker} ${cm.name} surowiec`.toLowerCase(),
      });
    }
    for (const b of TREASURY_BONDS) {
      items.push({
        id: `bond-${b.series}`,
        badge: b.code,
        title: b.name,
        category: "Obligacje Skarbowe",
        to: `/obligacje/${b.series}`,
        searchKey: `${b.code} ${b.name} obligacje skarbowe`.toLowerCase(),
      });
    }
    for (const calc of CALCULATORS_CATALOG) {
      items.push({
        id: `calc-${calc.slug}`,
        badge: "KALK",
        title: calc.title,
        category: "Kalkulator",
        to: calc.path,
        searchKey: `${calc.title} ${calc.shortDesc} kalkulator`.toLowerCase(),
      });
    }
    for (const art of articlesMeta) {
      items.push({
        id: `art-${art.slug}`,
        badge: "EDU",
        title: art.title,
        category: "Edukacja",
        to: `/edukacja/${art.slug}`,
        searchKey: `${art.title} ${art.metaDescription || ""} poradnik`.toLowerCase(),
      });
    }
    return items;
  }, [allInstruments, open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return staticIndex.filter((it) => ["gpw-PKN", "gpw-PKO", "gpw-KGH", "gpw-CDR", "us-NVDA", "etf-VWCE", "fx-kurs-euro-eur-pln", "calc-ike-ikze-oki"].includes(it.id));
    }
    const exact = [];
    const partial = [];
    for (const it of staticIndex) {
      if (!it.searchKey.includes(q)) continue;
      if (it.badge.toLowerCase() === q || it.title.toLowerCase().startsWith(q)) exact.push(it);
      else partial.push(it);
      if (exact.length + partial.length >= 24) break;
    }
    return [...exact, ...partial].slice(0, 12);
  }, [query, staticIndex]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const go = (item) => {
    onClose();
    navigate(item.to);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[activeIdx]) {
      e.preventDefault();
      go(results[activeIdx]);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 6000,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "72px 16px 24px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 620,
          background: theme.bgCard,
          border: `1px solid ${theme.border}`,
          borderRadius: 4,
          overflow: "hidden",
          boxShadow: theme.isDark ? "0 16px 40px rgba(0,0,0,0.6)" : "0 12px 32px rgba(15,23,42,0.16)",
          fontFamily: "var(--font-ui)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderBottom: `1px solid ${theme.border}` }}>
          <Icon name="search" size={17} style={{ color: theme.textMuted }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Szukaj spółki GPW, USA, ETF, waluty, obligacji, kalkulatora…"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              color: theme.textBright,
              fontSize: 14,
              fontFamily: "var(--font-ui)",
            }}
          />
          <kbd style={{ fontSize: 11, color: theme.textMuted, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 3, padding: "2px 6px", fontFamily: "var(--font-mono)" }}>
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: 400, overflowY: "auto" }}>
          {!query && (
            <div style={{ padding: "8px 14px 4px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: theme.textMuted }}>
              Szybki dostęp
            </div>
          )}
          {results.length === 0 ? (
            <div style={{ padding: 28, textAlign: "center", fontSize: 13, color: theme.textMuted }}>
              Brak wyników dla „{query}”
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === activeIdx;
              const price = item.ticker ? prices[item.ticker] : null;
              const ch = item.ticker ? changes[item.ticker]?.change24h : null;
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => go(item)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "10px 14px",
                    cursor: "pointer",
                    background: active ? theme.bgCardAlt : "transparent",
                    borderBottom: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 6px",
                      borderRadius: 4,
                      background: theme.bgCardAlt,
                      border: `1px solid ${theme.border}`,
                      color: theme.textBright,
                      minWidth: 48,
                      textAlign: "center",
                      flexShrink: 0,
                    }}>
                      {item.badge}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.textBright, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: theme.textMuted }}>{item.category}</div>
                    </div>
                  </div>
                  {price != null && (
                    <div style={{ textAlign: "right", flexShrink: 0, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: theme.textBright }}>{fmt(price)} zł</div>
                      {ch != null && (
                        <div style={{ fontSize: 11, fontWeight: 600, color: changeColor(ch, theme) }}>{changeFmt(ch)}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
