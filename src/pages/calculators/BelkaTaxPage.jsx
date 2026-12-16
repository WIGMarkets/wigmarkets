import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

export default function BelkaTaxPage({ theme }) {
  const [revenue, setRevenue] = useState(45000);
  const [cost, setCost] = useState(30000);
  const [priorLoss, setPriorLoss] = useState(0);
  const [lossMode, setLossMode] = useState("100"); // "100" = jednorazowo do 5 mln zł (art. 9 ust. 3 pkt 2 PIT), "50" = do 50% straty
  const [foreignDivGross, setForeignDivGross] = useState(2000);
  const [whtPaidPct, setWhtPaidPct] = useState(15);
  const [treatyRatePct, setTreatyRatePct] = useState(15);

  const calc = useMemo(() => {
    const rev = Math.max(0, Number(revenue) || 0);
    const cst = Math.max(0, Number(cost) || 0);
    const loss = Math.max(0, Number(priorLoss) || 0);
    const divG = Math.max(0, Number(foreignDivGross) || 0);
    const wht = Math.max(0, Math.min(35, Number(whtPaidPct) || 0));
    const treaty = Math.max(0, Math.min(19, Number(treatyRatePct) || 0));

    const capitalGain = rev - cst;
    const lossCap = lossMode === "100" ? Math.min(loss, 5_000_000) : loss * 0.5;
    const maxDeductibleLoss = capitalGain > 0 ? Math.min(capitalGain, lossCap) : 0;
    const taxBaseGains = Math.max(0, capitalGain - maxDeductibleLoss);
    const taxGains = Math.round(taxBaseGains * 0.19);

    // Art. 30a ust. 9 ustawy o PIT + UPO: odliczenie nie może przekroczyć stawki wynikającej z umowy o unikaniu podwójnego opodatkowania (zwykle 15%), ani 19%.
    const plDivTax19 = divG * 0.19;
    const creditableWhtPct = Math.min(wht, treaty, 19);
    const foreignTaxCredited = divG * (creditableWhtPct / 100);
    const divExtraTax = Math.max(0, Math.round(plDivTax19 - foreignTaxCredited));
    const nonCreditableWht = Math.max(0, divG * ((wht - creditableWhtPct) / 100));

    return {
      capitalGain,
      maxDeductibleLoss,
      taxBaseGains,
      taxGains,
      creditableWhtPct,
      divExtraTax,
      nonCreditableWht,
      totalPit38: taxGains + divExtraTax,
    };
  }, [revenue, cost, priorLoss, lossMode, foreignDivGross, whtPaidPct, treatyRatePct]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14, boxSizing: "border-box",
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
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Strata z jednego z 5 lat ubiegłych do rozliczenia (zł)</div>
              <input type="number" min={0} value={priorLoss} onChange={(e) => setPriorLoss(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Tryb odliczenia straty (art. 9 ust. 3 ustawy o PIT)</div>
              <select value={lossMode} onChange={(e) => setLossMode(e.target.value)} style={inputStyle}>
                <option value="100">Jednorazowo do 100% straty (limit 5 mln zł)</option>
                <option value="50">Standardowo do 50% straty w roku</option>
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Dywidendy zagraniczne brutto (przeliczone na zł po kursie NBP D-1)</div>
              <input type="number" min={0} value={foreignDivGross} onChange={(e) => setForeignDivGross(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Podatek pobrany u źródła za granicą (WHT %, np. 15% z W-8BEN lub 30% bez)</div>
              <input type="number" min={0} max={35} value={whtPaidPct} onChange={(e) => setWhtPaidPct(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Maks. stawka z umowy o unikaniu podwójnego opodatkowania (UPO %, zwykle 15%)</div>
              <input type="number" min={0} max={19} value={treatyRatePct} onChange={(e) => setTreatyRatePct(e.target.value)} style={inputStyle} />
            </label>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Podsumowanie PIT-38</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              ["Dochód / strata ze sprzedaży papierów (C.26 / C.27)", `${fmt(calc.capitalGain, 2)} zł`],
              [
                lossMode === "100" ? "Odliczona strata z lat ubiegłych (do 100%, max 5 mln zł)" : "Odliczona strata z lat ubiegłych (max 50%)",
                `${fmt(calc.maxDeductibleLoss, 2)} zł`,
              ],
              ["Podstawa opodatkowania (akcje / ETF)", `${fmt(calc.taxBaseGains, 2)} zł`],
              ["Podatek 19% od zysków kapitałowych", `${fmt(calc.taxGains, 0)} zł`],
              [`Dopłata w Polsce od dywidend zagr. (odliczenie WHT: ${fmt(calc.creditableWhtPct, 1)}%)`, `${fmt(calc.divExtraTax, 0)} zł`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${theme.border}`, fontSize: 13.5, gap: 10 }}>
                <span style={{ color: theme.textSecondary }}>{k}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright, whiteSpace: "nowrap" }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 10, padding: 14, background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: theme.textBright }}>Szacowany podatek do zapłaty (PIT-38)</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 700, color: theme.accent }}>{fmt(calc.totalPit38, 0)} zł</span>
            </div>
            {calc.nonCreditableWht > 0 && (
              <div style={{ marginTop: 6, padding: "10px 12px", borderRadius: 4, background: "rgba(245,158,11,0.10)", border: "1px solid rgba(245,158,11,0.35)", fontSize: 12, color: theme.textSecondary, lineHeight: 1.5 }}>
                <strong style={{ color: theme.textBright }}>Uwaga (art. 30a ust. 9 ustawy o PIT i UPO):</strong> Pobranie podatku u źródła powyżej stawki z umowy UPO (np. 30% w USA bez formularza W-8BEN przy stawce traktatowej 15%) nie zwalnia z dopłaty różnicy do 19% w Polsce (4%). Nadpłacony za granicą podatek ({fmt(calc.nonCreditableWht, 2)} zł) nie podlega odliczeniu w PIT-38 — jego zwrotu można dochodzić wyłącznie przed zagranicznym organem podatkowym.
              </div>
            )}
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
