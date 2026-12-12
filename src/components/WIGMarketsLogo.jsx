/**
 * WIGMarketsLogo — zintegrowane logo z monogramem WIGmarkets (spójne z faviconem).
 * 3 warianty:
 *   "small"   — monogram + "WIG"          (navbar mobile)
 *   "default" — monogram + "WIGmarkets"   (navbar desktop)
 *   "large"   — monogram + "WIGmarkets"   (footer)
 */
export default function WIGMarketsLogo({ size = "default", theme = {} }) {
  const cfg = {
    small:   { icon: 20, wigPx: 15, mktPx: 12, gap: 7  },
    default: { icon: 24, wigPx: 17, mktPx: 13, gap: 9  },
    large:   { icon: 30, wigPx: 22, mktPx: 17, gap: 11 },
  }[size] ?? { icon: 24, wigPx: 17, mktPx: 13, gap: 9 };

  const textBright  = theme.textBright    || "#0F172A";
  const textMuted   = theme.textSecondary || "#475569";

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: cfg.gap,
      userSelect: "none", flexShrink: 0, cursor: "pointer",
    }}>
      {/* Monogram WIGmarkets */}
      <svg
        width={cfg.icon}
        height={cfg.icon}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect x="0.5" y="0.5" width="31" height="31" rx="5.5" fill="#112238" stroke="#2B4C7E" strokeWidth="1" />
        <polygon
          points="4.6,8.2 8.2,8.2 11.2,18.6 14.4,8.8 17.6,8.8 20.8,18.6 19.3,23.6 16.0,14.0 12.7,23.6 9.4,23.6"
          fill="#F8FAFC"
        />
        <polygon
          points="20.8,18.6 23.8,8.2 27.4,8.2 22.6,23.6 19.3,23.6"
          fill="#10B981"
        />
      </svg>

      {/* Tekst: WIG + markets */}
      <div style={{ display: "flex", alignItems: "baseline", gap: 1, lineHeight: 1 }}>
        <span style={{
          fontWeight: 700,
          fontSize: cfg.wigPx,
          color: textBright,
          fontFamily: "var(--font-ui)",
          letterSpacing: "-0.02em",
        }}>WIG</span>

        {size !== "small" && (
          <span style={{
            fontWeight: 400,
            fontSize: cfg.mktPx,
            color: textMuted,
            fontFamily: "var(--font-ui)",
            letterSpacing: "0",
          }}>markets</span>
        )}
      </div>
    </div>
  );
}
