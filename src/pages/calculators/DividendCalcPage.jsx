import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function DividendCalcPage({ theme }) {
  const [capital, setCapital] = useState(50000);
  const [monthly, setMonthly] = useState(1500);
  const [divYield, setDivYield] = useState(5.5);
  const [growthPct, setGrowthPct] = useState(4.0);
  const [years, setYears] = useState(15);
  const [isIke, setIsIke] = useState(true);

  const sim = useMemo(() => {
    let port = Math.max(0, Number(capital) || 0);
    const add = Math.max(0, Number(monthly) || 0);
    const yld = Math.max(0, Number(divYield) || 0) / 100;
    const grw = Math.max(0, Number(growthPct) || 0) / 100;
    const yrs = Math.max(1, Math.min(40, Number(years) || 1));
    const taxMult = isIke ? 1 : 0.81;

    const rows = [];
    for (let y = 1; y <= yrs; y++) {
      port += add * 12;
      const divGross = port * yld;
      const divNet = divGross * taxMult;
      port = port * (1 + grw) + divNet;
      rows.push({ year: y, portfolio: port, annualNet: divNet, monthlyNet: divNet / 12 });
    }
    const last = rows[rows.length - 1];
    return { last, rows };
  }, [capital, monthly, divYield, growthPct, years, isIke]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="dywidendowy" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry portfela</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kapitał startowy (zł)</div>
              <input type="number" step={1000} value={capital} onChange={(e) => setCapital(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Dopłata miesięczna (zł)</div>
              <input type="number" step={100} value={monthly} onChange={(e) => setMonthly(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Średnia stopa dywidendy (%)</div>
              <input type="number" step={0.5} value={divYield} onChange={(e) => setDivYield(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Wzrost kursu / dywidendy (%/rok)</div>
              <input type="number" step={0.5} value={growthPct} onChange={(e) => setGrowthPct(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Horyzont (lata)</div>
              <input type="number" min={1} max={40} value={years} onChange={(e) => setYears(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={isIke} onChange={(e) => setIsIke(e.target.checked)} />
              <span>Portfel na IKE / IKZE (brak 19% podatku od dywidend z polskich spółek)</span>
            </label>
            {isIke && (
              <div style={{ fontSize: 11.5, color: theme.textMuted, lineHeight: 1.5 }}>
                Pamiętaj o rocznych limitach wpłat (IKE: 28 260 zł w 2026 r. / 30 099 zł w 2027 r.; IKZE: 11 304 zł / 12 039,60 zł etat). Wypłata z IKZE po 65. r.ż. podlega 10% zryczałtowanemu podatkowi od całej kwoty, a dywidendy ze spółek zagranicznych mogą podlegać podatkowi u źródła (WHT).
              </div>
            )}
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Dochód pasywny w {years}. roku</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Miesięczna dywidenda netto</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.green, marginTop: 4 }}>{fmt(sim.last.monthlyNet, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Roczna dywidenda netto</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(sim.last.annualNet, 0)} zł</div>
            </div>
          </div>
          <div style={{ maxHeight: 260, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted }}>
                  <th style={{ textAlign: "left", padding: "6px" }}>Rok</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Wartość portfela</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Dywidenda / rok</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Dywidenda / mies.</th>
                </tr>
              </thead>
              <tbody>
                {sim.rows.map((r) => (
                  <tr key={r.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td style={{ padding: "6px", fontFamily: "var(--font-mono)" }}>{r.year}</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(r.portfolio, 0)} zł</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(r.annualNet, 0)} zł</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.green }}>{fmt(r.monthlyNet, 0)} zł</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
