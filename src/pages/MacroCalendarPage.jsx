import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { MACRO_CALENDAR, MACRO_HISTORY_PL } from "../data/calendars.js";

export default function MacroCalendarPage({ theme }) {
  const [region, setRegion] = useState("Wszystkie");

  useSEO({
    path: "/kalendarz-makro",
    title: "Kalendarz makroekonomiczny — decyzje RPP, Fed, EBC, inflacja CPI | WIGmarkets.pl",
    description: "Najważniejsze publikacje makroekonomiczne dla inwestorów w Polsce: posiedzenia RPP (stopy NBP), odczyty inflacji CPI GUS, decyzje Fed (FOMC) i EBC.",
  });

  const filtered = useMemo(
    () => MACRO_CALENDAR.filter((e) => region === "Wszystkie" || e.region === region),
    [region]
  );

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Kalendarz makroekonomiczny
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Kalendarz makroekonomiczny (Polska, USA, Strefa Euro)
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 20px", lineHeight: 1.6 }}>
        Orientacyjny kalendarz posiedzeń banków centralnych (RPP, Fed, EBC) oraz publikacji inflacji CPI i PKB. Oficjalne harmonogramy i komunikaty weryfikuj bezpośrednio na stronach{" "}
        <a href="https://nbp.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>NBP</a> oraz{" "}
        <a href="https://stat.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GUS</a>.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {["Wszystkie", "Polska", "USA", "Strefa Euro"].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegion(r)}
            style={{
              padding: "7px 14px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${region === r ? theme.accent : theme.border}`,
              background: region === r ? theme.accentBg : theme.bgCard,
              color: region === r ? theme.textBright : theme.textSecondary,
            }}
          >
            {r}
          </button>
        ))}
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto", marginBottom: 24 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Data</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Region</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Wydarzenie</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Konsensus</th>
              <th style={{ textAlign: "right", padding: "12px 14px" }}>Poprzednio</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ev) => (
              <tr key={`${ev.date}-${ev.event}`} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "12px 14px", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{ev.date}</td>
                <td style={{ padding: "12px 10px", color: theme.accent, fontWeight: 600 }}>{ev.region}</td>
                <td style={{ padding: "12px 10px", fontWeight: 600, color: theme.textBright }}>{ev.event}</td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{ev.consensus}</td>
                <td style={{ padding: "12px 14px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>{ev.previous}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Polska makroekonomia: inflacja CPI, stopa NBP i PKB (2021–2026)
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Rok</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Średnia inflacja CPI (GUS)</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Stopa referencyjna NBP (koniec roku)</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Wzrost PKB</th>
              </tr>
            </thead>
            <tbody>
              {MACRO_HISTORY_PL.map((h) => (
                <tr key={h.year} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={{ padding: "8px 10px", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{h.year}</td>
                  <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{h.cpi}</td>
                  <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{h.nbpEnd}</td>
                  <td style={{ padding: "8px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.green }}>{h.gdp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12, fontSize: 11.5, color: theme.textMuted, lineHeight: 1.55 }}>
          Stan danych: grudzień 2026 (16.12.2026). Rok 2026 zawiera wartości szacunkowe do czasu oficjalnych komunikatów rocznych. Oficjalne źródła:{" "}
          <a href="https://stat.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GUS</a>,{" "}
          <a href="https://nbp.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>NBP</a>,{" "}
          <a href="https://www.federalreserve.gov/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>Federal Reserve</a> oraz{" "}
          <a href="https://www.ecb.europa.eu/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>EBC</a>.
        </div>
      </section>
    </div>
  );
}
