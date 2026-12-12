import { fmt } from "../../lib/formatters.js";
import Icon from "../edukacja/Icon.jsx";

function fmtTurnoverPln(pln) {
  if (pln == null || Number.isNaN(Number(pln)) || Number(pln) <= 0) return "b.d.";
  const n = Number(pln);
  if (n >= 1e9) return `${fmt(n / 1e9, 2)} mld zł`;
  if (n >= 1e6) return `${fmt(n / 1e6, 1)} mln zł`;
  return `${fmt(n, 0)} zł`;
}

function fmtSignedPct(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  return `${n > 0 ? "+" : ""}${fmt(n, 2)}%`;
}

export default function SessionBreadthCard({ breadth, sectors, totalTurnoverPln, theme, isMobile }) {
  const total = breadth?.total || 0;
  const adv = breadth?.advancing || 0;
  const dec = breadth?.declining || 0;
  const unc = breadth?.unchanged || 0;

  const advWidth = total > 0 ? (adv / total) * 100 : 0;
  const uncWidth = total > 0 ? (unc / total) * 100 : 0;
  const decWidth = total > 0 ? (dec / total) * 100 : 0;

  const strongest = sectors?.strongest || null;
  const weakest = sectors?.weakest || null;

  return (
    <section
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 12,
        padding: isMobile ? 16 : 24,
        marginBottom: 24,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: theme.textSecondary,
          marginBottom: 12,
          fontFamily: "var(--font-ui)",
        }}
      >
        Szerokość rynku i bilans sektorowy
      </div>

      {/* Breadth bar */}
      <div
        style={{
          display: "flex",
          height: 10,
          borderRadius: 999,
          overflow: "hidden",
          background: theme.bgCardAlt,
          marginBottom: 12,
        }}
      >
        {advWidth > 0 && <div style={{ width: `${advWidth}%`, background: theme.green }} />}
        {uncWidth > 0 && <div style={{ width: `${uncWidth}%`, background: theme.textMuted }} />}
        {decWidth > 0 && <div style={{ width: `${decWidth}%`, background: theme.red }} />}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: strongest || weakest || totalTurnoverPln ? 20 : 0,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: theme.green }}>
            <Icon name="trending-up" size={15} />
            <span>Wzrosło:</span>
            <strong style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
              {adv} ({fmt(breadth?.advancingPct ?? advWidth, 1)}%)
            </strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: theme.red }}>
            <Icon name="trending-down" size={15} />
            <span>Spadło:</span>
            <strong style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
              {dec} ({fmt(breadth?.decliningPct ?? decWidth, 1)}%)
            </strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: theme.textSecondary }}>
            <Icon name="minus" size={15} />
            <span>Bez zmian:</span>
            <strong style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
              {unc}
            </strong>
          </span>
        </div>
        <div style={{ fontSize: 12, color: theme.textMuted }}>
          Łącznie aktywnych spółek:{" "}
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontVariantNumeric: "tabular-nums",
              color: theme.textBright,
              fontWeight: 600,
            }}
          >
            {total}
          </span>
        </div>
      </div>

      {(strongest || weakest || totalTurnoverPln > 0) && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))",
            gap: 12,
            paddingTop: 16,
            borderTop: `1px solid ${theme.border}`,
          }}
        >
          <div
            style={{
              background: theme.bgCardAlt,
              border: `1px solid ${theme.border}`,
              borderRadius: 10,
              padding: "12px 14px",
            }}
          >
            <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Najsilniejszy sektor
            </div>
            {strongest ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginTop: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: theme.textBright }}>{strongest.name}</span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: 13,
                    fontWeight: 700,
                    color: strongest.avgChangePct >= 0 ? theme.green : theme.red,
                  }}
                >
                  {fmtSignedPct(strongest.avgChangePct)}
                </span>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: theme.textMuted, marginTop: 6 }}>b.d.</div>
            )}
          </div>

          <div
            style={{
              background: theme.bgCardAlt,
              border: `1px solid ${theme.border}`,
              borderRadius: 10,
              padding: "12px 14px",
            }}
          >
            <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Najsłabszy sektor
            </div>
            {weakest ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginTop: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: theme.textBright }}>{weakest.name}</span>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: 13,
                    fontWeight: 700,
                    color: weakest.avgChangePct >= 0 ? theme.green : theme.red,
                  }}
                >
                  {fmtSignedPct(weakest.avgChangePct)}
                </span>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: theme.textMuted, marginTop: 6 }}>b.d.</div>
            )}
          </div>

          <div
            style={{
              background: theme.bgCardAlt,
              border: `1px solid ${theme.border}`,
              borderRadius: 10,
              padding: "12px 14px",
            }}
          >
            <div style={{ fontSize: 11, color: theme.textMuted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Łączny obrót spółek
            </div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
                fontSize: 15,
                fontWeight: 700,
                color: theme.textBright,
                marginTop: 6,
              }}
            >
              {fmtTurnoverPln(totalTurnoverPln)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
