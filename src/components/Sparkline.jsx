import { memo, useMemo } from "react";

export default memo(function Sparkline({ prices, trend = 0, theme }) {
  const color = theme
    ? (trend >= 0 ? theme.green : theme.red)
    : (trend >= 0 ? "var(--green)" : "var(--red)");

  const path = useMemo(() => {
    if (Array.isArray(prices) && prices.length >= 2) {
      const valid = prices.filter((p) => typeof p === "number" && Number.isFinite(p));
      if (valid.length >= 2) {
        const min = Math.min(...valid);
        const max = Math.max(...valid);
        const range = max - min || 1;
        const n = valid.length;
        return valid
          .map((p, i) => `${(i / (n - 1)) * 100},${40 - ((p - min) / range) * 36}`)
          .join(" ");
      }
    }
    return null;
  }, [prices]);

  if (!path) {
    return (
      <span
        aria-label="Brak danych historycznych 7D"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "flex-end",
          width: 60,
          height: 32,
          fontSize: 11,
          color: theme?.textMuted || "var(--text-muted)",
          fontFamily: "var(--font-mono)",
        }}
      >
        b.d.
      </span>
    );
  }

  return (
    <svg width="60" height="32" viewBox="0 0 100 40" style={{ display: "block" }} aria-hidden="true">
      <polyline points={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
});
