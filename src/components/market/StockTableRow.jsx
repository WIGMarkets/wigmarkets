import { memo } from "react";
import { Link } from "react-router-dom";
import { usePriceFlash } from "../../hooks/usePriceFlash.js";
import Sparkline from "../Sparkline.jsx";
import WatchStar from "../WatchStar.jsx";
import StockLogo from "../StockLogo.jsx";
import { fmt, changeFmt, changeColor, fmtVolume, fmtCap } from "../../lib/formatters.js";

export default memo(function StockTableRow({ s, i, rank, isMobile, tab, theme, currentPrice, stockChange, isWatched, toggleWatch, navigateToStock, setSelected, isKeyboardActive, onHover, showPE, showDiv }) {
  const c24h      = stockChange?.change24h ?? 0;
  const c7d       = stockChange?.change7d  ?? 0;
  const volume    = stockChange?.volume    ?? 0;
  const sparkline = stockChange?.sparkline ?? null;
  const flashCls = usePriceFlash(currentPrice);
  const PAD = isMobile ? "11px" : "18px";

  if (isMobile) {
    return (
      <tr
        className={flashCls}
        onClick={() => navigateToStock(s)}
        style={{ borderBottom: `1px solid ${theme.border}`, cursor: "pointer" }}
      >
        <td style={{ padding: `${PAD} 4px ${PAD} 8px`, textAlign: "center", width: 32 }}>
          <WatchStar active={isWatched} onClick={() => toggleWatch(s.ticker)} theme={theme} />
        </td>
        <td style={{ padding: `${PAD} 6px`, maxWidth: 0, width: "100%" }}>
          <Link
            to={`/spolka/${s.ticker}`}
            onClick={(e) => e.stopPropagation()}
            style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0, textDecoration: "none", color: "inherit" }}
          >
            <StockLogo ticker={s.ticker} size={28} borderRadius={4} sector={s.sector} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontWeight: 700, color: theme.textBright, fontSize: 13, fontFamily: "var(--font-mono)", letterSpacing: "0.01em" }}>
                  {s.ticker}
                </span>
                {s.index && s.index !== "WIG" && (
                  <span style={{ fontSize: 9, fontWeight: 600, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>
                    {s.index}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 11, color: theme.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {s.name}
              </div>
            </div>
          </Link>
        </td>
        <td style={{ padding: `${PAD} 10px ${PAD} 6px`, textAlign: "right", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 600, color: theme.textBright, fontSize: 13, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)", lineHeight: 1.2 }}>
            {currentPrice ? `${fmt(currentPrice)} ${s.unit || "zł"}` : "—"}
          </div>
          <div style={{ fontWeight: 600, fontSize: 11, color: currentPrice ? changeColor(c24h, theme) : theme.textMuted, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)", marginTop: 2 }}>
            {currentPrice ? changeFmt(c24h) : "—"}
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr
      className={flashCls}
      onClick={() => navigateToStock(s)}
      onMouseEnter={e => { e.currentTarget.style.background = theme.bgCardAlt; e.currentTarget.style.borderLeftColor = theme.accent; onHover?.(i); }}
      onMouseLeave={e => { if (!isKeyboardActive) { e.currentTarget.style.background = ""; e.currentTarget.style.borderLeftColor = "transparent"; } }}
      style={{ borderBottom: `1px solid ${theme.border}`, borderLeft: `3px solid ${isKeyboardActive ? theme.accent : "transparent"}`, cursor: "pointer", transition: "background 0.15s, border-color 0.15s", background: isKeyboardActive ? theme.bgCardAlt : "", animationDelay: `${i * 20}ms` }}
    >
      <td style={{ padding: `${PAD} 10px`, textAlign: "center", width: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <WatchStar active={isWatched} onClick={() => toggleWatch(s.ticker)} theme={theme} />
          <span style={{ fontSize: 10, color: theme.textMuted, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{rank}</span>
        </div>
      </td>
      <td style={{ padding: `${PAD} 16px` }}>
        <Link
          to={`/spolka/${s.ticker}`}
          onClick={(e) => e.stopPropagation()}
          style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit" }}
        >
          <StockLogo ticker={s.ticker} size={32} borderRadius={6} sector={s.sector} />
          <div>
            <div style={{ fontWeight: 700, color: theme.textBright, fontSize: 14, fontFamily: "var(--font-mono)", letterSpacing: "0.01em" }}>{s.ticker}</div>
            <div style={{ fontSize: 11, color: theme.textMuted, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
          </div>
        </Link>
      </td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right", fontWeight: 600, color: theme.textBright, fontSize: 14, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmt(currentPrice)} {s.unit || "zł"}</td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right", fontWeight: 600, fontSize: 13, color: changeColor(c24h, theme), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>
        {changeFmt(c24h)}
      </td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: changeColor(c7d, theme), fontSize: 12, fontWeight: 500, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{changeFmt(c7d)}</td>
      {(tab === "akcje" || tab === "screener") && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmtCap(s.cap)}</td>}
      {tab !== "screener" && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmtVolume(volume, currentPrice)}</td>}
      {tab === "akcje" && showPE  && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{s.pe ? fmt(s.pe) : "—"}</td>}
      {tab === "akcje" && showDiv && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: s.div > 0 ? theme.textBright : theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{s.div ? `${fmt(s.div)}%` : "—"}</td>}
      <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}><Sparkline prices={sparkline} trend={c7d} theme={theme} /></td>
    </tr>
  );
})
