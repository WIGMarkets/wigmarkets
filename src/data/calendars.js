// Orientacyjne harmonogramy publikacji — oficjalne terminy raportów okresowych emitenci GPW
// ogłaszają w raportach bieżących ESPI (zazwyczaj do końca stycznia danego roku).
export const EARNINGS_CALENDAR = [
  { date: "2027-02-18", ticker: "ORLEN", symbol: "PKN", market: "GPW", report: "Q4 / Roczny 2026 (orientacyjnie)", sector: "Energetyka" },
  { date: "2027-02-24", ticker: "PEKAO", symbol: "PEO", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Banki" },
  { date: "2027-02-25", ticker: "NVIDIA", symbol: "NVDA", market: "USA", report: "Q4 FY2027 (orientacyjnie)", sector: "Półprzewodniki / AI" },
  { date: "2027-02-26", ticker: "ING BSK", symbol: "ING", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Banki" },
  { date: "2027-03-04", ticker: "PKO BP", symbol: "PKO", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Banki" },
  { date: "2027-03-11", ticker: "KGHM", symbol: "KGH", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Surowce" },
  { date: "2027-03-18", ticker: "Dino Polska", symbol: "DNP", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Handel" },
  { date: "2027-03-24", ticker: "XTB", symbol: "XTB", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Finanse" },
  { date: "2027-03-25", ticker: "CD Projekt", symbol: "CDR", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Gaming" },
  { date: "2027-03-26", ticker: "PZU", symbol: "PZU", market: "GPW", report: "Roczny 2026 (orientacyjnie)", sector: "Ubezpieczenia" },
  { date: "2027-04-02", ticker: "LPP", symbol: "LPP", market: "GPW", report: "Roczny 2026/27 (orientacyjnie)", sector: "Odzież" },
  { date: "2027-04-22", ticker: "Alphabet", symbol: "GOOGL", market: "USA", report: "Q1 2027 (orientacyjnie)", sector: "Technologia" },
  { date: "2027-04-23", ticker: "Microsoft", symbol: "MSFT", market: "USA", report: "Q3 FY2027 (orientacyjnie)", sector: "Technologia" },
  { date: "2027-04-29", ticker: "Apple", symbol: "AAPL", market: "USA", report: "Q2 FY2027 (orientacyjnie)", sector: "Technologia" },
  { date: "2027-04-30", ticker: "Amazon", symbol: "AMZN", market: "USA", report: "Q1 2027 (orientacyjnie)", sector: "E-commerce / Cloud" },
];

export const MACRO_CALENDAR = [
  { date: "2027-01-13", region: "Polska", importance: "Wysoka", event: "Decyzja RPP ws. stóp procentowych NBP (orientacyjnie)", consensus: "przed publikacją", previous: "3,75%" },
  { date: "2027-01-15", region: "Polska", importance: "Wysoka", event: "Odczyt inflacji CPI (GUS, finalny za grudzień 2026)", consensus: "przed publikacją", previous: "wg GUS" },
  { date: "2027-01-15", region: "USA", importance: "Wysoka", event: "Inflacja CPI w USA (BLS)", consensus: "przed publikacją", previous: "wg BLS" },
  { date: "2027-01-27", region: "USA", importance: "Wysoka", event: "Decyzja FOMC (Fed) ws. stóp procentowych", consensus: "przed publikacją", previous: "wg Fed" },
  { date: "2027-01-28", region: "Strefa Euro", importance: "Wysoka", event: "Decyzja EBC ws. stóp procentowych", consensus: "przed publikacją", previous: "wg EBC" },
  { date: "2027-02-03", region: "Polska", importance: "Wysoka", event: "Decyzja RPP ws. stóp procentowych NBP (orientacyjnie)", consensus: "przed publikacją", previous: "3,75%" },
  { date: "2027-02-12", region: "Polska", importance: "Średnia", event: "Wstępny szacunek PKB Polski (Q4 2026, GUS)", consensus: "przed publikacją", previous: "wg GUS" },
  { date: "2027-02-15", region: "Polska", importance: "Wysoka", event: "Odczyt inflacji CPI za styczeń 2027 (GUS)", consensus: "przed publikacją", previous: "wg GUS" },
  { date: "2027-03-03", region: "Polska", importance: "Wysoka", event: "Posiedzenie RPP i projekcja inflacji NBP (orientacyjnie)", consensus: "przed publikacją", previous: "3,75%" },
  { date: "2027-03-17", region: "USA", importance: "Wysoka", event: "Decyzja FOMC i projekcje makroekonomiczne Fed", consensus: "przed publikacją", previous: "wg Fed" },
];

export const MACRO_HISTORY_PL = [
  { year: "2021", cpi: "5,1%", nbpEnd: "1,75%", gdp: "+6,9%" },
  { year: "2022", cpi: "14,4%", nbpEnd: "6,75%", gdp: "+5,3%" },
  { year: "2023", cpi: "11,4%", nbpEnd: "5,75%", gdp: "+0,1%" },
  { year: "2024", cpi: "3,6%", nbpEnd: "5,75%", gdp: "+2,9%" },
  { year: "2025", cpi: "3,6%", nbpEnd: "4,00%", gdp: "+3,8%" },
  { year: "2026 (szac.)", cpi: "~3,2% (szac.)", nbpEnd: "3,75%", gdp: "przed komunikatem GUS" },
];

export const IPO_CALENDAR = [
  {
    company: "Diagnostyka S.A.",
    ticker: "DIA",
    year: "2025",
    status: "Zrealizowane (GPW)",
    ipoPrice: "105,00 zł",
    offerValue: "1,7 mld zł",
    note: "Jeden z największych debiutów medycznych na GPW w Warszawie.",
  },
  {
    company: "Żabka Group S.A.",
    ticker: "ZAB",
    year: "2024",
    status: "Zrealizowane (GPW)",
    ipoPrice: "21,50 zł",
    offerValue: "6,45 mld zł",
    note: "Największe IPO na GPW od czasu debiutu Allegro.",
  },
  {
    company: "Murapol S.A.",
    ticker: "MUR",
    year: "2023",
    status: "Zrealizowane (GPW)",
    ipoPrice: "33,00 zł",
    offerValue: "406 mln zł",
    note: "Debiut jednego z największych deweloperów mieszkaniowych.",
  },
  {
    company: "Allegro.eu S.A.",
    ticker: "ALE",
    year: "2020",
    status: "Zrealizowane (GPW)",
    ipoPrice: "43,00 zł",
    offerValue: "9,2 mld zł",
    note: "Historycznie największy debiut na Giełdzie Papierów Wartościowych w Warszawie.",
  },
];
