/**
 * Centralna konfiguracja informacyjna, dane administratora serwisu i E-E-A-T.
 * Status obecny: niekomercyjny projekt informacyjno-edukacyjny (0 zł przychodu, brak reklam/płatności).
 */

export const OPERATOR = {
  // Przed uruchomieniem jakiejkolwiek monetyzacji (reklamy, afiliacja, płatności):
  // TODO [UZUPEŁNIJ przed monetyzacją: pełna nazwa firmy lub JDG/sp. z o.o., adres siedziby/wirtualnego biura, NIP/KRS/CEIDG]
  name: "Administrator niezależnego, niekomercyjnego projektu edukacyjnego WIGmarkets.pl (osoba fizyczna nieprowadząca działalności gospodarczej)",
  address: "Polska (kontakt we wszystkich sprawach prawnych, RODO i DSA: wigmarkets.kontakt@gmail.com; dane korespondencyjne udostępniane uprawnionym podmiotom w toku korespondencji)",
  taxAndRegistry: "Projekt niekomercyjny — nieprowadzący działalności gospodarczej (brak reklam, linków afiliacyjnych i usług płatnych)",
  email: "wigmarkets.kontakt@gmail.com",
  phone: "Kontakt wyłącznie elektroniczny: wigmarkets.kontakt@gmail.com",
  legalUpdatedAt: "2026-12-16",
};

export const PUBLISHER = {
  name: "WIGmarkets.pl",
  legalEntity: `${OPERATOR.name} — administrator niezależnego serwisu informacyjno-edukacyjnego WIGmarkets.pl`,
  url: "https://wigmarkets.pl",
  logo: "https://wigmarkets.pl/logo-publisher.png",
  email: OPERATOR.email,
  foundedYear: 2025,
  city: "Warszawa",
  country: "Polska",
  mission:
    "Dostarczanie polskim inwestorom indywidualnym przejrzystych, niezależnych danych orientacyjnych i narzędzi edukacyjnych o GPW, rynkach zagranicznych, walutach, obligacjach i podatkach — w jednym szybkim serwisie.",
  editorialPolicy:
    "Materiały edukacyjne, kalkulatory i opracowania rynkowe przygotowywane są w oparciu o publiczne, weryfikowalne źródła pierwotne: oficjalne tabele kursowe NBP, publikacje GUS, obwieszczenia MRPiPS, listy emisyjne Ministerstwa Finansów oraz publiczne raporty emitentów GPW. Zgłoszone nieścisłości merytoryczne korygujemy niezwłocznie z podaniem daty aktualizacji. Serwis ma charakter informacyjno-edukacyjny i nie stanowi dziennika ani czasopisma w rozumieniu Prawa prasowego ani rekomendacji inwestycyjnej MAR.",
  correctionPolicy:
    `Zauważyłeś nieścisłość w danych spółki, dywidendzie lub kalkulatorze? Napisz na adres ${OPERATOR.email}, podając ticker lub adres URL podstrony — zgłoszenia weryfikujemy w źródłach pierwotnych.`,
  dataSources: [
    "Giełda Papierów Wartościowych w Warszawie S.A. (gpw.pl) — publiczne informacje o składzie indeksów i emitentach (WIGmarkets.pl nie jest podmiotem powiązanym z GPW S.A.)",
    "Oficjalny system raportowania ESPI KNF (espi.knf.gov.pl) oraz zewnętrzne kanały RSS — agregacja nagłówków z bezpośrednimi linkami do źródeł",
    "Narodowy Bank Polski (api.nbp.pl) — oficjalne tabele kursowe A i C oraz decyzje RPP ws. stóp procentowych",
    "Ministerstwo Finansów, MRPiPS i GUS — listy emisyjne obligacji skarbowych, limity IKE/IKZE/OKI oraz wskaźniki CPI i PKB",
    "Zewnętrzne dostawy notowań opóźnionych o min. 15 minut (Yahoo Finance / Stooq) — wyłącznie do celów informacyjno-poglądowych",
  ],
};

