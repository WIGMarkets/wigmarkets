/**
 * CompanyMonogram — jednolity, instytucjonalny znacznik tickera.
 * Neutralne tło, cienka ramka, wyraźny ticker w kroju monospace.
 */
import { memo } from "react";

export default memo(function CompanyMonogram({ ticker, size = 36 }) {
  const label = ticker.length <= 3 ? ticker : ticker.slice(0, 4);
  const fs = label.length <= 3
    ? Math.max(9, Math.round(size * 0.31))
    : Math.max(8, Math.round(size * 0.27));

  return (
    <div
      aria-label={ticker}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 5,
        background: "var(--badge-bg)",
        border: "1px solid var(--badge-border)",
        color: "var(--badge-text)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: fs,
        fontWeight: 700,
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
        letterSpacing: "0.02em",
        lineHeight: 1,
        userSelect: "none",
      }}
    >
      {label}
    </div>
  );
});
