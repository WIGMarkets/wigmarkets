// ── localStorage cache with TTL ──────────────────────────────────────────────

const CACHE_PREFIX = "wm_cache_";

function hashKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function cacheGetEntry(key, maxAgeMs) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    const age = Date.now() - ts;
    if (age > maxAgeMs) return null;
    return { data, age };
  } catch { return null; }
}

function cacheSet(key, data) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch { /* quota exceeded — ignore */ }
}

// TTL constants (ms)
const TTL_STOCKS       = 2 * 60 * 1000;   // 2 min
const TTL_FEAR         = 10 * 60 * 1000;  // 10 min (CDN handles 1h edge cache)
const TTL_NEWS         = 10 * 60 * 1000;  // 10 min
const TTL_INDICES      = 45 * 1000;       // 45s (under 60s refresh interval)
const TTL_REDDIT       = 5 * 60 * 1000;   // 5 min
const TTL_FUNDAMENTALS = 15 * 60 * 1000;  // 15 min
const TTL_STOOQ_QUOTE  = 60 * 1000;       // 60 s

/**
 * Cached fetch helper: returns cached data immediately if fresh,
 * triggers background revalidation only once the entry passes half its TTL
 * (true stale-while-revalidate without redundant network spam).
 */
async function cachedFetch(cacheKey, ttl, fetcher) {
  const hit = cacheGetEntry(cacheKey, ttl);
  if (hit !== null) {
    if (hit.age > ttl * 0.5) {
      dedup(`bg_${cacheKey}`, () =>
        fetcher().then(data => { if (data) cacheSet(cacheKey, data); }).catch(() => {})
      );
    }
    return hit.data;
  }
  const data = await fetcher();
  if (data) cacheSet(cacheKey, data);
  return data;
}

// ── In-flight deduplication ─────────────────────────────────────────────────

const inflight = new Map();

