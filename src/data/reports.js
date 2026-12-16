import { GPW_COMPANIES } from "./gpw-companies.js";
import { DIVIDENDS } from "./dividends.js";
import fearGreedHistory from "../../data/fear-greed-history.json" with { type: "json" };

function buildDividendStats() {
  const active = DIVIDENDS.filter((d) => d.divPerShare > 0 && d.divYield > 0 && !String(d.status || "").startsWith("Prognoza"));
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

function buildSentimentStats() {
  const valid = (Array.isArray(fearGreedHistory) ? fearGreedHistory : [])
    .filter((x) => x && typeof x.value === "number" && Number.isFinite(x.value) && x.date);
  const vals = valid.map((x) => x.value);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const min = vals.length ? Math.min(...vals) : null;
  const max = vals.length ? Math.max(...vals) : null;
  const recent = valid.slice(-10).reverse();
  const lastDate = valid.length ? valid[valid.length - 1].date : "2026-12-16";
  return { count: valid.length, avg, min, max, recent, lastDate };
}

function sentimentLabel(v) {
  if (v < 25) return "Skrajna panika";
  if (v < 45) return "Strach";
  if (v <= 55) return "Neutralny";
  if (v <= 75) return "Optymizm";
  return "Skrajny optymizm";
}

export function getReports() {
  const div = buildDividendStats();
  const sectors = buildSectorStats();
  const fg = buildSentimentStats();

  return [
    {
      slug: "raport-dywidendowy-gpw-2026",
      title: "Zestawienie dywidendowe GPW: przegląd historycznych wypłat",
      summary: `Orientacyjne zestawienie ${div.count} historycznych wypłat dywidend w bazie WIGmarkets.pl (średnia stopa dywidendy: ${div.avgYield.toFixed(2)}%). Wiążące uchwały WZA publikowane są w systemie ESPI KNF.`,
      publishedAt: "2026-12-10",
      authorSlug: "zespol-analiz-fundamentalnych",
      highlights: [
        `Zestawienie obejmuje ${div.count} historycznych wypłat dywidend ujętych w bazie portalu (bez niepotwierdzonych prognoz).`,
        `Średnia historyczna stopa dywidendy w badanej próbie: ${div.avgYield.toFixed(2)}%.`,
        `Jedną z najdłuższych serii wypłat w zestawieniu posiada ${div.aristocrats[0]?.name || "Grupa Kęty"} (${div.aristocrats[0]?.streak || 20} lat).`,
      ],
      tableTitle: "Wybrane spółki o najwyższej historycznej stopie dywidendy w bazie",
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
      title: "Barometr nastrojów rynku akcji: analiza Indeksu Nastrojów Rynku Akcji",
      summary: fg.avg != null
        ? `Przegląd ${fg.count} sesyjnych odczytów Indeksu Nastrojów Rynku Akcji (0–100): średni odczyt ${fg.avg.toFixed(1)} pkt w przedziale od ${fg.min} do ${fg.max} pkt (stan na ${fg.lastDate}).`
        : "Przegląd historycznych odczytów Indeksu Nastrojów Rynku Akcji WIGmarkets.pl.",
      publishedAt: fg.lastDate,
      authorSlug: "redakcja-gpw",
      highlights: fg.avg != null ? [
        `Badana próba obejmuje ${fg.count} rzeczywistych sesyjnych odczytów wyliczonych po zamknięciu sesji (stan na ${fg.lastDate}).`,
        `Średni poziom Indeksu Nastrojów Rynku Akcji w badanym okresie wyniósł ${fg.avg.toFixed(1)} / 100 pkt.`,
        `Zakres wahań indeksu wyniósł od ${fg.min} pkt (minimum) do ${fg.max} pkt (maksimum). Wskaźnik ma charakter wyłącznie statystyczno-informacyjny.`,
      ] : [
        "Indeks Nastrojów Rynku Akcji wyliczany jest dziennie po zamknięciu sesji na podstawie 7 wskaźników ilościowych.",
      ],
      tableTitle: "Ostatnie 10 sesyjnych odczytów Indeksu Nastrojów Rynku Akcji",
      tableHeaders: ["Data sesji", "Wartość (0–100)", "Strefa nastroju"],
      tableRows: fg.recent.map((p) => [
        p.date,
        String(p.value),
        p.label || sentimentLabel(p.value),
      ]),
    },
    {
      slug: "mapa-sektorow-gpw-2026",
      title: `Mapa sektorowa GPW 2026: struktura ${GPW_COMPANIES.length} spółek głównego rynku`,
      summary: `Zestawienie liczebności i koncentracji branżowej ${GPW_COMPANIES.length} spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie.`,
      publishedAt: "2026-12-05",
      authorSlug: "redakcja-gpw",
      highlights: [
        `Monitorowana baza obejmuje ${GPW_COMPANIES.length} spółek z głównego rynku GPW (WIG20, mWIG40, sWIG80 oraz szeroki WIG).`,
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
