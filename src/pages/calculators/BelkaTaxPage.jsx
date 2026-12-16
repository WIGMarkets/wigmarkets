import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function BelkaTaxPage({ theme }) {
  const [revenue, setRevenue] = useState(45000);
  const [cost, setCost] = useState(30000);
  const [priorLoss, setPriorLoss] = useState(0);
  const [foreignDivGross, setForeignDivGross] = useState(2000);
  const [whtPaidPct, setWhtPaidPct] = useState(15);

  const calc = useMemo(() => {
    const rev = Math.max(0, Number(revenue) || 0);
    const cst = Math.max(0, Number(cost) || 0);
    const loss = Math.max(0, Number(priorLoss) || 0);
    const divG = Math.max(0, Number(foreignDivGross) || 0);
    const wht = Math.max(0, Math.min(35, Number(whtPaidPct) || 0));

    const capitalGain = rev - cst;
    const maxDeductibleLoss = capitalGain > 0 ? Math.min(capitalGain, loss * 0.5) : 0;
    const taxBaseGains = Math.max(0, capitalGain - maxDeductibleLoss);
    const taxGains = Math.round(taxBaseGains * 0.19);

    const plDivTax19 = divG * 0.19;
    const foreignTaxCredited = divG * (Math.min(wht, 19) / 100);
    const divExtraTax = Math.max(0, Math.round(plDivTax19 - foreignTaxCredited));

    return {
      capitalGain,
      maxDeductibleLoss,
      taxBaseGains,
      taxGains,
      divExtraTax,
      totalPit38: taxGains + divExtraTax,
    };
  }, [revenue, cost, priorLoss, foreignDivGross, whtPaidPct]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="podatek-belki-pit-38" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Dane do rozliczenia PIT-38</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Przychód ze sprzedaży akcji / ETF (zł)</div>
              <input type="number" min={0} value={revenue} onChange={(e) => setRevenue(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Koszty uzyskania przychodu (zakup + prowizje, zł)</div>
              <input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Strata z lat ubiegłych do rozliczenia (zł)</div>
              <input type="number" min={0} value={priorLoss} onChange={(e) => setPriorLoss(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Dywidendy zagraniczne brutto (przeliczone na zł)</div>
              <input type="number" min={0} value={foreignDivGross} onChange={(e) => setForeignDivGross(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Podatek pobrany u źródła za granicą (WHT %)</div>
              <input type="number" min={0} max={35} value={whtPaidPct} onChange={(e) => setWhtPaidPct(e.target.value)} style={inputStyle} />
            </label>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Podsumowanie PIT-38</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              ["Dochód / strata ze sprzedaży papierów", `${fmt(calc.capitalGain, 2)} zł`],
              ["Odliczona strata z lat ubiegłych (max 50%)", `${fmt(calc.maxDeductibleLoss, 2)} zł`],
              ["Podstawa opodatkowania (akcje / ETF)", `${fmt(calc.taxBaseGains, 2)} zł`],
              ["Podatek 19% od zysków kapitałowych", `${fmt(calc.taxGains, 0)} zł`],
              ["Dopłata w Polsce od dywidend zagranicznych", `${fmt(calc.divExtraTax, 0)} zł`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${theme.border}`, fontSize: 13.5 }}>
                <span style={{ color: theme.textSecondary }}>{k}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 10, padding: 14, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: theme.textBright }}>Łączny podatek do zapłaty (PIT-38)</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: theme.accent }}>{fmt(calc.totalPit38, 0)} zł</span>
            </div>
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
