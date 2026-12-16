/**
 * Centralna konfiguracja redakcyjna i E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness).
 */

export const PUBLISHER = {
  name: "WIGmarkets.pl",
  legalEntity: "Redakcja WIGmarkets.pl — niezależny serwis informacyjno-analityczny",
  url: "https://wigmarkets.pl",
  logo: "https://wigmarkets.pl/logo-publisher.png",
  email: "redakcja@wigmarkets.pl",
  foundedYear: 2025,
  city: "Warszawa",
  country: "Polska",
  mission:
    "Dostarczanie polskim inwestorom indywidualnym rzetelnych, przejrzystych i niezależnych danych rynkowych o GPW, rynkach zagranicznych, walutach, obligacjach i podatkach — w jednym szybkim narzędziu.",
  editorialPolicy:
    "Wszystkie treści edukacyjne, kalkulatory i opracowania rynkowe przygotowywane są w oparciu o weryfikowalne źródła pierwotne: raporty okresowe i bieżące ESPI/EBI, dane GPW w Warszawie, oficjalne tabele NBP, publikacje GUS oraz akty prawne Ministerstwa Finansów. Błędy merytoryczne korygujemy niezwłocznie z wyraźną datą aktualizacji.",
  correctionPolicy:
    "Zauważyłeś nieścisłość w danych spółki, dywidendzie lub kalkulatorze? Napisz na redakcja@wigmarkets.pl, podając ticker lub adres URL — każdą korektę weryfikujemy w źródłach pierwotnych w ciągu 48 godzin.",
  dataSources: [
    "Giełda Papierów Wartościowych w Warszawie (GPW) — lista emitentów i skład indeksów",
    "System raportowania ESPI / EBI — raporty bieżące i okresowe spółek publicznych",
    "Narodowy Bank Polski (NBP) — oficjalne tabele kursowe A i C oraz stopy procentowe",
    "Ministerstwo Finansów i GUS — parametry obligacji skarbowych, limity IKE/IKZE/OKI i wskaźniki CPI",
    "Yahoo Finance / Stooq — serie historyczne OHLC i dane rynkowe",
  ],
};

export const AUTHORS = [
  {
    slug: "redakcja-gpw",
    name: "Redakcja Rynku GPW",
    schemaType: "Organization",
    role: "Dział Rynków, Indeksów i Sentymentu GPW",
    credentials: "Bieżący monitoring notowań GPW, komunikatów ESPI/EBI, indeksów WIG20/mWIG40/sWIG80 oraz składowych GPW Fear & Greed Index",
    specialties: ["GPW", "WIG20 / mWIG40 / sWIG80", "Sentyment rynkowy", "Komunikaty ESPI/EBI", "Podsumowania sesji"],
    bio: "Zespół redakcyjny WIGmarkets.pl odpowiedzialny za codzienne podsumowania sesji na Giełdzie Papierów Wartościowych w Warszawie, weryfikację komunikatów ESPI/EBI, metodologię wskaźnika GPW Fear & Greed oraz opracowania makroekonomiczne.",
    sameAs: [],
    isTemplate: false,
  },
  {
    slug: "zespol-analiz-fundamentalnych",
    name: "Zespół Analiz Fundamentalnych",
    schemaType: "Organization",
    role: "Dział Analiz Spółek i Dywidend GPW",
    credentials: "Analiza sprawozdań finansowych emitentów GPW (przychody, EBITDA, zysk netto, FCF), wskaźników wyceny (P/E, P/B, EV/EBITDA, ROE) oraz polityk dywidendowych",
    specialties: ["Analiza fundamentalna", "Sprawozdania finansowe", "Polityka dywidendowa", "Wskaźniki P/E, EV/EBITDA, ROE"],
    bio: "Zespół WIGmarkets.pl przygotowujący przekrojowe opracowania fundamentalne największych spółek GPW, bazę historii dywidend, zestawienia sektorowe oraz poradniki z zakresu czytania raportów okresowych.",
    sameAs: [],
    isTemplate: false,
  },
  {
    slug: "zespol-edukacji-i-podatkow",
    name: "Zespół Edukacji i Podatków",
    schemaType: "Organization",
    role: "Dział ETF, Obligacji Skarbowych i Podatków Inwestora",
    credentials: "Opracowania metodyczne i kalkulatory na podstawie ustaw o IKE/IKZE/OKI, ordynacji podatkowej (PIT-38), listów emisyjnych MF oraz kart KID funduszy ETF UCITS",
    specialties: ["Fundusze ETF UCITS", "IKE / IKZE / OKI", "Podatek Belki i PIT-38", "Obligacje Skarbowe"],
    bio: "Zespół WIGmarkets.pl tworzący poradniki inwestowania długoterminowego i pasywnego, kalkulatory podatkowe (IKE, IKZE, OKI 2027, PIT-38) oraz bazę funduszy ETF i detalicznych obligacji Skarbu Państwa.",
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
