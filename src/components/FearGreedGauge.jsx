import { useState, useEffect } from "react";

// Unified 5-zone thresholds: 0-24, 25-44, 45-55, 56-74, 75-100
export function getLabel(v) {
  const s = Math.round(Number(v) || 0);
  if (s <= 24) return "Skrajna panika";
  if (s <= 44) return "Strach";
  if (s <= 55) return "Neutralny";
  if (s <= 74) return "Chciwość";
  return "Skrajna chciwość";
}

export function getColor(v, isDark) {
  const s = Math.round(Number(v) || 0);
  const dark = isDark !== undefined
    ? isDark
    : (typeof document !== "undefined" && document.documentElement.dataset.theme === "dark");
  if (dark) {
    if (s <= 24) return "#EF4444";
    if (s <= 44) return "#F97316";
    if (s <= 55) return "#F59E0B";
    if (s <= 74) return "#22C55E";
    return "#10B981";
  }
  if (s <= 24) return "#DC2626";
  if (s <= 44) return "#C2410C";
  if (s <= 55) return "#B45309";
  if (s <= 74) return "#059669";
  return "#047857";
}

const ZONES = [
  { min: 0, max: 24, width: "25%" },
  { min: 25, max: 44, width: "20%" },
  { min: 45, max: 55, width: "11%" },
  { min: 56, max: 74, width: "19%" },
  { min: 75, max: 100, width: "25%" },
];

/**
 * Editorial linear sentiment instrument (Financial Times / Koyfin style).
 * Replaces rainbow speedometer gauge with a crisp 5-zone linear scale and needle.
 */
export default function FearGreedGauge({ value = 50, size = 320, animate = true, theme }) {
  const [animated, setAnimated] = useState(!animate);
  useEffect(() => {
    if (animate) {
      const t = setTimeout(() => setAnimated(true), 80);
      return () => clearTimeout(t);
    }
  }, [animate]);

  const clampedVal = Math.max(0, Math.min(100, Number(value) || 0));
  const displayVal = animated ? clampedVal : 0;
  const label = getLabel(clampedVal);
  const statusColor = getColor(clampedVal, theme?.isDark);
  const isHero = size >= 220;

  const trackHeight = isHero ? 8 : 6;
  const needleHeight = isHero ? 18 : 14;
  const needleTop = isHero ? -5 : -4;

  const scaleTrack = (
    <div style={{ position: "relative", width: "100%", marginTop: 4, marginBottom: isHero ? 10 : 8 }}>
      <div style={{ display: "flex", gap: 2, width: "100%", height: trackHeight }}>
        {ZONES.map((z) => {
          const rounded = Math.round(clampedVal);
          const isActiveZone = rounded >= z.min && rounded <= z.max;
          return (
            <div
              key={z.min}
              style={{
                width: z.width,
                height: "100%",
                borderRadius: 1,
                background: isActiveZone ? statusColor : theme.bgElevated,
                opacity: isActiveZone ? 0.85 : 1,
                transition: "background 0.3s ease",
              }}
            />
          );
        })}
      </div>
      {/* Sharp vertical indicator needle */}
      <div
        style={{
          position: "absolute",
          left: `calc(${displayVal}% - 1px)`,
          top: needleTop,
          width: 2,
          height: needleHeight,
          background: theme.textBright,
          transition: animated && animate ? "left 0.6s ease-out" : "none",
          pointerEvents: "none",
        }}
      />
    </div>
  );

  if (!isHero) {
    return (
      <div style={{ width: "100%" }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 12,
          gap: 8,
        }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{
              fontSize: 34,
              fontWeight: 700,
              color: theme.textBright,
              fontFamily: "var(--font-mono)",
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}>
              {displayVal}
            </span>
            <span style={{
              fontSize: 12,
              color: theme.textMuted,
              fontFamily: "var(--font-mono)",
              marginLeft: 3,
            }}>
              /100
            </span>
          </div>
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: theme.textBright,
            fontFamily: "var(--font-ui)",
          }}>
            <span style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: statusColor,
              flexShrink: 0,
            }} />
            {label}
          </span>
        </div>

        {scaleTrack}

        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 10,
          color: theme.textMuted,
          fontVariantNumeric: "tabular-nums",
        }}>
          <span style={{ fontFamily: "var(--font-mono)" }}>0</span>
          <span style={{ fontFamily: "var(--font-ui)" }}>Strach</span>
          <span style={{ fontFamily: "var(--font-mono)" }}>50</span>
          <span style={{ fontFamily: "var(--font-ui)" }}>Chciwość</span>
          <span style={{ fontFamily: "var(--font-mono)" }}>100</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480, width: "100%", margin: "0 auto", textAlign: "center" }}>
      <div style={{ display: "inline-flex", alignItems: "baseline", justifyContent: "center", marginBottom: 8 }}>
        <span style={{
          fontSize: 52,
          fontWeight: 700,
          color: theme.textBright,
          fontFamily: "var(--font-mono)",
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "-0.03em",
          lineHeight: 1,
        }}>
          {displayVal}
        </span>
        <span style={{
          fontSize: 16,
          color: theme.textMuted,
          fontFamily: "var(--font-mono)",
          marginLeft: 6,
        }}>
          / 100
        </span>
      </div>

      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        color: theme.textBright,
        fontFamily: "var(--font-ui)",
        marginBottom: 20,
      }}>
        <span style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: statusColor,
          flexShrink: 0,
        }} />
        <span>{label}</span>
      </div>

      {scaleTrack}

      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 11,
        color: theme.textMuted,
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
      }}>
        <span>0 · Panika</span>
        <span>25</span>
        <span>50 · Neutralny</span>
        <span>75</span>
        <span>100 · Chciwość</span>
      </div>
    </div>
  );
}
