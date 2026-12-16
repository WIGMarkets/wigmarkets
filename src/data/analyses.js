/**
 * Fundamental company profiles for top GPW companies (purely descriptive, educational).
 *
 * UWAGA PRAWNA (MAR art. 20 / Rozp. delegowane UE 2016/958):
 * Plik NIE może zawierać rekomendacji inwestycyjnych ("Kupuj", "Trzymaj", "Sprzedaj"),
 * cen docelowych (targetPrice), szacunków wartości godziwej ani progów wejścia/wyjścia.
 *
 * 10 companies: PKN, PKO, KGH, EBP, PEO, PZU, ING, DNP, LPP, CDR
 * Last updated: 2026-12-16
 */

export const ANALYSES = [
  {
    ticker: "PKN",
    slug: "pkn-orlen",
    name: "PKN Orlen",
    title: "Profil fundamentalny PKN Orlen — koncern multienergetyczny w Polsce",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "ORLEN S.A. (PKN) to największy koncern paliwowo-energetyczny w Europie Środkowej po połączeniach z Grupą Lotos, PGNiG i Energą. Spółka realizuje strategię transformacji w kierunku energetyki odnawialnej przy zachowaniu segmentu rafineryjnego, petrochemicznego i detalicznego.",
    currentMetrics: {
      pe: 7.2,
      pb: 0.85,
      evEbitda: 4.1,
      divYield: 5.8,
      roe: 11.8,
      debtToEquity: 0.42,
      marketCap: "68,5 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `PKN Orlen to zintegrowany koncern multienergetyczny, powstały z połączenia PKN Orlen, Grupy Lotos, PGNiG oraz Energi. Spółka jest największym przedsiębiorstwem w Europie Środkowej pod względem przychodów.

**Segmenty działalności:**
- **Rafineria i petrochemia** — 6 rafinerii w Polsce, Czechach i na Litwie o łącznej zdolności przerobu ponad 35 mln ton ropy rocznie
- **Detal** — ponad 3500 stacji paliw w Polsce, Niemczech, Czechach i krajach bałtyckich
- **Wydobycie** — produkcja ropy i gazu (po przejęciu PGNiG) z zasobami ok. 1,1 mld boe
- **Energetyka** — moce zainstalowane ponad 3,5 GW (po przejęciu Energi), rosnący portfel OZE
- **Handel gazem** — wiodący dostawca gazu w Polsce z portfelem kontraktów LNG

**Pozycja rynkowa:** Lider na rynku polskim z ponad 30% udziałem w sprzedaży paliw. Znacząca pozycja na rynku energii elektrycznej i gazu. W perspektywie do 2030 roku spółka planuje zainwestować ponad 320 mld zł w transformację energetyczną.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `Wyniki PKN Orlen za 2025 rok były solidne, choć niższe od rekordowego 2022 roku, co było oczekiwane po normalizacji marż rafineryjnych.

**Kluczowe dane orientacyjne za 2025 (stan na luty 2026 r., przed audytem rocznym):**
- Przychody: ~280 mld zł (spadek o 8% r/r, głównie przez niższe ceny ropy)
- EBITDA LIFO: ~32 mld zł (wzrost o 5% r/r dzięki poprawie w segmencie energetyki)
- Zysk netto: ~12 mld zł (stabilnie r/r)
- Capex: ~25 mld zł (intensywne inwestycje w OZE i petrochemię)
- FCF: ~8 mld zł

**Trendy:**
Spółka skutecznie dywersyfikuje źródła przychodów. Segment energetyczny rośnie najszybciej dzięki inwestycjom w farmy wiatrowe morskie i lądowe. Segment detaliczny utrzymuje stabilną marżę dzięki rosnącej sprzedaży pozapaliwowej (gastronomia, convenience).

Marże rafineryjne w 2025 r. ustabilizowały się na poziomie ok. 10-12 USD/bbl — powyżej historycznej średniej, ale znacznie poniżej szczytu z 2022 r. (ponad 20 USD/bbl).`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `PKN Orlen jest notowany z istotnym dyskontem do europejskich spółek paliwowo-energetycznych, co częściowo wynika z postrzegania ryzyka politycznego i złożoności po serii przejęć.

**Porównanie wskaźnikowe:**

| Wskaźnik | PKN Orlen | Średnia sektora (Europa) |
|---|---|---|
| P/E | 7,2x | 9,5x |
| P/B | 0,85x | 1,2x |
| EV/EBITDA | 4,1x | 5,8x |
| Stopa dywidendy | 5,8% | 4,2% |

**Kontekst wskaźnikowy:** Historycznie spółki multienergetyczne z regionu CEE notowane były z dyskontem mnożnikowym wobec zachodnioeuropejskich odpowiedników, co odzwierciedla strukturę akcjonariatu, profil regulacyjny oraz wysokie nakłady inwestycyjne (capex).

**Czynniki obserwowane przez rynek:**
- Realizacja synergii z przejęć (cel: 3,5 mld zł rocznie do 2027)
- Rozwój segmentu OZE (morskie farmy wiatrowe na Bałtyku)
- Potencjalne włączenie do indeksów ESG po poprawie ratingu`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `PKN Orlen prowadzi przewidywalną politykę dywidendową, wypłacając minimum 3,50 zł na akcję rocznie, z tendencją do podwyższania dywidendy.

**Historia dywidend:**
- 2025 (za 2024): 4,15 zł/akcję (stopa ~5,8%)
- 2024 (za 2023): 4,00 zł/akcję
- 2023 (za 2022): 5,50 zł/akcję (rekordowa, z zysków po fuzji)
- 2022 (za 2021): 3,50 zł/akcję

**Polityka:** Spółka deklaruje utrzymanie dywidendy na poziomie minimum 3,50 zł/akcję z możliwością podwyżki w zależności od wyników. Payout ratio w ostatnich latach wynosił ok. 35-45%, co daje przestrzeń do dalszych podwyżek.

Przy obecnej cenie akcji stopa dywidendy wynosi ok. 5,8% — atrakcyjna na tle polskiego rynku i porównywalna z europejskimi spółkami surowcowymi.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyka makroekonomiczne:**
- Zmienność cen ropy naftowej i marż rafineryjnych — kluczowy driver wyników
- Kurs USD/PLN — przychody denominowane częściowo w USD, koszty w PLN
- Regulacje emisyjne UE (EU ETS) — rosnący koszt emisji CO₂

**Ryzyka operacyjne:**
- Integracja przejętych spółek (Lotos, PGNiG, Energa) — ryzyko opóźnień i przekroczenia kosztów
- Transformacja energetyczna — wymaga ogromnych nakładów inwestycyjnych z niepewnym zwrotem
- Konkurencja ze strony samochodów elektrycznych w segmencie detalicznym

**Ryzyka polityczne:**
- Spółka z udziałem Skarbu Państwa — ryzyko decyzji nieoptymalizujących wartość dla akcjonariuszy
- Regulacje cenowe na rynku energii i gazu mogą ograniczać marże
- Potencjalne zmiany w polityce dywidendowej pod wpływem potrzeb inwestycyjnych`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `ORLEN S.A. to zintegrowany koncern multienergetyczny łączący segmenty rafineryjny, detaliczny, wydobywczy i energetyczny.

**Główne atuty biznesowe:**
- Zdywersyfikowany profil przychodów (paliwa, detal, energetyka, gaz)
- Zadeklarowana polityka regularnych wypłat dywidendy
- Duży portfel projektów OZE i transformacji energetycznej

**Główne czynniki ryzyka:**
- Ryzyko polityczne i regulacyjne (udział Skarbu Państwa)
- Wysokie nakłady inwestycyjne (capex) na transformację energetyczną
- Cykliczność marż rafineryjnych i cen ropy naftowej
- Koszty regulacji klimatycznych (EU ETS)

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej ani porady inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "PKN Orlen (PKN) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny ORLEN S.A. (PKN): segmenty biznesowe, dane historyczne, wskaźniki sektorowe, polityka dywidendowa oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "PKO",
    slug: "pko-bp",
    name: "PKO BP",
    title: "Profil fundamentalny PKO BP — największy bank w Polsce",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "PKO Bank Polski to największy bank w Polsce pod względem aktywów, depozytów i liczby klientów. Wyniki finansowe banku są silnie powiązane z poziomem stóp procentowych NBP, dynamiką akcji kredytowej i rezerwami prawnymi.",
    currentMetrics: {
      pe: 8.5,
      pb: 1.45,
      evEbitda: null,
      divYield: 6.2,
      roe: 17.1,
      debtToEquity: null,
      marketCap: "72,3 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `PKO Bank Polski to wiodąca instytucja finansowa w Polsce z ponad 11 mln klientów detalicznych i ponad 400 tys. klientów korporacyjnych. Bank obsługuje ok. 1100 oddziałów i placówek.

**Pozycja rynkowa:**
- Lider w depozytach (udział ~18%) i kredytach (~18%)
- Największy bank hipoteczny w Polsce
- Wiodący gracz w bankowości mobilnej (aplikacja IKO — ponad 8 mln użytkowników)
- Istotny udział w bankowości korporacyjnej i inwestycyjnej

**Struktura grupy:**
Grupa kapitałowa obejmuje m.in. PKO TFI, PKO Leasing, PKO Faktoring oraz spółki ubezpieczeniowe. Dywersyfikacja przychodów obejmuje prowizje od funduszy, leasing, faktoring i ubezpieczenia.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `Wyniki PKO BP w okresie wysokich stóp procentowych (2023–2025) wspierała podwyższona marża odsetkowa netto; późniejszy cykl obniżek stóp NBP (w 2026 r. stopa referencyjna spadła do 3,75%) stanowi istotny czynnik wrażliwości wyniku odsetkowego.

**Kluczowe dane orientacyjne za 2025 (stan na luty 2026 r.):**
- Wynik z tytułu odsetek: ~19,5 mld zł (+3% r/r)
- Wynik z tytułu prowizji: ~4,8 mld zł (+5% r/r)
- Koszty działania: ~9,2 mld zł (C/I ratio ~38%)
- Zysk netto: ~8,5 mld zł
- ROE: 17,1%

**Komentarz:**
Marża odsetkowa netto (NIM) pozostaje na podwyższonym poziomie ~3,7%, wspierana przez wysokie stopy procentowe i rosnący portfel kredytowy. Jakość portfela kredytowego jest dobra — wskaźnik NPL utrzymuje się poniżej 4%.

Kluczowym ryzykiem jest potencjalne obniżenie stóp procentowych przez RPP w 2026/2027, co obniżyłoby NIM. Bank jednak systematycznie poprawia efektywność kosztową i rozwija przychody prowizyjne.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `PKO BP jest notowany z umiarkowaną premią do polskiego sektora bankowego, co jest uzasadnione najwyższą rentownością i dominującą pozycją rynkową.

**Porównanie:**

| Wskaźnik | PKO BP | Średnia polskich banków |
|---|---|---|
| P/E | 8,5x | 7,8x |
| P/B | 1,45x | 1,2x |
| ROE | 17,1% | 14,5% |
| Stopa dywidendy | 6,2% | 5,5% |

**Kontekst wyceny banków:** Wycena wskaźnikowa banków (P/B, P/E) zależy przede wszystkim od oczekiwanej rentowności kapitału (ROE) w cyklu stóp procentowych, kosztu ryzyka oraz kosztów prawnych.

**Czynniki obserwowane przez rynek:** Konsolidacja sektora bankowego, rozwój bankowości cyfrowej, dynamika kredytów hipotecznych i korporacyjnych.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `PKO BP to jedna z najlepszych spółek dywidendowych na GPW. Bank regularnie wypłaca wysokie dywidendy.

**Historia:**
- 2025 (za 2024): 3,64 zł/akcję (stopa ~6,2%)
- 2024 (za 2023): 2,80 zł/akcję
- 2023 (za 2022): 1,75 zł/akcję (powrót po przerwie covidowej)

**Polityka:** Bank deklaruje możliwość wypłaty dywidendy przy spełnieniu indywidualnych kryteriów kapitałowych KNF. Szczegółowe kwoty wypłat publikowane są każdorazowo w raportach bieżących ESPI i uchwałach WZA.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko stóp procentowych:**
Potencjalne obniżki stóp przez RPP stanowią główne ryzyko — każde 50 pb obniżki to szacowany spadek wyniku odsetkowego o ok. 1,0-1,2 mld zł rocznie.

**Ryzyko kredytów frankowych:**
Portfel kredytów CHF systematycznie maleje (ugody i wyroki sądowe), ale rezerwy na ten cel (ok. 8 mld zł skumulowane) stanowią istotne obciążenie.

**Ryzyko regulacyjne:**
- Wakacje kredytowe mogą być przedłużane
- Podatek bankowy (0,44% aktywów) ogranicza rentowność
- Potencjalne nowe wymogi kapitałowe (CRR III / Basel IV)

**Ryzyko polityczne:**
Skarb Państwa posiada ok. 29,4% akcji — ryzyko decyzji niezgodnych z interesem akcjonariuszy mniejszościowych.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `PKO BP to największy bank uniwersalny w Polsce, łączący wysoką skalę działania w bankowości detalicznej i korporacyjnej z ekspozycją na krajowy cykl makroekonomiczny.

**Główne atuty:** skala działalności, wysoki udział w depozytach i kredytach, rozwinięta bankowość mobilna (IKO)
**Główne czynniki ryzyka:** wrażliwość marży odsetkowej na obniżki stóp NBP, rezerwy prawne (kredyty walutowe), podatek bankowy i wymogi regulacyjne

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "PKO BP (PKO) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny PKO BP: model biznesowy, dane historyczne, wskaźniki sektorowe, polityka dywidendowa oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "KGH",
    slug: "kghm",
    name: "KGHM",
    title: "Profil fundamentalny KGHM — globalny producent miedzi i srebra",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "KGHM Polska Miedź to jeden z największych producentów miedzi i srebra na świecie. Spółka posiada aktywa wydobywcze w Polsce, Chile, USA i Kanadzie, a jej wyniki są silnie skorelowane z cenami metali i kursem USD/PLN.",
    currentMetrics: {
      pe: 9.8,
      pb: 0.95,
      evEbitda: 5.2,
      divYield: 3.4,
      roe: 9.7,
      debtToEquity: 0.38,
      marketCap: "32,4 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `KGHM Polska Miedź jest globalnym producentem miedzi, srebra, złota i metali towarzyszących. Spółka jest drugim co do wielkości producentem srebra na świecie i jednym z czołowych producentów miedzi w Europie.

**Aktywa produkcyjne:**
- **Polska (LGOM):** Trzy kopalnie podziemne w Zagłębiu Miedziowym (Lubin, Polkowice-Sieroszowice, Rudna) — rdzeń działalności, produkcja ~440 tys. ton miedzi
- **Chile (Sierra Gorda):** Kopalnia odkrywkowa z potencjałem rozbudowy — ok. 55 tys. ton Cu
- **USA i Kanada (KGHM International):** m.in. kopalnia Robinson (Nevada, USA) oraz aktywa w Zagłębiu Sudbury (Kanada) wspierające dywersyfikację geograficzną

**Produkty:** Miedź (65% przychodów), srebro (15%), złoto (8%), reszta: nikiel, platyna, selen, molibden.

**Unikalna przewaga:** Jedyny zintegrowany producent od wydobycia po przetworzenie na terenie UE, z własnymi hutami i walcowniami.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `Wyniki KGHM za 2025 rok poprawiły się dzięki wzrostowi cen miedzi i osłabieniu PLN wobec USD.

**Kluczowe dane orientacyjne za 2025 (stan na luty 2026 r.):**
- Przychody: ~32 mld zł (+12% r/r)
- EBITDA: ~10 mld zł (+18% r/r)
- Zysk netto: ~3,3 mld zł (+25% r/r)
- Produkcja miedzi: ~700 tys. ton (grupa)
- Koszt C1 (Polska): ~3 200 USD/t

**Ceny surowców kluczowe dla wyników:**
Miedź: ~9 500 USD/t (wzrost o 15% r/r dzięki popytowi na EV i infrastrukturę elektryczną)
Srebro: ~30 USD/oz (wzrost o 20% r/r)

Spółka systematycznie obniża koszty produkcji w Polsce i poprawia efektywność Sierra Gorda. Podatek od wydobycia miedzi i srebra w Polsce pozostaje istotnym obciążeniem (~2,5 mld zł rocznie).`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `KGHM jest notowany z dyskontem do globalnych producentów miedzi (Freeport-McMoRan, Southern Copper), co wynika z niższej marżowości i ryzyka podatku wydobywczego.

**Porównanie:**

| Wskaźnik | KGHM | Freeport-McMoRan | Średnia sektora |
|---|---|---|---|
| P/E | 9,8x | 18x | 14x |
| P/B | 0,95x | 3,2x | 2,1x |
| EV/EBITDA | 5,2x | 8,5x | 7,0x |

**Wrażliwość na cenę miedzi (ilustracyjna):** Wynik finansowy spółki charakteryzuje się wysoką dźwignią operacyjną względem notowań miedzi (LME), srebra oraz kursu USD/PLN — wzrost lub spadek cen surowca przekłada się nieproporcjonalnie silnie na zysk netto i przepływy pieniężne.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `Polityka dywidendowa KGHM przewiduje wypłatę do 1/3 skonsolidowanego zysku netto, z zastrzeżeniem poziomu zadłużenia i potrzeb inwestycyjnych.

**Uwaga:** Wypłata dywidendy przez KGHM ma charakter cykliczny i w poszczególnych latach (w tym przy wysokich nakładach inwestycyjnych lub słabszej koniunkturze surowcowej) bywa ograniczana lub pomijana — aktualne uchwały publikowane są w systemie ESPI.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko surowcowe:** Wyniki KGHM są silnie uzależnione od cen miedzi i srebra. Spadek ceny miedzi o 20% obniża zysk netto o ok. 40-50%.

**Podatek od wydobycia:** Podatek od miedzi i srebra stanowi ok. 8% przychodów z kopalń polskich. Potencjalne podwyżki stanowią ryzyko.

**Ryzyko geologiczne:** Kopalnie polskie działają na coraz większych głębokościach (ponad 1200 m), co zwiększa koszty i ryzyko zdarzeń sejsmicznych.

**Ryzyko walutowe:** Przychody w USD, koszty głównie w PLN — umocnienie złotego jest negatywne dla wyników.

**Sierra Gorda:** Kopalnia w Chile historycznie generowała straty, choć od 2023 r. poprawiła rentowność. Ryzyko polityczne w Chile (zmiany koncesyjne).

**Skarb Państwa:** 31,8% udział Skarbu Państwa — podobne ryzyka jak w PKN i PKO.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `KGHM to zintegrowany producent miedzi i srebra o istotnej ekspozycji na globalny popyt na metale przemysłowe (energetyka, sieci przesyłowe, elektromobilność).

**Główne atuty:** zintegrowany łańcuch wydobywczo-hutniczy w UE, ekspozycja na miedź i srebro, dywersyfikacja aktywów (Polska, Chile, USA, Kanada)
**Główne czynniki ryzyka:** cykliczność cen surowców i kursu USD/PLN, podatek od wydobycia kopalin, głębokość złóż w Polsce, nakłady kapitałowe

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "KGHM (KGH) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny KGHM Polska Miedź: aktywa wydobywcze, dane historyczne, wrażliwość na ceny miedzi i srebra oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "EBP",
    slug: "santander-bp",
    name: "Erste Bank Polska (d. Santander BP)",
    title: "Profil fundamentalny Erste Bank Polska (d. Santander BP)",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "Erste Bank Polska (dawniej Santander Bank Polska / BZ WBK) to jeden z największych banków uniwersalnych w Polsce, wyróżniający się historycznie wysoką efektywnością kosztową i rozwiniętą bankowością cyfrową.",
    currentMetrics: {
      pe: 9.2,
      pb: 1.65,
      evEbitda: null,
      divYield: 5.5,
      roe: 18.0,
      debtToEquity: null,
      marketCap: "55,8 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `Erste Bank Polska S.A. (dawniej Santander Bank Polska / BZ WBK) należy do czołówki banków uniwersalnych w Polsce. Po zmianie głównego akcjonariusza z Grupy Santander na austriacką Erste Group Bank AG spółka przeszła rebranding i zmianę tickera na GPW z SPL na EBP. Bank obsługuje kilka milionów klientów detalicznych oraz sektor MŚP i korporacyjny.

**Cechy modelu biznesowego:**
- Historycznie niski wskaźnik koszty/dochody (C/I) na tle sektora
- Zaawansowana bankowość cyfrowa i mobilna
- Wsparcie międzynarodowej grupy bankowej w technologii i zarządzaniu ryzykiem
- Silna pozycja w segmencie korporacyjnym i MŚP

**Linie biznesowe:**
Bankowość detaliczna, korporacyjna, inwestycyjna, leasing, faktoring, TFI, biuro maklerskie.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `Bank utrzymywał wysoką efektywność kosztową w okresie podwyższonych stóp procentowych (dane orientacyjne historyczne, przed zmianą właściciela i rebrandingiem).

**Dane orientacyjne za 2025 (stan na luty 2026 r.):**
- Wynik z odsetek: ~10,5 mld zł
- Wynik z prowizji: ~2,8 mld zł
- C/I ratio: ~34% (najlepszy w sektorze)
- Zysk netto: ~6,1 mld zł
- ROE: ~18%

**Komentarz:**
Bank wyróżnia się bardzo dobrą dyscypliną kosztową i rosnącymi przychodami prowizyjnymi. Portfel kredytowy rośnie szybciej niż rynek (ok. 8% r/r), z dobrą jakością — NPL poniżej 3,5%. Ekspozycja na kredyty CHF jest znacznie mniejsza niż w PKO BP czy mBanku.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `Historyczne zestawienie wskaźników spółki na tle średniej sektora bankowego (dane poglądowe na luty 2026 r.):

| Wskaźnik | Erste BP (d. SPL) | Średnia polskich banków |
|---|---|---|
| P/E | 9,2x | 7,8x |
| P/B | 1,65x | 1,2x |
| ROE | 18% | 14,5% |
| C/I | 34% | 42% |

Wskaźniki wyceny banku zależą od tempa normalizacji marży odsetkowej po obniżkach stóp procentowych, kosztów integracji operacyjnej w ramach grupy Erste oraz poziomu rezerw prawnych.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `Santander BP regularnie wypłaca dywidendę, dążąc do payout ratio 50-75%.

**Historia:**
- 2025 (za 2024): ~30 zł/akcję (stopa ~5,5%)
- 2024 (za 2023): 25,29 zł/akcję
- 2023 (za 2022): 17,37 zł/akcję

Rosnące zyski pozwalają na systematyczne podwyższanie dywidendy. Bank ma komfortowy poziom współczynników kapitałowych (TCR >19%), co daje przestrzeń do hojnych wypłat.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko stóp procentowych:** Podobnie jak cały sektor — obniżki stóp obniżą NIM.

**Ryzyko akcjonariusza dominującego i integracji:** Zmiana głównego akcjonariusza (Erste Group) wiąże się z procesami rebrandingu, migracji systemów oraz potencjalnymi zmianami strategii kapitałowej i dywidendowej.

**Ryzyko regulacyjne:** Podatek bankowy, wymogi kapitałowe (CRR III / Basel IV), otoczenie prawne.

**Konkurencja:** Rosnąca konkurencja fintechów i neobanków w segmencie detalicznym.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `Erste Bank Polska (d. Santander BP) to duży bank uniwersalny o historycznie wysokiej efektywności kosztowej i rozwiniętej bankowości cyfrowej, przechodzący proces integracji z grupą Erste.

**Główne atuty:** wysoka efektywność operacyjna, silna pozycja w segmencie detalicznym i MŚP
**Główne czynniki ryzyka:** wrażliwość na cykl stóp NBP, koszty rebrandingu i integracji IT, ryzyko regulacyjne

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "Erste Bank Polska (EBP) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny Erste Bank Polska (EBP, d. Santander BP): model biznesowy, dane historyczne, polityka dywidendowa oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "PEO",
    slug: "pekao",
    name: "Bank Pekao",
    title: "Profil fundamentalny Bank Pekao — jeden z głównych banków GPW",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "Bank Pekao to drugi co do wielkości bank w Polsce pod względem aktywów, z silną pozycją w bankowości korporacyjnej i detalicznej oraz wieloletnią historią wypłat dywidendy.",
    currentMetrics: {
      pe: 8.8,
      pb: 1.35,
      evEbitda: null,
      divYield: 7.1,
      roe: 15.4,
      debtToEquity: null,
      marketCap: "46,2 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `Bank Pekao (dawniej Bank Pekao SA, UniCredit) to drugi największy bank w Polsce. Od 2017 roku kontrolowany pośrednio przez Skarb Państwa (przez PZU i PFR, łącznie ~32%).

**Pozycja rynkowa:**
- Drugi pod względem aktywów (~400 mld zł)
- Silna marka historyczna (założony w 1929 r.)
- Ok. 5,8 mln klientów
- Ok. 700 placówek

**Segmenty:** Bankowość detaliczna, korporacyjna, private banking, leasing, faktoring, biuro maklerskie, TFI.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `**Dane za 2025:**
- Wynik z odsetek: ~11,2 mld zł
- Wynik z prowizji: ~3,1 mld zł
- C/I ratio: ~39% (poprawa z 42% w 2023)
- Zysk netto: ~5,3 mld zł
- ROE: ~15,4%

Pekao systematycznie poprawia efektywność kosztową, zbliżając się do PKO BP. Cyfryzacja procesów i redukcja sieci placówek przynoszą oszczędności. Bank ma konserwatywny profil ryzyka — mniej kredytów CHF niż konkurencja, niski NPL (~3,0%).`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `| Wskaźnik | Pekao | Średnia sektora |
|---|---|---|
| P/E | 8,8x | 7,8x |
| P/B | 1,35x | 1,2x |
| ROE | 15,4% | 14,5% |
| Stopa dywidendy | 7,1% | 5,5% |

Wycena Pekao jest zbliżona do średniej sektora. Wyróżnikiem jest najwyższa stopa dywidendy — bank wypłaca ok. 75-90% zysku, co czyni go typowym income stock.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `Bank Pekao wyróżnia się najwyższym payout ratio wśród polskich banków.

**Historia:**
- 2025 (za 2024): ~12,50 zł/akcję (stopa ~7,1%)
- 2024 (za 2023): 14,90 zł/akcję
- 2023 (za 2022): 12,15 zł/akcję

Payout ratio: 75-90%. Bank deklaruje utrzymanie polityki wysokich dywidend, co wynika z niskich potrzeb kapitałowych (TCR >18%) i ograniczonego wzrostu portfela kredytowego.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `Główne ryzyka pokrywają się z sektorem bankowym: obniżki stóp procentowych, ryzyko regulacyjne, wakacje kredytowe.

**Specyficzne dla Pekao:**
- Pośrednia kontrola Skarbu Państwa (przez PZU + PFR) — potencjalny konflikt interesów
- Wolniejszy wzrost portfela kredytowego niż PKO BP i Santander BP
- Wyższe C/I ratio niż Santander BP`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `Bank Pekao to drugi pod względem skali bank uniwersalny w Polsce, charakteryzujący się konserwatywnym profilem ryzyka kredytowego i wieloletnią polityką dzielenia się zyskiem z akcjonariuszami (zależnie od zaleceń KNF).

**Główne atuty:** silna baza depozytowa i korporacyjna, wysoki bufor kapitałowy, niski udział kredytów walutowych
**Główne czynniki ryzyka:** wrażliwość na obniżki stóp procentowych NBP, struktura akcjonariatu (pośredni udział Skarbu Państwa), regulacje sektorowe

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "Bank Pekao (PEO) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny Bank Pekao (PEO): model biznesowy, dane historyczne, polityka dywidendowa oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "PZU",
    slug: "pzu",
    name: "PZU",
    title: "Profil fundamentalny PZU — lider rynku ubezpieczeń w CEE",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "PZU to największa grupa ubezpieczeniowo-finansowa w Europie Środkowo-Wschodniej, łącząca działalność ubezpieczeniową, zarządzanie aktywami oraz istotne udziały w Banku Pekao i Alior Banku.",
    currentMetrics: {
      pe: 8.0,
      pb: 1.75,
      evEbitda: null,
      divYield: 6.8,
      roe: 21.8,
      debtToEquity: null,
      marketCap: "39,8 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `PZU (Powszechny Zakład Ubezpieczeń) to lider rynku ubezpieczeniowego w Polsce z ponad 200-letnią tradycją. Grupa PZU to jedyny konglomerat finansowy w regionie CEE, obejmujący:

**Ubezpieczenia:**
- ~33% udział w polskim rynku ubezpieczeń majątkowych
- ~40% udział w rynku ubezpieczeń na życie
- Operacje w krajach bałtyckich i na Ukrainie

**Bankowość:**
- Bank Pekao (PZU posiada ok. 20% udziałów w Banku Pekao) — drugi największy bank w Polsce
- Alior Bank (PZU posiada pakiet ok. 31,9% akcji) — bank uniwersalny z mocną pozycją detaliczną

**Zarządzanie aktywami:**
- TFI PZU — jeden z wiodących TFI w Polsce
- OFE PZU — jedyny z dużych OFE pod kontrolą ubezpieczyciela`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `PZU generuje rekordowe wyniki dzięki kombinacji wysokich składek ubezpieczeniowych i zysków z bankowości.

**Dane skonsolidowane za 2025:**
- Składka przypisana brutto: ~28 mld zł (+8% r/r)
- Wynik netto ubezpieczeniowy: ~4,5 mld zł
- Wynik netto grupy (z bankami): ~5,0 mld zł
- ROE: 21,8%
- Combined Ratio (majątkowe): ~88% (doskonały)

**Segmenty wyniku:**
- Ubezpieczenia majątkowe: silne dzięki podwyżkom taryf OC/AC i niskiej szkodowości
- Ubezpieczenia na życie: stabilne z rosnącym udziałem unit-linked
- Bankowość: rekordowe zyski Pekao i Alior Bank (wysokie stopy procentowe)

Combined Ratio poniżej 90% świadczy o doskonałej dyscyplinie underwritingowej.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `PZU jest jednym z najtańszych dużych ubezpieczycieli w Europie przy jednocześnie najwyższym ROE.

| Wskaźnik | PZU | Allianz | AXA | Średnia sektora |
|---|---|---|---|---|
| P/E | 8,0x | 11x | 9x | 10x |
| P/B | 1,75x | 2,1x | 1,0x | 1,5x |
| ROE | 21,8% | 16% | 12% | 14% |
| Stopa dywidendy | 6,8% | 5,2% | 6,0% | 5,5% |

**Dyskonto wynika z:**
- Kontroli Skarbu Państwa (~34%)
- Złożoności konglomeratowej (ubezpieczenia + banki)
- Ryzyka regulacyjnego w Polsce

Historyczne różnice wskaźników P/E i P/B wobec europejskich grup ubezpieczeniowych odzwierciedlają strukturę konglomeratu oraz profil ryzyka rynku krajowego.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `PZU jest jedną z najbardziej przewidywalnych spółek dywidendowych na GPW.

**Historia:**
- 2025 (za 2024): 3,00 zł/akcję (stopa ~6,8%)
- 2024 (za 2023): 2,80 zł/akcję
- 2023 (za 2022): 2,40 zł/akcję
- 2022 (za 2021): 2,00 zł/akcję

**Polityka:** Payout ratio 50-80% skonsolidowanego zysku netto. Spółka systematycznie podnosi dywidendę i ma ambicję płacenia co najmniej 2,50 zł/akcję rocznie. Przy obecnych zyskach jest przestrzeń do dalszego wzrostu.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko katastroficzne:** Duże zdarzenia losowe (powodzie, huragany) mogą jednorazowo obniżyć wynik. PZU zarządza tym ryzykiem przez reasekurację.

**Ryzyko regulacyjne:** Potencjalne zmiany w taryfikacji OC/AC, limity cen polis.

**Ryzyko bankowe:** Obniżki stóp procentowych obniżą zyski Pekao i Alior Bank, co przekłada się na skonsolidowany wynik PZU.

**Ryzyko polityczne:** Kontrola SP — potencjalnie suboptymalne decyzje strategiczne.

**Złożoność konglomeratowa:** Rynek wycenia PZU z dyskontem konglomeratowym, bo trudno analizować jednocześnie ubezpieczenia i bankowość.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `Grupa PZU łączy pozycję lidera polskiego rynku ubezpieczeń majątkowych i życiowych z istotną ekspozycją na sektor bankowy (udziały w Banku Pekao i Alior Banku) oraz zarządzanie aktywami.

**Główne atuty:** wysoki udział w rynku ubezpieczeń w Polsce i krajach bałtyckich, dywersyfikacja przychodów (ubezpieczenia + banki + TFI)
**Główne czynniki ryzyka:** wrażliwość kontrybucji bankowej na stopy NBP, zdarzenia katastroficzne, zmiany regulacyjne i struktura konglomeratowa

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "PZU — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny PZU S.A.: segment ubezpieczeniowy i bankowy, dane historyczne, polityka dywidendowa oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "ING",
    slug: "ing-bsk",
    name: "ING BSK",
    title: "Profil fundamentalny ING Bank Śląski — bankowość detaliczna i cyfrowa",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "ING Bank Śląski to jeden z największych banków w Polsce, część międzynarodowej Grupy ING, wyróżniający się bankowością mobilną, wysoką jakością aktywów oraz niską ekspozycją na kredyty walutowe.",
    currentMetrics: {
      pe: 10.5,
      pb: 1.85,
      evEbitda: null,
      divYield: 4.2,
      roe: 17.6,
      debtToEquity: null,
      marketCap: "38,5 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `ING Bank Śląski to szósty co do wielkości bank w Polsce, część holenderskiej Grupy ING (75% akcji). Bank obsługuje ok. 4,5 mln klientów detalicznych i ponad 500 tys. klientów firmowych.

**Wyróżniki:**
- Lider bankowości mobilnej — aplikacja Moje ING uznawana za jedną z najlepszych w Europie
- Najszybciej rosnący portfel kredytowy wśród dużych banków (+10-12% r/r)
- Doskonała jakość aktywów — NPL ~2,5% (najniższy wśród dużych banków)
- Innowacyjna oferta (Apple Pay jako pierwszy, płatności BLIK, Green Bond)

Bank nie ma ekspozycji na kredyty frankowe, co stanowi istotną przewagę.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `**Dane za 2025:**
- Wynik z odsetek: ~8,2 mld zł (+7% r/r, najszybciej w sektorze)
- Wynik z prowizji: ~2,2 mld zł
- C/I ratio: ~37%
- Zysk netto: ~3,7 mld zł
- ROE: 17,6%

Bank rośnie szybciej niż sektor dzięki przyciąganiu nowych klientów (ok. 500 tys. nowych klientów detalicznych rocznie). Brak rezerw na CHF to kluczowa przewaga finansowa nad konkurentami.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `ING BSK jest wyceniany z premią do sektora, co jest uzasadnione wyższym tempem wzrostu, brakiem obciążenia CHF i jakością zarządzania.

| Wskaźnik | ING BSK | Średnia sektora |
|---|---|---|
| P/E | 10,5x | 7,8x |
| P/B | 1,85x | 1,2x |
| ROE | 17,6% | 14,5% |
| Wzrost kredytów | +11% | +5% |

Historycznie wyższe mnożniki P/E i P/B wobec średniej sektora odzwierciedlały brak istotnego portfela CHF oraz tempo wzrostu organicznego.`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `ING BSK prowadzi umiarkowaną politykę dywidendową, przeznaczając większość zysku na wzrost organiczny.

**Historia:**
- 2025 (za 2024): ~12 zł/akcję (stopa ~4,2%)
- 2024 (za 2023): 10,50 zł/akcję
- 2023 (za 2022): 7,00 zł/akcję

Payout ratio: 40-50%. Bank reinwestuje więcej niż konkurenci w celu utrzymania szybkiego wzrostu.`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko stóp procentowych:** Podobne jak w całym sektorze.
**Ryzyko większościowego akcjonariusza:** Grupa ING (75%) — niski free float, ograniczona płynność.
**Ryzyko wyceny premium:** Wysoki P/E i P/B oznaczają, że rozczarowanie wynikami może spowodować istotny spadek kursu.
**Konkurencja w bankowości cyfrowej:** Fintechy i neobanki intensywnie konkurują o tę samą grupę klientów.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `ING Bank Śląski charakteryzuje się silnym zapleczem technologicznym (aplikacja Moje ING), niskim udziałem kredytów zagrożonych (NPL) oraz marginalną ekspozycją na kredyty frankowe.

**Główne atuty:** jakość portfela kredytowego, wzrost bazy klientów detalicznych i firmowych, wsparcie Grupy ING
**Główne czynniki ryzyka:** wrażliwość wyniku odsetkowego na obniżki stóp NBP, niski free float (75% akcji należy do Grupy ING), konkurencja w bankowości cyfrowej

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "ING Bank Śląski (ING) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny ING Bank Śląski (ING): model biznesowy, dane historyczne, wskaźniki jakości aktywów oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "DNP",
    slug: "dino-polska",
    name: "Dino Polska",
    title: "Profil fundamentalny Dino Polska — sieć supermarketów proximity",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "Dino Polska to ogólnopolska sieć supermarketów proximity rozwijana organicznie głównie w mniejszych i średnich miejscowościach, z własnym zapleczem logistycznym i zakładem mięsnym.",
    currentMetrics: {
      pe: 24.5,
      pb: 6.8,
      evEbitda: 14.2,
      divYield: 0,
      roe: 27.8,
      debtToEquity: 0.55,
      marketCap: "47,2 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `Dino Polska to operator sieci supermarketów w formacie proximity (bliskości), z ponad 2500 sklepami w Polsce. Spółka została założona w 1999 roku przez Tomasza Biernackiego, który pozostaje większościowym akcjonariuszem (~51%).

**Model biznesowy:**
- Format: supermarkety o powierzchni 350-450 m², zlokalizowane w małych i średnich miastach
- Oferta: 5000 SKU z naciskiem na produkty świeże (mięso, warzywa, nabiał)
- Własne zaplecze: zakład mięsny, centrum dystrybucyjne, flota transportowa
- Ekspansja: 350-400 nowych sklepów rocznie (jak-za-jak model sklepu)

**Przewagi:**
- Jedyny operator tej skali w segmencie proximity w Polsce
- Verticalna integracja (własne mięso, logistyka) zapewnia kontrolę jakości i marży
- Niski koszt otwarcia sklepu (~2 mln zł) z szybkim payback (~3 lata)
- Biały plamy na mapie — wciąż ponad 50% gmin w Polsce bez sklepu Dino`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `Dino utrzymuje imponujące tempo wzrostu, z dwucyfrową dynamiką przychodów i zysku.

**Dane za 2025:**
- Przychody: ~26 mld zł (+20% r/r)
- EBITDA: ~3,3 mld zł (+18% r/r)
- Zysk netto: ~1,9 mld zł (+15% r/r)
- Marża EBITDA: ~12,7%
- Nowe sklepy: ~380 (łącznie >2500)
- LFL (like-for-like): +8%

**Growth drivers:**
Dwucyfrowy wzrost pochodzi z kombinacji nowych sklepów (~12% r/r wzrost sieci) i wzrostu LFL (inflacja + traffic). Marża EBITDA jest stabilna na poziomie 12-13%, co świadczy o skalowalności modelu. Spółka generuje rosnący FCF mimo intensywnego capexu na ekspansję.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `Dino jest wyceniane z premią growth, co jest uzasadnione tempem ekspansji i przewidywalnością modelu.

| Wskaźnik | Dino | Żabka | Biedronka (JM) | Średnia retail |
|---|---|---|---|---|
| P/E | 24,5x | ~22x | 16x | 18x |
| EV/EBITDA | 14,2x | ~12x | 9x | 10x |
| Wzrost przychodów | +20% | +15% | +8% | +10% |
| Marża EBITDA | 12,7% | 8% | 7% | 8% |

**Czynniki wpływające na mnożniki wyceny:**
- Tempo otwarć nowych sklepów oraz dynamika sprzedaży porównywalnej (LFL)
- Poziom marży EBITDA wobec rosnących kosztów pracy i konkurencji dyskontów
- Zwrot z zainwestowanego kapitału (ROIC) i poziom nakładów inwestycyjnych (capex)`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `Dino nie wypłaca dywidendy — cały zysk reinwestuje w ekspansję sieci. Przy ROIC ~25% to optymalna strategia alokacji kapitału. Spółka tworzy wartość szybciej reinwestując zyski niż wypłacając dywidendy.

Oczekujemy, że Dino zacznie wypłacać dywidendę dopiero po osiągnięciu nasycenia rynku (prawdopodobnie po 2030 roku, powyżej 4000 sklepów).`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko nasycenia:** Spółka otwiera 350-400 sklepów rocznie — w pewnym momencie nowe lokalizacje będą kanibalizować istniejące.

**Ryzyko konkurencyjne:** Biedronka, Lidl i Żabka intensywnie rozbudowują sieci, szczególnie w małych miastach.

**Ryzyko kosztowe:** Rosnące koszty pracy (+12% r/r), energii i logistyki mogą erodować marżę.

**Ryzyko key-man:** Tomasz Biernacki kontroluje spółkę i podejmuje kluczowe decyzje. Brak jasnego planu sukcesji.

**Ryzyko regulacyjne:** Podatek od handlu detalicznego, ograniczenia niedzielnego handlu.`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `Dino Polska jest spółką wzrostową z sektora handlu spożywczego, opartą na standaryzowanym formacie sklepów proximity, własnym zapleczu logistycznym i pełnej reinwestycji zysków w rozwój sieci.

**Główne atuty:** skalowalny model otwarć, integracja pionowa (logistyka i zakład mięsny Agro-Rydzyna), wysoka gęstość w mniejszych miejscowościach
**Główne czynniki ryzyka:** rosnąca konkurencja cenowa (Biedronka, Lidl, Żabka), presja na koszty wynagrodzeń, spowolnienie dynamiki LFL i ryzyko nasycenia lokalnego rynku

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "Dino Polska (DNP) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny Dino Polska (DNP): model biznesowy sieci proximity, dane historyczne, dynamika otwarć oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "LPP",
    slug: "lpp",
    name: "LPP",
    title: "Profil fundamentalny LPP — polska grupa odzieżowa na rynkach międzynarodowych",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "LPP S.A. to największa polska grupa odzieżowa zarządzająca markami Reserved, Cropp, House, Mohito i Sinsay w kilkudziesięciu krajach Europy i świata.",
    currentMetrics: {
      pe: 18.2,
      pb: 5.4,
      evEbitda: 10.8,
      divYield: 1.2,
      roe: 29.7,
      debtToEquity: 0.85,
      marketCap: "32,5 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `LPP to polska grupa odzieżowa, właściciel pięciu marek modowych: Reserved (premium casual), Cropp (young fashion), House (streetwear), Mohito (women's fashion) i Sinsay (value fashion). Spółka zarządza ponad 2300 sklepami w 40 krajach.

**Marki i pozycjonowanie:**
- **Sinsay** — motor wzrostu, najszybciej rosnąca marka (~40% r/r), segment value fashion
- **Reserved** — flagowa marka, pozycjonowana jako konkurent Zary, najwyższe przychody
- **Cropp** i **House** — stabilne marki dla młodzieży
- **Mohito** — moda damska, nisza premium-value

**Kluczowe rynki:** Polska (~35% przychodów), Rumunia, Czechy, Węgry, kraje bałtyckie, Bliski Wschód (ekspansja). Po wyjściu z Rosji w 2022 r. spółka z sukcesem przesunęła fokus na Europę Zachodnią i Bliski Wschód.`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `**Dane za rok obrotowy 2024/25 (do stycznia 2025):**
- Przychody: ~20 mld zł (+18% r/r)
- EBITDA: ~4,2 mld zł (+15% r/r)
- Zysk netto: ~1,8 mld zł
- Marża EBITDA: ~21%
- Nowe sklepy: ~300 (głównie Sinsay)

**Segmenty:**
Sinsay odpowiada za ~35% przychodów i rośnie najszybciej (+40% r/r). Reserved generuje ~40% przychodów z umiarkowanym wzrostem (~8% r/r). Cropp, House i Mohito to stabilne ~25%.

Spółka efektywnie zarządza zapasami (rotacja ~80 dni) i generuje rosnący FCF pomimo intensywnego capexu na ekspansję Sinsay.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `LPP jest wyceniane na poziomie zbliżonym do europejskich spółek odzieżowych o podobnym tempie wzrostu.

| Wskaźnik | LPP | Inditex (Zara) | H&M | Średnia sektora |
|---|---|---|---|---|
| P/E | 18,2x | 25x | 18x | 20x |
| EV/EBITDA | 10,8x | 14x | 9x | 11x |
| Marża EBITDA | 21% | 22% | 12% | 16% |
| Wzrost | +18% | +10% | +5% | +10% |

LPP jest tańsze niż Inditex przy wyższym tempie wzrostu. Dyskonto wynika z mniejszej skali i ryzyka geopolitycznego (bliskość rynków wschodnich).`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `LPP prowadzi symboliczną politykę dywidendową — ok. 200 zł/akcję (stopa ~1,2%). Spółka preferuje reinwestycję w ekspansję Sinsay, co przy ROE ~30% jest optymalną strategią.

Dywidenda ma charakter bardziej symboliczny i stanowi niewielką część całkowitego zwrotu dla akcjonariusza (który jest generowany głównie przez wzrost kursu).`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko modowe:** Branża odzieżowa jest cykliczna i podlega zmiennym trendom. Błędna kolekcja może obniżyć marżę.

**Ryzyko walutowe:** Przychody w wielu walutach (PLN, RON, CZK, HUF, EUR), koszty zakupów w USD i CNY.

**Ryzyko geopolityczne:** Bliskość rynków wschodnich (Ukraina, kraje bałtyckie) — ryzyko destabilizacji.

**Ryzyko konkurencyjne:** Intensywna konkurencja ze strony Shein, Temu i fast fashion online.

**Ryzyko ESG:** Branża fast fashion pod rosnącą presją regulacyjną (dyrektywa UE o zrównoważonym tekstyliach).`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `LPP S.A. to polska grupa odzieżowa rozwijająca sieć stacjonarną oraz sprzedaż omnichannel/e-commerce pod pięcioma markami, z wiodącym udziałem wzrostowym marki Sinsay.

**Główne atuty:** rozpoznawalny portfel 5 marek, ekspansja zagraniczna Sinsay, rozwinięta logistyka e-commerce
**Główne czynniki ryzyka:** cykliczność popytu konsumenckiego, silna konkurencja platform ultra-fast fashion, ryzyko walutowe (USD/CNY/EUR) oraz regulacje ESG dla branży tekstylnej

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "LPP — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny LPP S.A.: portfel marek (Reserved, Sinsay, Cropp, House, Mohito), dane historyczne oraz czynniki ryzyka.",
    },
  },
  {
    ticker: "CDR",
    slug: "cd-projekt",
    name: "CD Projekt",
    title: "Profil fundamentalny CD Projekt — studio gier AAA i platforma GOG",
    author: "Zespół Analiz WIGmarkets.pl",
    publishedAt: "2026-02-20",
    updatedAt: "2026-12-16",
    summary: "CD Projekt to polska spółka gamingowa, twórca serii Wiedźmin i Cyberpunk 2077 oraz właściciel platformy dystrybucji cyfrowej GOG.com. Wyniki spółki mają silnie cykliczny charakter uzależniony od kalendarza premier gier AAA.",
    currentMetrics: {
      pe: null,
      pb: 4.5,
      evEbitda: null,
      divYield: 0.5,
      roe: 10.7,
      debtToEquity: 0.02,
      marketCap: "20,8 mld zł",
    },
    sections: [
      {
        id: "profil",
        title: "Profil spółki",
        content: `CD Projekt to polska spółka gamingowa, twórca dwóch flagowych serii: Wiedźmin (The Witcher) i Cyberpunk 2077. Obok studia deweloperskiego, spółka prowadzi GOG.com — platformę dystrybucji cyfrowej gier.

**Pipeline gier:**
- **Polaris (Wiedźmin 4)** — nowa saga Wiedźmina na Unreal Engine 5, w fazie pełnej produkcji
- **Orion (Cyberpunk sequel)** — wczesna faza pre-produkcji
- **Sirius** — spin-off Wiedźmina (studio The Molasses Flood)
- **Hadar** — nowa marka IP (wczesna koncepcja)

**GOG.com:**
Platforma z ok. 3% udziałem w rynku dystrybucji cyfrowej PC (dominuje Steam ~75%). Koncentracja na grach bez DRM i klasyce.

**Przewagi:** Najsilniejszy brand gamingowy w Polsce, globalny zasięg, zero długu, wysoka marża na nowych premierach (>70%).`,
      },
      {
        id: "wyniki",
        title: "Wyniki finansowe",
        content: `CD Projekt jest w fazie inwestycyjnej — pomiędzy dużymi premierami. Wyniki za 2025 odzwierciedlają sprzedaż katalogu (Wiedźmin 3, Cyberpunk 2077 + DLC Phantom Liberty).

**Dane za 2025:**
- Przychody: ~920 mln zł (spadek r/r, brak nowej premiery)
- EBITDA: ~340 mln zł
- Zysk netto: ~280 mln zł
- Gotówka netto: ~1,2 mld zł (zero długu)

**Struktura przychodów:**
- Cyberpunk 2077 + Phantom Liberty: ~55% (tail sales)
- Seria Wiedźmin: ~25%
- GOG.com: ~20%

Kluczowe jest, że CD Projekt generuje zyski nawet pomiędzy premierami dzięki silnej katalogowej sprzedaży. Cyberpunk 2077 sprzedał ponad 30 mln kopii łącznie, Wiedźmin 3 ponad 50 mln.`,
      },
      {
        id: "wycena",
        title: "Wycena",
        content: `Wycena spółek tworzących gry AAA pomiędzy głównymi premierami cechuje się dużymi wahaniami mnożników (takich jak P/E czy EV/EBITDA), ponieważ bieżący zysk pochodzi głównie ze sprzedaży katalogu (back-catalog), natomiast kapitalizacja rynkowa odzwierciedla również oczekiwania wobec przyszłych premier.

| Wskaźnik (orientacyjnie) | CD Projekt | Ubisoft | Take-Two | EA |
|---|---|---|---|---|
| EV/Sales | ~12x | ~1,5x | ~8x | ~5x |

**Kluczowe aktywa obserwowane przez rynek:**
- Projekt Polaris (nowa gra z serii Wiedźmin na silniku Unreal Engine 5)
- Projekt Orion (kolejna gra w uniwersum Cyberpunk)
- Sprzedaż katalogowa (Wiedźmin 3, Cyberpunk 2077 + Phantom Liberty)
- Platforma GOG.com oraz pozycja gotówkowa netto spółki`,
      },
      {
        id: "dywidenda",
        title: "Polityka dywidendowa",
        content: `CD Projekt wypłaca symboliczną dywidendę (1,00 zł/akcję, stopa ~0,5%). Spółka gromadzi gotówkę na finansowanie produkcji nowych gier. Przy braku długu i rosnącej kasie, oczekujemy podwyżki dywidendy po premierze Wiedźmina 4 (est. 2027/2028).`,
      },
      {
        id: "ryzyka",
        title: "Czynniki ryzyka",
        content: `**Ryzyko produkcyjne:** Historia CD Projekt (problemy z Cyberpunk 2077 na premierę) pokazuje, że opóźnienia i jakość przy premierze stanowią kluczowe ryzyko.

**Ryzyko binary outcome:** Wartość spółki jest silnie uzależniona od sukcesu Wiedźmina 4. Rozczarowująca premiera może spowodować spadek kursu o 30-40%.

**Ryzyko technologiczne:** Przejście na Unreal Engine 5 (z własnego REDengine) niesie ryzyko opóźnień i problemów technicznych.

**Ryzyko retencji talentów:** Branża gamingowa zmaga się z odpływem talentów. Utrata kluczowych osób może wpłynąć na jakość gier.

**Ryzyko rynkowe:** Rynek gier AAA staje się coraz bardziej konkurencyjny i kosztowny (budżety >500 mln USD).`,
      },
      {
        id: "podsumowanie",
        title: "Podsumowanie profilu spółki",
        content: `CD Projekt to producent gier AAA o globalnej rozpoznawalności marek (Wiedźmin, Cyberpunk 2077), finansujący produkcję kolejnych tytułów ze środków własnych i sprzedaży katalogu.

**Główne atuty:** silne własne marki IP, mocny bilans (gotówka netto, brak istotnego długu), przychody z katalogu pomiędzy premierami
**Główne czynniki ryzyka:** ryzyko opóźnień i jakości technicznej w dniu premiery, wysoka koncentracja wyników na pojedynczych tytułach AAA, przejście na silnik Unreal Engine 5, rosnące budżety gier

*Materiał ma charakter wyłącznie informacyjno-edukacyjny i opisowy. Nie stanowi rekomendacji inwestycyjnej w rozumieniu przepisów prawa (rozporządzenie MAR).*`,
      },
    ],
    seo: {
      title: "CD Projekt (CDR) — profil fundamentalny | WIGmarkets.pl",
      description: "Profil fundamentalny CD Projekt (CDR): pipeline gier (Polaris, Orion), platforma GOG.com, dane historyczne oraz czynniki ryzyka.",
    },
  },
];

// Helper: get analysis by ticker
export function getAnalysisByTicker(ticker) {
  return ANALYSES.find(a => a.ticker === ticker?.toUpperCase()) || null;
}

// Helper: get analysis by slug
export function getAnalysisBySlug(slug) {
  return ANALYSES.find(a => a.slug === slug) || null;
}

// Helper: list all analyses (summaries only, no full sections)
export function getAnalysesList() {
  return ANALYSES.map(({ ticker, slug, name, title, summary, publishedAt, updatedAt, currentMetrics, seo }) => ({
    ticker, slug, name, title, summary, publishedAt, updatedAt, currentMetrics, seo,
  }));
}
