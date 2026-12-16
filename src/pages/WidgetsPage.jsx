import { useState } from "react";
import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";

export default function WidgetsPage({ theme }) {
  const [widgetTheme, setWidgetTheme] = useState("light");
  const [copied, setCopied] = useState(false);

  useSEO({
    path: "/widgety",
    title: "Widget Indeksu Nastrojów Rynku Akcji na stronę i bloga | WIGmarkets.pl",
    description: "Osadź bezpłatny widget Indeksu Nastrojów Rynku Akcji (0–100) WIGmarkets.pl na swojej stronie internetowej lub blogu edukacyjnym.",
  });

  const height = 190;
  const embedSrc = `${SITE_URL}/embed/fear-greed?theme=${widgetTheme}`;
  const localSrc = `/embed/fear-greed?theme=${widgetTheme}`;
  const snippet = `<iframe src="${embedSrc}" width="100%" height="${height}" style="border:0;border-radius:4px;overflow:hidden;" loading="lazy" title="Indeks Nastrojów Rynku Akcji — WIGmarkets.pl"></iframe>\n<p style="font-size:11px;margin-top:4px;">Wskaźnik nastrojów (wyłącznie informacyjnie): <a href="${SITE_URL}/fear-greed" target="_blank" rel="noopener noreferrer">WIGmarkets.pl</a></p>`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div style={{ maxWidth: 1050, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Widgety na stronę
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Widget Indeksu Nastrojów Rynku Akcji
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 22px", lineHeight: 1.6 }}>
        Skopiuj kod iframe, aby prezentować autorski, dzienny Indeks Nastrojów Rynku Akcji (0–100, aktualizowany raz dziennie po zamknięciu sesji).
        Ze względu na wymogi licencyjne dotyczące redystrybucji notowań giełdowych, udostępniamy w formie widgetu wyłącznie nasz autorski wskaźnik nastrojów (bez sub-redystrybucji notowań pojedynczych spółek).
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Konfiguracja widgetu</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
            <label style={{ fontSize: 13 }}>
              <div style={{ marginBottom: 4, color: theme.textSecondary }}>Motyw kolorystyczny</div>
              <select
                value={widgetTheme}
                onChange={(e) => setWidgetTheme(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright }}
              >
                <option value="light">Jasny (Light Mode)</option>
                <option value="dark">Ciemny (Dark Mode)</option>
              </select>
            </label>
          </div>

          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 6 }}>Kod HTML do wklejenia:</div>
          <pre style={{
            background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4,
            padding: 12, fontSize: 11.5, fontFamily: "var(--font-mono)", overflowX: "auto", whiteSpace: "pre-wrap", color: theme.textBright,
          }}>
            {snippet}
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              marginTop: 10, padding: "9px 16px", borderRadius: 4, border: "none",
              background: theme.accentSolid, color: theme.accentText, fontWeight: 600, fontSize: 13, cursor: "pointer",
            }}
          >
            {copied ? "Skopiowano kod!" : "Kopiuj kod HTML"}
          </button>
          <p style={{ fontSize: 11.5, color: theme.textMuted, lineHeight: 1.5, marginTop: 12, marginBottom: 0 }}>
            Warunki korzystania: widget ma charakter wyłącznie informacyjno-edukacyjny, nie stanowi rekomendacji inwestycyjnej (MAR) i nie jest oficjalnym indeksem GPW S.A. ani CNN.
          </p>
        </div>

        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>Podgląd widgetu</h2>
          <iframe
            src={localSrc}
            width="100%"
            height={height}
            style={{ border: 0, borderRadius: 4, overflow: "hidden" }}
            title="Podgląd widgetu Indeksu Nastrojów WIGmarkets"
          />
        </div>
      </div>
    </div>
  );
}
