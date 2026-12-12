import { memo } from "react";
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
  const PAD = isMobile ? "16px" : "18px";
  return (
    <tr
      className={flashCls}
      onClick={() => isMobile ? setSelected(s) : navigateToStock(s)}
      onMouseEnter={e => { e.currentTarget.style.background = theme.bgCardAlt; e.currentTarget.style.borderLeftColor = theme.accent; onHover?.(i); }}
      onMouseLeave={e => { if (!isKeyboardActive) { e.currentTarget.style.background = ""; e.currentTarget.style.borderLeftColor = "transparent"; } }}
      style={{ borderBottom: `1px solid ${theme.border}`, borderLeft: `3px solid ${isKeyboardActive ? theme.accent : "transparent"}`, cursor: "pointer", transition: "background 0.15s, border-color 0.15s", background: isKeyboardActive ? theme.bgCardAlt : "", animationDelay: `${i * 20}ms` }}
    >
      <td style={{ padding: `${PAD} 10px`, textAlign: "center", width: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <WatchStar active={isWatched} onClick={() => toggleWatch(s.ticker)} theme={theme} />
          {!isMobile && <span style={{ fontSize: 10, color: theme.textMuted, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>{rank}</span>}
        </div>
      </td>
      <td style={{ padding: `${PAD} ${isMobile ? "10px" : "16px"}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <StockLogo ticker={s.ticker} size={isMobile ? 28 : 32} borderRadius={6} sector={s.sector} />
          <div>
            <div style={{ fontWeight: 700, color: theme.textBright, fontSize: isMobile ? 12 : 14, fontFamily: "var(--font-mono)", letterSpacing: "0.01em" }}>{s.ticker}</div>
            <div style={{ fontSize: 11, color: theme.textMuted, maxWidth: isMobile ? 120 : 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
          </div>
        </div>
      </td>
      <td style={{ padding: `${PAD} ${isMobile ? "8px" : "16px"}`, textAlign: "right", fontWeight: 600, color: theme.textBright, fontSize: isMobile ? 13 : 14, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmt(currentPrice)} {s.unit || "zł"}</td>
      <td style={{ padding: `${PAD} ${isMobile ? "8px" : "16px"}`, textAlign: "right", fontWeight: 600, fontSize: isMobile ? 12 : 13, color: changeColor(c24h, theme), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>
        {changeFmt(c24h)}
      </td>
      {!isMobile && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: changeColor(c7d, theme), fontSize: 12, fontWeight: 500, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{changeFmt(c7d)}</td>}
      {!isMobile && (tab === "akcje" || tab === "screener") && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmtCap(s.cap)}</td>}
      {!isMobile && tab !== "screener" && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{fmtVolume(volume, currentPrice)}</td>}
      {!isMobile && tab === "akcje" && showPE  && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{s.pe ? fmt(s.pe) : "—"}</td>}
      {!isMobile && tab === "akcje" && showDiv && <td style={{ padding: `${PAD} 16px`, textAlign: "right", color: s.div > 0 ? theme.textBright : theme.textSecondary, fontSize: 12, fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono)" }}>{s.div ? `${fmt(s.div)}%` : "—"}</td>}
      {!isMobile && <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}><Sparkline prices={sparkline} trend={c7d} theme={theme} /></td>}
    </tr>
  );
})
