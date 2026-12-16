import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// Try multiple paths — process.cwd() and __dirname-relative for Vercel compatibility
function readHistory() {
  const paths = [
    join(process.cwd(), "data", "fear-greed-history.json"),
  ];

  try {
    const dir = typeof __dirname !== "undefined"
      ? __dirname
      : dirname(fileURLToPath(import.meta.url));
    paths.push(join(dir, "..", "data", "fear-greed-history.json"));
  } catch {}

  for (const p of paths) {
    try {
      if (existsSync(p)) {
        return JSON.parse(readFileSync(p, "utf-8"));
      }
    } catch {}
  }
  return null;
}

// Unified 5-zone classification: 0-24, 25-44, 45-55, 56-74, 75-100
function getLabel(v) {
  const s = Math.round(v);
  if (s <= 24) return "Skrajna panika";
  if (s <= 44) return "Strach";
  if (s <= 55) return "Neutralny";
  if (s <= 74) return "Chciwość";
  return "Skrajna chciwość";
}

function getColor(v) {
  const s = Math.round(v);
  if (s <= 24) return "#dc2626";
  if (s <= 44) return "#ea580c";
  if (s <= 55) return "#ca8a04";
  if (s <= 74) return "#16a34a";
  return "#15803d";
}

function shiftDateDays(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function daysBetween(dateA, dateB) {
  const a = Date.parse(`${dateA}T00:00:00Z`);
  const b = Date.parse(`${dateB}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/**
 * Find the entry closest to `targetDaysAgo` calendar days before `latest.date`
 * (preferring <= target date, with fallback up to `maxToleranceDays` away so
 * non-trading holidays/weekends match cleanly while missing 1Y history returns null).
 */
function findByCalendarDaysAgo(validHistory, latestDate, targetDaysAgo, maxToleranceDays = 10) {
  if (validHistory.length < 2) return null;
  const targetDate = shiftDateDays(latestDate, -targetDaysAgo);
  let best = null;
  let bestDiff = Infinity;

  for (let i = validHistory.length - 2; i >= 0; i--) {
    const entry = validHistory[i];
    if (!entry.date) continue;
    const diff = Math.abs(daysBetween(entry.date, targetDate));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = entry;
    } else if (entry.date < targetDate && diff > bestDiff) {
      break;
    }
  }
  return best && bestDiff <= maxToleranceDays ? best : null;
}

export default function handler(req, res) {
  try {
    const history = readHistory();

    if (!history) {
      return res.status(503).json({
        error: "Fear & Greed data not yet available",
        message: "Dane indeksu Fear & Greed nie są jeszcze dostępne. Zostaną obliczone przy następnej aktualizacji.",
      });
    }

    if (!Array.isArray(history) || history.length === 0) {
      return res.status(503).json({ error: "Empty history" });
    }

    const validHistory = history
      .filter((h) => h && typeof h.value === "number" && !Number.isNaN(h.value) && typeof h.date === "string")
      .sort((a, b) => a.date.localeCompare(b.date));

    if (validHistory.length === 0) {
      return res.status(503).json({ error: "No valid values in history" });
    }

    const latest = validHistory[validHistory.length - 1];

    // Calendar-accurate historical reference points
    const prevSession = validHistory.length >= 2 ? validHistory[validHistory.length - 2] : null;
    const weekEntry = findByCalendarDaysAgo(validHistory, latest.date, 7, 5);
    const monthEntry = findByCalendarDaysAgo(validHistory, latest.date, 30, 7);
    const yearEntry = findByCalendarDaysAgo(validHistory, latest.date, 365, 14);

    // 52-week (365 calendar days) min/max strictly within last year
    const yearCutoff = shiftDateDays(latest.date, -365);
    const trailingYear = validHistory.filter((h) => h.date >= yearCutoff);
    const statsPool = trailingYear.length > 0 ? trailingYear : validHistory;
    const minEntry = statsPool.reduce((a, b) => (a.value < b.value ? a : b));
    const maxEntry = statsPool.reduce((a, b) => (a.value > b.value ? a : b));

    // Per-indicator trailing 30-session series for mini-sparklines on /fear-greed
    const recent30 = validHistory.slice(-30);
    const indicatorTrends = {};
    for (const entry of recent30) {
      for (const ind of entry.indicators || []) {
        if (!ind?.name || typeof ind.value !== "number") continue;
        if (!indicatorTrends[ind.name]) indicatorTrends[ind.name] = [];
        indicatorTrends[ind.name].push(ind.value);
      }
    }

    const normalizedIndicators = (latest.indicators || []).map((ind) => ({
      ...ind,
      label: getLabel(ind.value),
    }));

    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({
      current: {
        date: latest.date,
        value: latest.value,
        label: getLabel(latest.value),
        color: getColor(latest.value),
        indicators: normalizedIndicators,
        indicatorsUsed: latest.indicatorsUsed || normalizedIndicators.length || 0,
        updatedAt: latest.updatedAt,
      },
      historical: {
        yesterday: prevSession?.value ?? null,
        weekAgo: weekEntry?.value ?? null,
        monthAgo: monthEntry?.value ?? null,
        yearAgo: yearEntry?.value ?? null,
      },
      historicalDates: {
        yesterday: prevSession?.date ?? null,
        weekAgo: weekEntry?.date ?? null,
        monthAgo: monthEntry?.date ?? null,
        yearAgo: yearEntry?.date ?? null,
      },
      indicatorTrends,
      history: validHistory.map((h) => ({
        date: h.date,
        value: h.value,
        label: getLabel(h.value),
      })),
      yearMin: minEntry.value,
      yearMax: maxEntry.value,
      yearMinDate: minEntry.date,
      yearMaxDate: maxEntry.date,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to read Fear & Greed data" });
  }
}
