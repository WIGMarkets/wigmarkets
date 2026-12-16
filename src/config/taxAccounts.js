/**
 * ============================================================================
 * KONFIGURACJA PARAMETRÓW PODATKOWYCH: IKE, IKZE, OKI 2027 ORAZ PODATEK BELKI
 * ============================================================================
 * Ostatnia aktualizacja: 2026-12-12
 *
 * Podstawy prawne wpisanych kwot:
 * - IKE 2027 (30 099,00 zł): Obwieszczenie MRPiPS z 30.10.2026 r. (M.P. z 2026 r. poz. 1081)
 * - IKZE 2027 (12 039,60 zł / 18 059,40 zł JDG): Obwieszczenie MRPiPS z 27.10.2026 r. (M.P. z 2026 r. poz. 1062)
 * - OKI 2027 (zwolnienie 100 000 zł, podlimit bezpieczny 25 000 zł, stawka 0,85%):
 *   Ustawa z dnia 3 lipca 2026 r. o osobistych kontach inwestycyjnych (Dz.U. z 2026 r. poz. 1098),
 *   wejście w życie: 1 stycznia 2027 r.
 *
 * Aby zaktualizować limity na kolejne lata, zmień wyłącznie wartości w `TAX_CONFIG` poniżej.
 * Moduł jest czysty (bez zależności od Reacta) — używany zarówno w UI, jak i w generatorze SEO.
 */

export const TAX_CONFIG = {
  lastUpdated: "2026-12-12",

  // Standardowe podatki w Polsce
  belkaTaxRate: 0.19, // 19% zryczałtowany podatek od zysków kapitałowych
  pitThreshold: 120000, // II próg skali podatkowej PIT (PLN)
  pitTaxFreeAllowance: 30000, // Kwota wolna od podatku PIT (PLN)

  pitOptions: [
    {
      id: "pit12",
      label: "Skala PIT 12%",
      shortLabel: "12%",
      rate: 0.12,
      description: "I próg podatkowy (do 120 000 zł dochodu)",
    },
    {
      id: "pit19",
      label: "Liniowy 19%",
      shortLabel: "19%",
      rate: 0.19,
      description: "Podatek liniowy (JDG)",
    },
    {
      id: "pit32",
      label: "Skala PIT 32%",
      shortLabel: "32%",
      rate: 0.32,
      description: "II próg podatkowy (powyżej 120 000 zł)",
    },
  ],

  // Roczne limity wpłat (IKE, IKZE) oraz limity zwolnień (OKI)
  limits: {
    2026: {
      ike: 28260,
      ikzeStandard: 11304,
      ikzeJdg: 16956,
      okiTaxFree: null,
      okiSavingsSubLimit: null,
    },
    2027: {
      ike: 30099,
      ikzeStandard: 12039.6,
      ikzeJdg: 18059.4,
      okiTaxFree: 100000,
      okiSavingsSubLimit: 25000,
    },
  },

  // Parametry konta IKE
  ike: {
    withdrawalAge: 60,
    earlyRetirementAge: 55,
    minContributionYears: 5,
    capitalGainsTaxOnWithdrawal: 0,
    dividendTaxGpw: 0,
    earlyWithdrawalTax: 0.19,
  },

  // Parametry konta IKZE
  ikze: {
    withdrawalAge: 65,
    minContributionYears: 5,
    lumpSumTaxOnWithdrawal: 0.10,
    dividendTaxGpw: 0,
    earlyWithdrawalTaxDesc: "Skala PIT (12% / 32%)",
  },

  // Parametry konta OKI 2027
  oki: {
    effectiveDate: "2027-01-01",
    taxFreeAssetLimit: 100000,
    savingsSubLimit: 25000,
    assetTaxRate2027: 0.0085, // 0,85% od nadwyżki ponad 100 000 zł
    minAssetTaxRateFrom2028: 0.001, // min. 0,1% od 2028 r.
    belkaTaxRate: 0,
    contributionLimit: null, // brak górnego limitu wpłat
    withdrawalAge: null, // brak ograniczeń wiekowych przy wypłacie
    formulaFrom2028:
      "19% stopy referencyjnej NBP z 31 października roku poprzedniego (min. 0,1%)",
  },
};

