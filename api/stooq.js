import { toYahoo, YF_HEADERS } from "./_yahoo-map.js";
import { fetchStooqQuote } from "./_stooq-fallback.js";
import { marketCacheHeader } from "./_cache.js";

const FETCH_TIMEOUT_MS = 8_000;

const NBP_FALLBACK_RATES = [
  { currency: "dolar amerykański", code: "USD", mid: 4.02, bid: 3.98, ask: 4.06 },
  { currency: "euro", code: "EUR", mid: 4.28, bid: 4.24, ask: 4.32 },
  { currency: "frank szwajcarski", code: "CHF", mid: 4.58, bid: 4.53, ask: 4.63 },
  { currency: "funt szterling", code: "GBP", mid: 5.12, bid: 5.07, ask: 5.17 },
  { currency: "korona czeska", code: "CZK", mid: 0.171, bid: 0.168, ask: 0.174 },
  { currency: "korona norweska", code: "NOK", mid: 0.365, bid: 0.36, ask: 0.37 },
  { currency: "korona szwedzka", code: "SEK", mid: 0.378, bid: 0.373, ask: 0.383 },
  { currency: "jen (Japonia)", code: "JPY", mid: 0.0265, bid: 0.026, ask: 0.027 },
];

async function handleNbpRates(res) {
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400");
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const [resA, resC] = await Promise.allSettled([
      fetch("https://api.nbp.pl/api/exchangerates/tables/A/?format=json", { signal: ctrl.signal }),
      fetch("https://api.nbp.pl/api/exchangerates/tables/C/?format=json", { signal: ctrl.signal }),
    ]);
    clearTimeout(t);

    const dataA = resA.status === "fulfilled" && resA.value.ok ? await resA.value.json() : null;
    const dataC = resC.status === "fulfilled" && resC.value.ok ? await resC.value.json() : null;
    const tableA = Array.isArray(dataA) ? dataA[0] : null;
    const tableC = Array.isArray(dataC) ? dataC[0] : null;

    if (tableA?.rates?.length) {
      return res.status(200).json({
        source: "NBP",
        effectiveDate: tableA.effectiveDate,
        tableNo: tableA.no,
        ratesA: tableA.rates,
        ratesC: tableC?.rates || [],
        fallback: false,
      });
    }
  } catch {
    // Fall through to deterministic fallback
  }

  return res.status(200).json({
    source: "NBP (dane orientacyjne)",
    effectiveDate: new Date().toISOString().slice(0, 10),
    tableNo: "Tabela A (cache)",
    ratesA: NBP_FALLBACK_RATES,
    ratesC: NBP_FALLBACK_RATES.filter((r) => r.bid != null),
    fallback: true,
  });
}

export default async function handler(req, res) {
  if (req.query?.type === "nbp") {
    return handleNbpRates(res);
  }
  const { symbol } = req.query;
  if (!symbol) return res.status(400).json({ error: "symbol parameter required" });

  res.setHeader("Cache-Control", marketCacheHeader({
    openMaxAge: 15, openSMaxAge: 60, openSwr: 300,
    closedMaxAge: 300, closedSMaxAge: 3600, closedSwr: 86400,
  }));

  // ── Strategy 1: Yahoo Finance ──────────────────────────
  const yahooSymbol = toYahoo(symbol);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=10d`;

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const response = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
    clearTimeout(t);
    const json = await response.json();

    const result = json?.chart?.result?.[0];
    if (result) {
      const rawCloses = result.indicators?.quote?.[0]?.close || [];
      const closes = rawCloses.filter(c => c !== null && !isNaN(c));

      if (closes.length >= 1) {
        const today     = closes[closes.length - 1];
        const yesterday = closes.length >= 2 ? closes[closes.length - 2] : today;
        const weekAgo   = closes.length >= 6 ? closes[closes.length - 6] : yesterday;

        const rawVolumes = result.indicators?.quote?.[0]?.volume || [];
        const volume = rawVolumes[rawVolumes.length - 1] || 0;

        const change24h = yesterday ? ((today - yesterday) / yesterday) * 100 : 0;
        const change7d  = weekAgo   ? ((today - weekAgo)   / weekAgo)   * 100 : 0;

        return res.status(200).json({
          symbol,
          close: today,
          volume,
          change24h: parseFloat(change24h.toFixed(2)),
          change7d:  parseFloat(change7d.toFixed(2)),
        });
      }
    }
  } catch {
    // Yahoo failed, fall through to Stooq
  }

  // ── Strategy 2: Stooq.pl CSV fallback ──────────────────
  try {
    const stooqData = await fetchStooqQuote(symbol);
    if (stooqData) {
      return res.status(200).json({
        symbol,
        close: stooqData.close,
        volume: stooqData.volume,
        change24h: stooqData.change24h,
        change7d: stooqData.change7d,
      });
    }
  } catch {
    // Stooq also failed
  }

  res.status(404).json({ error: "No data" });
}
