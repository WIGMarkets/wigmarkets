import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { PUBLISHER } from "../config/editorial.js";

const PAGES = {
  kontakt: {
    path: "/kontakt",
    title: "Kontakt z redakcją — WIGmarkets.pl",
    description: "Skontaktuj się z zespołem WIGmarkets.pl w sprawie korekt danych, współpracy redakcyjnej, raportów lub widgetów.",
    h1: "Kontakt",
    paragraphs: [
      `W sprawach redakcyjnych, zgłoszeń korekt danych rynkowych, propozycji współpracy medialnej lub integracji widgetów skontaktuj się z nami pod adresem: ${PUBLISHER.email}.`,
      "Zgłoszenia dotyczące błędów w danych spółek GPW, dywidendach lub parametrach kalkulatorów weryfikujemy priorytetowo — dołącz proszę ticker spółki lub dokładny adres URL podstrony.",
    ],
  },
  "polityka-prywatnosci": {
    path: "/polityka-prywatnosci",
    title: "Polityka prywatności — WIGmarkets.pl",
    description: "Zasady przetwarzania danych, wykorzystania pamięci lokalnej przeglądarki (localStorage) oraz analityki w WIGmarkets.pl.",
    h1: "Polityka prywatności",
    paragraphs: [
      "WIGmarkets.pl nie wymaga zakładania konta ani podawania danych osobowych do korzystania z notowań, kalkulatorów, portfela i list obserwowanych.",
      "Listy obserwowanych spółek, pozycje portfela, alerty cenowe, preferencja motywu (jasny/ciemny) oraz głosy i notatki społeczności są zapisywane lokalnie w pamięci przeglądarki (localStorage) wyłącznie na urządzeniu użytkownika.",
      "Serwis korzysta z anonimowej analityki ruchu (Vercel Analytics) w celu mierzenia wydajności oraz poprawy jakości narzędzi.",
    ],
  },
  regulamin: {
    path: "/regulamin",
    title: "Regulamin i zastrzeżenia prawne — WIGmarkets.pl",
    description: "Zasady korzystania z portalu WIGmarkets.pl oraz zastrzeżenia dotyczące charakteru informacyjno-edukacyjnego danych giełdowych.",
    h1: "Regulamin i zastrzeżenia prawne",
    paragraphs: [
      "Serwis WIGmarkets.pl udostępnia notowania, wskaźniki finansowe, kalkulatory oraz materiały edukacyjne wyłącznie w celach informacyjnych i edukacyjnych.",
      "Żadna treść publikowana w serwisie — w tym oceny analityczne, wyceny modelowe, wskaźniki techniczne czy komentarze użytkowników — nie stanowi rekomendacji inwestycyjnej, porady inwestycyjnej ani zachęty do kupna lub sprzedaży instrumentów finansowych w rozumieniu przepisów prawa (w szczególności rozporządzenia MAR).",
      "Mimo dokładania należytej staranności przy pobieraniu i weryfikacji danych ze źródeł publicznych, serwis nie ponosi odpowiedzialności za decyzje inwestycyjne podjęte na podstawie prezentowanych informacji.",
    ],
  },
};

export default function LegalPage({ theme, pageKey = "kontakt" }) {
  const cfg = PAGES[pageKey] || PAGES.kontakt;

  useSEO({
    path: cfg.path,
    title: cfg.title,
    description: cfg.description,
  });

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / {cfg.h1}
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 26 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 16px" }}>{cfg.h1}</h1>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {cfg.paragraphs.map((p) => (
            <p key={p} style={{ fontSize: 14.5, color: theme.textSecondary, lineHeight: 1.7, margin: 0 }}>{p}</p>
          ))}
        </div>
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${theme.border}`, display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }}>
          <Link to="/o-nas" style={{ color: theme.accent, textDecoration: "none" }}>O nas</Link>
          <Link to="/redakcja" style={{ color: theme.accent, textDecoration: "none" }}>Redakcja</Link>
          <Link to="/metodologia" style={{ color: theme.accent, textDecoration: "none" }}>Metodologia</Link>
        </div>
      </div>
    </div>
  );
}
