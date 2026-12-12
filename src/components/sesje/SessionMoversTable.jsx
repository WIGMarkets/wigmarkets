import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fmt } from "../../lib/formatters.js";

function fmtTurnoverPln(pln) {
  if (pln == null || Number.isNaN(Number(pln)) || Number(pln) <= 0) return "b.d.";
  const n = Number(pln);
  if (n >= 1e9) return `${fmt(n / 1e9, 2)} mld zł`;
  if (n >= 1e6) return `${fmt(n / 1e6, 1)} mln zł`;
  if (n >= 1e3) return `${fmt(n / 1e3, 0)} tys. zł`;
  return `${fmt(n, 0)} zł`;
}

function fmtShares(vol) {
  if (vol == null || Number.isNaN(Number(vol)) || Number(vol) <= 0) return "b.d.";
  const n = Number(vol);
  if (n >= 1e6) return `${fmt(n / 1e6, 2)} mln`;
  if (n >= 1e3) return `${fmt(n / 1e3, 1)} tys.`;
  return fmt(n, 0);
}

function fmtChange(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  const sign = n > 0 ? "+" : "";
  return `${sign}${fmt(n, 2)}%`;
}

export default function SessionMoversTable({ title, rows, mode, theme }) {
  const navigate = useNavigate();
  const [hoveredTicker, setHoveredTicker] = useState(null);

  const isTurnover = mode === "turnover";
  const accentColor =
    mode === "gainers" ? theme.green : mode === "losers" ? theme.red : theme.accent;

  const thStyle = {
    padding: "10px 12px",
    fontSize: 11,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: theme.textSecondary,
    borderBottom: `1px solid ${theme.border}`,
    textAlign: "left",
    whiteSpace: "nowrap",
  };

  return (
    <section
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "16px 20px",
          borderBottom: `1px solid ${theme.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 700,
            color: theme.textBright,
            fontFamily: "var(--font-ui)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: accentColor,
              display: "inline-block",
            }}
          />
          {title}
        </h2>
        <span style={{ fontSize: 11, color: theme.textMuted, fontFamily: "var(--font-ui)" }}>
          Top {rows?.length || 0}
        </span>
      </div>

      {!rows || rows.length === 0 ? (
        <div style={{ padding: 24, fontSize: 13, color: theme.textMuted, textAlign: "center" }}>
          b.d.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: isTurnover ? 560 : 380 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: 40, textAlign: "center" }}>#</th>
                <th style={thStyle}>Spółka</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Kurs</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Zmiana</th>
                {isTurnover && <th style={{ ...thStyle, textAlign: "right" }}>Obrót</th>}
                {isTurnover && <th style={{ ...thStyle, textAlign: "right" }}>Wolumen</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isHovered = hoveredTicker === row.ticker;
                const chg = row.changePct;
                const chgColor =
                  chg > 0 ? theme.green : chg < 0 ? theme.red : theme.textSecondary;
                const chgBg =
                  chg > 0 ? theme.greenBg : chg < 0 ? theme.redBg : "rgba(148,163,184,0.1)";

                return (
                  <tr
                    key={row.ticker}
                    onMouseEnter={() => setHoveredTicker(row.ticker)}
                    onMouseLeave={() => setHoveredTicker(null)}
                    style={{
                      background: isHovered ? theme.bgHover : "transparent",
                      transition: "background 0.15s",
                    }}
                  >
                    <td
                      style={{
                        padding: "12px",
                        height: 48,
                        textAlign: "center",
                        fontSize: 12,
                        color: theme.textMuted,
                        fontFamily: "var(--font-mono)",
                        fontVariantNumeric: "tabular-nums",
                        borderBottom: `1px solid ${theme.border}`,
                      }}
                    >
                      {idx + 1}
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        height: 48,
                        borderBottom: `1px solid ${theme.border}`,
                      }}
                    >
                      <a
                        href={`/spolka/${row.ticker}`}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            navigate(`/spolka/${row.ticker}`);
                          }
                        }}
                        style={{
                          textDecoration: "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontWeight: 700,
                              fontSize: 13,
                              color: theme.accent,
                            }}
                          >
                            {row.ticker}
                          </span>
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: theme.textBright,
                              fontFamily: "var(--font-ui)",
                            }}
                          >
                            {row.name}
                          </span>
                        </div>
                        {row.sector && (
                          <span style={{ fontSize: 11, color: theme.textMuted }}>
                            {row.sector}
                          </span>
                        )}
                      </a>
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        height: 48,
                        textAlign: "right",
                        fontFamily: "var(--font-mono)",
                        fontVariantNumeric: "tabular-nums",
                        fontSize: 13,
                        fontWeight: 600,
                        color: theme.textBright,
                        borderBottom: `1px solid ${theme.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.close != null ? `${fmt(row.close, 2)} zł` : "b.d."}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        height: 48,
                        textAlign: "right",
                        borderBottom: `1px solid ${theme.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: chgBg,
                          color: chgColor,
                          fontFamily: "var(--font-mono)",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {fmtChange(chg)}
                      </span>
                    </td>
                    {isTurnover && (
                      <td
                        style={{
                          padding: "12px",
                          height: 48,
                          textAlign: "right",
                          fontFamily: "var(--font-mono)",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: 13,
                          fontWeight: 600,
                          color: theme.textBright,
                          borderBottom: `1px solid ${theme.border}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fmtTurnoverPln(row.turnoverPln)}
                      </td>
                    )}
                    {isTurnover && (
                      <td
                        style={{
                          padding: "12px",
                          height: 48,
                          textAlign: "right",
                          fontFamily: "var(--font-mono)",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: 12,
                          color: theme.textSecondary,
                          borderBottom: `1px solid ${theme.border}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fmtShares(row.volume)} szt.
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
