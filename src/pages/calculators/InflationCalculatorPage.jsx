import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

// Roczne wskaźniki cen towarów i usług konsumpcyjnych (CPI, średniorocznie) wg komunikatów Prezesa GUS.
// Rok 2026: wartość szacunkowa (oficjalny komunikat roczny GUS za 2026 r. publikowany jest w styczniu 2027 r.).
const GUS_CPI_ANNUAL = {
  2015: -0.9,
  2016: -0.6,
  2017: 2.0,
  2018: 1.6,
  2019: 2.3,
  2020: 3.4,
  2021: 5.1,
  2022: 14.4,
  2023: 11.4,
  2024: 3.6,
  2025: 3.6,
  2026: 3.2,
};
const ESTIMATED_YEARS = new Set([2026]);

const YEARS = Object.keys(GUS_CPI_ANNUAL).map(Number);

export default function InflationCalculatorPage({ theme }) {
  const [amount, setAmount] = useState(10000);
  const [fromYear, setFromYear] = useState(2020);
  const [toYear, setToYear] = useState(2026);

  const calc = useMemo(() => {
    const amt = Math.max(0, Number(amount) || 0);
    const start = Math.min(fromYear, toYear);
    const end = Math.max(fromYear, toYear);
    let factor = 1;
    const yearly = [];

    for (let y = start + 1; y <= end; y++) {
      const cpi = GUS_CPI_ANNUAL[y] ?? 3.5;
      factor *= 1 + cpi / 100;
      yearly.push({ year: y, cpi });
    }

    const cumulativePct = (factor - 1) * 100;
    const realValueToday = amt / factor;
    const equivalentNeeded = amt * factor;

    return { cumulativePct, realValueToday, equivalentNeeded, yearly };
  }, [amount, fromYear, toYear]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="inflacja" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kwota (zł)</div>
              <input type="number" min={0} step={500} value={amount} onChange={(e) => setAmount(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Rok bazowy</div>
              <select value={fromYear} onChange={(e) => setFromYear(Number(e.target.value))} style={inputStyle}>
                {YEARS.map((y) => <option key={y} value={y}>{y}{ESTIMATED_YEARS.has(y) ? " (szacunek)" : ""}</option>)}
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Rok końcowy</div>
              <select value={toYear} onChange={(e) => setToYear(Number(e.target.value))} style={inputStyle}>
                {YEARS.map((y) => <option key={y} value={y}>{y}{ESTIMATED_YEARS.has(y) ? " (szacunek)" : ""}</option>)}
              </select>
            </label>
            <div style={{ fontSize: 11.5, color: theme.textMuted, lineHeight: 1.5 }}>
              Lata 2015–2025: oficjalne średnioroczne wskaźniki CPI publikowane przez Prezesa GUS (m.in. 2025: 3,6%). Rok 2026 jest wartością szacunkową (oficjalny komunikat roczny GUS za 2026 r. ukaże się w styczniu 2027 r.).
            </div>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Siła nabywcza pieniądza</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
              <div style={{ fontSize: 11.5, color: theme.textMuted }}>Skumulowana inflacja w okresie</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: theme.red, marginTop: 4 }}>
                +{fmt(calc.cumulativePct, 1)}%
              </div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
              <div style={{ fontSize: 11.5, color: theme.textMuted }}>Dzisiejsza realna siła nabywcza {fmt(amount, 0)} zł z {fromYear} r.</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 20, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>
                {fmt(calc.realValueToday, 2)} zł
              </div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
              <div style={{ fontSize: 11.5, color: theme.textMuted }}>Ile potrzeba w {toYear} r., aby kupić tyle samo co za {fmt(amount, 0)} zł w {fromYear} r.</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 20, fontWeight: 700, color: theme.accent, marginTop: 4 }}>
                {fmt(calc.equivalentNeeded, 2)} zł
              </div>
            </div>
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
