import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function DepositVsBondsPage({ theme }) {
  const [capital, setCapital] = useState(30000);
  const [years, setYears] = useState(3);
  const [depositRate, setDepositRate] = useState(4.0);
  const [tosRate, setTosRate] = useState(4.40);
  const [inflationRate, setInflationRate] = useState(3.5);

  const res = useMemo(() => {
    const cap = Math.max(100, Number(capital) || 0);
    const yrs = Math.max(1, Math.min(10, Number(years) || 1));
    const depR = (Number(depositRate) || 0) / 100;
    const tosR = (Number(tosRate) || 0) / 100;
    const infR = (Number(inflationRate) || 0) / 100;
    const numBonds = cap / 100;

    // Lokata: podatek Belki pobierany co roku przy odnowieniu
    let depBal = cap;
    for (let y = 1; y <= yrs; y++) {
      depBal += depBal * depR * 0.81;
    }

    // TOS (3-letnie): kapitalizacja roczna, podatek na koniec 3-letniego cyklu; wcześniejszy wykup = opłata 1,00 zł/szt. (ograniczona do narosłych odsetek)
    let tosBal = cap;
    let remaining = yrs;
    let tosEarlyFee = 0;
    while (remaining >= 3) {
      const cycleGross = tosBal * Math.pow(1 + tosR, 3);
      tosBal = tosBal + (cycleGross - tosBal) * 0.81;
      remaining -= 3;
    }
    if (remaining > 0) {
      const partialGross = tosBal * Math.pow(1 + tosR, remaining);
      const rawInterest = Math.max(0, partialGross - tosBal);
      tosEarlyFee = Math.min(rawInterest, (tosBal / 100) * 1.0);
      const netGain = Math.max(0, rawInterest - tosEarlyFee) * 0.81;
      tosBal = tosBal + netGain;
    }

    // EDO (10-letnie, emisja XII 2026: 1. rok 5,35%, kolejne CPI + 2,00%); wcześniejszy wykup (< 10 lat) = opłata 3,00 zł/szt.
    let edoBal = cap * 1.0535;
    for (let y = 2; y <= yrs; y++) {
      edoBal *= 1 + Math.max(0, infR + 0.02);
    }
    const edoRawInterest = Math.max(0, edoBal - cap);
    const edoEarlyFee = yrs < 10 ? Math.min(edoRawInterest, numBonds * 3.0) : 0;
    const edoNet = cap + Math.max(0, edoRawInterest - edoEarlyFee) * 0.81;

    return [
      {
        name: "Lokata bankowa (odnawiana co rok)",
        note: "19% podatku Belki pobierane corocznie przy odnowieniu",
        net: depBal,
        profit: depBal - cap,
      },
      {
        name: `Obligacje TOS (3-letnie, stałe ${fmt(tosRate, 2)}%)`,
        note: tosEarlyFee > 0
          ? `Uwzględniono opłatę za przedterminowy wykup 1,00 zł/szt. (−${fmt(tosEarlyFee, 2)} zł przed podatkiem)`
          : "Wykup w terminie zapadalności (bez opłaty za przedterminowy wykup)",
        net: tosBal,
        profit: tosBal - cap,
      },
      {
        name: "Obligacje EDO (10-letnie, 1. rok 5,35%, potem CPI + 2,00%)",
        note: edoEarlyFee > 0
          ? `Uwzględniono opłatę za przedterminowy wykup 3,00 zł/szt. (−${fmt(edoEarlyFee, 2)} zł przed podatkiem)`
          : "Wykup w pełnym 10-letnim terminie (bez opłaty za przedterminowy wykup)",
        net: edoNet,
        profit: edoNet - cap,
      },
    ];
  }, [capital, years, depositRate, tosRate, inflationRate]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14, boxSizing: "border-box",
  };

  return (
    <CalculatorShell slug="lokata-vs-obligacje" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry porównania (emisja XII 2026)</h2>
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
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Wynik netto po {years} latach (po 19% Belki i ew. opłacie za wykup)</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {res.map((item) => (
              <div key={item.name} style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 14 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: theme.textBright, marginBottom: 4 }}>{item.name}</div>
                <div style={{ fontSize: 11.5, color: theme.textMuted, marginBottom: 8 }}>{item.note}</div>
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
