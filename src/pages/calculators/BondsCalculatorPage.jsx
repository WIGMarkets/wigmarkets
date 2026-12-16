import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { TREASURY_BONDS } from "../../data/bonds.js";
import { fmt } from "../../lib/formatters.js";

export default function BondsCalculatorPage({ theme }) {
  const [searchParams] = useSearchParams();
  const initialSeries = searchParams.get("series") || "edo";

  const [series, setSeries] = useState(
    ["edo", "coi", "tos", "ror", "dor"].includes(initialSeries) ? initialSeries : "edo"
  );
  const [capital, setCapital] = useState(20000);
  const [inflationPct, setInflationPct] = useState(3.5);
  const [nbpRatePct, setNbpRatePct] = useState(3.75);
  const [isIke, setIsIke] = useState(false);

  const bond = TREASURY_BONDS.find((b) => b.series === series) || TREASURY_BONDS[0];
  const years = Math.max(1, Math.round(bond.durationYears));

  const sim = useMemo(() => {
    const cap = Math.max(100, Number(capital) || 0);
    const inf = Number(inflationPct) || 0;
    const nbp = Number(nbpRatePct) || 0;
    const isCompound = series === "edo" || series === "tos";
    let balance = cap;
    let totalGrossInterest = 0;
    let totalNetInterest = 0;
    const schedule = [];

    for (let y = 1; y <= years; y++) {
      let rate = bond.firstYearRate;
      if (series === "ror") {
        // ROR: 1. miesiąc wg oprocentowania emisyjnego, miesiące 2–12 wg stopy referencyjnej NBP (+ 0,00%)
        rate = (bond.firstYearRate + 11 * Math.max(0, nbp + bond.marginPct)) / 12;
      } else if (series === "dor") {
        // DOR: 1. miesiąc wg oprocentowania emisyjnego, kolejne miesiące wg stopy referencyjnej NBP + marża
        rate = y === 1
          ? (bond.firstYearRate + 11 * Math.max(0, nbp + bond.marginPct)) / 12
          : Math.max(0, nbp + bond.marginPct);
      } else if (y > 1) {
        if (series === "edo" || series === "coi") rate = Math.max(0, inf + bond.marginPct);
        else rate = bond.firstYearRate;
      }

      const grossInterest = balance * (rate / 100);
      totalGrossInterest += grossInterest;

      if (isCompound) {
        balance += grossInterest;
        schedule.push({ year: y, rate, grossInterest, endBalance: balance, netPaid: 0 });
      } else {
        const tax = isIke ? 0 : grossInterest * 0.19;
        const net = grossInterest - tax;
        totalNetInterest += net;
        schedule.push({ year: y, rate, grossInterest, endBalance: cap, netPaid: net });
      }
    }

    if (isCompound) {
      const tax = isIke ? 0 : totalGrossInterest * 0.19;
      totalNetInterest = totalGrossInterest - tax;
    }

    return {
      capital: cap,
      totalGrossInterest,
      totalNetInterest,
      taxPaid: totalGrossInterest - totalNetInterest,
      finalNet: cap + totalNetInterest,
      schedule,
    };
  }, [capital, inflationPct, nbpRatePct, series, years, bond, isIke]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14, boxSizing: "border-box",
  };

  return (
    <CalculatorShell slug="obligacje-skarbowe" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry inwestycji (emisja grudzień 2026)</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Seria obligacji</div>
              <select value={series} onChange={(e) => setSeries(e.target.value)} style={inputStyle}>
                <option value="edo">EDO (10 lat, 1. rok 5,35%, potem CPI + 2,00%)</option>
                <option value="coi">COI (4 lata, 1. rok 4,75%, potem CPI + 1,50%)</option>
                <option value="tos">TOS (3 lata, stałe 4,40%)</option>
                <option value="dor">DOR (2 lata, 1. mies. 4,15%, potem NBP + 0,15%)</option>
                <option value="ror">ROR (1 rok, 1. mies. 4,00%, potem stopa NBP)</option>
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kwota inwestycji (zł)</div>
              <input type="number" min={100} step={100} value={capital} onChange={(e) => setCapital(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Zakładana średnia inflacja CPI (%/rok — dla EDO / COI)</div>
              <input type="number" step={0.1} value={inflationPct} onChange={(e) => setInflationPct(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Zakładana stopa referencyjna NBP (%/rok — dla ROR / DOR)</div>
              <input type="number" step={0.25} value={nbpRatePct} onChange={(e) => setNbpRatePct(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", marginTop: 4 }}>
              <input type="checkbox" checked={isIke} onChange={(e) => setIsIke(e.target.checked)} />
              <span>Kupuję na koncie IKE-Obligacje (0% podatku Belki po spełnieniu warunków)</span>
            </label>
            {isIke && Number(capital) > 28260 && (
              <div style={{ padding: "8px 10px", borderRadius: 4, background: "rgba(245,158,11,0.10)", border: "1px solid rgba(245,158,11,0.35)", fontSize: 11.5, color: theme.textSecondary, lineHeight: 1.5 }}>
                Uwaga: roczny limit wpłat na IKE wynosi <strong>28 260 zł w 2026 r.</strong> (30 099 zł w 2027 r.). Wyższa kwota wymaga rozłożenia wpłat na kilka lat lub nabycia nadwyżki poza IKE (z 19% podatkiem Belki).
              </div>
            )}
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Wynik po {years} latach</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <Box label="Kapitał końcowy netto" value={`${fmt(sim.finalNet, 2)} zł`} theme={theme} />
            <Box label="Zysk netto na rękę" value={`+${fmt(sim.totalNetInterest, 2)} zł`} color={theme.green} theme={theme} />
            <Box label="Odsetki brutto" value={`${fmt(sim.totalGrossInterest, 2)} zł`} theme={theme} />
            <Box label="Podatek Belki (19%)" value={`${fmt(sim.taxPaid, 2)} zł`} theme={theme} />
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted }}>
                  <th style={{ textAlign: "left", padding: "6px" }}>Rok</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Oprocentowanie</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Odsetki brutto</th>
                  <th style={{ textAlign: "right", padding: "6px" }}>Saldo na koniec</th>
                </tr>
              </thead>
              <tbody>
                {sim.schedule.map((row) => (
                  <tr key={row.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td style={{ padding: "6px", fontFamily: "var(--font-mono)" }}>{row.year}</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(row.rate, 2)}%</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{fmt(row.grossInterest, 2)} zł</td>
                    <td style={{ padding: "6px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textBright }}>{fmt(row.endBalance, 2)} zł</td>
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

function Box({ label, value, color, theme }) {
  return (
    <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
      <div style={{ fontSize: 11, color: theme.textMuted }}>{label}</div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 17, fontWeight: 700, color: color || theme.textBright, marginTop: 4 }}>{value}</div>
    </div>
  );
}