function dedup(key, fn) {
  if (inflight.has(key)) return inflight.get(key);
  const promise = fn().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

// ── API functions ───────────────────────────────────────────────────────────

export async function fetchStooq(symbol) {
  if (!symbol) return null;
  const key = `stooq_${String(symbol).toLowerCase()}`;
  const cached = memGet(key, TTL_STOOQ_QUOTE);
  if (cached) return cached;
  return dedup(key, async () => {
    try {
      const res = await fetch(`/api/stooq?symbol=${encodeURIComponent(symbol)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.close) memSet(key, data);
      return data;
    } catch { return null; }
  });
}

export async function fetchBulk(symbols) {
  const sorted = [...new Set(symbols)].sort();
  if (!sorted.length) return {};
  const keyHash = hashKey(sorted.join(","));
  const dedupKey = `bulk_${keyHash}`;
  return dedup(dedupKey, () =>
    cachedFetch(`bulk_${keyHash}`, TTL_STOCKS, async () => {
      try {
        const CHUNK = 150;
        const chunks = [];
        for (let i = 0; i < sorted.length; i += CHUNK) {
          chunks.push(sorted.slice(i, i + CHUNK));
        }
        const results = await Promise.all(
          chunks.map(async (chunk) => {
            try {
              const res = await fetch(`/api/gpw-bulk?symbols=${chunk.join(",")}`);
              if (!res.ok) return {};
              return await res.json();
            } catch {
              return {};
            }
          })
        );
        const merged = Object.assign({}, ...results);
        return Object.keys(merged).length > 0 ? merged : null;
      } catch { return null; }
    }).then(d => d || {})
  );
}

// ── In-memory cache with TTL (for heavy chart series, avoids localStorage quota) ─

const memCache = new Map();

function memGet(key, maxAgeMs) {
  const hit = memCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > maxAgeMs) {
    memCache.delete(key);
    return null;
  }
  return hit.data;
}

function memSet(key, data) {
  if (memCache.size > 160) {
    const oldestKey = memCache.keys().next().value;
    if (oldestKey) memCache.delete(oldestKey);
  }
  memCache.set(key, { ts: Date.now(), data });
}

const TTL_HIST_1Y  = 5 * 60 * 1000;   // 5 min
const TTL_HIST_MAX = 15 * 60 * 1000;  // 15 min
const TTL_INTRADAY = 60 * 1000;       // 60 s

export async function fetchHistory(symbol, range = "1y", interval = "1d") {
  if (!symbol) return null;
  const normSym = String(symbol).toLowerCase();
  const normRange = range === "max" ? "max" : range === "5y" ? "5y" : "1y";
  const normInt = interval === "1wk" ? "1wk" : "1d";
  const key = `hist_${normSym}_${normRange}_${normInt}`;
  const ttl = normRange === "1y" ? TTL_HIST_1Y : TTL_HIST_MAX;

  const cached = memGet(key, ttl);
  if (cached) return cached;

  return dedup(key, async () => {
    try {
      const params = new URLSearchParams({ symbol: normSym, range: normRange });
      if (normInt !== "1d") params.set("interval", normInt);
      const res = await fetch(`/api/history?${params.toString()}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.prices?.length >= 2) {
        memSet(key, data);
        return data;
      }
      return null;
    } catch { return null; }
  });
}

const TTL_RSI = 60 * 60 * 1000; // 1 hour — matches server s-maxage

export async function fetchRSIBulk() {
  return dedup("rsi_bulk", () =>
    cachedFetch("rsi_bulk", TTL_RSI, async () => {
      try {
        const res = await fetch("/api/rsi-bulk");
        if (!res.ok) return null;
        const data = await res.json();
        return data?.rsi ? data : null;
      } catch { return null; }
    })
  );
}

export async function fetchHourly(symbol) {
  if (!symbol) return null;
  const normSym = String(symbol).toLowerCase();
  const key = `hourly_${normSym}`;
  const cached = memGet(key, TTL_INTRADAY);
  if (cached) return cached;

  return dedup(key, async () => {
    try {
      const res = await fetch(`/api/history?symbol=${encodeURIComponent(normSym)}&interval=1h`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.prices?.length >= 2) {
        memSet(key, data);
        return data;
      }
      return null;
    } catch { return null; }
  });
}

export async function fetchIntraday(symbol) {
  if (!symbol) return null;
  const normSym = String(symbol).toLowerCase();
  const key = `intraday_${normSym}`;
  const cached = memGet(key, TTL_INTRADAY);
  if (cached) return cached;

  return dedup(key, async () => {
    try {
      const res = await fetch(`/api/intraday?symbol=${encodeURIComponent(normSym)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.prices?.length >= 2) {
        memSet(key, data);
        return data;
      }
      return null;
    } catch { return null; }
  });
}

export async function fetchIndices() {
  // Deduplicate concurrent calls; cache is also used for instant hydration in App.jsx
  return dedup("indices", async () => {
    const url = "/api/indices";
    try {
      const res = await fetch(url);
      const data = await res.json();
      const arr = Array.isArray(data) ? data : [];
      if (arr.length > 0) {
        cacheSet("indices_v2", arr);
        return arr;
      }
      return [];
    } catch (err) {
      console.error("Indeksy WIG — błąd fetch:", err, "url:", url);
      return [];
    }
  });
}

export async function fetchFundamentals(symbol) {
  if (!symbol) return null;
  const norm = String(symbol).toLowerCase();
  const key = `fund_${norm}`;
  const cached = memGet(key, TTL_FUNDAMENTALS);
  if (cached) return cached;
  return dedup(key, async () => {
    try {
      const res = await fetch(`/api/fundamentals?symbol=${encodeURIComponent(norm)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data && !data.error) {
        memSet(key, data);
        return data;
      }
      return null;
    } catch { return null; }
  });
}

export async function fetchMarketNews(q = "", limit = 0) {
  if (q || limit) {
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (limit) params.set("limit", String(limit));
      const res = await fetch(`/api/news?${params.toString()}`);
      return await res.json();
    } catch { return null; }
  }
  return cachedFetch("news", TTL_NEWS, async () => {
    try {
      const res = await fetch("/api/news");
      return await res.json();
    } catch { return null; }
  });
}

export async function fetchEspiFilings(ticker = "", limit = 25) {
  const key = `espi_${ticker || "all"}_${limit}`;
  return cachedFetch(key, 5 * 60 * 1000, async () => {
    try {
      const params = new URLSearchParams({ type: "espi", limit: String(limit) });
      if (ticker) params.set("ticker", ticker);
      const res = await fetch(`/api/news?${params.toString()}`);
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  });
}

export async function fetchNbpRates() {
  return cachedFetch("nbp_rates", 30 * 60 * 1000, async () => {
    try {
      const res = await fetch("/api/stooq?type=nbp");
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  });
}

export async function fetchRedditTrends(tickers) {
  const sorted = [...tickers].sort();
  const key = `reddit_${hashKey(sorted.join(","))}`;
  return cachedFetch(key, TTL_REDDIT, async () => {
    try {
      const res = await fetch(`/api/reddit?tickers=${sorted.join(",")}`);
      return await res.json();
    } catch { return null; }
  }).then(d => d || { ranked: [], postsScanned: 0 });
}

export async function fetchFearGreed() {
  return dedup("feargreed_v2", () =>
    cachedFetch("feargreed_v2", TTL_FEAR, async () => {
      try {
        const res = await fetch("/api/fear-greed");
        if (!res.ok) return null;
        const data = await res.json();
        return data?.error ? null : data;
      } catch { return null; }
    })
  );
}

/**
 * Load the dynamic GPW stock list from /api/gpw-screener.
 * Returns { stocks, quotes, lastRefresh } on success, or null if unavailable.
 */
export async function fetchDynamicList() {
  return dedup("screener_v2", () =>
    cachedFetch("screener_v2", TTL_STOCKS, async () => {
      try {
        const res = await fetch("/api/gpw-screener");
        if (!res.ok) return null;
        const data = await res.json();
        return data?.ok ? data : null;
      } catch { return null; }
    })
  );
}

