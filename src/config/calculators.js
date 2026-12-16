export const CALCULATORS_CATALOG = [
  {
    slug: "ike-ikze-oki",
    path: "/kalkulator-ike-ikze-oki",
    title: "Kalkulator IKE, IKZE i OKI 2027",
    shortDesc: "Porównanie korzyści podatkowych IKE, IKZE (limity 2026/2027), zwykłego konta z 19% Belką oraz nowego OKI 2027.",
    category: "Podatki i emerytura",
    dataAsOf: "grudzień 2026 (stan na 16.12.2026)",
    sources: [
      { label: "MRPiPS (limity IKE/IKZE)", url: "https://www.gov.pl/web/rodzina" },
      { label: "ISAP Sejm (ustawa o OKI / PIT)", url: "https://isap.sejm.gov.pl/" },
      { label: "Podatki.gov.pl (MF)", url: "https://www.podatki.gov.pl/" },
    ],
    seoTitle: "Kalkulator IKE, IKZE i OKI 2027 — podatek | WIGmarkets.pl",
    seoDescription: "Porównaj zysk netto na IKE, IKZE, OKI 2027 i zwykłym koncie maklerskim.",
    faq: [],
  },
  {
    slug: "obligacje-skarbowe",
    path: "/kalkulatory/obligacje-skarbowe",
    title: "Kalkulator obligacji skarbowych (EDO, COI, TOS, ROR)",
    shortDesc: "Oblicz zysk brutto i netto z detalicznych obligacji Skarbu Państwa z uwzględnieniem inflacji, podatku Belki lub konta IKE.",
    category: "Oszczędności i obligacje",
    dataAsOf: "emisja grudzień 2026 (stan na 16.12.2026)",
    sources: [
      { label: "ObligacjeSkarbowe.pl (MF)", url: "https://www.obligacjeskarbowe.pl/" },
      { label: "NBP (stopa referencyjna)", url: "https://nbp.pl/" },
      { label: "GUS (wskaźniki CPI)", url: "https://stat.gov.pl/" },
    ],
    seoTitle: "Kalkulator obligacji skarbowych EDO, COI, TOS | WIGmarkets.pl",
    seoDescription: "Symulator zysku z obligacji skarbowych EDO, COI, TOS i ROR: uwzględnia ścieżkę inflacji CPI, kapitalizację odsetek, 19% podatek Belki oraz wariant IKE-Obligacje.",
    faq: [
      {
        question: "Czy od obligacji skarbowych na IKE płaci się podatek Belki?",
        answer: "Nie. Jeśli kupujesz obligacje skarbowe w ramach konta IKE-Obligacje i dotrzymasz warunków wypłaty po 60. roku życia, zysk jest w 100% zwolniony z 19% podatku od zysków kapitałowych.",
      },
      {
        question: "Które obligacje mają roczną kapitalizację odsetek?",
        answer: "Roczną kapitalizację odsetek (procent składany) posiadają serie EDO (10-letnie), TOS (3-letnie) oraz rodzinne ROS i ROD.",
      },
    ],
  },
  {
    slug: "procent-skladany",
    path: "/kalkulatory/procent-skladany",
    title: "Kalkulator procentu składanego",
    shortDesc: "Symulacja wzrostu kapitału przy regularnych dopłatach miesięcznych, z opcją 19% podatku Belki przy wypłacie końcowej.",
    category: "Giełda i inwestycje",
    dataAsOf: "grudzień 2026 (stan na 16.12.2026)",
    sources: [
      { label: "Podatki.gov.pl (podatek 19% PIT)", url: "https://www.podatki.gov.pl/" },
    ],
    seoTitle: "Kalkulator procentu składanego z dopłatami | WIGmarkets.pl",
    seoDescription: "Oblicz kapitał końcowy z procentu składanego przy regularnych miesięcznych dopłatach, wybranej stopie zwrotu oraz uwzględnieniu 19% podatku Belki.",
    faq: [
      {
        question: "Jak działa procent składany na giełdzie i w ETF?",
        answer: "Procent składany polega na reinwestowaniu wypracowanych zysków i dywidend, dzięki czemu w kolejnych latach zysk pracuje również na wcześniej wypracowane odsetki.",
      },
    ],
  },
  {
    slug: "podatek-belki-pit-38",
    path: "/kalkulatory/podatek-belki-pit-38",
    title: "Kalkulator podatku Belki (PIT-38)",
    shortDesc: "Oblicz podatek 19% od sprzedaży akcji i ETF, dopłatę od dywidend zagranicznych (WHT) oraz odliczenie straty z lat ubiegłych.",
    category: "Podatki i emerytura",
    dataAsOf: "grudzień 2026 (stan prawny na 16.12.2026)",
    sources: [
      { label: "Podatki.gov.pl (PIT-38)", url: "https://www.podatki.gov.pl/" },
      { label: "ISAP Sejm (ustawa o PIT)", url: "https://isap.sejm.gov.pl/" },
      { label: "NBP (kursy średnie D-1)", url: "https://nbp.pl/" },
    ],
    seoTitle: "Kalkulator podatku Belki i PIT-38 (19%) | WIGmarkets.pl",
    seoDescription: "Policz podatek 19% do PIT-38: zysk ze sprzedaży akcji i ETF, rozliczenie straty z poprzednich lat oraz dopłatę podatku od dywidend zagranicznych.",
    faq: [
      {
        question: "Ile wynosi podatek Belki od akcji i dywidend?",
        answer: "W Polsce standardowa stawka podatku od zysków kapitałowych wynosi 19% zarówno od zysku ze sprzedaży papierów wartościowych (PIT-38), jak i od dywidend.",
      },
      {
        question: "Jak odliczyć stratę giełdową z poprzednich lat w PIT-38?",
        answer: "Zgodnie z art. 9 ust. 3 ustawy o PIT stratę z danego roku podatkowego można rozliczyć w ciągu 5 kolejnych lat — do 50% jej wysokości w jednym roku albo jednorazowo do 100% straty (maksymalnie 5 mln zł w jednym roku podatkowym).",
      },
    ],
  },
  {
    slug: "kredyt-hipoteczny",
    path: "/kalkulatory/kredyt-hipoteczny",
    title: "Kalkulator kredytu hipotecznego i nadpłat",
    shortDesc: "Oblicz ratę równą lub malejącą, całkowity koszt odsetek oraz oszczędność z jednorazowej lub comiesięcznej nadpłaty kredytu.",
    category: "Kredyty",
    dataAsOf: "grudzień 2026 (stan prawny na 16.12.2026)",
    sources: [
      { label: "UOKiK (kredyt hipoteczny)", url: "https://uokik.gov.pl/" },
      { label: "NBP (stopy procentowe)", url: "https://nbp.pl/" },
      { label: "GPW Benchmark (WIBOR/POLSTR)", url: "https://gpwbenchmark.pl/" },
    ],
    seoTitle: "Kalkulator kredytu hipotecznego i nadpłat | WIGmarkets.pl",
    seoDescription: "Policz wysokość raty kredytu hipotecznego (równe i malejące) oraz sprawdź, ile odsetek i miesięcy zaoszczędzisz dzięki regularnej nadpłacie.",
    faq: [
      {
        question: "Czy nadpłata kredytu hipotecznego bardziej opłaca się ze skróceniem okresu?",
        answer: "Skrócenie okresu kredytowania przy zachowaniu dotychczasowej raty przynosi najwyższą oszczędność na odsetkach, ponieważ kapitał spłacany jest najszybciej.",
      },
    ],
  },
  {
    slug: "dywidendowy",
    path: "/kalkulatory/dywidendowy",
    title: "Kalkulator dochodu z dywidend (DRIP)",
    shortDesc: "Symulator portfela dywidendowego: miesięczny dochód pasywny, reinwestycja dywidend oraz wpływ wzrostu wypłat r/r.",
    category: "Giełda i inwestycje",
    dataAsOf: "grudzień 2026 (limity IKE/IKZE na 16.12.2026)",
    sources: [
      { label: "Podatki.gov.pl (podatek 19%)", url: "https://www.podatki.gov.pl/" },
      { label: "MRPiPS (limity IKE/IKZE)", url: "https://www.gov.pl/web/rodzina" },
      { label: "ESPI KNF (uchwały dywidendowe)", url: "https://espi.knf.gov.pl/" },
    ],
    seoTitle: "Kalkulator dywidendowy — dochód pasywny | WIGmarkets.pl",
    seoDescription: "Oblicz przyszły roczny i miesięczny dochód pasywny z dywidend na GPW oraz z ETF-ów z uwzględnieniem reinwestycji i podatku 19%.",
    faq: [
      {
        question: "Czy dywidendy na IKE/IKZE są zwolnione z 19% podatku?",
        answer: "Dywidendy od polskich spółek GPW wypłacane na IKE i IKZE trafiają na konto w pełnej kwocie brutto (bez potrącania 19% podatku Belki).",
      },
    ],
  },
  {
    slug: "lokata-vs-obligacje",
    path: "/kalkulatory/lokata-vs-obligacje",
    title: "Kalkulator: Lokata bankowa vs Obligacje skarbowe",
    shortDesc: "Bezpośrednie porównanie zysku netto z lokaty terminowej oraz obligacji TOS, COI i EDO w wybranym horyzoncie.",
    category: "Oszczędności i obligacje",
    dataAsOf: "emisja grudzień 2026 (stan na 16.12.2026)",
    sources: [
      { label: "ObligacjeSkarbowe.pl (MF)", url: "https://www.obligacjeskarbowe.pl/" },
      { label: "GUS (inflacja CPI)", url: "https://stat.gov.pl/" },
      { label: "BFG (gwarancje lokat)", url: "https://www.bfg.pl/" },
    ],
    seoTitle: "Lokata czy obligacje skarbowe — kalkulator | WIGmarkets.pl",
    seoDescription: "Sprawdź co bardziej się opłaca w horyzoncie 1–10 lat: lokata bankowa czy obligacje Skarbu Państwa TOS, COI lub EDO po podatku Belki.",
    faq: [
      {
        question: "Czym różni się opodatkowanie obligacji TOS i EDO od odnawianej lokaty?",
        answer: "Na lokacie odnawianej co roku podatek Belki (19%) pobierany jest co rok od naliczonych odsetek, co zmniejsza kapitał pracujący w kolejnym roku. W obligacjach TOS i EDO podatek pobierany jest dopiero przy wykupie, jednak wcześniejszy wykup wiąże się z opłatą (1 zł/szt. dla TOS, 3 zł/szt. dla EDO).",
      },
    ],
  },
  {
    slug: "inflacja",
    path: "/kalkulatory/inflacja",
    title: "Kalkulator inflacji GUS (2015–2025 + szacunek 2026)",
    shortDesc: "Sprawdź orientacyjną zmianę siły nabywczej pieniądza na podstawie historycznych wskaźników CPI GUS (2015–2025) oraz szacunku dla 2026 r.",
    category: "Oszczędności i obligacje",
    dataAsOf: "grudzień 2026 (dane GUS 2015–2025 + szacunek 2026, stan na 16.12.2026)",
    sources: [
      { label: "GUS (wskaźniki cen towarów i usług CPI)", url: "https://stat.gov.pl/" },
    ],
    seoTitle: "Kalkulator inflacji w Polsce (GUS) | WIGmarkets.pl",
    seoDescription: "Oblicz skumulowaną inflację w Polsce w latach 2015–2025 według oficjalnych danych GUS (plus szacunek za 2026 r.) oraz spadek siły nabywczej oszczędności.",
    faq: [
      {
        question: "Jak liczona jest skumulowana inflacja w kalkulatorze?",
        answer: "Skumulowana inflacja jest iloczynem rocznych wskaźników CPI GUS dla wybranych lat: (1 + r1) × (1 + r2) × ... − 1.",
      },
    ],
  },
];

export function getCalculatorBySlug(slug) {
  return CALCULATORS_CATALOG.find((c) => c.slug === slug) || null;
}
