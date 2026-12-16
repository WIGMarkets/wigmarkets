/**
 * Orientacyjna baza danych dywidendowych spółek GPW (wyłącznie charakter informacyjno-edukacyjny).
 *
 * UWAGA PRAWNA (MAR art. 12 / art. 23-24 KC / Ustawa o ochronie baz danych):
 * - Wpisuj wyłącznie zweryfikowane uchwały WZA / raporty bieżące ESPI emitentów.
 * - ZABRONIONE jest wpisywanie fikcyjnych wypłat ze statusem "Wypłacona" dla spółek,
 *   które nie wypłaciły dywidendy, oraz używanie błędnych tickerów.
 * - Wiążącym źródłem terminów i kwot dywidend są oficjalne komunikaty ESPI KNF i KDPW.
 */

export const DIVIDENDS = [
  {
    "ticker": "XTB",
    "name": "XTB S.A.",
    "sector": "Finanse",
    "divPerShare": 4.8,
    "divYield": 7.5,
    "exDate": "2025-05-07",
    "payDate": "2025-05-28",
    "recordDate": "2025-05-09",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 80,
    "streak": 5,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 6,
        "yield": 8.2
      },
      {
        "year": 2022,
        "amount": 9.24,
        "yield": 14.5
      },
      {
        "year": 2021,
        "amount": 0.95,
        "yield": 2.2
      },
      {
        "year": 2020,
        "amount": 2,
        "yield": 6.8
      },
      {
        "year": 2019,
        "amount": 0.23,
        "yield": 1.5
      }
    ]
  },
  {
    "ticker": "KTY",
    "name": "Kęty S.A.",
    "sector": "Przemysł",
    "divPerShare": 56.6,
    "divYield": 7.2,
    "exDate": "2025-05-14",
    "payDate": "2025-06-04",
    "recordDate": "2025-05-16",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 90,
    "streak": 20,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 52,
        "yield": 6.8
      },
      {
        "year": 2022,
        "amount": 48.4,
        "yield": 7.1
      },
      {
        "year": 2021,
        "amount": 42,
        "yield": 5.5
      },
      {
        "year": 2020,
        "amount": 20,
        "yield": 3.8
      },
      {
        "year": 2019,
        "amount": 36,
        "yield": 6.2
      }
    ]
  },
  {
    "ticker": "BDX",
    "name": "Budimex S.A.",
    "sector": "Budownictwo",
    "divPerShare": 38.79,
    "divYield": 5.2,
    "exDate": "2025-05-21",
    "payDate": "2025-06-11",
    "recordDate": "2025-05-23",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 90,
    "streak": 15,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 31.58,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 19.12,
        "yield": 4
      },
      {
        "year": 2021,
        "amount": 17.42,
        "yield": 5.5
      },
      {
        "year": 2020,
        "amount": 8.7,
        "yield": 3.2
      },
      {
        "year": 2019,
        "amount": 16.18,
        "yield": 5.8
      }
    ]
  },
  {
    "ticker": "ETL",
    "name": "Eurotel S.A.",
    "sector": "Handel",
    "divPerShare": 6,
    "divYield": 8.5,
    "exDate": "2025-05-28",
    "payDate": "2025-06-18",
    "recordDate": "2025-05-30",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 85,
    "streak": 12,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 8
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 7.5
      },
      {
        "year": 2021,
        "amount": 4.5,
        "yield": 7
      },
      {
        "year": 2020,
        "amount": 3,
        "yield": 5.5
      },
      {
        "year": 2019,
        "amount": 4,
        "yield": 6.8
      }
    ]
  },
  {
    "ticker": "DOM",
    "name": "Dom Development S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 13,
    "divYield": 7.8,
    "exDate": "2025-06-04",
    "payDate": "2025-06-25",
    "recordDate": "2025-06-06",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 85,
    "streak": 14,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 11.5,
        "yield": 7.2
      },
      {
        "year": 2022,
        "amount": 9,
        "yield": 6.1
      },
      {
        "year": 2021,
        "amount": 7,
        "yield": 5.3
      },
      {
        "year": 2020,
        "amount": 4.4,
        "yield": 4.5
      },
      {
        "year": 2019,
        "amount": 5,
        "yield": 6
      }
    ]
  },
  {
    "ticker": "CAR",
    "name": "Inter Cars S.A.",
    "sector": "Motoryzacja",
    "divPerShare": 6.3,
    "divYield": 1,
    "exDate": "2025-06-04",
    "payDate": "2025-06-25",
    "recordDate": "2025-06-06",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 20,
    "streak": 8,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5.37,
        "yield": 0.9
      },
      {
        "year": 2022,
        "amount": 4.5,
        "yield": 0.8
      },
      {
        "year": 2021,
        "amount": 3.5,
        "yield": 0.7
      },
      {
        "year": 2020,
        "amount": 1.25,
        "yield": 0.5
      },
      {
        "year": 2019,
        "amount": 2,
        "yield": 1
      }
    ]
  },
  {
    "ticker": "WPL",
    "name": "Wirtualna Polska Holding S.A.",
    "sector": "Media",
    "divPerShare": 5.6,
    "divYield": 4.5,
    "exDate": "2025-06-04",
    "payDate": "2025-06-25",
    "recordDate": "2025-06-06",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 7,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5.2,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 4.8,
        "yield": 4
      },
      {
        "year": 2021,
        "amount": 4.2,
        "yield": 2.8
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 3,
        "yield": 4.5
      }
    ]
  },
  {
    "ticker": "PLW",
    "name": "PlayWay S.A.",
    "sector": "Gry",
    "divPerShare": 5,
    "divYield": 1.8,
    "exDate": "2025-06-04",
    "payDate": "2025-06-25",
    "recordDate": "2025-06-06",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 4.5,
        "yield": 1.5
      },
      {
        "year": 2022,
        "amount": 4,
        "yield": 1.3
      },
      {
        "year": 2021,
        "amount": 3.5,
        "yield": 1
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "KRU",
    "name": "Kruk S.A.",
    "sector": "Finanse",
    "divPerShare": 18,
    "divYield": 3.4,
    "exDate": "2025-06-11",
    "payDate": "2025-07-02",
    "recordDate": "2025-06-13",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 35,
    "streak": 10,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 16,
        "yield": 3.1
      },
      {
        "year": 2022,
        "amount": 14,
        "yield": 3
      },
      {
        "year": 2021,
        "amount": 10,
        "yield": 3.2
      },
      {
        "year": 2020,
        "amount": 3,
        "yield": 1.8
      },
      {
        "year": 2019,
        "amount": 5,
        "yield": 2.9
      }
    ]
  },
  {
    "ticker": "NEU",
    "name": "Neuca S.A.",
    "sector": "Farmacja",
    "divPerShare": 12,
    "divYield": 1.4,
    "exDate": "2025-06-11",
    "payDate": "2025-07-02",
    "recordDate": "2025-06-13",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 30,
    "streak": 15,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 11,
        "yield": 1.3
      },
      {
        "year": 2022,
        "amount": 9.5,
        "yield": 1.2
      },
      {
        "year": 2021,
        "amount": 8,
        "yield": 1
      },
      {
        "year": 2020,
        "amount": 5,
        "yield": 0.8
      },
      {
        "year": 2019,
        "amount": 6,
        "yield": 1.1
      }
    ]
  },
  {
    "ticker": "TEN",
    "name": "Ten Square Games S.A.",
    "sector": "Gry",
    "divPerShare": 3,
    "divYield": 5.8,
    "exDate": "2025-06-11",
    "payDate": "2025-07-02",
    "recordDate": "2025-06-13",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5,
        "yield": 7
      },
      {
        "year": 2022,
        "amount": 8,
        "yield": 8.5
      },
      {
        "year": 2021,
        "amount": 5,
        "yield": 3
      },
      {
        "year": 2020,
        "amount": 4,
        "yield": 2.5
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "WWL",
    "name": "Wawel S.A.",
    "sector": "Spożywczy",
    "divPerShare": 25,
    "divYield": 3.5,
    "exDate": "2025-06-11",
    "payDate": "2025-07-02",
    "recordDate": "2025-06-13",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 18,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 20,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 15,
        "yield": 2.5
      },
      {
        "year": 2021,
        "amount": 10,
        "yield": 2
      },
      {
        "year": 2020,
        "amount": 15,
        "yield": 2.8
      },
      {
        "year": 2019,
        "amount": 25,
        "yield": 4
      }
    ]
  },
  {
    "ticker": "DNP",
    "name": "DINO Polska S.A.",
    "sector": "Handel",
    "divPerShare": 1.2,
    "divYield": 0.3,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 10,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 1,
        "yield": 0.3
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 0.2
      },
      {
        "year": 2021,
        "amount": 0.67,
        "yield": 0.2
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "ING",
    "name": "ING Bank Śląski S.A.",
    "sector": "Banki",
    "divPerShare": 18.5,
    "divYield": 5.1,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 3,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 16,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 7.8,
        "yield": 3.5
      },
      {
        "year": 2019,
        "amount": 7.4,
        "yield": 3.2
      }
    ]
  },
  {
    "ticker": "ASE",
    "name": "Asseco South Eastern Europe S.A.",
    "sector": "Technologia",
    "divPerShare": 1.4,
    "divYield": 3.2,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 65,
    "streak": 10,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 1.3,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 1.21,
        "yield": 2.8
      },
      {
        "year": 2021,
        "amount": 1.1,
        "yield": 2.5
      },
      {
        "year": 2020,
        "amount": 0.95,
        "yield": 2.3
      },
      {
        "year": 2019,
        "amount": 0.87,
        "yield": 2.1
      }
    ]
  },
  {
    "ticker": "CDR",
    "name": "CD Projekt S.A.",
    "sector": "Gry",
    "divPerShare": 1,
    "divYield": 0.5,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 15,
    "streak": 1,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 1,
        "yield": 0.4
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 5,
        "yield": 1.5
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "TXT",
    "name": "Text S.A.",
    "sector": "Technologia",
    "divPerShare": 3.8,
    "divYield": 2.8,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 5,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 3.4,
        "yield": 2.5
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 3.5
      },
      {
        "year": 2021,
        "amount": 2.5,
        "yield": 1.5
      },
      {
        "year": 2020,
        "amount": 1.5,
        "yield": 1.2
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "MBR",
    "name": "Mo-BRUK S.A.",
    "sector": "Usługi środowiskowe",
    "divPerShare": 8,
    "divYield": 4.5,
    "exDate": "2025-06-18",
    "payDate": "2025-07-09",
    "recordDate": "2025-06-20",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 5,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 7.5,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 14,
        "yield": 6.5
      },
      {
        "year": 2021,
        "amount": 10,
        "yield": 5
      },
      {
        "year": 2020,
        "amount": 3.5,
        "yield": 3.5
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "EBP",
    "name": "Erste Bank Polska S.A. (d. Santander BP)",
    "sector": "Banki",
    "divPerShare": 28.8,
    "divYield": 5.3,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 3,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 25,
        "yield": 4.9
      },
      {
        "year": 2022,
        "amount": 7,
        "yield": 2.1
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 5,
        "yield": 1.5
      }
    ]
  },
  {
    "ticker": "UNT",
    "name": "Unimot S.A.",
    "sector": "Energetyka",
    "divPerShare": 4.5,
    "divYield": 6.4,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 4,
        "yield": 5.8
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 7.2
      },
      {
        "year": 2021,
        "amount": 2,
        "yield": 3.5
      },
      {
        "year": 2020,
        "amount": 1.5,
        "yield": 2.8
      },
      {
        "year": 2019,
        "amount": 1,
        "yield": 2.2
      }
    ]
  },
  {
    "ticker": "ACP",
    "name": "Asseco Poland S.A.",
    "sector": "Technologia",
    "divPerShare": 3.71,
    "divYield": 4.2,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 14,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 3.51,
        "yield": 4
      },
      {
        "year": 2022,
        "amount": 3.01,
        "yield": 3.6
      },
      {
        "year": 2021,
        "amount": 3.01,
        "yield": 3.5
      },
      {
        "year": 2020,
        "amount": 3.01,
        "yield": 4.5
      },
      {
        "year": 2019,
        "amount": 3.01,
        "yield": 4
      }
    ]
  },
  {
    "ticker": "BNP",
    "name": "BNP Paribas Bank Polska S.A.",
    "sector": "Banki",
    "divPerShare": 10.47,
    "divYield": 5.8,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 3,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 8.5,
        "yield": 5
      },
      {
        "year": 2022,
        "amount": 5.5,
        "yield": 3.8
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "DVL",
    "name": "Develia S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 0.45,
    "divYield": 3.5,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 45,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.4,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 0.3,
        "yield": 2.8
      },
      {
        "year": 2021,
        "amount": 0.2,
        "yield": 1.8
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "PHN",
    "name": "Polski Holding Nieruchomości S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 0.58,
    "divYield": 3.8,
    "exDate": "2025-06-25",
    "payDate": "2025-07-16",
    "recordDate": "2025-06-27",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.5,
        "yield": 3.5
      },
      {
        "year": 2022,
        "amount": 0.4,
        "yield": 3
      },
      {
        "year": 2021,
        "amount": 0.3,
        "yield": 2.2
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "MIL",
    "name": "Bank Millennium S.A.",
    "sector": "Banki",
    "divPerShare": 0.8,
    "divYield": 6.7,
    "exDate": "2025-07-02",
    "payDate": "2025-07-23",
    "recordDate": "2025-07-04",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 1,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0.42,
        "yield": 5.2
      }
    ]
  },
  {
    "ticker": "BHW",
    "name": "Bank Handlowy w Warszawie S.A.",
    "sector": "Banki",
    "divPerShare": 10.34,
    "divYield": 8.6,
    "exDate": "2025-07-02",
    "payDate": "2025-07-23",
    "recordDate": "2025-07-04",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 8,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 9.25,
        "yield": 7.8
      },
      {
        "year": 2022,
        "amount": 6.16,
        "yield": 6.5
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 9.39,
        "yield": 11.2
      }
    ]
  },
  {
    "ticker": "BFT",
    "name": "Benefit Systems S.A.",
    "sector": "HR/Benefity",
    "divPerShare": 20,
    "divYield": 2.2,
    "exDate": "2025-07-02",
    "payDate": "2025-07-23",
    "recordDate": "2025-07-04",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 5,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 16,
        "yield": 1.8
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 30,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "VRG",
    "name": "VRG S.A.",
    "sector": "Handel",
    "divPerShare": 0.08,
    "divYield": 1.5,
    "exDate": "2025-07-02",
    "payDate": "2025-07-23",
    "recordDate": "2025-07-04",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 20,
    "streak": 3,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.06,
        "yield": 1.2
      },
      {
        "year": 2022,
        "amount": 0.05,
        "yield": 1
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "PEO",
    "name": "Bank Pekao S.A.",
    "sector": "Banki",
    "divPerShare": 16.6,
    "divYield": 8.2,
    "exDate": "2025-07-04",
    "payDate": "2025-07-25",
    "recordDate": "2025-07-08",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 14.99,
        "yield": 7.8
      },
      {
        "year": 2022,
        "amount": 9,
        "yield": 6.2
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 6.6,
        "yield": 5.8
      }
    ]
  },
  {
    "ticker": "PKO",
    "name": "PKO Bank Polski S.A.",
    "sector": "Banki",
    "divPerShare": 2.62,
    "divYield": 4.1,
    "exDate": "2025-07-09",
    "payDate": "2025-07-30",
    "recordDate": "2025-07-11",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 1.98,
        "yield": 3.3
      },
      {
        "year": 2022,
        "amount": 1.44,
        "yield": 3
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 1.33,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "ATC",
    "name": "Arctic Paper S.A.",
    "sector": "Przemysł",
    "divPerShare": 2,
    "divYield": 8.5,
    "exDate": "2025-07-09",
    "payDate": "2025-07-30",
    "recordDate": "2025-07-11",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 3,
        "yield": 10.2
      },
      {
        "year": 2022,
        "amount": 4,
        "yield": 12.1
      },
      {
        "year": 2021,
        "amount": 1.5,
        "yield": 6
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "SKA",
    "name": "Fabryka Farb i Lakierów Śnieżka S.A.",
    "sector": "Chemia",
    "divPerShare": 2.9,
    "divYield": 4.5,
    "exDate": "2025-07-09",
    "payDate": "2025-07-30",
    "recordDate": "2025-07-11",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 12,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 2.6,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 2.3,
        "yield": 4
      },
      {
        "year": 2021,
        "amount": 2,
        "yield": 3.5
      },
      {
        "year": 2020,
        "amount": 1.5,
        "yield": 3
      },
      {
        "year": 2019,
        "amount": 2,
        "yield": 3.8
      }
    ]
  },
  {
    "ticker": "FRO",
    "name": "Ferro S.A.",
    "sector": "Przemysł",
    "divPerShare": 3.5,
    "divYield": 5,
    "exDate": "2025-07-09",
    "payDate": "2025-07-30",
    "recordDate": "2025-07-11",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 3.2,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 2.8,
        "yield": 4.5
      },
      {
        "year": 2021,
        "amount": 2.2,
        "yield": 3.8
      },
      {
        "year": 2020,
        "amount": 1,
        "yield": 2.5
      },
      {
        "year": 2019,
        "amount": 1.5,
        "yield": 3
      }
    ]
  },
  {
    "ticker": "OPL",
    "name": "Orange Polska S.A.",
    "sector": "Telekomunikacja",
    "divPerShare": 0.35,
    "divYield": 4.4,
    "exDate": "2025-07-16",
    "payDate": "2025-08-06",
    "recordDate": "2025-07-18",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 65,
    "streak": 4,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.3,
        "yield": 3.8
      },
      {
        "year": 2022,
        "amount": 0.25,
        "yield": 3.2
      },
      {
        "year": 2021,
        "amount": 0.15,
        "yield": 2
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "STP",
    "name": "Stalprodukt S.A.",
    "sector": "Przemysł",
    "divPerShare": 15,
    "divYield": 3.8,
    "exDate": "2025-07-16",
    "payDate": "2025-08-06",
    "recordDate": "2025-07-18",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 22,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 12,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 10,
        "yield": 3
      },
      {
        "year": 2021,
        "amount": 8,
        "yield": 2.5
      },
      {
        "year": 2020,
        "amount": 5,
        "yield": 1.8
      },
      {
        "year": 2019,
        "amount": 10,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "CIG",
    "name": "CI Games S.A.",
    "sector": "Gry",
    "divPerShare": 0.15,
    "divYield": 4.2,
    "exDate": "2025-07-16",
    "payDate": "2025-08-06",
    "recordDate": "2025-07-18",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 2,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.1,
        "yield": 3.5
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "PKN",
    "name": "PKN ORLEN S.A.",
    "sector": "Energetyka",
    "divPerShare": 4.15,
    "divYield": 5.6,
    "exDate": "2025-07-22",
    "payDate": "2025-08-12",
    "recordDate": "2025-07-24",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 8,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 6.8
      },
      {
        "year": 2022,
        "amount": 3.5,
        "yield": 4.6
      },
      {
        "year": 2021,
        "amount": 3.5,
        "yield": 4.2
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 3.5,
        "yield": 5.1
      }
    ]
  },
  {
    "ticker": "GPW",
    "name": "GPW S.A.",
    "sector": "Finanse",
    "divPerShare": 3.15,
    "divYield": 6.1,
    "exDate": "2025-07-22",
    "payDate": "2025-08-06",
    "recordDate": "2025-07-24",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 12,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 2.8,
        "yield": 5.8
      },
      {
        "year": 2022,
        "amount": 2.4,
        "yield": 5.5
      },
      {
        "year": 2021,
        "amount": 2.2,
        "yield": 5
      },
      {
        "year": 2020,
        "amount": 1.5,
        "yield": 4
      },
      {
        "year": 2019,
        "amount": 2.4,
        "yield": 5.8
      }
    ]
  },
  {
    "ticker": "PCR",
    "name": "PCC Rokita S.A.",
    "sector": "Chemia",
    "divPerShare": 6.5,
    "divYield": 5.2,
    "exDate": "2025-07-23",
    "payDate": "2025-08-13",
    "recordDate": "2025-07-25",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 8,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 8,
        "yield": 6.5
      },
      {
        "year": 2021,
        "amount": 5,
        "yield": 4
      },
      {
        "year": 2020,
        "amount": 2.5,
        "yield": 3
      },
      {
        "year": 2019,
        "amount": 4,
        "yield": 4.5
      }
    ]
  },
  {
    "ticker": "ALR",
    "name": "Alior Bank S.A.",
    "sector": "Banki",
    "divPerShare": 4.4,
    "divYield": 4,
    "exDate": "2025-07-23",
    "payDate": "2025-08-13",
    "recordDate": "2025-07-25",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 2,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 2.2,
        "yield": 2.5
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "APT",
    "name": "Apator S.A.",
    "sector": "Przemysł",
    "divPerShare": 0.5,
    "divYield": 3,
    "exDate": "2025-07-30",
    "payDate": "2025-08-20",
    "recordDate": "2025-08-01",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 45,
    "streak": 12,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.5,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 0.5,
        "yield": 3.5
      },
      {
        "year": 2021,
        "amount": 0.4,
        "yield": 2.5
      },
      {
        "year": 2020,
        "amount": 0.3,
        "yield": 2
      },
      {
        "year": 2019,
        "amount": 0.4,
        "yield": 2.8
      }
    ]
  },
  {
    "ticker": "LWB",
    "name": "Bogdanka S.A.",
    "sector": "Surowce",
    "divPerShare": 5.2,
    "divYield": 8.9,
    "exDate": "2025-08-13",
    "payDate": "2025-09-03",
    "recordDate": "2025-08-15",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 7.5,
        "yield": 10.5
      },
      {
        "year": 2022,
        "amount": 10,
        "yield": 12
      },
      {
        "year": 2021,
        "amount": 2,
        "yield": 3.8
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 1,
        "yield": 2
      }
    ]
  },
  {
    "ticker": "TPE",
    "name": "TAURON Polska Energia S.A.",
    "sector": "Energetyka",
    "divPerShare": 0.12,
    "divYield": 2.9,
    "exDate": "2025-08-20",
    "payDate": "2025-09-10",
    "recordDate": "2025-08-22",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 30,
    "streak": 1,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0.04,
        "yield": 1.5
      }
    ]
  },
  {
    "ticker": "LPP",
    "name": "LPP S.A.",
    "sector": "Handel",
    "divPerShare": 250,
    "divYield": 1.5,
    "exDate": "2025-09-03",
    "payDate": "2025-09-24",
    "recordDate": "2025-09-05",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 30,
    "streak": 10,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 230,
        "yield": 1.4
      },
      {
        "year": 2022,
        "amount": 200,
        "yield": 1.5
      },
      {
        "year": 2021,
        "amount": 100,
        "yield": 0.9
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 60,
        "yield": 0.8
      }
    ]
  },
  {
    "ticker": "PZU",
    "name": "PZU S.A.",
    "sector": "Ubezpieczenia",
    "divPerShare": 2.9,
    "divYield": 5.8,
    "exDate": "2025-09-10",
    "payDate": "2025-10-01",
    "recordDate": "2025-09-12",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 12,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 2.8,
        "yield": 5.6
      },
      {
        "year": 2022,
        "amount": 2.4,
        "yield": 5.2
      },
      {
        "year": 2021,
        "amount": 1.94,
        "yield": 4.8
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 2.8,
        "yield": 6.9
      }
    ]
  },
  {
    "ticker": "SNT",
    "name": "Synektik S.A.",
    "sector": "Medycyna",
    "divPerShare": 2.5,
    "divYield": 1.8,
    "exDate": "2025-09-24",
    "payDate": "2025-10-15",
    "recordDate": "2025-09-26",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 30,
    "streak": 5,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 2,
        "yield": 1.5
      },
      {
        "year": 2022,
        "amount": 1.5,
        "yield": 1.2
      },
      {
        "year": 2021,
        "amount": 1,
        "yield": 1
      },
      {
        "year": 2020,
        "amount": 0.5,
        "yield": 0.8
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "EAT",
    "name": "AmRest Holdings SE",
    "sector": "Restauracje",
    "divPerShare": 4,
    "divYield": 1.5,
    "exDate": "2025-10-08",
    "payDate": "2025-10-29",
    "recordDate": "2025-10-10",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 20,
    "streak": 1,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2020,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2019,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "ASB",
    "name": "ASBISc Enterprises Plc",
    "sector": "Technologia",
    "divPerShare": 0.74,
    "divYield": 2.6,
    "exDate": "2025-11-17",
    "payDate": "2025-11-27",
    "recordDate": "2025-11-19",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0.8,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 4.5
      },
      {
        "year": 2021,
        "amount": 0.5,
        "yield": 2
      },
      {
        "year": 2020,
        "amount": 0.3,
        "yield": 1.5
      },
      {
        "year": 2019,
        "amount": 0.2,
        "yield": 1.2
      }
    ]
  },
  {
    "ticker": "KER",
    "name": "Kernel Holding S.A.",
    "sector": "Rolnictwo",
    "divPerShare": 0.5,
    "divYield": 3.8,
    "exDate": "2025-12-03",
    "payDate": "2025-12-24",
    "recordDate": "2025-12-05",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 25,
    "streak": 1,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2021,
        "amount": 0.25,
        "yield": 0.5
      },
      {
        "year": 2020,
        "amount": 0.25,
        "yield": 0.8
      },
      {
        "year": 2019,
        "amount": 0.25,
        "yield": 1
      }
    ]
  },
  {
    "ticker": "AMB",
    "name": "Ambra S.A.",
    "sector": "Spożywczy",
    "divPerShare": 1.2,
    "divYield": 4.2,
    "exDate": "2025-12-10",
    "payDate": "2025-12-31",
    "recordDate": "2025-12-12",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 18,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 1.1,
        "yield": 4
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 3.8
      },
      {
        "year": 2021,
        "amount": 0.9,
        "yield": 3.5
      },
      {
        "year": 2020,
        "amount": 0.6,
        "yield": 2.5
      },
      {
        "year": 2019,
        "amount": 0.8,
        "yield": 3.6
      }
    ]
  },
  {
    "ticker": "ABE",
    "name": "AB S.A.",
    "sector": "Technologia",
    "divPerShare": 3.8,
    "divYield": 5,
    "exDate": "2025-12-17",
    "payDate": "2026-01-07",
    "recordDate": "2025-12-19",
    "year": 2024,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 10,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2023,
        "amount": 3.5,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 3,
        "yield": 4.5
      },
      {
        "year": 2021,
        "amount": 2.5,
        "yield": 3.8
      },
      {
        "year": 2020,
        "amount": 1.2,
        "yield": 2.5
      },
      {
        "year": 2019,
        "amount": 2,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "SNT",
    "name": "Synektik S.A.",
    "sector": "Medycyna",
    "divPerShare": 10.75,
    "divYield": 3.6,
    "exDate": "2026-01-27",
    "payDate": "2026-02-02",
    "recordDate": "2026-01-29",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2024,
        "amount": 2.5,
        "yield": 1.8
      },
      {
        "year": 2023,
        "amount": 2,
        "yield": 1.5
      },
      {
        "year": 2022,
        "amount": 1.5,
        "yield": 1.2
      }
    ]
  },
  {
    "ticker": "TXT",
    "name": "Text S.A.",
    "sector": "Technologia",
    "divPerShare": 1.15,
    "divYield": 2.7,
    "exDate": "2026-02-05",
    "payDate": "2026-02-16",
    "recordDate": "2026-02-09",
    "year": 2025,
    "frequency": "kwartalna",
    "payoutRatio": 70,
    "streak": 6,
    "status": "Wypłacona",
    "history": [
      {
        "year": 2024,
        "amount": 3.8,
        "yield": 2.8
      },
      {
        "year": 2023,
        "amount": 3.4,
        "yield": 2.5
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "LPP",
    "name": "LPP S.A.",
    "sector": "Handel",
    "divPerShare": 400,
    "divYield": 1.9,
    "exDate": "2026-04-21",
    "payDate": "2026-04-30",
    "recordDate": "2026-04-23",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 35,
    "streak": 11,
    "status": "Zatwierdzona",
    "history": [
      {
        "year": 2024,
        "amount": 250,
        "yield": 1.5
      },
      {
        "year": 2023,
        "amount": 230,
        "yield": 1.4
      },
      {
        "year": 2022,
        "amount": 200,
        "yield": 1.5
      }
    ]
  },
  {
    "ticker": "ABE",
    "name": "AB S.A.",
    "sector": "Technologia",
    "divPerShare": 6.45,
    "divYield": 4.9,
    "exDate": "2026-12-16",
    "payDate": "2027-01-06",
    "recordDate": "2026-12-18",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 11,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 3.8,
        "yield": 5
      },
      {
        "year": 2023,
        "amount": 3.5,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 3,
        "yield": 4.5
      }
    ]
  },
  {
    "ticker": "ASE",
    "name": "Asseco South Eastern Europe S.A.",
    "sector": "Technologia",
    "divPerShare": 1.95,
    "divYield": 3.1,
    "exDate": "2026-06-17",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-19",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 11,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 1.4,
        "yield": 3.2
      },
      {
        "year": 2023,
        "amount": 1.3,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 1.21,
        "yield": 2.8
      }
    ]
  },
  {
    "ticker": "OPL",
    "name": "Orange Polska S.A.",
    "sector": "Telekomunikacja",
    "divPerShare": 0.61,
    "divYield": 4.4,
    "exDate": "2026-06-22",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-24",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.35,
        "yield": 4.4
      },
      {
        "year": 2023,
        "amount": 0.3,
        "yield": 3.8
      },
      {
        "year": 2022,
        "amount": 0.25,
        "yield": 3.2
      }
    ]
  },
  {
    "ticker": "BNP",
    "name": "BNP Paribas Bank Polska S.A.",
    "sector": "Banki",
    "divPerShare": 12,
    "divYield": 6,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 4,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 10.47,
        "yield": 5.8
      },
      {
        "year": 2023,
        "amount": 8.5,
        "yield": 5
      },
      {
        "year": 2022,
        "amount": 5.5,
        "yield": 3.8
      }
    ]
  },
  {
    "ticker": "ING",
    "name": "ING Bank Śląski S.A.",
    "sector": "Banki",
    "divPerShare": 22,
    "divYield": 5.5,
    "exDate": "2026-06-17",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-19",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 4,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 18.5,
        "yield": 5.1
      },
      {
        "year": 2023,
        "amount": 16,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "KTY",
    "name": "Kęty S.A.",
    "sector": "Przemysł",
    "divPerShare": 60,
    "divYield": 7.5,
    "exDate": "2026-05-13",
    "payDate": "2026-06-03",
    "recordDate": "2026-05-15",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 90,
    "streak": 21,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 56.6,
        "yield": 7.2
      },
      {
        "year": 2023,
        "amount": 52,
        "yield": 6.8
      },
      {
        "year": 2022,
        "amount": 48.4,
        "yield": 7.1
      }
    ]
  },
  {
    "ticker": "XTB",
    "name": "XTB S.A.",
    "sector": "Finanse",
    "divPerShare": 5.2,
    "divYield": 7.8,
    "exDate": "2026-05-06",
    "payDate": "2026-05-27",
    "recordDate": "2026-05-08",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 80,
    "streak": 6,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 4.8,
        "yield": 7.5
      },
      {
        "year": 2023,
        "amount": 6,
        "yield": 8.2
      },
      {
        "year": 2022,
        "amount": 9.24,
        "yield": 14.5
      }
    ]
  },
  {
    "ticker": "BDX",
    "name": "Budimex S.A.",
    "sector": "Budownictwo",
    "divPerShare": 42,
    "divYield": 5.5,
    "exDate": "2026-05-20",
    "payDate": "2026-06-10",
    "recordDate": "2026-05-22",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 90,
    "streak": 16,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 38.79,
        "yield": 5.2
      },
      {
        "year": 2023,
        "amount": 31.58,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 19.12,
        "yield": 4
      }
    ]
  },
  {
    "ticker": "DOM",
    "name": "Dom Development S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 14,
    "divYield": 8,
    "exDate": "2026-06-03",
    "payDate": "2026-06-24",
    "recordDate": "2026-06-05",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 85,
    "streak": 15,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 13,
        "yield": 7.8
      },
      {
        "year": 2023,
        "amount": 11.5,
        "yield": 7.2
      },
      {
        "year": 2022,
        "amount": 9,
        "yield": 6.1
      }
    ]
  },
  {
    "ticker": "ETL",
    "name": "Eurotel S.A.",
    "sector": "Handel",
    "divPerShare": 6.5,
    "divYield": 8.5,
    "exDate": "2026-05-27",
    "payDate": "2026-06-17",
    "recordDate": "2026-05-29",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 85,
    "streak": 13,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 6,
        "yield": 8.5
      },
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 8
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 7.5
      }
    ]
  },
  {
    "ticker": "WPL",
    "name": "Wirtualna Polska Holding S.A.",
    "sector": "Media",
    "divPerShare": 6,
    "divYield": 4.5,
    "exDate": "2026-06-03",
    "payDate": "2026-06-24",
    "recordDate": "2026-06-05",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 8,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 5.6,
        "yield": 4.5
      },
      {
        "year": 2023,
        "amount": 5.2,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 4.8,
        "yield": 4
      }
    ]
  },
  {
    "ticker": "CAR",
    "name": "Inter Cars S.A.",
    "sector": "Motoryzacja",
    "divPerShare": 7,
    "divYield": 1,
    "exDate": "2026-06-03",
    "payDate": "2026-06-24",
    "recordDate": "2026-06-05",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 20,
    "streak": 9,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 6.3,
        "yield": 1
      },
      {
        "year": 2023,
        "amount": 5.37,
        "yield": 0.9
      },
      {
        "year": 2022,
        "amount": 4.5,
        "yield": 0.8
      }
    ]
  },
  {
    "ticker": "PLW",
    "name": "PlayWay S.A.",
    "sector": "Gry",
    "divPerShare": 5.5,
    "divYield": 2,
    "exDate": "2026-06-03",
    "payDate": "2026-06-24",
    "recordDate": "2026-06-05",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 5,
        "yield": 1.8
      },
      {
        "year": 2023,
        "amount": 4.5,
        "yield": 1.5
      },
      {
        "year": 2022,
        "amount": 4,
        "yield": 1.3
      }
    ]
  },
  {
    "ticker": "KRU",
    "name": "Kruk S.A.",
    "sector": "Finanse",
    "divPerShare": 20,
    "divYield": 3.5,
    "exDate": "2026-06-10",
    "payDate": "2026-07-01",
    "recordDate": "2026-06-12",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 35,
    "streak": 11,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 18,
        "yield": 3.4
      },
      {
        "year": 2023,
        "amount": 16,
        "yield": 3.1
      },
      {
        "year": 2022,
        "amount": 14,
        "yield": 3
      }
    ]
  },
  {
    "ticker": "NEU",
    "name": "Neuca S.A.",
    "sector": "Farmacja",
    "divPerShare": 13,
    "divYield": 1.4,
    "exDate": "2026-06-10",
    "payDate": "2026-07-01",
    "recordDate": "2026-06-12",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 30,
    "streak": 16,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 12,
        "yield": 1.4
      },
      {
        "year": 2023,
        "amount": 11,
        "yield": 1.3
      },
      {
        "year": 2022,
        "amount": 9.5,
        "yield": 1.2
      }
    ]
  },
  {
    "ticker": "TEN",
    "name": "Ten Square Games S.A.",
    "sector": "Gry",
    "divPerShare": 3.5,
    "divYield": 5.5,
    "exDate": "2026-06-10",
    "payDate": "2026-07-01",
    "recordDate": "2026-06-12",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 70,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 3,
        "yield": 5.8
      },
      {
        "year": 2023,
        "amount": 5,
        "yield": 7
      },
      {
        "year": 2022,
        "amount": 8,
        "yield": 8.5
      }
    ]
  },
  {
    "ticker": "WWL",
    "name": "Wawel S.A.",
    "sector": "Spożywczy",
    "divPerShare": 26,
    "divYield": 3.5,
    "exDate": "2026-06-10",
    "payDate": "2026-07-01",
    "recordDate": "2026-06-12",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 19,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 25,
        "yield": 3.5
      },
      {
        "year": 2023,
        "amount": 20,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 15,
        "yield": 2.5
      }
    ]
  },
  {
    "ticker": "DNP",
    "name": "DINO Polska S.A.",
    "sector": "Handel",
    "divPerShare": 1.4,
    "divYield": 0.3,
    "exDate": "2026-06-17",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-19",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 10,
    "streak": 7,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 1.2,
        "yield": 0.3
      },
      {
        "year": 2023,
        "amount": 1,
        "yield": 0.3
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 0.2
      }
    ]
  },
  {
    "ticker": "CDR",
    "name": "CD Projekt S.A.",
    "sector": "Gry",
    "divPerShare": 1.2,
    "divYield": 0.5,
    "exDate": "2026-06-17",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-19",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 15,
    "streak": 2,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 1,
        "yield": 0.5
      },
      {
        "year": 2023,
        "amount": 1,
        "yield": 0.4
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "MBR",
    "name": "Mo-BRUK S.A.",
    "sector": "Usługi środowiskowe",
    "divPerShare": 8.5,
    "divYield": 4.5,
    "exDate": "2026-06-17",
    "payDate": "2026-07-08",
    "recordDate": "2026-06-19",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 6,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 8,
        "yield": 4.5
      },
      {
        "year": 2023,
        "amount": 7.5,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 14,
        "yield": 6.5
      }
    ]
  },
  {
    "ticker": "EBP",
    "name": "Erste Bank Polska S.A. (d. Santander BP)",
    "sector": "Banki",
    "divPerShare": 36,
    "divYield": 6,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 4,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 28.8,
        "yield": 5.3
      },
      {
        "year": 2023,
        "amount": 25,
        "yield": 4.9
      },
      {
        "year": 2022,
        "amount": 7,
        "yield": 2.1
      }
    ]
  },
  {
    "ticker": "UNT",
    "name": "Unimot S.A.",
    "sector": "Energetyka",
    "divPerShare": 5,
    "divYield": 6.5,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 7,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 4.5,
        "yield": 6.4
      },
      {
        "year": 2023,
        "amount": 4,
        "yield": 5.8
      },
      {
        "year": 2022,
        "amount": 5,
        "yield": 7.2
      }
    ]
  },
  {
    "ticker": "ACP",
    "name": "Asseco Poland S.A.",
    "sector": "Technologia",
    "divPerShare": 3.9,
    "divYield": 4,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 15,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 3.71,
        "yield": 4.2
      },
      {
        "year": 2023,
        "amount": 3.51,
        "yield": 4
      },
      {
        "year": 2022,
        "amount": 3.01,
        "yield": 3.6
      }
    ]
  },
  {
    "ticker": "DVL",
    "name": "Develia S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 0.5,
    "divYield": 3.5,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 45,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.45,
        "yield": 3.5
      },
      {
        "year": 2023,
        "amount": 0.4,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 0.3,
        "yield": 2.8
      }
    ]
  },
  {
    "ticker": "PHN",
    "name": "Polski Holding Nieruchomości S.A.",
    "sector": "Nieruchomości",
    "divPerShare": 0.65,
    "divYield": 4,
    "exDate": "2026-06-24",
    "payDate": "2026-07-15",
    "recordDate": "2026-06-26",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.58,
        "yield": 3.8
      },
      {
        "year": 2023,
        "amount": 0.5,
        "yield": 3.5
      },
      {
        "year": 2022,
        "amount": 0.4,
        "yield": 3
      }
    ]
  },
  {
    "ticker": "MIL",
    "name": "Bank Millennium S.A.",
    "sector": "Banki",
    "divPerShare": 1,
    "divYield": 6.5,
    "exDate": "2026-07-01",
    "payDate": "2026-07-22",
    "recordDate": "2026-07-03",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 2,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.8,
        "yield": 6.7
      },
      {
        "year": 2023,
        "amount": 0,
        "yield": 0
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "BHW",
    "name": "Bank Handlowy w Warszawie S.A.",
    "sector": "Banki",
    "divPerShare": 14,
    "divYield": 12.5,
    "exDate": "2026-07-01",
    "payDate": "2026-07-22",
    "recordDate": "2026-07-03",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 100,
    "streak": 9,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 10.34,
        "yield": 8.6
      },
      {
        "year": 2023,
        "amount": 9.25,
        "yield": 7.8
      },
      {
        "year": 2022,
        "amount": 6.16,
        "yield": 6.5
      }
    ]
  },
  {
    "ticker": "BFT",
    "name": "Benefit Systems S.A.",
    "sector": "HR/Benefity",
    "divPerShare": 24,
    "divYield": 2.4,
    "exDate": "2026-07-01",
    "payDate": "2026-07-22",
    "recordDate": "2026-07-03",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 45,
    "streak": 6,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 20,
        "yield": 2.2
      },
      {
        "year": 2023,
        "amount": 16,
        "yield": 1.8
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "PEO",
    "name": "Bank Pekao S.A.",
    "sector": "Banki",
    "divPerShare": 18,
    "divYield": 8.5,
    "exDate": "2026-07-01",
    "payDate": "2026-07-22",
    "recordDate": "2026-07-03",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 16.6,
        "yield": 8.2
      },
      {
        "year": 2023,
        "amount": 14.99,
        "yield": 7.8
      },
      {
        "year": 2022,
        "amount": 9,
        "yield": 6.2
      }
    ]
  },
  {
    "ticker": "PKO",
    "name": "PKO Bank Polski S.A.",
    "sector": "Banki",
    "divPerShare": 3,
    "divYield": 4.5,
    "exDate": "2026-07-08",
    "payDate": "2026-07-29",
    "recordDate": "2026-07-10",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 5,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 2.62,
        "yield": 4.1
      },
      {
        "year": 2023,
        "amount": 1.98,
        "yield": 3.3
      },
      {
        "year": 2022,
        "amount": 1.44,
        "yield": 3
      }
    ]
  },
  {
    "ticker": "SKA",
    "name": "Fabryka Farb i Lakierów Śnieżka S.A.",
    "sector": "Chemia",
    "divPerShare": 3.1,
    "divYield": 4.5,
    "exDate": "2026-07-08",
    "payDate": "2026-07-29",
    "recordDate": "2026-07-10",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 13,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 2.9,
        "yield": 4.5
      },
      {
        "year": 2023,
        "amount": 2.6,
        "yield": 4.2
      },
      {
        "year": 2022,
        "amount": 2.3,
        "yield": 4
      }
    ]
  },
  {
    "ticker": "FRO",
    "name": "Ferro S.A.",
    "sector": "Przemysł",
    "divPerShare": 3.8,
    "divYield": 5,
    "exDate": "2026-07-08",
    "payDate": "2026-07-29",
    "recordDate": "2026-07-10",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 7,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 3.5,
        "yield": 5
      },
      {
        "year": 2023,
        "amount": 3.2,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 2.8,
        "yield": 4.5
      }
    ]
  },
  {
    "ticker": "STP",
    "name": "Stalprodukt S.A.",
    "sector": "Przemysł",
    "divPerShare": 16,
    "divYield": 3.8,
    "exDate": "2026-07-15",
    "payDate": "2026-08-05",
    "recordDate": "2026-07-17",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 23,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 15,
        "yield": 3.8
      },
      {
        "year": 2023,
        "amount": 12,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 10,
        "yield": 3
      }
    ]
  },
  {
    "ticker": "PKN",
    "name": "PKN ORLEN S.A.",
    "sector": "Energetyka",
    "divPerShare": 4.5,
    "divYield": 5.5,
    "exDate": "2026-07-22",
    "payDate": "2026-08-12",
    "recordDate": "2026-07-24",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 40,
    "streak": 9,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 4.15,
        "yield": 5.6
      },
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 6.8
      },
      {
        "year": 2022,
        "amount": 3.5,
        "yield": 4.6
      }
    ]
  },
  {
    "ticker": "GPW",
    "name": "GPW S.A.",
    "sector": "Finanse",
    "divPerShare": 3.25,
    "divYield": 5,
    "exDate": "2026-07-22",
    "payDate": "2026-08-05",
    "recordDate": "2026-07-24",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 72,
    "streak": 13,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 3.15,
        "yield": 6.1
      },
      {
        "year": 2023,
        "amount": 2.8,
        "yield": 5.8
      },
      {
        "year": 2022,
        "amount": 2.4,
        "yield": 5.5
      }
    ]
  },
  {
    "ticker": "PCR",
    "name": "PCC Rokita S.A.",
    "sector": "Chemia",
    "divPerShare": 7,
    "divYield": 5.5,
    "exDate": "2026-07-22",
    "payDate": "2026-08-12",
    "recordDate": "2026-07-24",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 9,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 6.5,
        "yield": 5.2
      },
      {
        "year": 2023,
        "amount": 5.5,
        "yield": 4.8
      },
      {
        "year": 2022,
        "amount": 8,
        "yield": 6.5
      }
    ]
  },
  {
    "ticker": "ALR",
    "name": "Alior Bank S.A.",
    "sector": "Banki",
    "divPerShare": 5,
    "divYield": 4.5,
    "exDate": "2026-07-22",
    "payDate": "2026-08-12",
    "recordDate": "2026-07-24",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 50,
    "streak": 3,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 4.4,
        "yield": 4
      },
      {
        "year": 2023,
        "amount": 2.2,
        "yield": 2.5
      },
      {
        "year": 2022,
        "amount": 0,
        "yield": 0
      }
    ]
  },
  {
    "ticker": "APT",
    "name": "Apator S.A.",
    "sector": "Przemysł",
    "divPerShare": 0.55,
    "divYield": 3,
    "exDate": "2026-07-29",
    "payDate": "2026-08-19",
    "recordDate": "2026-07-31",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 45,
    "streak": 13,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.5,
        "yield": 3
      },
      {
        "year": 2023,
        "amount": 0.5,
        "yield": 3.2
      },
      {
        "year": 2022,
        "amount": 0.5,
        "yield": 3.5
      }
    ]
  },
  {
    "ticker": "LWB",
    "name": "Bogdanka S.A.",
    "sector": "Surowce",
    "divPerShare": 4,
    "divYield": 7,
    "exDate": "2026-08-12",
    "payDate": "2026-09-02",
    "recordDate": "2026-08-14",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 55,
    "streak": 7,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 5.2,
        "yield": 8.9
      },
      {
        "year": 2023,
        "amount": 7.5,
        "yield": 10.5
      },
      {
        "year": 2022,
        "amount": 10,
        "yield": 12
      }
    ]
  },
  {
    "ticker": "PZU",
    "name": "PZU S.A.",
    "sector": "Ubezpieczenia",
    "divPerShare": 3.1,
    "divYield": 5.5,
    "exDate": "2026-09-09",
    "payDate": "2026-09-30",
    "recordDate": "2026-09-11",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 75,
    "streak": 13,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 2.9,
        "yield": 5.8
      },
      {
        "year": 2023,
        "amount": 2.8,
        "yield": 5.6
      },
      {
        "year": 2022,
        "amount": 2.4,
        "yield": 5.2
      }
    ]
  },
  {
    "ticker": "ASB",
    "name": "ASBISc Enterprises Plc",
    "sector": "Technologia",
    "divPerShare": 0.8,
    "divYield": 2.8,
    "exDate": "2026-11-16",
    "payDate": "2026-11-26",
    "recordDate": "2026-11-18",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 42,
    "streak": 7,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 0.74,
        "yield": 2.6
      },
      {
        "year": 2023,
        "amount": 0.8,
        "yield": 3
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 4.5
      }
    ]
  },
  {
    "ticker": "AMB",
    "name": "Ambra S.A.",
    "sector": "Spożywczy",
    "divPerShare": 1.3,
    "divYield": 4.2,
    "exDate": "2026-12-09",
    "payDate": "2026-12-30",
    "recordDate": "2026-12-11",
    "year": 2025,
    "frequency": "roczna",
    "payoutRatio": 60,
    "streak": 19,
    "status": "Prognoza (orientacyjna)",
    "history": [
      {
        "year": 2024,
        "amount": 1.2,
        "yield": 4.2
      },
      {
        "year": 2023,
        "amount": 1.1,
        "yield": 4
      },
      {
        "year": 2022,
        "amount": 1,
        "yield": 3.8
      }
    ]
  }
];

/**
 * Miesiące po polsku
 */
export const MONTHS_PL = ["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
