import { GPW_COMPANIES } from "./gpw-companies.js";
import { DIVIDENDS } from "./dividends.js";
import { FEAR_HISTORY_YEAR } from "./constants.js";

function buildDividendStats() {
  const active = DIVIDENDS.filter((d) => d.divPerShare > 0 && d.divYield > 0);
  const topYield = [...active].sort((a, b) => b.divYield - a.divYield).slice(0, 10);
  const aristocrats = [...active]
    .filter((d) => (d.streak || 0) >= 10)
    .sort((a, b) => (b.streak || 0) - (a.streak || 0))
    .slice(0, 10);
  const avgYield = active.length ? active.reduce((s, d) => s + d.divYield, 0) / active.length : 0;
  return { count: active.length, avgYield, topYield, aristocrats };
}

function buildSectorStats() {
  const counts = new Map();
  for (const c of GPW_COMPANIES) {
    counts.set(c.sector, (counts.get(c.sector) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

export function getReports() {
  const div = buildDividendStats();
  const sectors = buildSectorStats();
  const fgValues = FEAR_HISTORY_YEAR.map((x) => x.v);
  const fgAvg = fgValues.length ? fgValues.reduce((a, b) => a + b, 0) / fgValues.length : 50;
  const fgMin = fgValues.length ? Math.min(...fgValues) : 0;
  const fgMax = fgValues.length ? Math.max(...fgValues) : 100;

  return [
    {
      slug: "raport-dywidendowy-gpw-2026",
      title: "Raport Dywidendowy GPW 2026: liderzy stopy wypłaty i arystokraci dywidendowi",
      summary: `Analiza ${div.count} wypłat dywidend na GPW: średnia stopa dywidendy wynosi ${div.avgYield.toFixed(2)}%, a najdłuższe nieprzerwane serie wypłat przekraczają 15–20 lat.`,
      publishedAt: "2026-12-10",
      authorSlug: "zespol-analiz-fundamentalnych",
      highlights: [
        `Przeanalizowano ${div.count} ogłoszonych i wypłaconych dywidend spółek z GPW.`,
        `Średnia stopa dywidendy w zestawieniu: ${div.avgYield.toFixed(2)}%.`,
        `Liderem serii wypłat wśród analizowanych spółek jest ${div.aristocrats[0]?.name || "Kęty"} (${div.aristocrats[0]?.streak || 20} lat z rzędu).`,
      ],
      tableTitle: "Top 10 spółek o najwyższej stopie dywidendy",
      tableHeaders: ["Spółka", "Sektor", "Dywidenda / akcję", "Stopa dywidendy", "Seria (lata)"],
      tableRows: div.topYield.map((d) => [
        `${d.name} (${d.ticker})`,
        d.sector,
        `${d.divPerShare.toFixed(2)} zł`,
        `${d.divYield.toFixed(1)}%`,
        String(d.streak || 1),
      ]),
    },
    {
      slug: "barometr-nastrojow-gpw-fear-greed",
      title: "Barometr nastrojów GPW: roczna analiza GPW Fear & Greed Index",
      summary: `Przegląd rocznych wahań autorskiego indeksu sentymentu GPW Fear & Greed: średni odczyt ${fgAvg.toFixed(1)} pkt w przedziale od ${fgMin} do ${fgMax} pkt.`,
      publishedAt: "2026-12-08",
      authorSlug: "redakcja-gpw",
      highlights: [
        `Średni poziom sentymentu na GPW w badanym okresie: ${fgAvg.toFixed(1)} / 100 pkt.`,
        `Ekstremum strachu wyniosło ${fgMin} pkt, a szczyt chciwości osiągnął ${fgMax} pkt.`,
        "Historycznie odczyty poniżej 25 pkt (Skrajna panika) często zbiegały się z lokalnymi dołkami WIG20.",
      ],
      tableTitle: "Ostatnie punkty pomiarowe GPW Fear & Greed",
      tableHeaders: ["Okres", "Wartość (0–100)", "Strefa sentymentu"],
      tableRows: FEAR_HISTORY_YEAR.slice(-10).map((p) => [
        p.d,
        String(p.v),
        p.v < 25 ? "Skrajna panika" : p.v < 45 ? "Strach" : p.v <= 55 ? "Neutralny" : p.v <= 75 ? "Chciwość" : "Skrajna chciwość",
      ]),
    },
    {
      slug: "mapa-sektorow-gpw-2026",
      title: `Mapa sektorowa GPW 2026: struktura ${GPW_COMPANIES.length} spółek głównego rynku`,
      summary: `Zestawienie liczebności i koncentracji branżowej ${GPW_COMPANIES.length} spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie.`,
      publishedAt: "2026-12-05",
      authorSlug: "redakcja-gpw",
      highlights: [
        `Monitorowana baza obejmuje ${GPW_COMPANIES.length} aktywnych spółek z WIG20, mWIG40, sWIG80 oraz szerokiego WIG.`,
        `Najliczniej reprezentowanym sektorem pod względem liczby emitentów jest ${sectors[0]?.[0]} (${sectors[0]?.[1]} spółek).`,
        "Sektor bankowy i energetyczny odpowiadają za największą wagę w indeksie WIG20.",
      ],
      tableTitle: "Liczba spółek GPW według sektorów",
      tableHeaders: ["Sektor", "Liczba spółek", "Udział w rynku (%)"],
      tableRows: sectors.slice(0, 12).map(([name, cnt]) => [
        name,
        String(cnt),
        `${((cnt / GPW_COMPANIES.length) * 100).toFixed(1)}%`,
      ]),
    },
  ];
}

export function getReportBySlug(slug) {
  return getReports().find((r) => r.slug === slug) || null;
}
