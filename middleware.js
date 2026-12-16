import {
  SITE_URL,
  PUBLISHER_LOGO,
  FEAR_GREED_OG_IMAGE,
  DEFAULT_OG_IMAGE,
  escapeHtml,
  truncateDesc,
  fmtPrice,
  fmtPct,
  fmtNum,
  fmtCapMln,
  fmtVol,
  breadcrumbSchema,
  renderBotHtml,
} from "./src/lib/bot-html.js";

const CRAWLER_RE =
  /Googlebot|bingbot|GPTBot|OAI-SearchBot|ChatGPT-User|PerplexityBot|ClaudeBot|Applebot|Google-Extended|Twitterbot|facebookexternalhit|LinkedInBot|Slackbot|Discordbot|WhatsApp/i;

const CANONICAL_REDIRECTS_EXACT = {
  "/indeks": "/fear-greed",
  "/slowniczek": "/edukacja/slowniczek",
  "/edukacja/obligacje-skarbowe-2026": "/edukacja/obligacje-skarbowe",
  "/autor/marek-kowalczyk": "/redakcja",
  "/autor/anna-zielinska": "/redakcja",
  "/autor/tomasz-nowakowski": "/redakcja",
};

const LEGACY_TICKERS = {
  CCC: "MDV",
  SPL: "EBP",
};

const CANONICAL_INSTRUMENT_REDIRECTS = {
  XAU: "/surowce/cena-zlota",
  XAG: "/surowce/cena-srebra",
  CL: "/surowce/ropa-naftowa-wti",
  NG: "/surowce/gaz-ziemny",
  HG: "/surowce/miedz",
  WEAT: "/surowce/pszenica",
  CORN: "/surowce/kukurydza",
  SOY: "/surowce/soja",
  XPT: "/surowce/platyna",
  XPD: "/surowce/pallad",
  EURPLN: "/waluty/kurs-euro-eur-pln",
  USDPLN: "/waluty/kurs-dolara-usd-pln",
  CHFPLN: "/waluty/kurs-franka-chf-pln",
  GBPPLN: "/waluty/kurs-funta-gbp-pln",
  CZKPLN: "/waluty/kurs-korony-czeskiej-czk-pln",
  NOKPLN: "/waluty/kurs-korony-norweskiej-nok-pln",
  SEKPLN: "/waluty/kurs-korony-szwedzkiej-sek-pln",
  JPYPLN: "/waluty/kurs-jena-jpy-pln",
  EURUSD: "/waluty/eur-usd",
  GBPUSD: "/waluty/gbp-usd",
};