export const DEFAULT_CALCULATOR_INPUTS = {
  initialCapital: 20000,
  monthlyContribution: 1000,
  years: 15,
  annualReturnPct: 8,
  pitRateId: "pit12",
  ikzeEmploymentType: "standard",
  reinvestIkzeRefund: false,
};

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function calcBelkaTax(gross, contributed) {
  const gain = Math.max(0, gross - contributed);
  return gain * TAX_CONFIG.belkaTaxRate;
}

/**
 * Symuluje i porównuje 4 warianty inwestycyjne przy identycznym kapitale własnym:
 * - Zwykłe konto maklerskie (19% podatku Belki na koniec)
 * - IKE (limit 2027: 30 099 zł/rok, nadwyżka na zwykłym koncie)
 * - IKZE (limit 2027: 12 039,60 zł lub 18 059,40 zł JDG, zwrot PIT + 10% ryczałt)
 * - OKI 2027 (0% Belki, 0,85% rocznie od średniorocznej nadwyżki ponad 100 000 zł)
 */
export function calculateTaxComparison(rawInputs = {}) {
  const initialCapital = clampNumber(
    rawInputs.initialCapital,
    0,
    5_000_000,
    DEFAULT_CALCULATOR_INPUTS.initialCapital
  );
  const monthlyContribution = clampNumber(
    rawInputs.monthlyContribution,
    0,
    100_000,
    DEFAULT_CALCULATOR_INPUTS.monthlyContribution
  );
  const years = Math.round(
    clampNumber(rawInputs.years, 1, 50, DEFAULT_CALCULATOR_INPUTS.years)
  );
  const annualReturnPct = clampNumber(
    rawInputs.annualReturnPct,
    0,
    30,
    DEFAULT_CALCULATOR_INPUTS.annualReturnPct
  );

  const pitOption =
    TAX_CONFIG.pitOptions.find((o) => o.id === rawInputs.pitRateId) ||
    TAX_CONFIG.pitOptions[0];
  const ikzeEmploymentType =
    rawInputs.ikzeEmploymentType === "jdg" ? "jdg" : "standard";
  const reinvestIkzeRefund = Boolean(rawInputs.reinvestIkzeRefund);

  const annualReturn = annualReturnPct / 100;
  const monthlyRate = Math.pow(1 + annualReturn, 1 / 12) - 1;

  const ikeLimit = TAX_CONFIG.limits[2027].ike;
  const ikzeLimit =
    ikzeEmploymentType === "jdg"
      ? TAX_CONFIG.limits[2027].ikzeJdg
      : TAX_CONFIG.limits[2027].ikzeStandard;
  const okiFreeLimit = TAX_CONFIG.oki.taxFreeAssetLimit;
  const okiTaxRate = TAX_CONFIG.oki.assetTaxRate2027;

  // Stan 1: Zwykłe konto maklerskie
  let stdGross = initialCapital;
  let stdContributed = initialCapital;

  // Stan 2: IKE (+ koszyk nadwyżki opodatkowany jak zwykłe konto)
  const ikeInitial = Math.min(initialCapital, ikeLimit);
  const ikeOverflowInitial = Math.max(0, initialCapital - ikeLimit);
  let ikeBucketGross = ikeInitial;
  let ikeBucketContributed = ikeInitial;
  let ikeOverflowGross = ikeOverflowInitial;
  let ikeOverflowContributed = ikeOverflowInitial;

  // Stan 3: IKZE (+ koszyk nadwyżki + opcjonalna reinwestycja zwrotu PIT)
  const ikzeInitial = Math.min(initialCapital, ikzeLimit);
  const ikzeOverflowInitial = Math.max(0, initialCapital - ikzeLimit);
  let ikzeBucketGross = ikzeInitial;
  let ikzeBucketContributed = ikzeInitial;
  let ikzeOverflowGross = ikzeOverflowInitial;
  let ikzeOverflowContributed = ikzeOverflowInitial;
  let totalPitRefunds = 0;
  let refundReinvestGross = 0;
  let refundReinvestContributed = 0;

  // Stan 4: OKI 2027
  let okiValue = initialCapital;
  let totalOkiAssetTaxPaid = 0;
  let okiExceededFreeThreshold = initialCapital > okiFreeLimit;

  const yearlySeries = [];

  for (let y = 1; y <= years; y++) {
    let ikeRemainingThisYear = y === 1 ? Math.max(0, ikeLimit - ikeInitial) : ikeLimit;
    let ikzeRemainingThisYear = y === 1 ? Math.max(0, ikzeLimit - ikzeInitial) : ikzeLimit;
    let ikzeDepositedThisYear = y === 1 ? ikzeInitial : 0;

    const okiStartOfYear = okiValue;

    for (let m = 1; m <= 12; m++) {
      // 1. Zwykłe konto
      stdGross = stdGross * (1 + monthlyRate) + monthlyContribution;
      stdContributed += monthlyContribution;

      // 2. IKE
      const toIke = Math.min(monthlyContribution, ikeRemainingThisYear);
      const toIkeOverflow = monthlyContribution - toIke;
      ikeRemainingThisYear -= toIke;
      ikeBucketGross = ikeBucketGross * (1 + monthlyRate) + toIke;
      ikeBucketContributed += toIke;
      ikeOverflowGross = ikeOverflowGross * (1 + monthlyRate) + toIkeOverflow;
      ikeOverflowContributed += toIkeOverflow;

      // 3. IKZE
      const toIkze = Math.min(monthlyContribution, ikzeRemainingThisYear);
      const toIkzeOverflow = monthlyContribution - toIkze;
      ikzeRemainingThisYear -= toIkze;
      ikzeDepositedThisYear += toIkze;
      ikzeBucketGross = ikzeBucketGross * (1 + monthlyRate) + toIkze;
      ikzeBucketContributed += toIkze;
      ikzeOverflowGross = ikzeOverflowGross * (1 + monthlyRate) + toIkzeOverflow;
      ikzeOverflowContributed += toIkzeOverflow;
      if (reinvestIkzeRefund && refundReinvestGross > 0) {
        refundReinvestGross = refundReinvestGross * (1 + monthlyRate);
      }

      // 4. OKI 2027
      okiValue = okiValue * (1 + monthlyRate) + monthlyContribution;
    }

    // Zwrot PIT na koniec roku z wpłat na IKZE
    const pitRefundThisYear = ikzeDepositedThisYear * pitOption.rate;
    totalPitRefunds += pitRefundThisYear;
    if (reinvestIkzeRefund && pitRefundThisYear > 0) {
      refundReinvestGross += pitRefundThisYear;
      refundReinvestContributed += pitRefundThisYear;
    }

    // Roczny podatek od nadwyżki aktywów na OKI
    const okiAvgValue = (okiStartOfYear + okiValue) / 2;
    if (okiAvgValue > okiFreeLimit || okiValue > okiFreeLimit) {
      okiExceededFreeThreshold = true;
    }
    const okiTaxThisYear = Math.max(0, okiAvgValue - okiFreeLimit) * okiTaxRate;
    if (okiTaxThisYear > 0) {
      okiValue = Math.max(0, okiValue - okiTaxThisYear);
      totalOkiAssetTaxPaid += okiTaxThisYear;
    }

    // Wartości netto na koniec roku y
    const stdNetY = stdGross - calcBelkaTax(stdGross, stdContributed);
    const ikeNetY =
      ikeBucketGross +
      (ikeOverflowGross - calcBelkaTax(ikeOverflowGross, ikeOverflowContributed));
    const ikzeOverflowNetY =
      ikzeOverflowGross - calcBelkaTax(ikzeOverflowGross, ikzeOverflowContributed);
    const refundNetY = reinvestIkzeRefund
      ? refundReinvestGross -
        calcBelkaTax(refundReinvestGross, refundReinvestContributed)
      : totalPitRefunds;
    const ikzeNetY =
      ikzeBucketGross * (1 - TAX_CONFIG.ikze.lumpSumTaxOnWithdrawal) +
      ikzeOverflowNetY +
      refundNetY;

    yearlySeries.push({
      year: y,
      standardNet: Math.round(stdNetY),
      ikeNet: Math.round(ikeNetY),
      ikzeNet: Math.round(ikzeNetY),
      okiNet: Math.round(okiValue),
    });
  }

  const totalContributed = stdContributed;

  // Końcowe wyniki: Zwykłe konto
  const stdTax = calcBelkaTax(stdGross, totalContributed);
  const stdNet = stdGross - stdTax;

  // Końcowe wyniki: IKE
  const ikeOverflowTax = calcBelkaTax(ikeOverflowGross, ikeOverflowContributed);
  const ikeGrossTotal = ikeBucketGross + ikeOverflowGross;
  const ikeNetTotal = ikeBucketGross + (ikeOverflowGross - ikeOverflowTax);

  // Końcowe wyniki: IKZE
  const ikzeLumpSumTax = ikzeBucketGross * TAX_CONFIG.ikze.lumpSumTaxOnWithdrawal;
  const ikzeOverflowTax = calcBelkaTax(ikzeOverflowGross, ikzeOverflowContributed);
  const ikzeRefundTax = reinvestIkzeRefund
    ? calcBelkaTax(refundReinvestGross, refundReinvestContributed)
    : 0;
  const ikzeRefundNetValue = reinvestIkzeRefund
    ? refundReinvestGross - ikzeRefundTax
    : totalPitRefunds;
  const ikzeGrossTotal = ikzeBucketGross + ikzeOverflowGross;
  const ikzeNetTotal =
    (ikzeBucketGross - ikzeLumpSumTax) +
    (ikzeOverflowGross - ikzeOverflowTax) +
    ikzeRefundNetValue;
  const ikzeEffectiveTaxBalance =
    ikzeLumpSumTax + ikzeOverflowTax + ikzeRefundTax - totalPitRefunds;

  // Końcowe wyniki: OKI 2027
  const okiNetTotal = okiValue;
  const okiGrossBeforeAssetTax = okiValue + totalOkiAssetTaxPaid;

  const accounts = {
    standard: {
      id: "standard",
      name: "Zwykłe konto maklerskie",
      shortName: "Zwykłe konto",
      grossFinal: stdGross,
      netFinal: stdNet,
      taxPaid: stdTax,
      taxSavedVsStandard: 0,
    },
    ike: {
      id: "ike",
      name: "IKE",
      shortName: "IKE",
      grossFinal: ikeGrossTotal,
      netFinal: ikeNetTotal,
      taxPaid: ikeOverflowTax,
      taxSavedVsStandard: ikeNetTotal - stdNet,
      ikeContributed: ikeBucketContributed,
      overflowContributed: ikeOverflowContributed,
      ikeLimitUsed: ikeLimit,
    },
    ikze: {
      id: "ikze",
      name: "IKZE",
      shortName: "IKZE",
      grossFinal: ikzeGrossTotal,
      netFinal: ikzeNetTotal,
      lumpSumTax: ikzeLumpSumTax,
      overflowTax: ikzeOverflowTax,
      refundGainTax: ikzeRefundTax,
      totalPitRefunds,
      reinvestedRefundNetValue: ikzeRefundNetValue,
      effectiveTaxBalance: ikzeEffectiveTaxBalance,
      taxSavedVsStandard: ikzeNetTotal - stdNet,
      ikzeContributed: ikzeBucketContributed,
      overflowContributed: ikzeOverflowContributed,
      ikzeLimitUsed: ikzeLimit,
    },
    oki: {
      id: "oki",
      name: "OKI 2027",
      shortName: "OKI 2027",
      grossFinal: okiGrossBeforeAssetTax,
      netFinal: okiNetTotal,
      taxPaid: totalOkiAssetTaxPaid,
      taxSavedVsStandard: okiNetTotal - stdNet,
      exceededFreeThreshold: okiExceededFreeThreshold,
    },
  };

  const ranked = [accounts.standard, accounts.ike, accounts.ikze, accounts.oki].sort(
    (a, b) => b.netFinal - a.netFinal
  );

  return {
    inputs: {
      initialCapital,
      monthlyContribution,
      years,
      annualReturnPct,
      pitOption,
      ikzeEmploymentType,
      reinvestIkzeRefund,
    },
    totalContributed,
    accounts,
    bestAccountId: ranked[0].id,
    yearlySeries,
    exceedsIkeLimit: initialCapital > ikeLimit || monthlyContribution * 12 > ikeLimit,
    exceedsIkzeLimit: initialCapital > ikzeLimit || monthlyContribution * 12 > ikzeLimit,
  };
}

