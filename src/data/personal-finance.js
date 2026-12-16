export const PERSONAL_FINANCE_DATA = {
  lastUpdated: "2026-12-15",
  nbpRates: [
    { name: "Stopa referencyjna NBP", value: 5.25, note: "Główna stopa polityki pieniężnej RPP" },
    { name: "Stopa lombardowa NBP", value: 5.75, note: "Maksymalny koszt pożyczki pod zastaw papierów" },
    { name: "Stopa depozytowa NBP", value: 4.75, note: "Oprocentowanie depozytów jednodniowych banków w NBP" },
  ],
  moneyMarketRates: [
    { name: "WIBOR 1M", value: 5.38, note: "Stawka referencyjna dla pożyczek 1-miesięcznych" },
    { name: "WIBOR 3M", value: 5.34, note: "Najczęstsza baza dla kredytów hipotecznych i obligacji Catalyst" },
    { name: "WIBOR 6M", value: 5.28, note: "Baza dla części kredytów hipotecznych ze zmiennym oprocentowaniem" },
    { name: "POLSTR / WIRON", value: 4.98, note: "Wskaźnik oparty na rzeczywistych depozytach O/N" },
  ],
  savingsComparison: [
    {
      product: "Obligacje skarbowe EDO (10 lat)",
      rateRange: "6,25% (1. rok), potem CPI + 2,00%",
      tax: "19% Belki (lub 0% na IKE-Obligacje)",
      risk: "Bardzo niskie (gwarancja Skarbu Państwa)",
      link: "/obligacje/edo",
    },
    {
      product: "Obligacje skarbowe TOS (3 lata)",
      rateRange: "5,65% stałe (roczna kapitalizacja)",
      tax: "19% Belki (lub 0% na IKE-Obligacje)",
      risk: "Bardzo niskie (gwarancja Skarbu Państwa)",
      link: "/obligacje/tos",
    },
    {
      product: "Konta oszczędnościowe (promocyjne)",
      rateRange: "4,50% – 6,50% (limity kwotowe, 3 mies.)",
      tax: "19% Belki pobierane automatycznie",
      risk: "Bardzo niskie (BFG do 100 tys. EUR)",
      link: "/kalkulatory/lokata-vs-obligacje",
    },
    {
      product: "Lokaty terminowe (3–12 mies.)",
      rateRange: "4,00% – 5,50%",
      tax: "19% Belki pobierane automatycznie",
      risk: "Bardzo niskie (BFG do 100 tys. EUR)",
      link: "/kalkulatory/lokata-vs-obligacje",
    },
    {
      product: "ETF obligacji krótkoterminowych (ETFBCASH)",
      rateRange: "Zbliżone do stawek rynku pieniężnego",
      tax: "19% przy sprzedaży (lub 0% na IKE/IKZE)",
      risk: "Niskie (płynność giełdowa GPW)",
      link: "/etf/etfbcash",
    },
  ],
};
