import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function DepositVsBondsPage({ theme }) {
  const [capital, setCapital] = useState(30000);
  const [years, setYears] = useState(3);
  const [depositRate, setDepositRate] = useState(5.0);
  const [tosRate, setTosRate] = useState(5.65);
  const [inflationRate, setInflationRate] = useState(3.5);

  const res = useMemo(() => {
    const cap = Math.max(100, Number(capital) || 0);
    const yrs = Math.max(1, Math.min(10, Number(years) || 1));
    const depR = (Number(depositRate) || 0) / 100;
    const tosR = (Number(tosRate) || 0) / 100;
    const infR = (Number(inflationRate) || 0) / 100;

    // Lokata: podatek Belki pobierany co roku przy odnowieniu
    let depBal = cap;
    for (let y = 1; y <= yrs; y++) {
      depBal += depBal * depR * 0.81;
    }

    // TOS: kapitalizacja roczna, podatek na koniec
    const tosGross = cap * Math.pow(1 + tosR, yrs);
    const tosNet = cap + (tosGross - cap) * 0.81;

    // EDO/COI przybliżenie (1. rok 6.25%, kolejne inflacja + 2.0%)
    let edoBal = cap * 1.0625;
    for (let y = 2; y <= yrs; y++) {
      edoBal *= 1 + Math.max(0, infR + 0.02);
    }
    const edoNet = cap + (edoBal - cap) * 0.81;

    return [
      { name: "Lokata bankowa (odnawiana co rok)", gross: cap * Math.pow(1 + depR, yrs), net: depBal, profit: depBal - cap },
      { name: "Obligacje TOS (stałe oprocentowanie)", gross: tosGross, net: tosNet, profit: tosNet - cap },
      { name: "Obligacje EDO (1. rok 6,25%, potem CPI+2%)", gross: edoBal, net: edoNet, profit: edoNet - cap },
    ];
  }, [capital, years, depositRate, tosRate, inflationRate]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="lokata-vs-obligacje" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry porównania</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kwota (zł)</div>
              <input type="number" step={1000} value={capital} onChange={(e) => setCapital(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Horyzont (lata)</div>
              <input type="number" min={1} max={10} value={years} onChange={(e) => setYears(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Oprocentowanie lokaty (%/rok)</div>
              <input type="number" step={0.1} value={depositRate} onChange={(e) => setDepositRate(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Oprocentowanie obligacji TOS (%/rok)</div>
              <input type="number" step={0.05} value={tosRate} onChange={(e) => setTosRate(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Średnia inflacja CPI (%/rok)</div>
              <input type="number" step={0.1} value={inflationRate} onChange={(e) => setInflationRate(e.target.value)} style={inputStyle} />
            </label>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Wynik netto po {years} latach (po 19% Belki)</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {res.map((item) => (
              <div key={item.name} style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: theme.textBright, marginBottom: 6 }}>{item.name}</div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: theme.textSecondary }}>Kwota końcowa netto:</span>
                  <strong style={{ fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(item.net, 2)} zł</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
                  <span style={{ color: theme.textSecondary }}>Czysty zysk netto:</span>
                  <strong style={{ fontFamily: "var(--font-mono)", color: theme.green }}>+{fmt(item.profit, 2)} zł</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
