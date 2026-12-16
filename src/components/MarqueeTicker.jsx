import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import { fmt, changeColor, changeFmt } from "../lib/formatters.js";
import { useIsMobile } from "../hooks/useIsMobile.js";

function getGpwSessionStatus() {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const isWeekend = map.weekday === "Sat" || map.weekday === "Sun";
    if (isWeekend) return { label: "Rynek zamknięty", state: "closed" };
    const mins = parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10);
    if (mins >= 9 * 60 && mins <= 17 * 60 + 5) return { label: "Sesja GPW trwa", state: "open" };
    if (mins >= 8 * 60 + 30 && mins < 9 * 60) return { label: "Otwarcie GPW 9:00", state: "pre" };
    return { label: "Rynek zamknięty", state: "closed" };
  } catch {
    return { label: "GPW Warszawa", state: "closed" };
  }
}

export default memo(function MarqueeTicker({ indices = [], worldIndices = [], prices = {}, changes = {}, theme }) {
  const isMobile = useIsMobile();
  const status = useMemo(() => getGpwSessionStatus(), []);

  if (isMobile) return null;

  const wig20 = indices.find(i => i.name === "WIG20");
  const wig = indices.find(i => i.name === "WIG");
  const mwig40 = indices.find(i => i.name === "mWIG40");
  const sp500 = worldIndices.find(i => i.name === "S&P 500");

  const items = [
    { label: "WIG20", val: wig20?.value != null ? fmt(wig20.value, 2) : "—", ch: wig20?.change24h, to: "/indeksy/wig20" },
    { label: "WIG", val: wig?.value != null ? fmt(wig.value, 2) : "—", ch: wig?.change24h, to: "/indeksy/wig" },
    { label: "mWIG40", val: mwig40?.value != null ? fmt(mwig40.value, 2) : "—", ch: mwig40?.change24h, to: "/indeksy/mwig40" },
    { label: "S&P 500", val: sp500?.value != null ? fmt(sp500.value, 2) : "—", ch: sp500?.change24h, to: "/indeksy/sp500" },
    { label: "EUR/PLN", val: prices.EURPLN != null ? fmt(prices.EURPLN, 4) : "—", ch: changes.EURPLN?.change24h, to: "/waluty/kurs-euro-eur-pln" },
    { label: "USD/PLN", val: prices.USDPLN != null ? fmt(prices.USDPLN, 4) : "—", ch: changes.USDPLN?.change24h, to: "/waluty/kurs-dolara-usd-pln" },
    { label: "Złoto", val: prices.XAU != null ? `${fmt(prices.XAU, 0)} $` : "—", ch: changes.XAU?.change24h, to: "/surowce/cena-zlota" },
  ];

  const dotColor = status.state === "open" ? theme.green : status.state === "pre" ? theme.warning : theme.textMuted;

  return (
    <div
      style={{
        background: theme.bgCard,
        borderBottom: `1px solid ${theme.border}`,
        height: 34,
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        fontFamily: "var(--font-ui)",
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto", width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, overflowX: "auto", scrollbarWidth: "none" }}>
        {/* GPW Session Status */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, fontSize: 11.5, fontWeight: 600, color: theme.textSecondary, paddingRight: 10, borderRight: `1px solid ${theme.border}` }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: dotColor, display: "inline-block" }} />
          <span>{status.label}</span>
        </div>

        {/* Market Anchors */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, flex: 1, justifyContent: "flex-start" }}>
          {items.map((it) => (
            <Link
              key={it.label}
              to={it.to}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                textDecoration: "none",
                whiteSpace: "nowrap",
                flexShrink: 0,
                fontSize: 12,
              }}
            >
              <span style={{ color: theme.textMuted, fontWeight: 600 }}>{it.label}</span>
              <span style={{ color: theme.textBright, fontFamily: "var(--font-mono)", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{it.val}</span>
              {it.ch != null && (
                <span style={{ color: changeColor(it.ch, theme), fontFamily: "var(--font-mono)", fontWeight: 600, fontVariantNumeric: "tabular-nums", fontSize: 11.5 }}>
                  {changeFmt(it.ch)}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
})
