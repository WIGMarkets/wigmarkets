import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function CompoundInterestPage({ theme }) {
  const [initial, setInitial] = useState(10000);
  const [monthly, setMonthly] = useState(1000);
  const [years, setYears] = useState(15);
  const [annualRate, setAnnualRate] = useState(8.0);
  const [applyBelka, setApplyBelka] = useState(true);

  const res = useMemo(() => {
    const start = Math.max(0, Number(initial) || 0);
    const add = Math.max(0, Number(monthly) || 0);
    const yrs = Math.max(1, Math.min(50, Number(years) || 1));
    const r = Math.max(0, Number(annualRate) || 0) / 100 / 12;

    let balance = start;
    let contributed = start;
    const rows = [];

    for (let y = 1; y <= yrs; y++) {
      for (let m = 0; m < 12; m++) {
        balance = (balance + add) * (1 + r);
        contributed += add;
      }
      const profit = balance - contributed;
      const net = applyBelka ? contributed + profit * 0.81 : balance;
      rows.push({ year: y, contributed, gross: balance, profit, net });
    }

    const last = rows[rows.length - 1];
    return {
      contributed: last.contributed,
      gross: last.gross,
      profitGross: last.profit,
      net: last.net,
      tax: last.gross - last.net,
      rows,
    };
  }, [initial, monthly, years, annualRate, applyBelka]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="procent-skladany" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry symulacji</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kapitał początkowy (zł)</div>
              <input type="number" min={0} step={500} value={initial} onChange={(e) => setInitial(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Miesięczna dopłata (zł)</div>
              <input type="number" min={0} step={100} value={monthly} onChange={(e) => setMonthly(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Okres inwestowania (lata)</div>
              <input type="number" min={1} max={50} value={years} onChange={(e) => setYears(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Średnia roczna stopa zwrotu (%)</div>
              <input type="number" step={0.5} value={annualRate} onChange={(e) => setAnnualRate(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={applyBelka} onChange={(e) => setApplyBelka(e.target.checked)} />
              <span>Uwzględnij 19% podatek Belki przy wypłacie końcowej</span>
            </label>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Wynik po {years} latach</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Kapitał końcowy netto</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(res.net, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Zysk brutto z odsetek</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.green, marginTop: 4 }}>+{fmt(res.profitGross, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Suma wpłat własnych</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(res.contributed, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Podatek Belki</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textSecondary, marginTop: 4 }}>{fmt(res.tax, 0)} zł</div>
            </div>
          </div>

          <div style={{ maxHeight: 260, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted }}>
                  <th style={{ textAlign: "left", padding: "6px" }}>Rok</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Wpłaty</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Brutto</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Netto</th>
                </tr>
              </thead>
              <tbody>
                {res.rows.map((r) => (
                  <tr key={r.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td style={{ padding: "6px", fontFamily: "var(--font-mono)" }}>{r.year}</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(r.contributed, 0)} zł</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(r.gross, 0)} zł</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(r.net, 0)} zł</td>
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
