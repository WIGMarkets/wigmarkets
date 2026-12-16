import { useState, useMemo } from "react";
import CalculatorShell from "../../components/calculators/CalculatorShell.jsx";
import { fmt } from "../../lib/formatters.js";

function simulateLoan(principal, annualPct, months, extraMonthly, type) {
  const r = annualPct / 100 / 12;
  let balance = principal;
  let totalInterest = 0;
  let actualMonths = 0;
  let firstInstallment = 0;

  const equalPayment = r > 0 ? (principal * r) / (1 - Math.pow(1 + r, -months)) : principal / months;
  const fixedPrincipalPart = principal / months;

  for (let m = 1; m <= months && balance > 0.01; m++) {
    const interest = balance * r;
    const basePrincipal = type === "equal" ? Math.max(0, equalPayment - interest) : fixedPrincipalPart;
    const payPrincipal = Math.min(balance, basePrincipal + extraMonthly);
    if (m === 1) firstInstallment = interest + basePrincipal;
    balance -= payPrincipal;
    totalInterest += interest;
    actualMonths = m;
  }

  return { firstInstallment, totalInterest, actualMonths };
}

export default function MortgageCalculatorPage({ theme }) {
  const [amount, setAmount] = useState(500000);
  const [years, setYears] = useState(25);
  const [ratePct, setRatePct] = useState(6.8);
  const [extraMonthly, setExtraMonthly] = useState(1000);
  const [type, setType] = useState("equal");

  const sim = useMemo(() => {
    const p = Math.max(10000, Number(amount) || 0);
    const m = Math.max(12, Math.min(420, (Number(years) || 1) * 12));
    const r = Math.max(0.1, Number(ratePct) || 0);
    const extra = Math.max(0, Number(extraMonthly) || 0);

    const base = simulateLoan(p, r, m, 0, type);
    const withExtra = simulateLoan(p, r, m, extra, type);
    return {
      base,
      withExtra,
      interestSaved: Math.max(0, base.totalInterest - withExtra.totalInterest),
      monthsSaved: Math.max(0, base.actualMonths - withExtra.actualMonths),
    };
  }, [amount, years, ratePct, extraMonthly, type]);

  const inputStyle = {
    width: "100%", padding: "8px 10px", borderRadius: 4,
    border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
    fontFamily: "var(--font-mono)", fontSize: 14,
  };

  return (
    <CalculatorShell slug="kredyt-hipoteczny" theme={theme}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Parametry kredytu</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Kwota kredytu (zł)</div>
              <input type="number" step={10000} value={amount} onChange={(e) => setAmount(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Okres spłaty (lata)</div>
              <input type="number" min={1} max={35} value={years} onChange={(e) => setYears(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Oprocentowanie roczne (%)</div>
              <input type="number" step={0.1} value={ratePct} onChange={(e) => setRatePct(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Rodzaj rat</div>
              <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
                <option value="equal">Raty równe (annuitetowe)</option>
                <option value="decreasing">Raty malejące</option>
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Dodatkowa nadpłata miesięczna (zł)</div>
              <input type="number" min={0} step={100} value={extraMonthly} onChange={(e) => setExtraMonthly(e.target.value)} style={inputStyle} />
            </label>
          </div>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Porównanie: bez nadpłat vs z nadpłatą</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Pierwsza rata</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(sim.base.firstInstallment, 2)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Oszczędność na odsetkach</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700, color: theme.green, marginTop: 4 }}>{fmt(sim.interestSaved, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Odsetki bez nadpłaty</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(sim.base.totalInterest, 0)} zł</div>
            </div>
            <div style={{ background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 12 }}>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Odsetki z nadpłatą</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 700, color: theme.textBright, marginTop: 4 }}>{fmt(sim.withExtra.totalInterest, 0)} zł</div>
            </div>
          </div>
          <div style={{ fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.6 }}>
            Przy nadpłacie <strong style={{ color: theme.textBright }}>{fmt(extraMonthly, 0)} zł/mies.</strong> skrócisz czas spłaty o{" "}
            <strong style={{ color: theme.green }}>{sim.monthsSaved} miesięcy</strong> ({fmt(sim.monthsSaved / 12, 1)} lat) i spłacisz kredyt w{" "}
            <strong style={{ color: theme.textBright }}>{sim.withExtra.actualMonths} mies.</strong>
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, fontSize: 11.5, color: theme.textSecondary, lineHeight: 1.55 }}>
            <strong style={{ color: theme.textBright }}>Informacja (ustawa o kredycie hipotecznym):</strong> Wyliczenia są wyłącznie symulacją matematyczną i nie stanowią oferty kredytowej (art. 66 KC), reprezentatywnego przykładu ani kalkulacji RRSO w rozumieniu ustawy z dnia 23 marca 2017 r. o kredycie hipotecznym. Kalkulator nie uwzględnia prowizji za udzielenie, kosztów ubezpieczeń i wyceny nieruchomości, zmienności stóp procentowych (WIBOR / WIRON / POLSTR) oraz ewentualnej rekompensaty za przedterminową spłatę (art. 40 ustawy — przy zmiennym oprocentowaniu możliwa w pierwszych 3 latach do 3% spłacanej kwoty; przy okresowo stałym w całym okresie obowiązywania stałej stopy).
          </div>
        </div>
      </div>
    </CalculatorShell>
  );
}