export const AUTHORS = [
  {
    slug: "redakcja-gpw",
    name: "Zespół Rynków GPW",
    schemaType: "Organization",
    role: "Dział Rynków, Indeksów i Sentymentu",
    credentials: "Opracowania statystyczne indeksów GPW, monitoring publicznych komunikatów oraz metodologia Indeksu Nastrojów Rynku Akcji",
    specialties: ["GPW", "WIG20 / mWIG40 / sWIG80", "Indeks Nastrojów Rynku Akcji", "Komunikaty ESPI/EBI", "Podsumowania sesji"],
    bio: "Zespół merytoryczny WIGmarkets.pl przygotowujący podsumowania sesji giełdowych, zestawienia makroekonomiczne oraz metodologię autorskiego Indeksu Nastrojów Rynku Akcji.",
    sameAs: [],
    isTemplate: false,
  },
  {
    slug: "zespol-analiz-fundamentalnych",
    name: "Zespół Analiz Fundamentalnych",
    schemaType: "Organization",
    role: "Dział Profili Spółek i Dywidend GPW",
    credentials: "Opisowa analiza publicznych sprawozdań finansowych emitentów GPW (przychody, EBITDA, zysk netto, FCF), historycznych wskaźników (P/E, P/B, ROE) oraz polityk dywidendowych — bez rekomendacji cenowych",
    specialties: ["Analiza opisowa", "Sprawozdania finansowe", "Historia dywidend", "Wskaźniki P/E, EV/EBITDA, ROE"],
    bio: "Zespół WIGmarkets.pl opracowujący profile fundamentalne największych spółek GPW, zestawienia historycznych dywidend oraz poradniki czytania sprawozdań finansowych (wyłącznie w celach edukacyjnych, bez wyznaczania cen docelowych i rekomendacji inwestycyjnych).",
    sameAs: [],
    isTemplate: false,
  },
  {
    slug: "zespol-edukacji-i-podatkow",
    name: "Zespół Edukacji i Podatków",
    schemaType: "Organization",
    role: "Dział ETF, Obligacji Skarbowych i Kalkulatorów",
    credentials: "Opracowania edukacyjne i kalkulatory poglądowe na podstawie ustaw o PIT, IKE/IKZE i OKI (Dz.U. 2026 poz. 1098), listów emisyjnych MF oraz dokumentów KID funduszy ETF",
    specialties: ["Fundusze ETF UCITS", "IKE / IKZE / OKI", "Podatek Belki i PIT-38", "Obligacje Skarbowe"],
    bio: "Zespół WIGmarkets.pl tworzący poradniki inwestowania długoterminowego i pasywnego, kalkulatory poglądowe (IKE, IKZE, OKI 2027, PIT-38) oraz bazę funduszy ETF i detalicznych obligacji Skarbu Państwa.",
    sameAs: [],
    isTemplate: false,
  },
];

const LEGACY_AUTHOR_MAP = {
  "marek-kowalczyk": "redakcja-gpw",
  "anna-zielinska": "zespol-analiz-fundamentalnych",
  "tomasz-nowakowski": "zespol-edukacji-i-podatkow",
};

export function findAuthorBySlugStrict(slug) {
  if (!slug) return null;
  return AUTHORS.find((a) => a.slug === slug) || null;
}

export function getAuthorBySlug(slug) {
  const mapped = LEGACY_AUTHOR_MAP[slug] || slug;
  return AUTHORS.find((a) => a.slug === mapped) || AUTHORS[0];
}

export function getAuthorForCategory(category) {
  switch (category) {
    case "analiza":
      return AUTHORS[1];
    case "strategia":
      return AUTHORS[2];
    case "podstawy":
    default:
      return AUTHORS[0];
  }
}

export function getAuthorForAnalysis() {
  return AUTHORS[1];
}

export function buildPublisherJsonLd() {
  return {
    "@type": "Organization",
    "@id": `${PUBLISHER.url}/#organization`,
    name: PUBLISHER.name,
    url: PUBLISHER.url,
    logo: {
      "@type": "ImageObject",
      url: PUBLISHER.logo,
      width: 512,
      height: 512,
    },
  };
}

export function buildAuthorJsonLd(authorObj) {
  const a = authorObj || AUTHORS[0];
  return {
    "@type": a.schemaType || "Organization",
    name: `${a.name} — WIGmarkets.pl`,
    url: `${PUBLISHER.url}/autor/${a.slug}`,
  };
}
