import { useIsMobile } from "../../../hooks/useIsMobile.js";
import Icon from "../Icon.jsx";

const DIVIDEND_DATA = [
  { ticker: "PKN", name: "ORLEN S.A.", sector: "Energetyka", divYield: 5.8, div: 4.15, payoutRatio: "ok. 40%", frequency: "Roczna" },
  { ticker: "PZU", name: "PZU S.A.", sector: "Ubezpieczenia", divYield: 6.5, div: 3.00, payoutRatio: "50–80%", frequency: "Roczna" },
  { ticker: "PEO", name: "Bank Pekao S.A.", sector: "Banki", divYield: 7.1, div: 12.50, payoutRatio: "50–75%", frequency: "Roczna" },
  { ticker: "PKO", name: "PKO Bank Polski S.A.", sector: "Banki", divYield: 6.2, div: 3.64, payoutRatio: "50–75%", frequency: "Roczna" },
  { ticker: "KTY", name: "Grupa Kęty S.A.", sector: "Przemysł", divYield: 7.0, div: 56.60, payoutRatio: "60–100%", frequency: "Roczna" },
  { ticker: "DOM", name: "Dom Development S.A.", sector: "Nieruchomości", divYield: 7.5, div: 13.00, payoutRatio: "75–90%", frequency: "Roczna" },
  { ticker: "ACP", name: "Asseco Poland S.A.", sector: "Technologia", divYield: 4.0, div: 3.66, payoutRatio: "ok. 50%", frequency: "Roczna" },
];

function ScrollHint({ theme }) {
  return (
    <div style={{ fontSize: 11, color: theme.textSecondary, textAlign: "right", padding: "6px 12px", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
      <span>Przewiń tabelę</span>
      <Icon name="arrow-right" size={14} />
    </div>
  );
}

export default function DividendRanking({ theme }) {
  const isMobile = useIsMobile();

  return (
    <div style={{
      background: theme.bgCardAlt,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      overflow: "hidden",
      margin: "24px 0",
    }}>
      <div style={{ padding: isMobile ? "12px 16px" : "16px 20px", borderBottom: `1px solid ${theme.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: theme.textBright, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="trophy" size={16} color="#f0883e" /> Przykładowe spółki dywidendowe GPW (zestawienie edukacyjne)
          </div>
          <div style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
            Dane orientacyjne / historyczne (stan na 16.12.2026) · Przed decyzją zweryfikuj aktualne uchwały WZA w systemie{" "}
            <a href="https://espi.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>ESPI KNF</a>{" "}
            oraz na <a href="https://www.gpw.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GPW.pl</a>.
          </div>
        </div>
        <span style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20 }}>
          Charakter poglądowy
        </span>
      </div>
      {isMobile && <ScrollHint theme={theme} />}
      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: isMobile ? 540 : "auto" }}>
          <thead>
            <tr style={{ background: theme.bgCard }}>
              {["#", "Spółka", "Sektor", "Orient. stopa", "Przykł. wypłata", "Polityka wypłaty", "Częstotliwość"].map(h => (
                <th key={h} style={{ padding: "10px 14px", textAlign: "left", color: theme.textMuted, fontWeight: 600, fontSize: 11, whiteSpace: "nowrap", borderBottom: `1px solid ${theme.border}` }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...DIVIDEND_DATA].sort((a, b) => b.divYield - a.divYield).map((row, i) => (
              <tr key={row.ticker} style={{ borderBottom: `1px solid ${theme.border}`, background: i % 2 === 1 ? theme.bgCard : "transparent" }}>
                <td style={{ padding: "10px 14px", color: theme.textMuted, fontSize: 11 }}>{i + 1}</td>
                <td style={{ padding: "10px 14px" }}>
                  <div style={{ fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)" }}>{row.ticker}</div>
                  <div style={{ fontSize: 11, color: theme.textMuted }}>{row.name}</div>
                </td>
                <td style={{ padding: "10px 14px", color: theme.textSecondary, whiteSpace: "nowrap" }}>{row.sector}</td>
                <td style={{ padding: "10px 14px" }}>
                  <span style={{ background: "rgba(34,197,94,0.12)", color: theme.green, fontWeight: 700, padding: "2px 8px", borderRadius: 5, fontFamily: "var(--font-mono)" }}>
                    ~{row.divYield.toFixed(1)}%
                  </span>
                </td>
                <td style={{ padding: "10px 14px", color: theme.textSecondary, fontWeight: 600, fontFamily: "var(--font-mono)" }}>{row.div.toFixed(2)} zł</td>
                <td style={{ padding: "10px 14px", color: theme.textSecondary }}>{row.payoutRatio}</td>
                <td style={{ padding: "10px 14px", color: theme.textSecondary }}>{row.frequency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