export const TAX_CALC_SEO = {
  path: "/kalkulator-ike-ikze-oki",
  title: "Kalkulator IKE, IKZE i OKI 2027 — podatek | WIGmarkets.pl",
  description:
    "Oblicz ile zaoszczędzisz na podatku Belki. Interaktywny kalkulator i porównanie IKE, IKZE (limity 2026 i 2027) oraz nowego OKI 2027 dla inwestorów GPW.",
  h1: "Kalkulator IKE, IKZE i OKI 2027",
};

export const COMPARISON_ROWS = [
  {
    feature: "Limit wpłat 2026",
    standard: "Brak limitu",
    ike: "28 260 zł",
    ikze: "11 304 zł (16 956 zł JDG)",
    oki: "Brak w 2026 r. (start 01.01.2027)",
  },
  {
    feature: "Limit wpłat / zwolnienia 2027",
    standard: "Brak limitu",
    ike: "30 099 zł (wpłaty)",
    ikze: "12 039,60 zł (18 059,40 zł JDG)",
    oki: "Brak limitu wpłat; 100 000 zł wolne od podatku (max 25 000 zł w części bezpiecznej)",
  },
  {
    feature: "Podatek od zysków kapitałowych",
    standard: "19% (podatek Belki)",
    ike: "0% po spełnieniu warunków",
    ikze: "0% w trakcie inwestowania",
    oki: "0% Belki; 0,85% w 2027 r. (od 2028 r.: 19% stopy ref. NBP, min. 0,1%) od nadwyżki aktywów ponad 100 000 zł",
  },
  {
    feature: "Podatek od dywidend z GPW",
    standard: "19% potrącane przy wypłacie",
    ike: "0% (pełna reinwestycja)",
    ikze: "0% (pełna reinwestycja)",
    oki: "0% (pełna reinwestycja)",
  },
  {
    feature: "Ulga podatkowa w PIT (co roku)",
    standard: "Brak",
    ike: "Brak",
    ikze: "Odliczenie wpłat od dochodu (zwrot 12%, 19% lub 32%)",
    oki: "Brak",
  },
  {
    feature: "Opodatkowanie przy wypłacie",
    standard: "Brak (rozliczenie roczne PIT-38)",
    ike: "0% po 60. roku życia (lub 55. przy wcześniejszej emeryturze) i min. 5 latach wpłat",
    ikze: "10% zryczałtowanego podatku od całej wypłaty po 65. roku życia i min. 5 latach wpłat",
    oki: "0% przy wypłacie (brak warunków wiekowych)",
  },
  {
    feature: "Wcześniejsza wypłata i płynność",
    standard: "Pełna płynność w każdej chwili",
    ike: "Możliwy zwrot częściowy lub całkowity, ale z 19% podatkiem Belki od wypracowanego zysku",
    ikze: "Tylko zwrot całości; cała kwota doliczana do dochodu PIT (12% / 32%)",
    oki: "Pełna płynność w dowolnym momencie bez utraty ulg podatkowych",
  },
  {
    feature: "Kiedy opłaca się najbardziej (GPW)",
    standard: "Krótkoterminowy trading lub po wyczerpaniu limitów IKE/IKZE/OKI",
    oki: "Nie wiesz, czy dotrwasz do 60 lat, lub masz portfel GPW do 100 000 zł (200 000 zł z małżonkiem)",
    ike: "Długoterminowy portfel dywidendowy i ETF-ów do 60. r.ż., bez limitu aktywów",
    ikze: "Jesteś w II progu PIT (32%) i chcesz co roku obniżać podatek dochodowy",
  },
];

