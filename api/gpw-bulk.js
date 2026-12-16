import { toYahoo, YF_HEADERS } from "./_yahoo-map.js";
import { singleParam, isAllowedSymbol } from "./_validate.js";
import { marketCacheHeader } from "./_cache.js";
import { fetchStooqBatch } from "./_stooq-fallback.js";
import { getYahooCrumb } from "./_yahoo-crumb.js";

const SPARK_BATCH = 20;
const QUOTE_BATCH = 50;
const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 50;
const FETCH_TIMEOUT_MS = 8_000;

async function fetchSparkBatch(yahooSymbols) {
  const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(yahooSymbols.join(","))}&range=10d&interval=1d`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const res = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
    clearTimeout(t);
    if (!res.ok) return {};
    return await res.json();
  } catch {
    return {};
  }
}

async function fetchQuoteVolBatch(yahooSymbols, crumb, cookie) {
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(yahooSymbols.join(","))}&crumb=${encodeURIComponent(crumb)}`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { ...YF_HEADERS, Cookie: cookie },
    });
    clearTimeout(t);
    if (!r.ok) return [];
    const j = await r.json();
    return j?.quoteResponse?.result || [];
  } catch {
    return [];
  }
}

async function fetchYahooSymbol(yahooSymbol, retries = 2) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=10d`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      const response = await fetch(url, { signal: ctrl.signal, headers: YF_HEADERS });
      clearTimeout(t);
      if (response.status === 429 || response.status >= 500) {
        if (attempt < retries) { await new Promise(r => setTimeout(r, 500 * (attempt + 1))); continue; }
        return null;
      }
      const json = await response.json();

      const result = json?.chart?.result?.[0];
      if (!result) return null;

      const rawCloses = result.indicators?.quote?.[0]?.close || [];
      const closes = rawCloses.filter(c => c !== null && !isNaN(c));
      if (closes.length < 1) return null;

      const today = closes[closes.length - 1];
      const yesterday = closes.length >= 2 ? closes[closes.length - 2] : today;
      const weekAgo   = closes.length >= 6 ? closes[closes.length - 6] : yesterday;

      const rawVolumes = result.indicators?.quote?.[0]?.volume || [];
      const volume = rawVolumes[rawVolumes.length - 1] || 0;

      const change24h = yesterday ? ((today - yesterday) / yesterday) * 100 : 0;
      const change7d  = weekAgo   ? ((today - weekAgo)   / weekAgo)   * 100 : 0;

      return {
        close:     today,
        volume,
        change24h: parseFloat(change24h.toFixed(2)),
        change7d:  parseFloat(change7d.toFixed(2)),
        sparkline: closes,
      };
    } catch {
      if (attempt < retries) { await new Promise(r => setTimeout(r, 500 * (attempt + 1))); continue; }
      return null;
    }
  }
  return null;
}

export default async function handler(req, res) {
  const symbols = singleParam(req.query?.symbols);
  if (!symbols) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(400).json({ error: "symbols parameter required (comma-separated)" });
  }

  const list = [...new Set(
    symbols
      .split(",")
      .map(s => s.trim().toLowerCase())
      .filter(s => isAllowedSymbol(s))
  )].slice(0, 150);

  if (list.length === 0) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(400).json({ error: "No valid supported symbols requested" });
  }
  const entries = list.map(s => ({ stooq: s, yahoo: toYahoo(s) }));
  const data = {};

  // ── Strategy 1: Yahoo Spark (fast batch closes) + Quote (volume & live px) ──
  const sparkBatches = [];
  for (let i = 0; i < entries.length; i += SPARK_BATCH) {
    sparkBatches.push(entries.slice(i, i + SPARK_BATCH));
  }

  const quotePromise = (async () => {
    try {
      const { crumb, cookieStr } = await getYahooCrumb();
      const qBatches = [];
      for (let i = 0; i < entries.length; i += QUOTE_BATCH) {
        qBatches.push(entries.slice(i, i + QUOTE_BATCH).map(e => e.yahoo));
      }
      const resArr = await Promise.all(qBatches.map(b => fetchQuoteVolBatch(b, crumb, cookieStr)));
      const bySym = new Map();
      for (const q of resArr.flat()) bySym.set(q.symbol, q);
      return bySym;
    } catch {
      return new Map();
    }
  })();

  const [sparkResults, quoteBySym] = await Promise.all([
    Promise.all(sparkBatches.map(b => fetchSparkBatch(b.map(e => e.yahoo)))),
    quotePromise,
  ]);
  const sparkMerged = Object.assign({}, ...sparkResults);

  for (const { stooq, yahoo } of entries) {
    const sp = sparkMerged[yahoo];
    const q = quoteBySym.get(yahoo);
    const closes = (sp?.close || []).filter(c => c != null && !isNaN(c));
    const livePx = q?.regularMarketPrice || q?.regularMarketPreviousClose;
    const today = livePx || closes[closes.length - 1];
    if (!today) continue;

    const yesterday = closes.length >= 2 ? closes[closes.length - 2] : (q?.regularMarketPreviousClose || today);
    const weekAgo = closes.length >= 6 ? closes[closes.length - 6] : yesterday;

    const change24h = q?.regularMarketChangePercent != null
      ? q.regularMarketChangePercent
      : (sp?.fulldayChangePercent != null
        ? sp.fulldayChangePercent
        : (yesterday ? ((today - yesterday) / yesterday) * 100 : 0));
    const change7d = weekAgo ? ((today - weekAgo) / weekAgo) * 100 : 0;

    data[stooq] = {
      close: today,
      volume: q?.regularMarketVolume || 0,
      change24h: parseFloat(Number(change24h).toFixed(2)),
      change7d: parseFloat(change7d.toFixed(2)),
      sparkline: closes.length ? closes : [today],
    };
  }

  // ── Strategy 2: Yahoo v8/chart fallback for remaining symbols ──
  const missingAfterSpark = entries.filter(e => !data[e.stooq]);
  for (let i = 0; i < missingAfterSpark.length; i += BATCH_SIZE) {
    const batch = missingAfterSpark.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(({ yahoo }) => fetchYahooSymbol(yahoo))
    );
    for (let j = 0; j < batch.length; j++) {
      const r = results[j];
      if (r.status === "fulfilled" && r.value) {
        data[batch[j].stooq] = r.value;
      }
    }
    if (i + BATCH_SIZE < missingAfterSpark.length) {
      await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  // ── Strategy 3: Stooq fallback for remaining missing symbols ──
  const missing = list.filter(s => !data[s]);
  if (missing.length > 0) {
    const stooqData = await fetchStooqBatch(missing, 350);
    for (const [sym, quote] of Object.entries(stooqData)) {
      data[sym] = quote;
    }
  }

  res.setHeader("Cache-Control", marketCacheHeader({
    openMaxAge: 15, openSMaxAge: 60, openSwr: 300,
    closedMaxAge: 300, closedSMaxAge: 3600, closedSwr: 86400,
  }));
  res.status(200).json(data);
}
