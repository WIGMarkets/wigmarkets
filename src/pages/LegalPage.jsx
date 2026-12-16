import { Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import { OPERATOR } from "../config/editorial.js";

const PAGES = {
  kontakt: {
    path: "/kontakt",
    title: "Kontakt i dane administratora — WIGmarkets.pl",
    description: "Dane usługodawcy (art. 5 UŚUDE), punkt kontaktowy DSA (art. 11–12), zgłoszenia korekt danych i kontakt w sprawach RODO w serwisie WIGmarkets.pl.",
    h1: "Kontakt i dane usługodawcy",
    sections: [
      {
        heading: "1. Dane usługodawcy i administratora serwisu (art. 5 UŚUDE / art. 13 RODO)",
        paragraphs: [
          `Usługodawcą oraz administratorem serwisu internetowego WIGmarkets.pl jest: ${OPERATOR.name}.`,
          `Adres siedziby / korespondencyjny: ${OPERATOR.address}.`,
          `Dane rejestrowe / podatkowe: ${OPERATOR.taxAndRegistry}.`,
          `Adres poczty elektronicznej: ${OPERATOR.email}.`,
          `Kontakt telefoniczny / dodatkowy: ${OPERATOR.phone}.`,
        ],
      },
      {
        heading: "2. Pojedynczy punkt kontaktowy DSA (Rozporządzenie UE 2022/2065)",
        paragraphs: [
          `Zgodnie z art. 11 i 12 Aktu o usługach cyfrowych (Digital Services Act — DSA) pojedynczym punktem kontaktowym do komunikacji z użytkownikami, organami państw członkowskich, Komisją Europejską i Radą Usług Cyfrowych jest adres e-mail: ${OPERATOR.email}.`,
          "Komunikacja prowadzona jest w języku polskim oraz angielskim. Zgłoszenia dotyczące potencjalnie bezprawnych treści, naruszeń praw autorskich lub znaków towarowych rozpatrujemy niezwłocznie.",
        ],
      },
      {
        heading: "3. Korekty danych, reklamacje i sprawy RODO",
        paragraphs: [
          "Zgłoszenia dotyczące błędów w notowaniach, danych o dywidendach, parametrach obligacji lub kalkulatorach prosimy kierować drogą elektroniczną z podaniem tickera spółki lub pełnego adresu URL podstrony.",
          "Reklamacje dotyczące funkcjonowania usług świadczonych drogą elektroniczną rozpatrujemy w terminie do 14 dni kalendarzowych od daty otrzymania zgłoszenia (art. 7a ustawy o prawach konsumenta).",
        ],
      },
    ],
  },
  "polityka-prywatnosci": {
    path: "/polityka-prywatnosci",
    title: "Polityka prywatności i cookies — WIGmarkets.pl",
    description: "Informacje o przetwarzaniu danych osobowych (art. 13 RODO), transferze do USA (Vercel), wykazie kluczy localStorage (art. 399 PKE) oraz prawach użytkownika.",
    h1: "Polityka prywatności i pamięci lokalnej (RODO / PKE)",
    sections: [
      {
        heading: "§1. Administrator danych osobowych (art. 13 ust. 1 RODO)",
        paragraphs: [
          `Administratorem danych osobowych przetwarzanych w związku z funkcjonowaniem serwisu WIGmarkets.pl jest: ${OPERATOR.name}, adres: ${OPERATOR.address}, dane rejestrowe: ${OPERATOR.taxAndRegistry}.`,
          `Kontakt z Administratorem we wszystkich sprawach związanych z ochroną danych osobowych możliwy jest pod adresem e-mail: ${OPERATOR.email}.`,
        ],
      },
      {
        heading: "§2. Cele, zakres i podstawy prawne przetwarzania (art. 6 RODO)",
        paragraphs: [
          "Korzystanie z serwisu WIGmarkets.pl nie wymaga rejestracji, logowania ani podawania danych osobowych. Dane wprowadzane w narzędziach takich jak Portfel, Lista obserwowanych, Alerty cenowe czy Prywatne notatki nie są przesyłane na serwery Administratora — pozostają wyłącznie w pamięci lokalnej przeglądarki użytkownika.",
          "1) Zapewnienie działania i bezpieczeństwa serwisu (logi serwerowe, adres IP, nagłówki HTTP, ochrona przed nadużyciami i atakami DoS) — podstawa prawna: art. 6 ust. 1 lit. f RODO (prawnie uzasadniony interes Administratora polegający na utrzymaniu ciągłości i bezpieczeństwa technicznego serwisu).",
          "2) Obsługa korespondencji e-mail, reklamacji, zgłoszeń korekt i wniosków RODO/DSA — podstawa prawna: art. 6 ust. 1 lit. f RODO (obsługa komunikacji i dochodzenie lub obrona przed roszczeniami) oraz art. 6 ust. 1 lit. c RODO (wypełnienie obowiązków prawnych).",
          "3) Zagregowana, bezciasteczkowa analityka wydajności i odwiedzin (Vercel Web Analytics) — narzędzie nie zapisuje plików cookie śledzących, nie buduje profili reklamowych i nie identyfikuje trwale użytkowników; podstawa prawna: art. 6 ust. 1 lit. f RODO.",
          "4) Brak przekazywania danych do Google Fonts — kroje pisma (IBM Plex Sans oraz Noto Sans Mono) są hostowane lokalnie na infrastrukturze własnej serwisu, dzięki czemu przeglądarka użytkownika nie łączy się z serwerami Google w celu pobrania czcionek.",
        ],
      },
      {
        heading: "§3. Odbiorcy danych i przekazywanie danych poza EOG",
        paragraphs: [
          "Infrastrukturę hostingową i sieć dostarczania treści (CDN) dla serwisu WIGmarkets.pl zapewnia Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, USA). W związku z tym dane techniczne połączenia (w szczególności adres IP i metadane żądań HTTP) mogą być przetwarzane w infrastrukturze rozproszonej, w tym przekazywane do Stanów Zjednoczonych.",
          "Transfer danych poza Europejski Obszar Gospodarczy (EOG) odbywa się z zastosowaniem wymaganych prawem zabezpieczeń: decyzji wykonawczej Komisji Europejskiej stwierdzającej odpowiedni stopień ochrony w ramach programu EU–U.S. Data Privacy Framework (DPF) lub Standardowych Klauzul Umownych (SCC) przyjętych decyzją Komisji (UE) 2021/914.",
        ],
      },
      {
        heading: "§4. Okres przechowywania danych",
        paragraphs: [
          "Techniczne logi serwerowe i zabezpieczające przechowywane są przez krótki okres niezbędny do zapewnienia bezpieczeństwa i diagnostyki błędów (zgodnie ze standardową retencją dostawcy hostingu).",
          "Korespondencja e-mail oraz dokumentacja reklamacji i wniosków prawnych przechowywana jest przez okres załatwiania sprawy, a następnie przez okres przedawnienia ewentualnych roszczeń wynikający z Kodeksu cywilnego lub okres wymagany przepisami prawa.",
        ],
      },
      {
        heading: "§5. Prawa użytkownika (art. 15–22 RODO)",
        paragraphs: [
          "Każdej osobie, której dane są przetwarzane, przysługuje prawo do: dostępu do danych (art. 15), ich sprostowania (art. 16), usunięcia (art. 17), ograniczenia przetwarzania (art. 18), przenoszenia danych (art. 20) oraz wniesienia sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie (art. 21).",
          "Przysługuje również prawo wniesienia skargi do organu nadzorczego: Prezes Urzędu Ochrony Danych Osobowych (UODO), ul. Stanisława Moniuszki 1A, 00-014 Warszawa, https://uodo.gov.pl/.",
          "Podanie danych w korespondencji jest dobrowolne, lecz niezbędne do udzielenia odpowiedzi lub rozpatrzenia zgłoszenia. Dane nie podlegają zautomatyzowanemu podejmowaniu decyzji ani profilowaniu w rozumieniu art. 22 RODO.",
        ],
      },
      {
        heading: "§6. Pamięć lokalna przeglądarki (localStorage / sessionStorage — art. 399 PKE)",
        paragraphs: [
          "Serwis WIGmarkets.pl nie stosuje marketingowych ani reklamowych plików cookie podmiotów trzecich. Zgodnie z art. 399 ustawy Prawo komunikacji elektronicznej (PKE) wykorzystujemy wyłącznie lokalną pamięć przeglądarki niezbędną do świadczenia funkcji żądanych przez użytkownika:",
          "• theme (localStorage) — zapamiętanie wybranego motywu graficznego (jasny / ciemny).",
          "• watchlist (localStorage) — lokalna lista obserwowanych spółek użytkownika.",
          "• portfolio_v1 (localStorage) — prywatne pozycje portfela wprowadzone przez użytkownika (przechowywane wyłącznie lokalnie na urządzeniu).",
          "• price_alerts_v1 (localStorage) — lokalne progi alertów cenowych ustawione przez użytkownika.",
          "• wm_community_notes_v1 (localStorage) — prywatne notatki użytkownika na kartach spółek (nie są nigdzie wysyłane).",
          "• wm_cache_screener_v2 / wm_cache_indices_v2 / wm_cache_* (localStorage) — krótkotrwała pamięć podręczna notowań przyspieszająca ładowanie widoków.",
          "• wm_vite_preload_reload (sessionStorage) — zabezpieczenie przed pętlą przeładowań w razie aktualizacji zasobów aplikacji.",
          "Użytkownik może w każdej chwili usunąć powyższe dane lub zablokować ich zapisywanie w ustawieniach swojej przeglądarki internetowej (czyszczenie danych witryn / localStorage).",
        ],
      },
    ],
  },
  regulamin: {
    path: "/regulamin",
    title: "Regulamin świadczenia usług i zastrzeżenia prawne — WIGmarkets.pl",
    description: "Regulamin serwisu (art. 8 UŚUDE), tryb reklamacji (14 dni), zastrzeżenia MAR/MiFID/RRSO/ESMA, nota o znakach towarowych, AI Act oraz licencje Open Source.",
    h1: "Regulamin serwisu i noty prawne",
    sections: [
      {
        heading: "§1. Postanowienia ogólne i dane Usługodawcy (art. 8 UŚUDE)",
        paragraphs: [
          `Niniejszy Regulamin określa zasady nieodpłatnego świadczenia usług drogą elektroniczną za pośrednictwem serwisu internetowego WIGmarkets.pl (dalej: „Serwis”), udostępnianego przez: ${OPERATOR.name}, adres: ${OPERATOR.address}, dane rejestrowe: ${OPERATOR.taxAndRegistry}, e-mail: ${OPERATOR.email} (dalej: „Usługodawca”).`,
          "Korzystanie z Serwisu jest dobrowolne i nieodpłatne. Z chwilą otwarcia strony Serwisu dochodzi do zawarcia umowy o świadczenie usług drogą elektroniczną, która ulega rozwiązaniu w każdej chwili z chwilą opuszczenia Serwisu (zamknięcia karty przeglądarki).",
        ],
      },
      {
        heading: "§2. Zakres usług i wymagania techniczne",
        paragraphs: [
          "W ramach Serwisu Usługodawca udostępnia treści informacyjne i edukacyjne, orientacyjne notowania instrumentów finansowych (opóźnione o co najmniej 15 minut), interaktywne wykresy, kalkulatory poglądowe, wyszukiwarkę spółek, agregator nagłówków prasowych (z bezpośrednimi odnośnikami do wydawców) oraz narzędzia działające lokalnie w przeglądarce użytkownika (portfel, obserwowani, alerty, prywatne notatki). Serwis jest niekomercyjnym portalem narzędziowo-edukacyjnym i nie stanowi dziennika ani czasopisma w rozumieniu ustawy z dnia 26 stycznia 1984 r. — Prawo prasowe.",
          "Wymagania techniczne niezbędne do korzystania z Serwisu: urządzenie z dostępem do sieci Internet oraz aktualna przeglądarka internetowa z włączoną obsługą JavaScript i pamięci lokalnej (localStorage dla funkcji zapisu ustawień i portfela).",
          "Zakazuje się dostarczania przez użytkowników treści o charakterze bezprawnym, a także automatycznego masowego pobierania danych (scrapingu), obchodzenia zabezpieczeń lub działań zakłócających stabilność Serwisu.",
        ],
      },
      {
        heading: "§3. Postępowanie reklamacyjne i spory konsumenckie",
        paragraphs: [
          `Reklamacje dotyczące działania Serwisu można składać elektronicznie na adres ${OPERATOR.email} lub pisemnie na adres Usługodawcy podany w §1, wskazując opis nieprawidłowości oraz adres kontaktowy do odpowiedzi.`,
          "Usługodawca rozpatruje reklamację i udziela odpowiedzi w terminie nie dłuższym niż 14 dni kalendarzowych od dnia jej otrzymania (art. 7a ustawy o prawach konsumenta).",
          "Konsument ma możliwość skorzystania z pozasądowych sposobów rozpatrywania reklamacji i dochodzenia roszczeń, m.in. poprzez zwrócenie się do stałego polubownego sądu konsumenckiego przy Inspekcji Handlowej lub miejskiego/powiatowego rzecznika konsumentów (szczegóły: https://polubowne.uokik.gov.pl/).",
        ],
      },
      {
        heading: "§4. Zastrzeżenia finansowe, podatkowe i prawne (MAR / MiFID II / ESMA / RRSO)",
        paragraphs: [
          "1) Brak rekomendacji inwestycyjnych: Wszystkie treści, zestawienia, wskaźniki techniczne, profile fundamentalne spółek, podsumowania sesji oraz Indeks Nastrojów Rynku Akcji publikowane w Serwisie mają charakter WYŁĄCZNIE informacyjny i edukacyjny. Nie stanowią rekomendacji inwestycyjnej ani informacji rekomendującej strategię inwestycyjną w rozumieniu Rozporządzenia Parlamentu Europejskiego i Rady (UE) nr 596/2014 (MAR), doradztwa inwestycyjnego (art. 76 ustawy o obrocie instrumentami finansowymi), doradztwa podatkowego ani prawnego, ani oferty w rozumieniu art. 66 Kodeksu cywilnego.",
          "2) Opóźnienie i orientacyjny charakter notowań: Prezentowane kursy akcji, indeksów, ETF-ów, walut i surowców są opóźnione o co najmniej 15 minut lub mają charakter danych końca dnia (EOD) i służą wyłącznie do celów poglądowych. Nie powinny stanowić podstawy do składania zleceń giełdowych — wiążące notowania udostępniają licencjonowane domy maklerskie.",
          "3) Kalkulatory finansowe i kredytowe: Wyniki kalkulatorów (podatek Belki / PIT-38, IKE/IKZE/OKI, obligacje skarbowe, kredyt hipoteczny, inflacja, dywidendy) stanowią uproszczone symulacje matematyczne. Kalkulator kredytu hipotecznego nie stanowi reprezentatywnego przykładu ani wyliczenia RRSO w rozumieniu ustawy z 23 marca 2017 r. o kredycie hipotecznym.",
          "4) Ostrzeżenie ESMA dot. instrumentów lewarowanych: W artykułach edukacyjnych omawiających m.in. kontrakty CFD lub instrumenty pochodne przypominamy, że kontrakty CFD są złożonymi instrumentami i wiążą się z dużym ryzykiem szybkiej utraty środków pieniężnych z powodu dźwigni finansowej. Inwestowanie na rynkach finansowych wiąże się z ryzykiem utraty części lub całości kapitału.",
          "5) Alerty cenowe: Alerty działają wyłącznie lokalnie przy otwartej karcie przeglądarki na danych opóźnionych i nie mogą zastępować zleceń Stop Loss ani Take Profit u brokera.",
          "Usługodawca dokłada należytej staranności przy aktualizacji danych ze źródeł publicznych, jednak nie ponosi odpowiedzialności za decyzje inwestycyjne, finansowe lub podatkowe podjęte przez użytkownika na podstawie treści Serwisu — z zastrzeżeniem bezwzględnie obowiązujących przepisów prawa dotyczących konsumentów.",
        ],
      },
      {
        heading: "§5. Znaki towarowe i brak powiązań z instytucjami trzecimi",
        paragraphs: [
          "WIGmarkets.pl jest niezależnym serwisem informacyjno-edukacyjnym. Serwis oraz jego Usługodawca NIE są w żaden sposób powiązani, stowarzyszeni, sponsorowani ani rekomendowani przez Giełdę Papierów Wartościowych w Warszawie S.A. (GPW S.A.), GPW Benchmark S.A., Krajowy Depozyt Papierów Wartościowych S.A. (KDPW), Komisję Nadzoru Finansowego (KNF), Narodowy Bank Polski (NBP), Ministerstwo Finansów ani CNN.",
          "Nazwy i skróty indeksów oraz rynków — w szczególności WIG, WIG20, WIG20TR, mWIG40, sWIG80, GPW, NewConnect, Catalyst, WIBOR, POLSTR, S&P 500, NASDAQ, Dow Jones, DAX — stanowią zastrzeżone znaki towarowe należące do ich odpowiednich właścicieli (m.in. GPW S.A., GPW Benchmark S.A., S&P Dow Jones Indices, Nasdaq, Deutsche Börse) i używane są wyłącznie w charakterze opisowo-informacyjnym (art. 156 Prawa własności przemysłowej).",
          "Autorski „Indeks Nastrojów Rynku Akcji” jest własnym, edukacyjnym wskaźnikiem statystycznym Serwisu i nie jest oficjalnym wskaźnikiem referencyjnym ani indeksem GPW S.A., GPW Benchmark S.A. czy CNN.",
        ],
      },
      {
        heading: "§6. Przejrzystość automatyzacji i narzędzi AI (Rozporządzenie UE 2024/1689 — AI Act)",
        paragraphs: [
          "W ramach przygotowywania wybranych podsumowań statystycznych, opracowań edukacyjnych oraz automatyzacji przetwarzania danych Serwis może korzystać ze wsparcia skryptów analitycznych oraz narzędzi sztucznej inteligencji (AI), przy czym publikowane materiały merytoryczne podlegają weryfikacji człowieka przed publikacją (zgodnie z art. 50 rozporządzenia UE 2024/1689 — AI Act).",
          "Wiążące dane emitentów, uchwały WZA, kursy średnie NBP, wskaźniki GUS oraz listy emisyjne obligacji należy zawsze weryfikować w oficjalnych rejestrach pierwotnych (espi.knf.gov.pl, gpw.pl, nbp.pl, stat.gov.pl, obligacjeskarbowe.pl).",
        ],
      },
      {
        heading: "§7. Prawa autorskie, linkowanie źródeł i licencje Open Source",
        paragraphs: [
          "W sekcji wiadomości rynkowych oraz komunikatów Serwis prezentuje wyłącznie krótkie tytuły/nagłówki z podaniem źródła oraz bezpośrednim linkiem hipertekstowym do pełnej publikacji na stronie wydawcy — nie kopiuje treści artykułów ani zdjęć prasowych.",
          "Serwis wykorzystuje oprogramowanie Open Source, w tym w szczególności:",
          "• TradingView Lightweight Charts™ — Copyright (c) 2023 TradingView, Inc. (https://www.tradingview.com/), udostępniane na licencji Apache License, Version 2.0 (https://www.apache.org/licenses/LICENSE-2.0).",
          "• React, React Router, Vite — na licencji MIT.",
          "• Zestaw ikon wektorowych oparty na Lucide / Feather Icons — na licencji ISC / MIT.",
          "• Kroje pisma IBM Plex Sans oraz Noto Sans Mono (pakiety Fontsource) — na licencji SIL Open Font License 1.1.",
        ],
      },
      {
        heading: "§8. Postanowienia końcowe",
        paragraphs: [
          `Niniejszy Regulamin obowiązuje od dnia ${OPERATOR.legalUpdatedAt} i podlega prawu polskiemu. Usługodawca zastrzega sobie prawo do jego aktualizacji w przypadku zmian przepisów prawa lub funkcjonalności Serwisu.`,
        ],
      },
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
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <nav aria-label="Ścieżka nawigacji" style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / {cfg.h1}
      </nav>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 28 }}>
        <div style={{ fontSize: 11.5, color: theme.textMuted, marginBottom: 8, fontFamily: "var(--font-mono)" }}>
          Ostatnia aktualizacja: {OPERATOR.legalUpdatedAt}
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 20px", lineHeight: 1.25 }}>
          {cfg.h1}
        </h1>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {cfg.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, color: theme.textBright, margin: "0 0 10px" }}>
                {sec.heading}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} style={{ fontSize: 14, color: theme.textSecondary, lineHeight: 1.7, margin: 0 }}>
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div style={{ marginTop: 28, paddingTop: 16, borderTop: `1px solid ${theme.border}`, display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }}>
          <Link to="/kontakt" style={{ color: theme.accent, textDecoration: "none" }}>Kontakt i DSA</Link>
          <Link to="/polityka-prywatnosci" style={{ color: theme.accent, textDecoration: "none" }}>Polityka prywatności</Link>
          <Link to="/regulamin" style={{ color: theme.accent, textDecoration: "none" }}>Regulamin i licencje</Link>
          <Link to="/metodologia" style={{ color: theme.accent, textDecoration: "none" }}>Metodologia</Link>
          <Link to="/o-nas" style={{ color: theme.accent, textDecoration: "none" }}>O nas</Link>
        </div>
      </div>
    </div>
  );
}
