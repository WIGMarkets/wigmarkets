export const PERSONAL_FINANCE_DATA = {
  lastUpdated: "2026-12-16",
  nbpRates: [
    { name: "Stopa referencyjna NBP", value: 3.75, note: "Główna stopa polityki pieniężnej RPP (obowiązuje od marca 2026 r.)" },
    { name: "Stopa lombardowa NBP", value: 4.25, note: "Maksymalny koszt pożyczki pod zastaw papierów w NBP" },
    { name: "Stopa depozytowa NBP", value: 3.25, note: "Oprocentowanie depozytów jednodniowych banków w NBP" },
  ],
  moneyMarketRates: [
    { name: "WIBOR 1M (orientacyjnie)", value: 3.88, note: "Wskaźnik referencyjny GPW Benchmark dla pożyczek 1-miesięcznych" },
    { name: "WIBOR 3M (orientacyjnie)", value: 3.86, note: "Częsta baza dla kredytów hipotecznych i obligacji Catalyst" },
    { name: "WIBOR 6M (orientacyjnie)", value: 3.75, note: "Baza dla części kredytów hipotecznych ze zmiennym oprocentowaniem" },
    { name: "POLSTR (orientacyjnie)", value: 3.65, note: "Docelowy wskaźnik stopy wolnej od ryzyka (RFR) oparty na depozytach O/N — następca WIBOR" },
  ],
  savingsComparison: [
    {
      product: "Obligacje skarbowe EDO (10 lat)",
      rateRange: "5,35% (1. rok, emisja XII 2026), potem CPI + 2,00%",
      tax: "19% Belki (lub 0% na IKE-Obligacje po spełnieniu warunków)",
      risk: "Bardzo niskie (zobowiązanie Skarbu Państwa)",
      link: "/obligacje/edo",
    },
    {
      product: "Obligacje skarbowe TOS (3 lata)",
      rateRange: "4,40% stałe (emisja XII 2026, roczna kapitalizacja)",
      tax: "19% Belki (lub 0% na IKE-Obligacje po spełnieniu warunków)",
      risk: "Bardzo niskie (zobowiązanie Skarbu Państwa)",
      link: "/obligacje/tos",
    },
    {
      product: "Konta oszczędnościowe (promocyjne)",
      rateRange: "ok. 3,50% – 5,50% (zwykle limity kwotowe i czasowe)",
      tax: "19% Belki pobierane automatycznie przez bank",
      risk: "Bardzo niskie (BFG do równowartości 100 tys. EUR)",
      link: "/kalkulatory/lokata-vs-obligacje",
    },
    {
      product: "Lokaty terminowe (3–12 mies.)",
      rateRange: "ok. 3,00% – 4,50%",
      tax: "19% Belki pobierane automatycznie przez bank",
      risk: "Bardzo niskie (BFG do równowartości 100 tys. EUR)",
      link: "/kalkulatory/lokata-vs-obligacje",
    },
    {
      product: "ETF obligacji krótkoterminowych (ETFBCASH)",
      rateRange: "Zbliżone do stawek rynku pieniężnego (minus TER 0,30%)",
      tax: "19% przy sprzedaży (lub 0% na IKE/IKZE/OKI po spełnieniu warunków)",
      risk: "Niskie (ryzyko rynkowe stóp procentowych, notowane na GPW)",
      link: "/etf/etfbcash",
    },
  ],
};
