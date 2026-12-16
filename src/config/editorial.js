/**
 * Centralna konfiguracja redakcyjna i E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness).
 *
 * UWAGA: Profile autorów poniżej mają flagę `isTemplate: true` — przed finalną publikacją
 * podmień imiona, bio, doświadczenie i linki `sameAs` na docelowe dane członków zespołu.
 */

export const PUBLISHER = {
  name: "WIGmarkets.pl",
  legalEntity: "Redakcja WIGmarkets.pl",
  url: "https://wigmarkets.pl",
  email: "redakcja@wigmarkets.pl",
  foundedYear: 2025,
  city: "Warszawa",
  country: "Polska",
  mission:
    "Dostarczanie polskim inwestorom indywidualnym rzetelnych, przejrzystych i niezależnych danych rynkowych o GPW, rynkach zagranicznych, walutach, obligacjach i podatkach — w jednym szybkim narzędziu.",
  editorialPolicy:
    "Wszystkie treści edukacyjne i analizy przechodzą weryfikację merytoryczną źródeł (sprawozdania ESPI/EBI, dane GPW, NBP, GUS, Ministerstwo Finansów). Błędy merytoryczne korygujemy niezwłocznie z adnotacją o dacie aktualizacji.",
};

export const AUTHORS = [
  {
    slug: "marek-kowalczyk",
    name: "Marek Kowalczyk",
    role: "Redaktor Naczelny · Analityk Rynku GPW",
    credentials: "Doświadczenie na rynku kapitałowym od 2016 r., licencja doradcy inwestycyjnego (w trakcie / przykładowe kwalifikacje)",
    experienceYears: 10,
    specialties: ["GPW", "WIG20 / mWIG40", "Sentyment rynkowy", "Analiza makroekonomiczna"],
    bio: "Od dekady śledzi polski rynek kapitałowy, sprawozdawczość ESPI oraz przepływy kapitału między dużymi i średnimi spółkami na GPW. W WIGmarkets.pl odpowiada za linię redakcyjną, metodologię indeksu Fear & Greed oraz codzienne podsumowania sesji.",
    sameAs: ["https://www.linkedin.com", "https://x.com"],
    isTemplate: true,
  },
  {
    slug: "anna-zielinska",
    name: "Anna Zielińska",
    role: "Analityk Fundamentalny · Spółki Dywidendowe",
    credentials: "Absolwentka SGH (Finanse i Rachunkowość), specjalizacja wycena przedsiębiorstw",
    experienceYears: 8,
    specialties: ["Analiza fundamentalna", "Sprawozdania finansowe", "Polityka dywidendowa", "Wskaźniki P/E, EV/EBITDA, ROE"],
    bio: "Specjalizuje się w analizie fundamentalnej spółek notowanych na GPW, ze szczególnym uwzględnieniem sektora bankowego, energetycznego i spółek dywidendowych. Tworzy raporty fundamentalne oraz autorskie opracowania sezonowe.",
    sameAs: ["https://www.linkedin.com"],
    isTemplate: true,
  },
  {
    slug: "tomasz-nowakowski",
    name: "Tomasz Nowakowski",
    role: "Ekspert ds. ETF, Podatków (PIT-38 / IKE / IKZE / OKI) i Obligacji",
    credentials: "Praktyk inwestowania pasywnego, autor poradników podatkowych i kalkulatorów",
    experienceYears: 7,
    specialties: ["Fundusze ETF UCITS", "IKE / IKZE / OKI", "Podatek Belki i PIT-38", "Obligacje Skarbowe"],
    bio: "Pomaga inwestorom indywidualnym optymalizować podatkowo budowę długoterminowego portfela (IKE, IKZE, OKI 2027) oraz dobierać tanie fundusze ETF i obligacje detaliczne Skarbu Państwa.",
    sameAs: ["https://www.linkedin.com", "https://x.com"],
    isTemplate: true,
  },
];

export function getAuthorBySlug(slug) {
  return AUTHORS.find((a) => a.slug === slug) || AUTHORS[0];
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
