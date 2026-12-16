import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";

export default function MethodologyPage({ theme }) {
  useSEO({
    path: "/metodologia",
    title: "Metodologia danych i wskaźników — WIGmarkets.pl",
    description: "Jak WIGmarkets.pl pobiera i oblicza notowania GPW, kursy średnie NBP, wskaźniki P/E, P/B, ROE, RSI, SMA, MACD oraz GPW Fear & Greed Index.",
  });

  const sections = [
    {
      title: "1. Źródła notowań i częstotliwość aktualizacji",
      items: [
        "Akcje GPW (391 spółek), indeksy oraz akcje USA/ETF: dane rynkowe pozyskiwane przez proxy serwerowe z Yahoo Finance oraz źródeł zapasowych, cachowane brzegowo (od 30s dla indeksów i tablicy bieżącej do 24h dla pełnego screenera).",
        "Kursy walut NBP: oficjalne tabele kursów średnich A oraz kupna/sprzedaży C pobierane bezpośrednio z publicznego API Narodowego Banku Polskiego (api.nbp.pl).",
        "Komunikaty ESPI / EBI oraz wiadomości: agregacja oficjalnych kanałów informacyjnych spółek giełdowych i mediów ekonomicznych.",
        "Dane podatkowe (IKE, IKZE, OKI, PIT-38) i parametry obligacji skarbowych: aktualizowane na podstawie obwieszczeń Ministerstwa Finansów i list emisyjnych obligacji detalicznych.",
      ],
    },
    {
      title: "2. Wskaźniki fundamentalne i techniczne",
      items: [
        "C/Z (P/E): relacja bieżącej kapitalizacji rynkowej (lub kursu) do zysku netto za ostatnie 12 miesięcy (TTM). Spółki ze stratą oznaczamy jako b.d. lub wykluczamy z rankingów najniższego P/E.",
        "C/WK (P/B) i ROE: stosunek ceny do wartości księgowej na akcję oraz zwrot z kapitału własnego na bazie ostatnich dostępnych sprawozdań.",
        "RSI (14): klasyczny oscylator siły względnej z 14 sesji. Wartości powyżej 70 sygnalizują wykupienie, poniżej 30 wyprzedanie.",
        "SMA50 / SMA200 i MACD (12, 26, 9): proste średnie kroczące z zamknięć sesyjnych oraz dywergencja średnich wykładniczych. Ocena techniczna ma charakter statystyczny i nie jest rekomendacją.",
      ],
    },
    {
      title: "3. GPW Fear & Greed Index (0–100)",
      items: [
        "Autorski indeks sentymentu polskiego rynku akcji wyliczany codziennie po zamknięciu sesji GPW z 7 składowych (skala 0–100): momentum WIG20TR (ETFBW20TR) vs SMA125 (20%), szerokość rynku WIG140 powyżej SMA50 (20%), zmienność 20d vs roczna w skali logarytmicznej z korektą kierunku (15%), nowe 52-tygodniowe szczyty vs dołki (15%), udział wartości obrotu w PLN w sesjach wzrostowych (10%), relacja małych do dużych spółek sWIG80TR vs WIG20TR (10%) oraz popyt na bezpieczne aktywa (WIG20TR vs koszyk 50% polskie obligacje skarbowe TBSP + 50% złoto w PLN, 10%).",
      ],
    },
    {
      title: "4. Charakter informacyjno-edukacyjny",
      items: [
        "Wszystkie opracowania analityczne, wyceny modelowe oraz kalkulatory służą wyłącznie celom informacyjnym i edukacyjnym. Nie stanowią doradztwa inwestycyjnego ani rekomendacji w rozumieniu rozporządzenia MAR (UE) nr 596/2014.",
      ],
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Metodologia danych i wskaźników — WIGmarkets.pl",
    url: `${SITE_URL}/metodologia`,
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Metodologia
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
        Metodologia danych i wskaźników
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 24px" }}>
        Przejrzystość obliczeń i weryfikowalność źródeł to podstawa wiarygodnych narzędzi finansowych. Poniżej opisujemy dokładnie, skąd pochodzą dane w WIGmarkets.pl i jak są liczone.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {sections.map((sec) => (
          <section key={sec.title} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 22 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>{sec.title}</h2>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
              {sec.items.map((item) => (
                <li key={item} style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.6 }}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
