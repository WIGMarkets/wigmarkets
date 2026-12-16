import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { IPO_CALENDAR } from "../data/calendars.js";

export default function IpoCalendarPage({ theme }) {
  useSEO({
    path: "/ipo",
    title: "Kalendarz IPO GPW — debiuty giełdowe w Warszawie | WIGmarkets.pl",
    description: "Przegląd największych debiutów giełdowych (IPO) na GPW w Warszawie, wartość ofert oraz poradnik jak zapisać się na akcje w ofercie publicznej.",
  });

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Kalendarz IPO
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Kalendarz IPO i debiuty na GPW
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6 }}>
        Zestawienie najważniejszych pierwotnych ofert publicznych (IPO) na Giełdzie Papierów Wartościowych w Warszawie oraz praktyczny przewodnik dla inwestorów indywidualnych.
      </p>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, overflowX: "auto", marginBottom: 22 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Spółka</th>
              <th style={{ textAlign: "left", padding: "12px 10px" }}>Rok</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Cena w IPO</th>
              <th style={{ textAlign: "right", padding: "12px 10px" }}>Wartość oferty</th>
              <th style={{ textAlign: "left", padding: "12px 14px" }}>Komentarz</th>
            </tr>
          </thead>
          <tbody>
            {IPO_CALENDAR.map((ipo) => (
              <tr key={ipo.ticker} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td style={{ padding: "12px 14px" }}>
                  <Link to={`/spolka/${ipo.ticker}`} style={{ fontWeight: 700, color: theme.textBright, textDecoration: "none" }}>
                    {ipo.company} <span style={{ fontFamily: "var(--font-mono)", color: theme.accent }}>({ipo.ticker})</span>
                  </Link>
                </td>
                <td style={{ padding: "12px 10px", fontFamily: "var(--font-mono)" }}>{ipo.year}</td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600 }}>{ipo.ipoPrice}</td>
                <td style={{ padding: "12px 10px", textAlign: "right", fontFamily: "var(--font-mono)" }}>{ipo.offerValue}</td>
                <td style={{ padding: "12px 14px", fontSize: 12.5, color: theme.textSecondary }}>{ipo.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>Jak wziąć udział w IPO na GPW?</h2>
        <p style={{ fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.6, margin: "0 0 12px" }}>
          Zapisy na akcje w ofertach publicznych przyjmują domy maklerskie należące do konsorcjum oferującego. Przed złożeniem zapisu należy zapoznać się z prospektem emisyjnym zatwierdzonym przez KNF oraz harmonogramem redukcji zapisów.
        </p>
        <Link to="/edukacja/ipo-debiuty-gieldowe" style={{ fontSize: 13, fontWeight: 600, color: theme.accent, textDecoration: "none" }}>
          Przeczytaj pełny poradnik o debiutach IPO na GPW →
        </Link>
      </div>

      <aside role="note" style={{ marginTop: 18, padding: "12px 16px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4, fontSize: 12, color: theme.textSecondary, lineHeight: 1.6 }}>
        <strong style={{ color: theme.textBright }}>Stan zestawienia (16.12.2026) i oficjalne źródła:</strong> Zestawienie ma charakter wyłącznie historyczno-edukacyjny. Oficjalne komunikaty o debiutach, prospekty emisyjne i listy zatwierdzonych ofert publicznych publikują{" "}
        <a href="https://www.gpw.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>GPW.pl</a> oraz{" "}
        <a href="https://www.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>KNF</a>.
      </aside>
    </div>
  );
}
