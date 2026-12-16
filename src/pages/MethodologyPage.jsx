import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";

export default function MethodologyPage({ theme }) {
  useSEO({
    path: "/metodologia",
    title: "Metodologia danych i wskaźników — WIGmarkets.pl",
    description: "Jak WIGmarkets.pl pobiera i oblicza notowania (opóźnione min. 15 min), kursy średnie NBP, wskaźniki P/E, P/B, ROE, RSI, SMA, MACD oraz Indeks Nastrojów Rynku Akcji.",
  });

  const sections = [
    {
      title: "1. Źródła danych, opóźnienie notowań i cache",
      items: [
        "Akcje GPW (391 spółek), indeksy oraz akcje USA/ETF: dane rynkowe mają charakter wyłącznie orientacyjny i są opóźnione o co najmniej 15 minut względem notowań giełdowych. Cache brzegowy (CDN) w godzinach sesji wynosi od 60 sekund (indeksy i pojedyncze notowania) do 15 minut (screener) oraz do 60 minut–24 godzin poza sesją.",
        "Kursy walut NBP: oficjalne tabele kursów średnich A oraz kupna/sprzedaży C pobierane bezpośrednio z publicznego API Narodowego Banku Polskiego (api.nbp.pl) — aktualizowane raz dziennie w dni robocze.",
        "Nagłówki ESPI / EBI i prasy rynkowej: agregacja wyłącznie nagłówków oraz bezpośrednich linków do wydawców z kanałów RSS (nie kopiujemy treści artykułów ani zdjęć). Wiążącym, oficjalnym źródłem raportów bieżących jest system ESPI KNF (espi.knf.gov.pl) oraz GPW.pl.",
        "Dane podatkowe (IKE, IKZE, OKI 2027, PIT-38) i parametry obligacji skarbowych: opracowywane na podstawie obwieszczeń MRPiPS, ustaw podatkowych i listów emisyjnych Ministerstwa Finansów (ze wskazaniem daty aktualizacji).",
      ],
    },
    {
      title: "2. Wskaźniki fundamentalne i techniczne",
      items: [
        "C/Z (P/E): relacja bieżącej kapitalizacji rynkowej (lub kursu) do zysku netto za ostatnie 12 miesięcy (TTM). Spółki ze stratą oznaczamy jako b.d. lub wykluczamy z zestawień P/E.",
        "C/WK (P/B) i ROE: stosunek ceny do wartości księgowej na akcję oraz zwrot z kapitału własnego na bazie dostępnych danych sprawozdawczych.",
        "RSI (14): klasyczny oscylator siły względnej z 14 sesji. Wartości powyżej 70 oznaczają strefę podwyższoną, poniżej 30 obniżoną — są to miary statystyczne, nie sygnały transakcyjne.",
        "SMA50 / SMA200 i MACD (12, 26, 9): średnie kroczące z historycznych kursów zamknięcia oraz dywergencja średnich wykładniczych. Wskaźniki techniczne mają charakter wyłącznie opisowy i nie stanowią rekomendacji.",
      ],
    },
    {
      title: "3. Indeks Nastrojów Rynku Akcji (0–100)",
      items: [
        "Niezależny wskaźnik statystyczny WIGmarkets.pl (niebędący oficjalnym indeksem GPW S.A., GPW Benchmark S.A. ani CNN) wyliczany raz dziennie po zamknięciu sesji GPW (po 17:15 CET) z 7 składowych (skala 0–100): momentum WIG20TR (ETFBW20TR) vs SMA125 (20%), szerokość rynku WIG140 powyżej SMA50 (20%), zmienność 20d vs roczna w skali logarytmicznej (15%), nowe 52-tygodniowe szczyty vs dołki (15%), udział wartości obrotu w PLN w sesjach wzrostowych (10%), relacja sWIG80TR vs WIG20TR (10%) oraz relacja WIG20TR vs koszyk 50% obligacje skarbowe TBSP + 50% złoto w PLN (10%).",
      ],
    },
    {
      title: "4. Automatyzacja, przejrzystość AI oraz brak rekomendacji (MAR)",
      items: [
        "Podsumowania sesji giełdowych generowane są deterministycznie na podstawie algorytmu statystycznego z danych po zamknięciu sesji; materiały edukacyjne przechodzą redakcyjną weryfikację merytoryczną zgodnie ze standardami przejrzystości (art. 50 Rozporządzenia UE 2024/1689 — AI Act).",
        "Żadna treść publikowana w serwisie — w tym profile fundamentalne, wskaźniki, zestawienia i kalkulatory — nie stanowi rekomendacji inwestycyjnej, oceny wartości godziwej ani doradztwa inwestycyjnego w rozumieniu rozporządzenia MAR (UE) nr 596/2014 ani doradztwa podatkowego.",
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
        Przejrzystość obliczeń, jawne informowanie o opóźnieniu notowań oraz wskazanie oficjalnych źródeł pierwotnych (ESPI KNF, NBP, GUS, MF) to podstawa rzetelnego serwisu informacyjnego.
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