export const TAX_FAQ_ITEMS = [
  {
    question: "Jakie są limity wpłat na IKE i IKZE w 2026 i 2027 roku?",
    answer:
      "W 2026 roku limit wpłat na IKE wynosi 28 260 zł, a na IKZE 11 304 zł (16 956 zł dla JDG). Od 1 stycznia 2027 roku limity rosną odpowiednio do 30 099 zł na IKE oraz 12 039,60 zł na IKZE dla osób na etacie (18 059,40 zł dla osób prowadzących pozarolniczą działalność gospodarczą).",
  },
  {
    question: "Do kiedy trzeba wpłacić środki na IKE i IKZE, aby wykorzystać limit na koniec roku?",
    answer:
      "Decyduje data zaksięgowania przelewu na rachunku IKE lub IKZE, dlatego wpłatę za 2026 rok warto zlecić najpóźniej 29–30 grudnia przed sesją Elixir/rozliczeniową domu maklerskiego. Niewykorzystany limit z danego roku nie przechodzi na kolejny rok.",
  },
  {
    question: "Jak działa OKI (Osobiste Konto Inwestycyjne) od 1 stycznia 2027 roku?",
    answer:
      "OKI (wprowadzone ustawą z 3 lipca 2026 r., Dz.U. poz. 1098) zwalnia z 19% podatku Belki zyski kapitałowe i dywidendy do łącznej wartości aktywów 100 000 zł (w tym maksymalnie 25 000 zł w części oszczędnościowej: gotówka, lokaty i detaliczne obligacje skarbowe). Powyżej 100 000 zł naliczany jest roczny podatek od aktywów wyłącznie od nadwyżki ponad limit: w 2027 r. wynosi 0,85%, a od 2028 r. będzie ustalany jako 19% stopy referencyjnej NBP z 31 października roku poprzedniego (min. 0,1%), niezależnie od wyniku inwestycji.",
  },
  {
    question: "Czy na IKE, IKZE i OKI płaci się podatek od dywidend ze spółek GPW?",
    answer:
      "Nie — dywidendy wypłacane przez spółki z siedzibą w Polsce (np. PKO BP, Orlen, PZU, KGHM) trafiają na IKE, IKZE i OKI w pełnej kwocie brutto bez potrącania 19% podatku Belki. Dzięki temu cała dywidenda może pracować dalej w ramach procentu składanego. Wyjątkiem są spółki zagraniczne z GPW, gdzie kraj rezydencji spółki może pobrać podatek u źródła.",
  },
  {
    question: "Czy można mieć jednocześnie IKE, IKZE i OKI 2027?",
    answer:
      "Tak, wszystkie trzy typy kont można prowadzić równolegle i korzystać z ich limitów w tym samym roku kalendarzowym. W przypadku IKE i IKZE można posiadać wyłącznie po jednym koncie danego typu na osobę. Natomiast ustawa dopuszcza prowadzenie więcej niż jednego konta OKI w różnych instytucjach, jednak łączna kwota wolna 100 000 zł (w tym podlimit 25 000 zł w części oszczędnościowej) przysługuje wspólnie na jednego podatnika (PESEL). Małżonkowie rozliczają limity osobno (łącznie np. 200 000 zł wolne w OKI).",
  },
  {
    question: "Co wybrać najpierw: IKE, IKZE czy OKI — w zależności od progu PIT?",
    answer:
      "W II progu podatkowym (32% PIT) najwyższą korzyść daje zwykle najpierw zapełnienie limitu IKZE (natychmiastowy zwrot 32% wpłaty przy 10% ryczałcie na końcu), a następnie IKE lub OKI. W I progu (12% PIT) oraz przy potrzebie pełnej płynności przed emeryturą bardzo konkurencyjne jest IKE (0% przy wypłacie po 60. r.ż.) oraz OKI dla portfela do 100 000 zł.",
  },
  {
    question: "Kiedy OKI powyżej 100 000 zł opłaca się bardziej niż zwykłe konto maklerskie?",
    answer:
      "Podatek od nadwyżki w OKI wynosi w 2027 r. 0,85% od wartości aktywów (a od 2028 r. 19% stopy referencyjnej NBP z 31 października roku poprzedniego, min. 0,1%), natomiast podatek Belki to 19% od zysku. Przy stawce 0,85%, jeśli w części ponad 100 000 zł portfel generuje średnio powyżej ok. 4,5% zysku rocznie (0,85% / 0,19 ≈ 4,47%), podatek od aktywów jest niższy niż 19% podatku Belki. W latach słabszej koniunktury lub straty podatek od nadwyżki jest jednak pobierany niezależnie od wyniku.",
  },
  {
    question: "Co się dzieje przy wcześniejszej wypłacie pieniędzy z IKE, IKZE i OKI?",
    answer:
      "Z OKI możesz wypłacić kapitał w dowolnym momencie bez utraty zwolnienia podatkowego. Wcześniejsza wypłata z IKE (przed 60. r.ż.) oznacza zapłatę 19% podatku Belki od wypracowanego zysku. Wcześniejsza wypłata z IKZE (przed 65. r.ż.) wymaga zwrotu całości środków i doliczenia całej kwoty do dochodu opodatkowanego skalą PIT (12% lub 32%).",
  },
];