function redirect301(targetUrl) {
  return new Response(null, {
    status: 301,
    headers: {
      Location: targetUrl,
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

function resolveCanonicalRedirect(url) {
  const host = url.hostname.toLowerCase();
  const origin = host === "www.wigmarkets.pl" ? SITE_URL : url.origin;
  const rawPath = url.pathname;
  const search = url.search || "";

  // 1. Strip trailing slash on non-root paths
  const cleanPath = rawPath.length > 1 && rawPath.endsWith("/") ? rawPath.replace(/\/+$/, "") : rawPath;
  const needsHostOrSlashRedirect = host === "www.wigmarkets.pl" || cleanPath !== rawPath;

  // 2. Exact legacy redirects
  if (CANONICAL_REDIRECTS_EXACT[cleanPath]) {
    return `${origin}${CANONICAL_REDIRECTS_EXACT[cleanPath]}${search}`;
  }

  // 3. /slowniczek/:slug -> /edukacja/slowniczek/:slug
  const slowMatch = cleanPath.match(/^\/slowniczek\/(.+)$/);
  if (slowMatch) {
    return `${origin}/edukacja/slowniczek/${slowMatch[1]}${search}`;
  }

  // 4. /stock/:rest -> /spolka/:rest
  const stockLegacy = cleanPath.match(/^\/stock\/([A-Za-z0-9]+)(\/.*)?$/);
  if (stockLegacy) {
    const t = stockLegacy[1].toUpperCase();
    const mapped = LEGACY_TICKERS[t] || t;
    if (!stockLegacy[2] && CANONICAL_INSTRUMENT_REDIRECTS[mapped]) {
      return `${origin}${CANONICAL_INSTRUMENT_REDIRECTS[mapped]}${search}`;
    }
    return `${origin}/spolka/${mapped}${stockLegacy[2] || ""}${search}`;
  }

  // 5. /spolka/:ticker(/:sub)? — legacy tickers, commodities/forex cannibalization, case normalization
  const spMatch = cleanPath.match(/^\/spolka\/([A-Za-z0-9]+)(?:\/([A-Za-z0-9-]+))?$/);
  if (spMatch) {
    const rawTicker = spMatch[1];
    const upper = rawTicker.toUpperCase();
    const sub = spMatch[2] ? spMatch[2].toLowerCase() : null;

    if (!sub && CANONICAL_INSTRUMENT_REDIRECTS[upper]) {
      return `${origin}${CANONICAL_INSTRUMENT_REDIRECTS[upper]}${search}`;
    }
    if (LEGACY_TICKERS[upper]) {
      return `${origin}/spolka/${LEGACY_TICKERS[upper]}${sub ? `/${sub}` : ""}${search}`;
    }
    if (rawTicker !== upper || (spMatch[2] && spMatch[2] !== sub)) {
      return `${origin}/spolka/${upper}${sub ? `/${sub}` : ""}${search}`;
    }
  }

  // 6. /akcje-usa/:ticker — uppercase canonical ticker
  const usMatch = cleanPath.match(/^\/akcje-usa\/([A-Za-z0-9.-]+)$/);
  if (usMatch && usMatch[1] !== usMatch[1].toUpperCase()) {
    return `${origin}/akcje-usa/${usMatch[1].toUpperCase()}${search}`;
  }

  // 7. /obligacje/:series — lowercase canonical series
  const bondMatch = cleanPath.match(/^\/obligacje\/([A-Za-z0-9-]+)$/);
  if (bondMatch && bondMatch[1] !== bondMatch[1].toLowerCase()) {
    return `${origin}/obligacje/${bondMatch[1].toLowerCase()}${search}`;
  }

  if (needsHostOrSlashRedirect) {
    return `${origin}${cleanPath}${search}`;
  }

  return null;
}

function botResponse(html) {
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      Vary: "User-Agent",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

async function fetchWithTimeout(reqUrl, relPath, timeoutMs, parseJson = false) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const target = new URL(relPath, reqUrl);
    const res = await fetch(target.toString(), {
      signal: ctrl.signal,
      headers: { "User-Agent": "WIGmarkets-Edge-Internal/1.0" },
    });
    if (!res.ok) return null;
    return parseJson ? await res.json() : await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const fetchSeoHtml = (reqUrl, relPath) => fetchWithTimeout(reqUrl, relPath, 2000, false);
const fetchSeoJson = (reqUrl, relPath) => fetchWithTimeout(reqUrl, relPath, 2000, true);
const fetchApiJson = (reqUrl, relPath) => fetchWithTimeout(reqUrl, relPath, 2500, true);

// Lightweight TA calculators for edge bot rendering
function computeSMA(closes, period) {
  if (!Array.isArray(closes) || closes.length < period) return null;
  const slice = closes.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function computeRSI(prices, period = 14) {
  if (!Array.isArray(prices) || prices.length < period + 1) return null;
  const closes = prices.map((p) => Number(p.close)).filter((v) => Number.isFinite(v));
  if (closes.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function computeEMAArray(values, period) {
  if (values.length < period) return [];
  const k = 2 / (period + 1);
  let ema = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  const out = [ema];
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out.push(ema);
  }
  return out;
}

function computeMACD(prices) {
  if (!Array.isArray(prices) || prices.length < 35) return null;
  const closes = prices.map((p) => Number(p.close)).filter((v) => Number.isFinite(v));
  if (closes.length < 35) return null;
  const ema12 = computeEMAArray(closes, 12);
  const ema26 = computeEMAArray(closes, 26);
  const offset = ema12.length - ema26.length;
  const macdLine = ema26.map((v, i) => ema12[i + offset] - v);
  const signalLine = computeEMAArray(macdLine, 9);
  if (!signalLine.length) return null;
  const macd = macdLine[macdLine.length - 1];
  const signal = signalLine[signalLine.length - 1];
  return { macd, signal, histogram: macd - signal };
}

function mergeScreener(companies, screener) {
  const compList = Array.isArray(companies) ? companies : [];
  const stockByTicker = new Map();
  for (const s of screener?.stocks || []) {
    stockByTicker.set(s.ticker, s);
  }
  const quotes = screener?.quotes || {};

  return compList.map((c) => {
    const s = stockByTicker.get(c.ticker) || {};
    const q = quotes[c.ticker] || {};
    const close = q.close ?? null;
    const volume = q.volume ?? 0;
    return {
      ticker: c.ticker,
      name: s.name || c.name,
      sector: s.sector || c.sector,
      index: c.index,
      cap: s.cap ?? 0,
      pe: s.pe ?? null,
      div: s.div ?? null,
      close,
      change24h: q.change24h ?? null,
      change7d: q.change7d ?? null,
      volume,
      volumePln: close ? volume * close : 0,
    };
  });
}

function applyRankingFilterAndSort(slug, rows) {
  const hasQuotes = rows.some((r) => r.close != null);
  if (!hasQuotes) {
    if (slug === "spolki-wig20") return rows.filter((r) => r.index === "WIG20");
    return rows.slice(0, 30);
  }

  let filtered = rows.filter((r) => r.close > 0);
  switch (slug) {
    case "najwieksze-wzrosty-dzis":
      filtered = filtered.filter((s) => (s.change24h ?? 0) > 0).sort((a, b) => b.change24h - a.change24h);
      break;
    case "najwieksze-spadki-dzis":
      filtered = filtered.filter((s) => (s.change24h ?? 0) < 0).sort((a, b) => a.change24h - b.change24h);
      break;
    case "najwieksze-wzrosty-tydzien":
      filtered = filtered.filter((s) => (s.change7d ?? 0) > 0).sort((a, b) => b.change7d - a.change7d);
      break;
    case "najwieksze-spadki-tydzien":
      filtered = filtered.filter((s) => (s.change7d ?? 0) < 0).sort((a, b) => a.change7d - b.change7d);
      break;
    case "najwyzsze-dywidendy":
      filtered = filtered.filter((s) => (s.div ?? 0) > 0).sort((a, b) => b.div - a.div);
      break;
    case "najwieksze-spolki":
      filtered = filtered.filter((s) => (s.cap ?? 0) > 0).sort((a, b) => b.cap - a.cap);
      break;
    case "najaktywniejsze-spolki":
      filtered = filtered.filter((s) => (s.volumePln ?? 0) > 0).sort((a, b) => b.volumePln - a.volumePln);
      break;
    case "najtansze-spolki-pe":
      filtered = filtered.filter((s) => s.pe > 0 && s.pe < 100).sort((a, b) => a.pe - b.pe);
      break;
    case "najdrozsze-spolki-pe":
      filtered = filtered.filter((s) => s.pe > 0).sort((a, b) => b.pe - a.pe);
      break;
    case "spolki-wig20":
      filtered = filtered.filter((s) => s.index === "WIG20").sort((a, b) => (b.cap || 0) - (a.cap || 0));
      break;
    default:
      filtered = filtered.sort((a, b) => (b.cap || 0) - (a.cap || 0));
  }
  return filtered;
}

function formatRankingMetric(row, ranking) {
  const val = row[ranking.valueKey];
  if (val == null) return "b.d.";
  switch (ranking.valueFormat) {
    case "percent":
      return fmtPct(val);
    case "dividendYield":
      return `${fmtNum(val, 1)}%`;
    case "marketcap":
      return fmtCapMln(val);
    case "volume":
      return fmtVol(val);
    case "price":
      return fmtPrice(val);
    case "number":
      return `${fmtNum(val, 1)}x`;
    default:
      return String(val);
  }
}

async function handleHome(reqUrl) {
  const [companiesRes, indicesRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/indices"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);

  const companies = companiesRes.status === "fulfilled" ? companiesRes.value : [];
  const indices = indicesRes.status === "fulfilled" && Array.isArray(indicesRes.value) ? indicesRes.value : null;
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;

  const fallbackIndices = [
    { name: "WIG20", value: null, change24h: null },
    { name: "WIG", value: null, change24h: null },
    { name: "mWIG40", value: null, change24h: null },
    { name: "sWIG80", value: null, change24h: null },
  ];
  const idxRows = (indices && indices.length > 0 ? indices : fallbackIndices).slice(0, 4);
  const idxSlugMap = { WIG20: "wig20", WIG: "wig", mWIG40: "mwig40", sWIG80: "swig80" };

  const merged = mergeScreener(companies, screener);
  const hasCaps = merged.some((s) => s.cap > 0);
  const topStocks = hasCaps
    ? [...merged].sort((a, b) => b.cap - a.cap).slice(0, 20)
    : merged.filter((s) => s.index === "WIG20").slice(0, 20);
  const totalCount = companies?.length || 391;

  const html = renderBotHtml({
    title: "WIGmarkets.pl — Notowania GPW, kursy akcji i indeks WIG20",
    description: `Portal giełdowy z notowaniami ${totalCount} spółek GPW (opóźnionymi min. 15 min), kursami NBP, ETF-ami, profilami fundamentalnymi oraz Indeksem Nastrojów Rynku Akcji.`,
    url: `${SITE_URL}/`,
    image: DEFAULT_OG_IMAGE,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: "WIGmarkets.pl",
          url: `${SITE_URL}/`,
          logo: {
            "@type": "ImageObject",
            url: PUBLISHER_LOGO,
            width: 512,
            height: 512,
          },
          description: `Polski portal giełdowy i edukacyjny z notowaniami ${totalCount} spółek GPW (opóźnionymi min. 15 min), screenerem, heatmapą rynku oraz Indeksem Nastrojów Rynku Akcji.`,
        },
        {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: "WIGmarkets.pl",
          url: `${SITE_URL}/`,
          inLanguage: "pl-PL",
          publisher: { "@id": `${SITE_URL}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${SITE_URL}/screener?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    },
    bodyHtml: `
      <h1>Notowania GPW — przegląd rynku akcji i indeksów</h1>
      <p>Kompleksowy portal giełdowy dla inwestorów na Giełdzie Papierów Wartościowych w Warszawie (GPW): bieżące kursy ${totalCount} spółek, indeksy WIG20, WIG, mWIG40 i sWIG80, wskaźniki fundamentalne, heatmapa rynku, kalendarz dywidend oraz baza edukacyjna.</p>

      <section>
        <h2>Główne indeksy GPW</h2>
        <table>
          <thead><tr><th>Indeks</th><th>Kurs</th><th>Zmiana 24h</th></tr></thead>
          <tbody>
            ${idxRows
              .map((idx) => {
                const slug = idxSlugMap[idx.name] || idx.name.toLowerCase();
                return `<tr>
                  <td><a href="${SITE_URL}/indeksy/${escapeHtml(slug)}">${escapeHtml(idx.name)}</a></td>
                  <td>${idx.value != null ? fmtNum(idx.value, 2) : "b.d."}</td>
                  <td>${fmtPct(idx.change24h)}</td>
                </tr>`;
              })
              .join("\n")}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Największe spółki GPW</h2>
        <table>
          <thead>
            <tr><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana 24h</th><th>Kapitalizacja</th><th>P/E</th><th>Dywidenda</th></tr>
          </thead>
          <tbody>
            ${topStocks
              .map(
                (s) => `<tr>
                  <td><a href="${SITE_URL}/spolka/${escapeHtml(s.ticker)}">${escapeHtml(s.name)} (${escapeHtml(s.ticker)})</a></td>
                  <td>${escapeHtml(s.sector || "GPW")}</td>
                  <td>${fmtPrice(s.close)}</td>
                  <td>${fmtPct(s.change24h)}</td>
                  <td>${fmtCapMln(s.cap)}</td>
                  <td>${s.pe != null ? `${fmtNum(s.pe, 1)}x` : "b.d."}</td>
                  <td>${s.div != null ? `${fmtNum(s.div, 2)}%` : "b.d."}</td>
                </tr>`
              )
              .join("\n")}
          </tbody>
        </table>
        <p><a href="${SITE_URL}/spolki">Zobacz pełny katalog wszystkich ${totalCount} spółek GPW (A–Z)</a> · <a href="${SITE_URL}/sektory">Przeglądaj spółki według sektorów GPW</a></p>
      </section>

      <section>
        <h2>Działy i narzędzia WIGmarkets.pl</h2>
        <ul>
          <li><a href="${SITE_URL}/spolki">Katalog spółek GPW A–Z</a> — pełna lista ${totalCount} emitentów głównego rynku GPW</li>
          <li><a href="${SITE_URL}/screener">Screener spółek GPW</a> — filtrowanie po P/E, dywidendzie, kapitalizacji i RSI(14)</li>
          <li><a href="${SITE_URL}/heatmapa">Heatmapa GPW</a> — interaktywna mapa rynku ${totalCount} spółek według kapitalizacji i sektorów</li>
          <li><a href="${SITE_URL}/sektory">Sektory GPW</a> — zestawienia spółek według branż (banki, gry, energetyka, przemysł)</li>
          <li><a href="${SITE_URL}/indeksy">Indeksy giełdowe</a> — notowania WIG20, WIG, mWIG40, sWIG80 oraz indeksów światowych</li>
          <li><a href="${SITE_URL}/podsumowanie-sesji">Podsumowanie sesji GPW</a> — codzienne raporty z zamknięcia rynku, liderzy wzrostów, spadków i obrotów</li>
          <li><a href="${SITE_URL}/rankingi">Rankingi GPW</a> — największe wzrosty, spadki, najwyższe dywidendy i najniższe P/E</li>
          <li><a href="${SITE_URL}/dywidendy">Dywidendy GPW</a> — kalendarz wypłat i ranking spółek dywidendowych</li>
          <li><a href="${SITE_URL}/kalkulatory">Kalkulatory finansowe</a> — IKE/IKZE/OKI 2027, obligacje skarbowe, podatek Belki PIT-38, kredyt hipoteczny</li>
          <li><a href="${SITE_URL}/analizy">Profile fundamentalne</a> — opracowania opisowe największych spółek GPW</li>
          <li><a href="${SITE_URL}/fear-greed">Indeks Nastrojów Rynku Akcji</a> — statystyczny wskaźnik nastrojów polskiego rynku akcji (0–100)</li>
          <li><a href="${SITE_URL}/wiadomosci">Wiadomości rynkowe</a> — depesze redakcyjne i przegląd aktualności GPW</li>
          <li><a href="${SITE_URL}/edukacja">Edukacja inwestycyjna</a> — poradniki inwestowania na GPW od podstaw</li>
          <li><a href="${SITE_URL}/edukacja/slowniczek">Słowniczek giełdowy</a> — definicje 70 pojęć i wskaźników giełdowych</li>
        </ul>
      </section>
    `,
  });

  return botResponse(html);
}

async function handleStockDetail(reqUrl, ticker) {
  const stockMeta = await fetchSeoJson(reqUrl, `/_seo/data/stocks/${ticker}.json`);
  if (!stockMeta) return null;

  const isEquity = stockMeta.kind === "stock";
  const sym = stockMeta.stooq || ticker.toLowerCase();
  const [screenerRes, fundRes] = await Promise.allSettled([
    isEquity ? fetchApiJson(reqUrl, "/api/gpw-screener") : Promise.resolve(null),
    isEquity ? fetchApiJson(reqUrl, `/api/fundamentals?symbol=${encodeURIComponent(sym)}`) : Promise.resolve(null),
  ]);

  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;
  const fundamentals = fundRes.status === "fulfilled" ? fundRes.value : null;

  const screenerStock = (screener?.stocks || []).find((s) => s.ticker === ticker) || null;
  const screenerQuote = screener?.quotes?.[ticker] || null;

  const price = screenerQuote?.close ?? null;
  const change24h = screenerQuote?.change24h ?? null;
  const volume = screenerQuote?.volume ?? null;
  const capMln =
    screenerStock?.cap && screenerStock.cap > 0
      ? screenerStock.cap
      : fundamentals?.quote?.marketCap
        ? Math.round(fundamentals.quote.marketCap / 1e6)
        : null;
  const pe =
    screenerStock?.pe ??
    (fundamentals?.quote?.trailingPE != null ? Number(Number(fundamentals.quote.trailingPE).toFixed(1)) : null);
  const pbv =
    fundamentals?.quote?.priceToBook != null
      ? Number(Number(fundamentals.quote.priceToBook).toFixed(2))
      : price && fundamentals?.current?.bookValue
        ? Number((price / fundamentals.current.bookValue).toFixed(2))
        : null;
  const divYield = screenerStock?.div ?? stockMeta.dividend?.divYield ?? null;
  const sector = stockMeta.sector || screenerStock?.sector || "GPW";

  const kindLabel =
    stockMeta.kind === "forex"
      ? "kurs walutowy"
      : stockMeta.kind === "commodity"
        ? "notowania surowca"
        : "kurs akcji GPW";
  const pageUrl = `${SITE_URL}/spolka/${ticker}`;
  const shortDesc = truncateDesc(stockMeta.description);

  const jsonLd = [];
  if (isEquity) {
    const properties = [
      price != null && { "@type": "PropertyValue", name: "Kurs akcji", value: `${fmtNum(price, 2)} PLN` },
      change24h != null && { "@type": "PropertyValue", name: "Zmiana 24h", value: fmtPct(change24h) },
      capMln != null && { "@type": "PropertyValue", name: "Kapitalizacja", value: fmtCapMln(capMln) },
      pe != null && { "@type": "PropertyValue", name: "P/E", value: `${fmtNum(pe, 1)}x` },
      pbv != null && { "@type": "PropertyValue", name: "P/BV", value: `${fmtNum(pbv, 2)}x` },
      divYield != null && { "@type": "PropertyValue", name: "Stopa dywidendy", value: `${fmtNum(divYield, 2)}%` },
      { "@type": "PropertyValue", name: "Sektor", value: sector },
      stockMeta.index && { "@type": "PropertyValue", name: "Indeks GPW", value: stockMeta.index },
    ].filter(Boolean);

    const corpNode = {
      "@type": "Corporation",
      "@id": `${pageUrl}#corporation`,
      name: stockMeta.name,
      tickerSymbol: `WSE:${ticker}`,
      description: shortDesc,
      url: pageUrl,
    };
    if (stockMeta.founded) corpNode.foundingDate = stockMeta.founded;
    if (stockMeta.headquarters) corpNode.location = { "@type": "Place", name: stockMeta.headquarters };

    const pageNode = {
      "@type": "WebPage",
      name: `${stockMeta.name} (${ticker}) — profil spółki i notowania`,
      url: pageUrl,
      about: { "@id": `${pageUrl}#corporation` },
    };

    jsonLd.push(
      { "@context": "https://schema.org", "@graph": [corpNode, pageNode] },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Spółki GPW", item: `${SITE_URL}/spolki` },
        { name: `${stockMeta.name} (${ticker})`, item: pageUrl },
      ])
    );
  } else {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${stockMeta.name} (${ticker})`,
      description: shortDesc,
      url: pageUrl,
    });
  }

  const cur = fundamentals?.current || {};
  const q52 = fundamentals?.quote || {};
  const hasFinancials = cur.revenue != null || cur.netIncome != null || cur.ebitda != null || cur.eps != null;

  const html = renderBotHtml({
    title: `${stockMeta.name} (${ticker}) — ${kindLabel} | WIGmarkets.pl`,
    description: shortDesc,
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${ticker}`,
    robots: isEquity ? undefined : "noindex, follow",
    jsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/">Notowania GPW</a> &rsaquo; <a href="${SITE_URL}/spolki">Spółki GPW</a> &rsaquo; ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</p>
      <article>
        <h1>${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)}) — ${escapeHtml(kindLabel)}</h1>
        <p>${escapeHtml(stockMeta.description)}</p>
        ${
          stockMeta.headquarters || stockMeta.founded
            ? `<p>${stockMeta.headquarters ? `<strong>Siedziba:</strong> ${escapeHtml(stockMeta.headquarters)}` : ""}${stockMeta.headquarters && stockMeta.founded ? " · " : ""}${stockMeta.founded ? `<strong>Rok założenia:</strong> ${escapeHtml(stockMeta.founded)}` : ""}</p>`
            : ""
        }

        ${
          isEquity
            ? `<nav aria-label="Sekcje spółki">
                <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/wyniki-finansowe">Wyniki finansowe</a> ·
                <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/analiza-techniczna">Analiza techniczna</a> ·
                <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/wiadomosci">Wiadomości i ESPI</a>
                ${stockMeta.dividend ? ` · <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/dywidenda">Dywidenda</a>` : ""}
                ${stockMeta.hasAnalysis ? ` · <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/analiza">Analiza fundamentalna</a>` : ""}
              </nav>`
            : ""
        }

        <section>
          <h2>Kluczowe dane i wskaźniki</h2>
          <table>
            <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
            <tbody>
              <tr><td>Kurs</td><td>${fmtPrice(price)}</td></tr>
              <tr><td>Zmiana 24h</td><td>${fmtPct(change24h)}</td></tr>
              <tr><td>Kapitalizacja</td><td>${fmtCapMln(capMln)}</td></tr>
              <tr><td>Wskaźnik P/E</td><td>${pe != null ? `${fmtNum(pe, 1)}x` : "b.d."}</td></tr>
              <tr><td>Wskaźnik P/BV</td><td>${pbv != null ? `${fmtNum(pbv, 2)}x` : "b.d."}</td></tr>
              <tr><td>Stopa dywidendy</td><td>${divYield != null ? `${fmtNum(divYield, 2)}%` : "b.d."}</td></tr>
              <tr><td>Sektor</td><td>${escapeHtml(sector)}</td></tr>
              <tr><td>Indeks GPW</td><td>${escapeHtml(stockMeta.index || "b.d.")}</td></tr>
              <tr><td>Wolumen</td><td>${fmtVol(volume)}</td></tr>
              ${
                q52.fiftyTwoWeekLow != null && q52.fiftyTwoWeekHigh != null
                  ? `<tr><td>Zakres 52 tygodni</td><td>${fmtPrice(q52.fiftyTwoWeekLow)} – ${fmtPrice(q52.fiftyTwoWeekHigh)}</td></tr>`
                  : ""
              }
            </tbody>
          </table>
        </section>

        ${
          hasFinancials
            ? `<section>
                <h2>Wyniki finansowe</h2>
                <table>
                  <thead><tr><th>Pozycja</th><th>Wartość</th></tr></thead>
                  <tbody>
                    ${cur.revenue != null ? `<tr><td>Przychody</td><td>${fmtCapMln(cur.revenue)}</td></tr>` : ""}
                    ${cur.netIncome != null ? `<tr><td>Zysk netto</td><td>${fmtCapMln(cur.netIncome)}</td></tr>` : ""}
                    ${cur.ebitda != null ? `<tr><td>EBITDA</td><td>${fmtCapMln(cur.ebitda)}</td></tr>` : ""}
                    ${cur.eps != null ? `<tr><td>EPS (zysk na akcję)</td><td>${fmtPrice(cur.eps)}</td></tr>` : ""}
                  </tbody>
                </table>
              </section>`
            : ""
        }

        ${
          stockMeta.dividend
            ? `<section>
                <h2>Dywidenda</h2>
                <p>Ostatnia dywidenda: <strong>${fmtNum(stockMeta.dividend.divPerShare, 2)} zł/akcję</strong> (stopa ${fmtNum(stockMeta.dividend.divYield, 1)}%), dzień dywidendy: ${escapeHtml(stockMeta.dividend.exDate)}, dzień wypłaty: ${escapeHtml(stockMeta.dividend.payDate || "b.d.")}, status: ${escapeHtml(stockMeta.dividend.status)}.</p>
                <p><a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/dywidenda">Zobacz pełną historię dywidend ${escapeHtml(ticker)}</a> · <a href="${SITE_URL}/dywidendy">Kalendarz dywidend GPW</a></p>
              </section>`
            : ""
        }

        ${
          stockMeta.hasAnalysis
            ? `<section>
                <h2>Analiza fundamentalna</h2>
                <p><a href="${SITE_URL}/spolka/${escapeHtml(ticker)}/analiza">Przeczytaj pełną analizę fundamentalną ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</a></p>
              </section>`
            : ""
        }

        ${
          Array.isArray(stockMeta.peers) && stockMeta.peers.length > 0
            ? `<section>
                <h2>Inne spółki z sektora ${escapeHtml(sector)}</h2>
                <ul>
                  ${stockMeta.peers
                    .map(
                      (p) =>
                        `<li><a href="${SITE_URL}/spolka/${escapeHtml(p.ticker)}">${escapeHtml(p.name)} (${escapeHtml(p.ticker)})</a></li>`
                    )
                    .join("")}
                </ul>
              </section>`
            : ""
        }
      </article>
    `,
  });

  return botResponse(html);
}

async function handleStockSubPage(reqUrl, ticker, subtab) {
  const stockMeta = await fetchSeoJson(reqUrl, `/_seo/data/stocks/${ticker}.json`);
  if (!stockMeta || stockMeta.kind !== "stock") return null;

  const year = new Date().getFullYear();
  const sym = stockMeta.stooq || ticker.toLowerCase();
  const pageUrl = `${SITE_URL}/spolka/${ticker}/${subtab}`;

  const titles = {
    dywidenda: `${stockMeta.name} (${ticker}) dywidenda ${year} — wypłaty | WIGmarkets.pl`,
    "wyniki-finansowe": `${stockMeta.name} (${ticker}) wyniki finansowe | WIGmarkets.pl`,
    "analiza-techniczna": `${stockMeta.name} (${ticker}) analiza techniczna — RSI, SMA | WIGmarkets.pl`,
    wiadomosci: `${stockMeta.name} (${ticker}) wiadomości i ESPI/EBI | WIGmarkets.pl`,
  };
  const h1s = {
    dywidenda: `${stockMeta.name} (${ticker}) — dywidenda i historia wypłat`,
    "wyniki-finansowe": `${stockMeta.name} (${ticker}) — wyniki finansowe`,
    "analiza-techniczna": `${stockMeta.name} (${ticker}) — analiza techniczna`,
    wiadomosci: `${stockMeta.name} (${ticker}) — wiadomości i komunikaty ESPI/EBI`,
  };
  const descriptions = {
    dywidenda: `Dywidenda ${stockMeta.name} (${ticker}) na GPW: kwota na akcję, stopa dywidendy, dzień ustalenia prawa i historia wypłat z poprzednich lat.`,
    "wyniki-finansowe": `Wyniki finansowe ${stockMeta.name} (${ticker}): roczne przychody, EBITDA, zysk netto, EPS i wskaźniki bilansowe spółki notowanej na GPW.`,
    "analiza-techniczna": `Analiza techniczna ${stockMeta.name} (${ticker}) na GPW: bieżący wskaźnik RSI(14), średnie kroczące SMA50 i SMA200, MACD oraz trend kursu.`,
    wiadomosci: `Najnowsze wiadomości giełdowe oraz oficjalne komunikaty ESPI i EBI dotyczące spółki ${stockMeta.name} (${ticker}) notowanej na GPW.`,
  };

  let tabBody = "";
  let robots = undefined;

  if (subtab === "dywidenda") {
    const div = stockMeta.dividend;
    const hist = Array.isArray(stockMeta.dividendHistory) ? stockMeta.dividendHistory : [];
    if (!div && hist.length === 0) {
      robots = "noindex, follow";
      tabBody = `
        <section>
          <h2>Status dywidendy ${escapeHtml(ticker)}</h2>
          <p>Spółka ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)}) nie posiada w bieżącej bazie zarejestrowanych wypłat dywidendy. Zobacz aktualny <a href="${SITE_URL}/dywidendy">kalendarz dywidend GPW</a> lub wróć na <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}">profil spółki ${escapeHtml(ticker)}</a>.</p>
        </section>`;
    } else {
      tabBody = `
        <section>
          <h2>Podsumowanie dywidendowe ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</h2>
          <table>
            <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
            <tbody>
              <tr><td>Ostatnia dywidenda na akcję</td><td>${fmtNum(div.divPerShare, 2)} zł</td></tr>
              <tr><td>Stopa dywidendy</td><td>${fmtNum(div.divYield, 1)}%</td></tr>
              <tr><td>Dzień dywidendy (ex-date)</td><td>${escapeHtml(div.exDate)}</td></tr>
              <tr><td>Dzień wypłaty</td><td>${escapeHtml(div.payDate || "b.d.")}</td></tr>
              <tr><td>Seria nieprzerwanych wypłat</td><td>${div.streak || 1} lat</td></tr>
              <tr><td>Status</td><td>${escapeHtml(div.status || "b.d.")}</td></tr>
              <tr><td>Przykładowy dochód (100 akcji brutto / netto po 19% Belki)</td><td>${fmtNum(100 * div.divPerShare, 2)} zł / ${fmtNum(100 * div.divPerShare * 0.81, 2)} zł</td></tr>
            </tbody>
          </table>
        </section>
        ${
          hist.length > 0
            ? `<section>
                <h2>Historia dywidend ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</h2>
                <table>
                  <thead><tr><th>Rok obrotowy</th><th>Dywidenda / akcję</th><th>Stopa dywidendy</th></tr></thead>
                  <tbody>
                    ${hist
                      .map(
                        (h) => `<tr><td>${escapeHtml(h.year)}</td><td>${fmtNum(h.amount, 2)} zł</td><td>${fmtNum(h.yield, 1)}%</td></tr>`
                      )
                      .join("\n")}
                  </tbody>
                </table>
              </section>`
            : ""
        }
        <p><a href="${SITE_URL}/dywidendy">Zobacz pełny kalendarz dywidend GPW</a> · <a href="${SITE_URL}/kalkulatory/dywidendowy">Kalkulator dochodu pasywnego z dywidend</a></p>`;
    }
  } else if (subtab === "wyniki-finansowe") {
    const fundamentals = await fetchApiJson(reqUrl, `/api/fundamentals?symbol=${encodeURIComponent(sym)}`);
    const annual = Array.isArray(fundamentals?.annual) ? fundamentals.annual : [];
    const cur = fundamentals?.current || {};
    tabBody = `
      <section>
        <h2>Roczne wyniki finansowe ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</h2>
        ${
          annual.length > 0
            ? `<table>
                <thead><tr><th>Rok</th><th>Przychody</th><th>EBITDA</th><th>Zysk netto</th></tr></thead>
                <tbody>
                  ${annual
                    .map(
                      (row) => `<tr>
                        <td>${escapeHtml(row.year)}</td>
                        <td>${row.revenue != null ? fmtCapMln(row.revenue) : "b.d."}</td>
                        <td>${row.ebitda != null ? fmtCapMln(row.ebitda) : "b.d."}</td>
                        <td>${row.netIncome != null ? fmtCapMln(row.netIncome) : "b.d."}</td>
                      </tr>`
                    )
                    .join("\n")}
                </tbody>
              </table>`
            : `<p>Szczegółowy szereg sprawozdawczy dla ${escapeHtml(ticker)} jest aktualizowany okresowo w aplikacji na podstawie opublikowanych sprawozdań finansowych.</p>`
        }
        ${
          cur.eps != null || cur.bookValue != null || cur.netDebt != null
            ? `<h3>Kluczowe miary na akcję i bilans</h3>
               <table>
                 <thead><tr><th>Wskaźnik</th><th>Wartość</th></tr></thead>
                 <tbody>
                   ${cur.eps != null ? `<tr><td>EPS (zysk na akcję)</td><td>${fmtPrice(cur.eps)}</td></tr>` : ""}
                   ${cur.bookValue != null ? `<tr><td>Wartość księgowa na akcję (BVPS)</td><td>${fmtPrice(cur.bookValue)}</td></tr>` : ""}
                   ${cur.netDebt != null ? `<tr><td>Dług netto</td><td>${fmtCapMln(cur.netDebt)}</td></tr>` : ""}
                 </tbody>
               </table>`
            : ""
        }
      </section>
      <p><a href="${SITE_URL}/kalendarz-wynikow">Kalendarz publikacji wyników GPW</a> · <a href="${SITE_URL}/edukacja/jak-czytac-wyniki-finansowe">Jak czytać wyniki finansowe spółek?</a></p>`;
  } else if (subtab === "analiza-techniczna") {
    const histData = await fetchApiJson(reqUrl, `/api/history?symbol=${encodeURIComponent(sym)}&interval=1d`);
    const bars = Array.isArray(histData?.prices) ? histData.prices : [];
    const closes = bars.map((b) => Number(b.close)).filter((v) => Number.isFinite(v));
    const lastPrice = closes.length ? closes[closes.length - 1] : null;
    const rsi = computeRSI(bars);
    const sma50 = computeSMA(closes, 50);
    const sma200 = computeSMA(closes, 200);
    const macd = computeMACD(bars);
    tabBody = `
      <section>
        <h2>Wskaźniki analizy technicznej ${escapeHtml(ticker)} (interwał dzienny)</h2>
        <table>
          <thead><tr><th>Wskaźnik</th><th>Wartość</th><th>Interpretacja</th></tr></thead>
          <tbody>
            <tr><td>Ostatni kurs zamknięcia</td><td>${fmtPrice(lastPrice)}</td><td>Notowania dzienne GPW</td></tr>
            <tr><td>RSI (14)</td><td>${rsi != null ? fmtNum(rsi, 1) : "b.d."}</td><td>${rsi != null ? (rsi > 70 ? "Strefa wykupienia (>70)" : rsi < 30 ? "Strefa wyprzedania (<30)" : "Strefa neutralna (30–70)") : "b.d."}</td></tr>
            <tr><td>SMA 50</td><td>${sma50 != null ? fmtPrice(sma50) : "b.d."}</td><td>${lastPrice && sma50 ? (lastPrice >= sma50 ? "Kurs powyżej średniej 50-sesyjnej" : "Kurs poniżej średniej 50-sesyjnej") : "b.d."}</td></tr>
            <tr><td>SMA 200</td><td>${sma200 != null ? fmtPrice(sma200) : "b.d."}</td><td>${lastPrice && sma200 ? (lastPrice >= sma200 ? "Trend długoterminowy wzrostowy" : "Kurs poniżej średniej 200-sesyjnej") : "b.d."}</td></tr>
            <tr><td>MACD (12, 26, 9) histogram</td><td>${macd?.histogram != null ? fmtNum(macd.histogram, 2) : "b.d."}</td><td>${macd?.histogram != null ? (macd.histogram >= 0 ? "Histogram dodatni (momentum popytowe)" : "Histogram ujemny (momentum podażowe)") : "b.d."}</td></tr>
          </tbody>
        </table>
        <p>Wskaźniki techniczne są wyliczane na podstawie historycznych kursów zamknięcia i mają charakter wyłącznie informacyjny (nie stanowią rekomendacji inwestycyjnej). <a href="${SITE_URL}/metodologia">Zobacz metodologię obliczeń</a>.</p>
      </section>
      <p><a href="${SITE_URL}/edukacja/wskaznik-rsi">Poradnik: jak interpretować RSI</a> · <a href="${SITE_URL}/edukacja/srednie-kroczace-sma-ema">Średnie kroczące SMA i EMA</a></p>`;
  } else if (subtab === "wiadomosci") {
    const [newsRes, espiRes] = await Promise.allSettled([
      fetchApiJson(reqUrl, `/api/news?q=${encodeURIComponent(`${stockMeta.name} ${ticker} GPW`)}&limit=10`),
      fetchSeoJson(reqUrl, "/_seo/data/espi.json"),
    ]);
    const newsItems = newsRes.status === "fulfilled" && Array.isArray(newsRes.value?.articles) ? newsRes.value.articles : [];
    const espiAll = espiRes.status === "fulfilled" && Array.isArray(espiRes.value) ? espiRes.value : [];
    const companyEspi = espiAll.filter((e) => e.ticker === ticker);
    tabBody = `
      <section>
        <h2>Komunikaty ESPI / EBI — ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</h2>
        ${
          companyEspi.length > 0
            ? `<ul>${companyEspi
                .map(
                  (e) => `<li><a href="${SITE_URL}/espi/${escapeHtml(e.slug)}">${escapeHtml(e.title)}</a> (${escapeHtml(e.category)} · ${escapeHtml(e.dateFormatted || e.dateISO || "")})</li>`
                )
                .join("\n")}</ul>`
            : `<p>Bieżące raporty bieżące i okresowe publikowane są w <a href="${SITE_URL}/espi">strumieniu komunikatów ESPI/EBI GPW</a>.</p>`
        }
      </section>
      <section>
        <h2>Wiadomości rynkowe o ${escapeHtml(stockMeta.name)}</h2>
        ${
          newsItems.length > 0
            ? `<ul>${newsItems
                .filter((n) => n && n.title && /^https?:\/\//i.test(n.link || ""))
                .map(
                  (n) => `<li><a href="${escapeHtml(n.link)}" rel="noopener noreferrer">${escapeHtml(n.title)}</a> (${escapeHtml(n.source || "Źródło")} · ${escapeHtml(n.dateFormatted || n.dateISO || "")})</li>`
                )
                .join("\n")}</ul>`
            : `<p>Najnowsze wzmianki prasowe ze spółki dostępne są w dziale <a href="${SITE_URL}/wiadomosci">Wiadomości GPW</a>.</p>`
        }
      </section>`;
  }

  const html = renderBotHtml({
    title: titles[subtab] || `${stockMeta.name} (${ticker}) | WIGmarkets.pl`,
    description: descriptions[subtab] || truncateDesc(stockMeta.description, 155),
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${ticker}`,
    robots,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: `${stockMeta.name} (${ticker})`, item: `${SITE_URL}/spolka/${ticker}` },
      { name: subtab, item: pageUrl },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Notowania GPW</a> &rsaquo; <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}">${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</a> &rsaquo; ${escapeHtml(subtab)}</p>
      <article>
        <h1>${escapeHtml(h1s[subtab] || stockMeta.name)}</h1>
        <p>${escapeHtml(stockMeta.description)}</p>
        ${tabBody}
        <p><a href="${SITE_URL}/spolka/${escapeHtml(ticker)}">Przegląd i notowania (opóźnione min. 15 min) ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</a></p>
      </article>
    `,
  });
  return botResponse(html);
}

async function handleRankingsList(reqUrl) {
  const [rankingsRes, companiesRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/rankings.json"),
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);

  const rankings = rankingsRes.status === "fulfilled" && Array.isArray(rankingsRes.value) ? rankingsRes.value : [];
  const companies = companiesRes.status === "fulfilled" ? companiesRes.value : [];
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;

  const merged = mergeScreener(companies, screener);
  const topLeaders = merged.some((r) => r.cap > 0)
    ? [...merged].sort((a, b) => b.cap - a.cap).slice(0, 15)
    : merged.filter((r) => r.index === "WIG20").slice(0, 15);

  const html = renderBotHtml({
    title: "Rankingi spółek GPW — wzrosty, dywidendy, P/E | WIGmarkets.pl",
    description:
      "Automatycznie aktualizowane rankingi spółek na Giełdzie Papierów Wartościowych. Wzrosty, spadki, dywidendy, kapitalizacja i wyceny P/E.",
    url: `${SITE_URL}/rankingi`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Rankingi GPW — WIGmarkets.pl",
        url: `${SITE_URL}/rankingi`,
        itemListElement: rankings.map((r, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: r.title,
          url: `${SITE_URL}/rankingi/${r.slug}`,
        })),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Rankingi GPW", item: `${SITE_URL}/rankingi` },
      ]),
    ],
    bodyHtml: `
      <h1>Rankingi spółek GPW</h1>
      <p>Automatyczne zestawienia spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie — największe wzrosty i spadki, najwyższe dywidendy, liderzy kapitalizacji i wyceny P/E.</p>
      <section>
        <h2>Dostępne rankingi (${rankings.length})</h2>
        <ul>
          ${rankings
            .map(
              (r) =>
                `<li><a href="${SITE_URL}/rankingi/${escapeHtml(r.slug)}"><strong>${escapeHtml(r.title)}</strong></a> — ${escapeHtml(r.description)}</li>`
            )
            .join("\n")}
        </ul>
      </section>
      <section>
        <h2>Czołowe spółki GPW</h2>
        <table>
          <thead><tr><th>#</th><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana 24h</th><th>Kapitalizacja</th></tr></thead>
          <tbody>
            ${topLeaders
              .map(
                (s, i) => `<tr>
                  <td>${i + 1}</td>
                  <td><a href="${SITE_URL}/spolka/${escapeHtml(s.ticker)}">${escapeHtml(s.name)} (${escapeHtml(s.ticker)})</a></td>
                  <td>${escapeHtml(s.sector)}</td>
                  <td>${fmtPrice(s.close)}</td>
                  <td>${fmtPct(s.change24h)}</td>
                  <td>${fmtCapMln(s.cap)}</td>
                </tr>`
              )
              .join("\n")}
          </tbody>
        </table>
      </section>
    `,
  });

  return botResponse(html);
}

async function handleRankingDetail(reqUrl, slug) {
  const [rankingsRes, companiesRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/rankings.json"),
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);

  const rankings = rankingsRes.status === "fulfilled" && Array.isArray(rankingsRes.value) ? rankingsRes.value : [];
  const ranking = rankings.find((r) => r.slug === slug);
  if (!ranking) return null;

  const companies = companiesRes.status === "fulfilled" ? companiesRes.value : [];
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;
  const rows = applyRankingFilterAndSort(slug, mergeScreener(companies, screener)).slice(0, 30);
  const pageUrl = `${SITE_URL}/rankingi/${slug}`;

  const relatedList = (ranking.related || [])
    .map((s) => rankings.find((r) => r.slug === s))
    .filter(Boolean);

  const html = renderBotHtml({
    title: `${ranking.seoTitle} | WIGmarkets.pl`,
    description: ranking.seoDescription,
    url: pageUrl,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: ranking.seoTitle,
        url: pageUrl,
        itemListElement: rows.map((row, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${row.name} (${row.ticker})`,
          url: `${SITE_URL}/spolka/${row.ticker}`,
        })),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Rankingi GPW", item: `${SITE_URL}/rankingi` },
        { name: ranking.title, item: pageUrl },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/rankingi">Rankingi GPW</a> &rsaquo; ${escapeHtml(ranking.title)}</p>
      <h1>${escapeHtml(ranking.seoTitle)}</h1>
      <p>${escapeHtml(ranking.description)}</p>
      <table>
        <thead>
          <tr><th>#</th><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>${escapeHtml(ranking.valueLabel || "Wartość")}</th></tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row, idx) => `<tr>
                <td>${idx + 1}</td>
                <td><a href="${SITE_URL}/spolka/${escapeHtml(row.ticker)}">${escapeHtml(row.name)} (${escapeHtml(row.ticker)})</a></td>
                <td>${escapeHtml(row.sector || "GPW")}</td>
                <td>${fmtPrice(row.close)}</td>
                <td>${escapeHtml(formatRankingMetric(row, ranking))}</td>
              </tr>`
            )
            .join("\n")}
        </tbody>
      </table>
      ${
        relatedList.length > 0
          ? `<section><h2>Powiązane rankingi</h2><ul>${relatedList
              .map((r) => `<li><a href="${SITE_URL}/rankingi/${escapeHtml(r.slug)}">${escapeHtml(r.title)}</a></li>`)
              .join("")}</ul></section>`
          : ""
      }
    `,
  });

  return botResponse(html);
}

async function handleIndicesList(reqUrl) {
  const [metaRes, liveRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/indices.json"),
    fetchApiJson(reqUrl, "/api/indices"),
  ]);
  const indicesMeta = metaRes.status === "fulfilled" && Array.isArray(metaRes.value) ? metaRes.value : [];
  const liveIndices = liveRes.status === "fulfilled" && Array.isArray(liveRes.value) ? liveRes.value : [];
  const liveByName = new Map(liveIndices.map((x) => [x.name, x]));

  const html = renderBotHtml({
    title: "Indeksy giełdowe GPW i światowe — kursy | WIGmarkets.pl",
    description:
      "Orientacyjne notowania indeksów giełdowych (opóźnione min. 15 min): WIG20, WIG, mWIG40, sWIG80, S&P 500, DAX, NASDAQ i więcej.",
    url: `${SITE_URL}/indeksy`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Indeksy giełdowe GPW i światowe",
        url: `${SITE_URL}/indeksy`,
        itemListElement: indicesMeta.map((idx, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${idx.name} — ${idx.fullName}`,
          url: `${SITE_URL}/indeksy/${idx.slug}`,
        })),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Indeksy giełdowe", item: `${SITE_URL}/indeksy` },
      ]),
    ],
    bodyHtml: `
      <h1>Indeksy giełdowe — GPW i światowe</h1>
      <p>Przegląd najważniejszych indeksów polskiej giełdy (WIG20, WIG, mWIG40, sWIG80) oraz głównych rynków światowych w USA, Europie i Azji.</p>
      <table>
        <thead><tr><th>Indeks</th><th>Pełna nazwa</th><th>Region</th><th>Kurs</th><th>Zmiana 24h</th><th>Spółki</th></tr></thead>
        <tbody>
          ${indicesMeta
            .map((m) => {
              const live = liveByName.get(m.name);
              return `<tr>
                <td><a href="${SITE_URL}/indeksy/${escapeHtml(m.slug)}">${escapeHtml(m.name)}</a></td>
                <td>${escapeHtml(m.fullName)}</td>
                <td>${escapeHtml(m.region)}</td>
                <td>${live?.value != null ? fmtNum(live.value, 2) : "b.d."}</td>
                <td>${fmtPct(live?.change24h)}</td>
                <td>${m.components != null ? m.components : "wszystkie GPW"}</td>
              </tr>`;
            })
            .join("\n")}
        </tbody>
      </table>
    `,
  });

  return botResponse(html);
}

async function handleIndexDetail(reqUrl, slug) {
  const [metaRes, liveRes, compRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/indices.json"),
    fetchApiJson(reqUrl, "/api/indices"),
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);

  const indicesMeta = metaRes.status === "fulfilled" && Array.isArray(metaRes.value) ? metaRes.value : [];
  const meta = indicesMeta.find((m) => m.slug === slug);
  if (!meta) return null;

  const liveIndices = liveRes.status === "fulfilled" && Array.isArray(liveRes.value) ? liveRes.value : [];
  const live = liveIndices.find((x) => x.name === meta.name);
  const companies = compRes.status === "fulfilled" && Array.isArray(compRes.value) ? compRes.value : [];
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;

  const isPLIndex = meta.region === "Polska";
  const pageUrl = `${SITE_URL}/indeksy/${slug}`;
  const membersRaw = isPLIndex
    ? meta.name === "WIG"
      ? companies.slice(0, 40)
      : companies.filter((c) => c.index === meta.name)
    : [];
  const members = mergeScreener(membersRaw, screener);

  const html = renderBotHtml({
    title: `${meta.name} — kurs, wykres${isPLIndex && meta.name !== "WIG" ? ", skład" : ""} | WIGmarkets.pl`,
    description: isPLIndex
      ? `Orientacyjny kurs indeksu ${meta.name}, wykres${meta.components ? `, skład ${meta.components} spółek GPW` : ""}. Dane opóźnione o min. 15 minut.`
      : `Orientacyjny kurs indeksu ${meta.name}, wykres i zmiana. Notowania ${meta.fullName} (dane opóźnione).`,
    url: pageUrl,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${meta.name} (${meta.fullName})`,
        url: pageUrl,
        itemListElement:
          members.length > 0
            ? members.map((m, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: `${m.name} (${m.ticker})`,
                url: `${SITE_URL}/spolka/${m.ticker}`,
              }))
            : [{ "@type": "ListItem", position: 1, name: meta.fullName, url: pageUrl }],
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Indeksy", item: `${SITE_URL}/indeksy` },
        { name: meta.name, item: pageUrl },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/indeksy">Indeksy giełdowe</a> &rsaquo; ${escapeHtml(meta.name)}</p>
      <h1>${escapeHtml(meta.name)} — ${escapeHtml(meta.fullName)}</h1>
      <table>
        <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Region</td><td>${escapeHtml(meta.region)}</td></tr>
          <tr><td>Aktualny kurs</td><td>${live?.value != null ? fmtNum(live.value, 2) : "b.d."}</td></tr>
          <tr><td>Zmiana 24h</td><td>${fmtPct(live?.change24h)}</td></tr>
          <tr><td>Data bazowa</td><td>${escapeHtml(meta.baseDate)} (${escapeHtml(meta.baseValue)})</td></tr>
          <tr><td>Liczba komponentów</td><td>${meta.components != null ? meta.components : "wszystkie spółki GPW"}</td></tr>
        </tbody>
      </table>
      <section>
        <h2>Charakterystyka indeksu</h2>
        ${(meta.description || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
      </section>
      ${
        members.length > 0
          ? `<section>
              <h2>Skład indeksu ${escapeHtml(meta.name)}</h2>
              <table>
                <thead><tr><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana 24h</th></tr></thead>
                <tbody>
                  ${members
                    .map(
                      (m) => `<tr>
                        <td><a href="${SITE_URL}/spolka/${escapeHtml(m.ticker)}">${escapeHtml(m.name)} (${escapeHtml(m.ticker)})</a></td>
                        <td>${escapeHtml(m.sector)}</td>
                        <td>${fmtPrice(m.close)}</td>
                        <td>${fmtPct(m.change24h)}</td>
                      </tr>`
                    )
                    .join("\n")}
                </tbody>
              </table>
            </section>`
          : ""
      }
    `,
  });

  return botResponse(html);
}

async function handleHeatmap(reqUrl) {
  const [compRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);
  const companies = compRes.status === "fulfilled" && Array.isArray(compRes.value) ? compRes.value : [];
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;
  const rows = mergeScreener(companies, screener);
  const count = rows.length || 391;

  const sectorStats = new Map();
  for (const r of rows) {
    const sec = r.sector || "Inne";
    const cur = sectorStats.get(sec) || { count: 0, sumChange: 0, changes: 0 };
    cur.count += 1;
    if (r.change24h != null) {
      cur.sumChange += r.change24h;
      cur.changes += 1;
    }
    sectorStats.set(sec, cur);
  }

  const top30 = rows.some((r) => r.cap > 0)
    ? [...rows].sort((a, b) => b.cap - a.cap).slice(0, 30)
    : rows.slice(0, 30);

  const html = renderBotHtml({
    title: "Heatmapa GPW — Mapa rynku akcji | WIGmarkets.pl",
    description: `Interaktywna heatmapa Giełdy Papierów Wartościowych w Warszawie (notowania opóźnione min. 15 min). Zobacz zmiany ${count} spółek GPW według sektorów i kapitalizacji.`,
    url: `${SITE_URL}/heatmapa`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Heatmapa GPW",
        description: `Interaktywna mapa rynku giełdowego GPW (${count} spółek)`,
        url: `${SITE_URL}/heatmapa`,
        applicationCategory: "FinanceApplication",
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Heatmapa GPW", item: `${SITE_URL}/heatmapa` },
      ]),
    ],
    bodyHtml: `
      <h1>Heatmapa GPW — mapa rynku akcji (${count} spółek)</h1>
      <p>Wizualizacja Giełdy Papierów Wartościowych w Warszawie według kapitalizacji, sektorów i zmian dziennych.</p>
      <section>
        <h2>Podsumowanie sektorów GPW</h2>
        <table>
          <thead><tr><th>Sektor</th><th>Liczba spółek</th><th>Średnia zmiana 24h</th></tr></thead>
          <tbody>
            ${[...sectorStats.entries()]
              .sort((a, b) => b[1].count - a[1].count)
              .map(
                ([sec, st]) => `<tr>
                  <td>${escapeHtml(sec)}</td>
                  <td>${st.count}</td>
                  <td>${st.changes > 0 ? fmtPct(st.sumChange / st.changes) : "b.d."}</td>
                </tr>`
              )
              .join("\n")}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Główne spółki na mapie rynku</h2>
        <table>
          <thead><tr><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana 24h</th><th>Kapitalizacja</th></tr></thead>
          <tbody>
            ${top30
              .map(
                (s) => `<tr>
                  <td><a href="${SITE_URL}/spolka/${escapeHtml(s.ticker)}">${escapeHtml(s.name)} (${escapeHtml(s.ticker)})</a></td>
                  <td>${escapeHtml(s.sector)}</td>
                  <td>${fmtPrice(s.close)}</td>
                  <td>${fmtPct(s.change24h)}</td>
                  <td>${fmtCapMln(s.cap)}</td>
                </tr>`
              )
              .join("\n")}
          </tbody>
        </table>
      </section>
    `,
  });

  return botResponse(html);
}

async function handleFearGreed(reqUrl) {
  const data = await fetchApiJson(reqUrl, "/api/fear-greed");
  const cur = data?.current || null;
  const indicators = Array.isArray(cur?.indicators) ? cur.indicators : [];

  const html = renderBotHtml({
    title: "Indeks Nastrojów Rynku Akcji (0–100) | WIGmarkets.pl",
    description:
      "Sprawdź dzienny odczyt Indeksu Nastrojów Rynku Akcji (0–100) obliczany po zamknięciu sesji z 7 składowych statystycznych.",
    url: `${SITE_URL}/fear-greed`,
    image: FEAR_GREED_OG_IMAGE,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Indeks Nastrojów Rynku Akcji",
        description: "Niezależny wskaźnik statystyczny nastrojów polskiego rynku akcji (0–100)",
        url: `${SITE_URL}/fear-greed`,
        applicationCategory: "FinanceApplication",
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Indeks Nastrojów Rynku Akcji", item: `${SITE_URL}/fear-greed` },
      ]),
    ],
    bodyHtml: `
      <h1>Indeks Nastrojów Rynku Akcji (0–100)</h1>
      <p>Niezależny wskaźnik statystyczny nastrojów polskiego rynku akcji w skali 0–100, obliczany raz dziennie po zamknięciu sesji z 7 składowych (nie jest oficjalnym indeksem GPW S.A. ani CNN).</p>
      ${
        cur
          ? `<p><strong>Aktualny odczyt:</strong> ${fmtNum(cur.value, 0)} / 100 (${escapeHtml(cur.label || "")})</p>`
          : `<p>Aktualny odczyt indeksu dostępny jest w aplikacji WIGmarkets.pl.</p>`
      }
      ${
        indicators.length > 0
          ? `<table>
              <thead><tr><th>Składowa</th><th>Wynik</th><th>Interpretacja</th></tr></thead>
              <tbody>
                ${indicators
                  .map(
                    (ind) => `<tr>
                      <td>${escapeHtml(ind.name)}</td>
                      <td>${ind.value != null ? fmtNum(ind.value, 0) : "b.d."}</td>
                      <td>${escapeHtml(ind.label || "")}</td>
                    </tr>`
                  )
                  .join("\n")}
              </tbody>
            </table>`
          : `<ul>
              <li>Momentum rynku (WIG20 vs SMA)</li>
              <li>Szerokość rynku (Advance / Decline)</li>
              <li>Zmienność rynku</li>
              <li>Nowe szczyty vs dołki 52-tygodniowe</li>
              <li>Wolumen wzrostów vs spadków</li>
              <li>Małe vs duże spółki (sWIG80 vs WIG20)</li>
              <li>Popyt na bezpieczne aktywa</li>
            </ul>`
      }
      <p><a href="${SITE_URL}/metodologia">Poznaj pełną metodologię Indeksu Nastrojów Rynku Akcji</a> · <a href="${SITE_URL}/widgety">Osadź widget na swojej stronie</a></p>
    `,
  });

  return botResponse(html);
}

async function handleNews(reqUrl) {
  const [editorialRes, apiRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/editorial-news.json"),
    fetchApiJson(reqUrl, "/api/news?limit=25"),
  ]);
  const editorial = editorialRes.status === "fulfilled" && Array.isArray(editorialRes.value) ? editorialRes.value : [];
  const articles = apiRes.status === "fulfilled" && Array.isArray(apiRes.value?.articles) ? apiRes.value.articles : [];

  const html = renderBotHtml({
    title: "Wiadomości giełdowe GPW — depesze i newsy | WIGmarkets.pl",
    description:
      "Depesze redakcyjne oraz najnowsze wiadomości ze spółek GPW i rynków finansowych agregowane z polskich serwisów ekonomicznych.",
    url: `${SITE_URL}/wiadomosci`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Wiadomości giełdowe GPW",
        url: `${SITE_URL}/wiadomosci`,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: editorial.map((e, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: e.title,
            url: `${SITE_URL}/wiadomosci/${e.slug}`,
          })),
        },
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Wiadomości GPW", item: `${SITE_URL}/wiadomosci` },
      ]),
    ],
    bodyHtml: `
      <h1>Wiadomości giełdowe GPW</h1>
      <p>Autorskie komentarze rynkowe redakcji WIGmarkets.pl oraz przegląd aktualności ze spółek GPW i rynków globalnych.</p>
      ${
        editorial.length > 0
          ? `<section>
              <h2>Depesze i komentarze redakcyjne WIGmarkets.pl</h2>
              <ul>
                ${editorial
                  .map(
                    (e) => `<li>
                      <a href="${SITE_URL}/wiadomosci/${escapeHtml(e.slug)}"><strong>${escapeHtml(e.title)}</strong></a>
                      (${escapeHtml(e.category)} · ${escapeHtml(String(e.publishedAt || "").slice(0, 10))})
                      <br />${escapeHtml(e.summary)}
                    </li>`
                  )
                  .join("\n")}
              </ul>
            </section>`
          : ""
      }
      <section>
        <h2>Przegląd nagłówków prasy rynkowej GPW (linki do wydawców)</h2>
        ${
          articles.length > 0
            ? `<ul>
                ${articles
                  .filter((a) => a && a.title && /^https?:\/\//i.test(a.link || ""))
                  .map(
                    (a) => `<li>
                      <a href="${escapeHtml(a.link)}" rel="noopener noreferrer"><strong>${escapeHtml(a.title)}</strong></a> (${escapeHtml(a.source || "Wydawca")} · ${escapeHtml(a.dateFormatted || a.dateISO || "")})
                    </li>`
                  )
                  .join("\n")}
              </ul>`
            : `<p>Bieżący przegląd nagłówków wiadomości ze spółek GPW dostępny jest w aplikacji WIGmarkets.pl.</p>`
        }
      </section>
      <p><a href="${SITE_URL}/espi">Przegląd nagłówków ESPI/EBI</a> · <a href="${SITE_URL}/podsumowanie-sesji">Podsumowania sesji GPW</a></p>
    `,
  });

  return botResponse(html);
}

async function handleCompareDynamic(reqUrl, pair) {
  const parts = pair.toUpperCase().split("-VS-");
  if (parts.length !== 2 || !parts[0] || !parts[1] || parts[0] === parts[1]) return null;

  const [compRes, screenerRes] = await Promise.allSettled([
    fetchSeoJson(reqUrl, "/_seo/data/companies.json"),
    fetchApiJson(reqUrl, "/api/gpw-screener"),
  ]);
  const companies = compRes.status === "fulfilled" && Array.isArray(compRes.value) ? compRes.value : [];
  const screener = screenerRes.status === "fulfilled" ? screenerRes.value : null;
  const rows = mergeScreener(companies, screener);
  const a = rows.find((r) => r.ticker === parts[0]);
  const b = rows.find((r) => r.ticker === parts[1]);
  if (!a || !b) return null;

  const pageUrl = `${SITE_URL}/porownaj/${pair.toLowerCase()}`;
  const html = renderBotHtml({
    title: `${a.name} (${a.ticker}) vs ${b.name} (${b.ticker}) | WIGmarkets.pl`,
    description: `Porównanie akcji ${a.name} (${a.ticker}) i ${b.name} (${b.ticker}) na GPW: kurs, kapitalizacja, wskaźnik P/E oraz stopa dywidendy.`,
    url: pageUrl,
    robots: "noindex, follow",
    bodyHtml: `
      <p><a href="${SITE_URL}/porownaj">Porównywarka spółek GPW</a> &rsaquo; ${escapeHtml(a.ticker)} vs ${escapeHtml(b.ticker)}</p>
      <h1>${escapeHtml(a.name)} (${escapeHtml(a.ticker)}) vs ${escapeHtml(b.name)} (${escapeHtml(b.ticker)})</h1>
      <table>
        <thead><tr><th>Parametr</th><th>${escapeHtml(a.name)} (${escapeHtml(a.ticker)})</th><th>${escapeHtml(b.name)} (${escapeHtml(b.ticker)})</th></tr></thead>
        <tbody>
          <tr><td>Kurs</td><td>${fmtPrice(a.close)}</td><td>${fmtPrice(b.close)}</td></tr>
          <tr><td>Zmiana 24h</td><td>${fmtPct(a.change24h)}</td><td>${fmtPct(b.change24h)}</td></tr>
          <tr><td>Kapitalizacja</td><td>${fmtCapMln(a.cap)}</td><td>${fmtCapMln(b.cap)}</td></tr>
          <tr><td>P/E</td><td>${a.pe != null ? `${fmtNum(a.pe, 1)}x` : "b.d."}</td><td>${b.pe != null ? `${fmtNum(b.pe, 1)}x` : "b.d."}</td></tr>
          <tr><td>Dywidenda</td><td>${a.div != null ? `${fmtNum(a.div, 2)}%` : "b.d."}</td><td>${b.div != null ? `${fmtNum(b.div, 2)}%` : "b.d."}</td></tr>
          <tr><td>Sektor</td><td>${escapeHtml(a.sector)}</td><td>${escapeHtml(b.sector)}</td></tr>
          <tr><td>Indeks</td><td>${escapeHtml(a.index)}</td><td>${escapeHtml(b.index)}</td></tr>
        </tbody>
      </table>
      <p><a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}">Profil ${escapeHtml(a.name)}</a> · <a href="${SITE_URL}/spolka/${escapeHtml(b.ticker)}">Profil ${escapeHtml(b.name)}</a></p>
    `,
  });
  return botResponse(html);
}

function notFoundBotResponse(reqUrl) {
  const html = renderBotHtml({
    title: "404 — Strona nie znaleziona | WIGmarkets.pl",
    description: "Nie znaleziono strony o podanym adresie.",
    url: reqUrl,
    robots: "noindex, follow",
    noCanonical: true,
    bodyHtml: `<h1>404 — Strona nie znaleziona</h1><p>Sprawdź adres URL lub wróć na <a href="${SITE_URL}/">stronę główną WIGmarkets.pl</a>.</p>`,
  });
  return new Response(html, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", Vary: "User-Agent" },
  });
}

export default async function middleware(req) {
  const url = new URL(req.url);
  const path = url.pathname;

  // Never intercept static SEO assets, API endpoints, Vite assets, or XML/txt feeds
  if (
    path.startsWith("/_seo/") ||
    path.startsWith("/api/") ||
    path.startsWith("/assets/") ||
    path.endsWith(".xml") ||
    path.endsWith(".txt") ||
    path.endsWith(".json") ||
    path.endsWith(".png") ||
    path.endsWith(".svg") ||
    path.endsWith(".ico")
  ) {
    return;
  }

  // 0. Canonical 301 redirects (run for BOTH users and crawlers!)
  const redirectTarget = resolveCanonicalRedirect(url);
  if (redirectTarget) {
    return redirect301(redirectTarget);
  }

  const userAgent = req.headers.get("user-agent") || "";
  if (!CRAWLER_RE.test(userAgent)) return;

  // 1. Homepage
  if (path === "/" || path === "") {
    return await handleHome(req.url);
  }

  // 2. Pre-rendered static routes from dist/_seo/
  const staticExactRoutes = {
    "/spolki": "/_seo/spolki/index.html",
    "/edukacja": "/_seo/edukacja/index.html",
    "/edukacja/slowniczek": "/_seo/edukacja/slowniczek/index.html",
    "/analizy": "/_seo/analizy/index.html",
    "/dywidendy": "/_seo/dywidendy/index.html",
    "/portfolio": "/_seo/portfolio/index.html",
    "/kalkulator-ike-ikze-oki": "/_seo/kalkulator-ike-ikze-oki/index.html",
    "/podsumowanie-sesji": "/_seo/podsumowanie-sesji/index.html",
    "/o-nas": "/_seo/o-nas/index.html",
    "/redakcja": "/_seo/redakcja/index.html",
    "/metodologia": "/_seo/metodologia/index.html",
    "/kontakt": "/_seo/kontakt/index.html",
    "/polityka-prywatnosci": "/_seo/polityka-prywatnosci/index.html",
    "/regulamin": "/_seo/regulamin/index.html",
    "/sektory": "/_seo/sektory/index.html",
    "/porownaj": "/_seo/porownaj/index.html",
    "/waluty": "/_seo/waluty/index.html",
    "/waluty/kursy-nbp": "/_seo/waluty/kursy-nbp.html",
    "/waluty/kalkulator-walutowy": "/_seo/waluty/kalkulator-walutowy.html",
    "/surowce": "/_seo/surowce/index.html",
    "/screener": "/_seo/screener/index.html",
    "/espi": "/_seo/espi/index.html",
    "/etf": "/_seo/etf/index.html",
    "/akcje-usa": "/_seo/akcje-usa/index.html",
    "/obligacje": "/_seo/obligacje/index.html",
    "/finanse-osobiste": "/_seo/finanse-osobiste/index.html",
    "/kalkulatory": "/_seo/kalkulatory/index.html",
    "/kalendarz-wynikow": "/_seo/kalendarz-wynikow/index.html",
    "/kalendarz-makro": "/_seo/kalendarz-makro/index.html",
    "/ipo": "/_seo/ipo/index.html",
    "/widgety": "/_seo/widgety/index.html",
    "/raporty": "/_seo/raporty/index.html",
  };
  if (staticExactRoutes[path]) {
    const html = await fetchSeoHtml(req.url, staticExactRoutes[path]);
    if (html) return botResponse(html);
  }

  const catMatch = path.match(/^\/edukacja\/(podstawy|analiza|strategia)$/);
  if (catMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/${catMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const glossaryMatch = path.match(/^\/edukacja\/slowniczek\/([a-z0-9-]+)$/);
  if (glossaryMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/slowniczek/${glossaryMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const articleMatch = path.match(/^\/edukacja\/([a-z0-9-]+)$/);
  if (articleMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/${articleMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const analysisMatch = path.match(/^\/spolka\/([A-Z0-9]+)\/analiza$/);
  if (analysisMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/spolka/${analysisMatch[1]}/analiza.html`);
    if (html) return botResponse(html);
  }

  const sessionMatch = path.match(/^\/podsumowanie-sesji\/(\d{4}-\d{2}-\d{2})$/);
  if (sessionMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/podsumowanie-sesji/${sessionMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const stockSubMatch = path.match(/^\/spolka\/([A-Z0-9]+)\/(dywidenda|wyniki-finansowe|analiza-techniczna|wiadomosci)$/);
  if (stockSubMatch) {
    const res = await handleStockSubPage(req.url, stockSubMatch[1], stockSubMatch[2]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  const divYearMatch = path.match(/^\/dywidendy\/(2025|2026|2027)$/);
  if (divYearMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/dywidendy/${divYearMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const prefixMap = [
    [/^\/autor\/([a-z0-9-]+)$/, (m) => `/_seo/autor/${m[1]}.html`],
    [/^\/sektory\/([a-z0-9-]+)$/, (m) => `/_seo/sektory/${m[1]}.html`],
    [/^\/porownaj\/([a-z0-9-]+)$/, (m) => `/_seo/porownaj/${m[1]}.html`],
    [/^\/waluty\/przelicznik\/([a-z0-9-]+)$/, (m) => `/_seo/waluty/przelicznik/${m[1]}.html`],
    [/^\/waluty\/([a-z0-9-]+)$/, (m) => `/_seo/waluty/${m[1]}.html`],
    [/^\/surowce\/([a-z0-9-]+)$/, (m) => `/_seo/surowce/${m[1]}.html`],
    [/^\/wiadomosci\/([a-z0-9-]+)$/, (m) => `/_seo/wiadomosci/${m[1]}.html`],
    [/^\/espi\/([a-z0-9-]+)$/, (m) => `/_seo/espi/${m[1]}.html`],
    [/^\/etf\/([a-z0-9-]+)$/, (m) => `/_seo/etf/${m[1]}.html`],
    [/^\/akcje-usa\/([A-Z0-9.-]+)$/, (m) => `/_seo/akcje-usa/${m[1]}.html`],
    [/^\/obligacje\/([a-z0-9-]+)$/, (m) => `/_seo/obligacje/${m[1]}.html`],
    [/^\/kalkulatory\/([a-z0-9-]+)$/, (m) => `/_seo/kalkulatory/${m[1]}.html`],
    [/^\/raporty\/([a-z0-9-]+)$/, (m) => `/_seo/raporty/${m[1]}.html`],
  ];
  for (const [re, toPath] of prefixMap) {
    const m = path.match(re);
    if (m) {
      const html = await fetchSeoHtml(req.url, toPath(m));
      if (html) return botResponse(html);
    }
  }

  // Dynamic fallback for valid non-canonical comparison pairs
  const dynCompare = path.match(/^\/porownaj\/([a-z0-9]+-vs-[a-z0-9]+)$/);
  if (dynCompare) {
    const res = await handleCompareDynamic(req.url, dynCompare[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  // 3. Dynamic bot routes (live API + lightweight metadata + fast fallback)
  const stockMatch = path.match(/^\/spolka\/([A-Z0-9]+)$/);
  if (stockMatch) {
    const res = await handleStockDetail(req.url, stockMatch[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/rankingi") {
    return await handleRankingsList(req.url);
  }

  const rankingMatch = path.match(/^\/rankingi\/([a-z0-9-]+)$/);
  if (rankingMatch) {
    const res = await handleRankingDetail(req.url, rankingMatch[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/indeksy") {
    return await handleIndicesList(req.url);
  }

  const indexMatch = path.match(/^\/indeksy\/([a-z0-9-]+)$/);
  if (indexMatch) {
    const res = await handleIndexDetail(req.url, indexMatch[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/heatmapa") {
    return await handleHeatmap(req.url);
  }

  if (path === "/fear-greed") {
    return await handleFearGreed(req.url);
  }

  if (path === "/wiadomosci") {
    return await handleNews(req.url);
  }

  return notFoundBotResponse(req.url);
}

export const config = {
  matcher: [
    "/",
    "/spolki",
    "/fear-greed",
    "/indeks",
    "/stock/:path*",
    "/spolka/:path*",
    "/analizy",
    "/dywidendy",
    "/dywidendy/:path*",
    "/wiadomosci",
    "/wiadomosci/:path*",
    "/espi",
    "/espi/:path*",
    "/portfolio",
    "/screener",
    "/kalkulator-ike-ikze-oki",
    "/kalkulatory",
    "/kalkulatory/:path*",
    "/podsumowanie-sesji",
    "/podsumowanie-sesji/:path*",
    "/indeksy",
    "/indeksy/:path*",
    "/sektory",
    "/sektory/:path*",
    "/porownaj",
    "/porownaj/:path*",
    "/waluty",
    "/waluty/:path*",
    "/surowce",
    "/surowce/:path*",
    "/etf",
    "/etf/:path*",
    "/akcje-usa",
    "/akcje-usa/:path*",
    "/obligacje",
    "/obligacje/:path*",
    "/finanse-osobiste",
    "/kalendarz-wynikow",
    "/kalendarz-makro",
    "/ipo",
    "/widgety",
    "/raporty",
    "/raporty/:path*",
    "/o-nas",
    "/redakcja",
    "/autor/:path*",
    "/metodologia",
    "/kontakt",
    "/polityka-prywatnosci",
    "/regulamin",
    "/edukacja",
    "/edukacja/:path*",
    "/slowniczek",
    "/slowniczek/:path*",
    "/rankingi",
    "/rankingi/:path*",
    "/heatmapa",
  ],
};
