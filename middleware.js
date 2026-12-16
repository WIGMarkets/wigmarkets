import {
  SITE_URL,
  DEFAULT_OG_IMAGE,
  escapeHtml,
  truncateDesc,
  fmtPrice,
  fmtPct,
  fmtNum,
  fmtCapMln,
  fmtVol,
  renderBotHtml,
} from "./src/lib/bot-html.js";

const CRAWLER_RE =
  /Googlebot|bingbot|GPTBot|OAI-SearchBot|ChatGPT-User|PerplexityBot|ClaudeBot|Applebot|Google-Extended|Twitterbot|facebookexternalhit|LinkedInBot|Slackbot|Discordbot|WhatsApp/i;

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

  const html = renderBotHtml({
    title: "WIGmarkets - Notowania GPW",
    description:
      `Kompleksowy portal giełdowy z notowaniami ${companies?.length || 391} spółek GPW, screenerem, analizą fundamentalną i techniczną oraz GPW Fear & Greed Index.`,
    url: `${SITE_URL}/`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: "WIGmarkets.pl",
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/icon.svg`,
          description:
            `Polski portal giełdowy z notowaniami ${companies?.length || 391} spółek GPW, screenerem, heatmapą rynku, analizą fundamentalną i techniczną oraz GPW Fear & Greed Index.`,
        },
        {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: "WIGmarkets.pl",
          url: `${SITE_URL}/`,
          inLanguage: "pl-PL",
          publisher: { "@id": `${SITE_URL}/#organization` },
        },
      ],
    },
    bodyHtml: `
      <h1>Notowania GPW — przegląd rynku akcji</h1>
      <p>Kompleksowy portal giełdowy dla inwestorów na Giełdzie Papierów Wartościowych w Warszawie (GPW): bieżące kursy ${companies?.length || 391} spółek, indeksy WIG20, WIG, mWIG40 i sWIG80, wskaźniki fundamentalne, heatmapa rynku, kalendarz dywidend oraz baza edukacyjna.</p>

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
      </section>

      <section>
        <h2>Działy i narzędzia WIGmarkets.pl</h2>
        <ul>
          <li><a href="${SITE_URL}/heatmapa">Heatmapa GPW</a> — interaktywna mapa rynku ${companies?.length || 391} spółek według kapitalizacji i sektorów</li>
          <li><a href="${SITE_URL}/indeksy">Indeksy giełdowe</a> — notowania WIG20, WIG, mWIG40, sWIG80 oraz indeksów światowych</li>
          <li><a href="${SITE_URL}/podsumowanie-sesji">Podsumowanie sesji GPW</a> — codzienne raporty z zamknięcia rynku, liderzy wzrostów, spadków i obrotów</li>
          <li><a href="${SITE_URL}/rankingi">Rankingi GPW</a> — największe wzrosty, spadki, najwyższe dywidendy i najniższe P/E</li>
          <li><a href="${SITE_URL}/dywidendy">Dywidendy GPW</a> — kalendarz wypłat i ranking spółek dywidendowych</li>
          <li><a href="${SITE_URL}/kalkulator-ike-ikze-oki">Kalkulator IKE, IKZE i OKI 2027</a> — porównanie podatku Belki, limitów 2026/2027 i nowego OKI</li>
          <li><a href="${SITE_URL}/analizy">Analizy fundamentalne</a> — raporty i wyceny największych spółek GPW</li>
          <li><a href="${SITE_URL}/fear-greed">GPW Fear &amp; Greed Index</a> — indeks strachu i chciwości dla polskiej giełdy</li>
          <li><a href="${SITE_URL}/wiadomosci">Wiadomości rynkowe</a> — przegląd aktualności ze spółek GPW</li>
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

  const sym = stockMeta.stooq || ticker.toLowerCase();
  const [screenerRes, fundRes] = await Promise.allSettled([
    fetchApiJson(reqUrl, "/api/gpw-screener"),
    stockMeta.kind === "stock" ? fetchApiJson(reqUrl, `/api/fundamentals?symbol=${encodeURIComponent(sym)}`) : Promise.resolve(null),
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
    name: stockMeta.name,
    tickerSymbol: `WSE:${ticker}`,
    description: shortDesc,
    url: pageUrl,
  };
  if (stockMeta.founded) corpNode.foundingDate = stockMeta.founded;
  if (stockMeta.headquarters) corpNode.location = { "@type": "Place", name: stockMeta.headquarters };

  const productNode = {
    "@type": "FinancialProduct",
    name: `Akcje ${stockMeta.name} (${ticker})`,
    url: pageUrl,
    category: sector,
    provider: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
    additionalProperty: properties,
  };
  if (price != null) {
    productNode.offers = {
      "@type": "Offer",
      price: Number(price).toFixed(2),
      priceCurrency: "PLN",
    };
  }

  const cur = fundamentals?.current || {};
  const q52 = fundamentals?.quote || {};
  const hasFinancials = cur.revenue != null || cur.netIncome != null || cur.ebitda != null || cur.eps != null;

  const html = renderBotHtml({
    title: `${stockMeta.name} (${ticker}) — ${kindLabel} — WIGmarkets.pl`,
    description: shortDesc,
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${ticker}`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [corpNode, productNode],
    },
    bodyHtml: `
      <p><a href="${SITE_URL}/">Notowania GPW</a> &rsaquo; ${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</p>
      <article>
        <h1>${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)}) — ${escapeHtml(kindLabel)}</h1>
        <p>${escapeHtml(stockMeta.description)}</p>
        ${
          stockMeta.headquarters || stockMeta.founded
            ? `<p>${stockMeta.headquarters ? `<strong>Siedziba:</strong> ${escapeHtml(stockMeta.headquarters)}` : ""}${stockMeta.headquarters && stockMeta.founded ? " · " : ""}${stockMeta.founded ? `<strong>Rok założenia:</strong> ${escapeHtml(stockMeta.founded)}` : ""}</p>`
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
                <p><a href="${SITE_URL}/dywidendy">Zobacz pełny kalendarz dywidend GPW</a></p>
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
    title: "Rankingi GPW — WIGmarkets.pl",
    description:
      "Automatycznie aktualizowane rankingi spółek na Giełdzie Papierów Wartościowych. Wzrosty, spadki, dywidendy, kapitalizacja i więcej.",
    url: `${SITE_URL}/rankingi`,
    jsonLd: {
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
    title: `${ranking.seoTitle} — WIGmarkets.pl`,
    description: ranking.seoDescription,
    url: pageUrl,
    jsonLd: {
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
    title: "Indeksy giełdowe — GPW i światowe — WIGmarkets.pl",
    description:
      "Notowania indeksów giełdowych w czasie rzeczywistym: WIG20, WIG, mWIG40, sWIG80, S&P 500, DAX, NASDAQ i więcej.",
    url: `${SITE_URL}/indeksy`,
    jsonLd: {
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
    title: `${meta.name} — kurs, wykres${isPLIndex && meta.name !== "WIG" ? ", skład indeksu" : ""} — WIGmarkets.pl`,
    description: isPLIndex
      ? `Aktualny kurs indeksu ${meta.name}, wykres${meta.components ? `, skład ${meta.components} spółek GPW` : ""}. Śledź indeks polskiej giełdy w czasie rzeczywistym.`
      : `Aktualny kurs indeksu ${meta.name}, wykres i zmiana. Śledź ${meta.fullName} w czasie rzeczywistym.`,
    url: pageUrl,
    jsonLd: {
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
          : [
              {
                "@type": "ListItem",
                position: 1,
                name: meta.fullName,
                url: pageUrl,
              },
            ],
    },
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
    title: "Heatmapa GPW — Mapa rynku giełdowego w czasie rzeczywistym — WIGmarkets.pl",
    description:
      "Interaktywna heatmapa Giełdy Papierów Wartościowych w Warszawie. Zobacz które spółki rosną a które spadają. 226 spółek GPW na jednej mapie.",
    url: `${SITE_URL}/heatmapa`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Heatmapa GPW",
      description: "Interaktywna mapa rynku giełdowego GPW",
      url: `${SITE_URL}/heatmapa`,
      applicationCategory: "FinanceApplication",
    },
    bodyHtml: `
      <h1>Heatmapa GPW — mapa rynku akcji (${rows.length} spółek)</h1>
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
    title: "GPW Fear & Greed Index — WIGmarkets.pl",
    description:
      "Sprawdź aktualny sentyment rynku GPW. Wskaźnik obliczany z 7 składowych: momentum, szerokość rynku, zmienność, nowe szczyty, wolumen, małe vs duże spółki, popyt na bezpieczne aktywa.",
    url: `${SITE_URL}/fear-greed`,
    image: DEFAULT_OG_IMAGE,
    bodyHtml: `
      <h1>GPW Fear &amp; Greed Index — indeks strachu i chciwości</h1>
      <p>Autorski wskaźnik sentymentu polskiego rynku akcji w skali 0–100 (0 = ekstremalny strach, 100 = ekstremalna chciwość), wyliczany z 7 wskaźników rynkowych GPW.</p>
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
    `,
  });

  return botResponse(html);
}

async function handleNews(reqUrl) {
  const data = await fetchApiJson(reqUrl, "/api/news?limit=25");
  const articles = Array.isArray(data?.articles) ? data.articles : [];

  const html = renderBotHtml({
    title: "Wiadomości giełdowe GPW — najnowsze newsy rynkowe — WIGmarkets.pl",
    description:
      "Najnowsze wiadomości ze spółek GPW i rynków finansowych agregowane z polskich serwisów ekonomicznych.",
    url: `${SITE_URL}/wiadomosci`,
    bodyHtml: `
      <h1>Wiadomości giełdowe GPW</h1>
      <p>Najnowsze informacje ze spółek GPW i polskiego rynku kapitałowego agregowane z wiodących serwisów finansowych.</p>
      ${
        articles.length > 0
          ? `<ul>
              ${articles
                .map(
                  (a) => `<li>
                    <strong>${escapeHtml(a.title)}</strong> (${escapeHtml(a.source || "Rynek")} · ${escapeHtml(a.dateFormatted || a.dateISO || "")})
                    ${a.description ? `<br />${escapeHtml(truncateDesc(a.description, 220))}` : ""}
                  </li>`
                )
                .join("\n")}
            </ul>`
          : `<p>Bieżący przegląd wiadomości ze spółek GPW dostępny jest na żywo w aplikacji WIGmarkets.pl.</p>`
      }
    `,
  });

  return botResponse(html);
}

async function handleStockSubPage(reqUrl, ticker, subtab) {
  const stockMeta = await fetchSeoJson(reqUrl, `/_seo/data/stocks/${ticker}.json`);
  if (!stockMeta) return null;

  const titles = {
    dywidenda: `${stockMeta.name} (${ticker}) dywidenda 2026 — stopa, historia wypłat — WIGmarkets.pl`,
    "wyniki-finansowe": `${stockMeta.name} (${ticker}) wyniki finansowe — przychody, zysk, EBITDA — WIGmarkets.pl`,
    "analiza-techniczna": `${stockMeta.name} (${ticker}) analiza techniczna — RSI, SMA50, SMA200, MACD — WIGmarkets.pl`,
    wiadomosci: `${stockMeta.name} (${ticker}) wiadomości i komunikaty ESPI/EBI — WIGmarkets.pl`,
  };
  const h1s = {
    dywidenda: `${stockMeta.name} (${ticker}) — dywidenda i historia wypłat`,
    "wyniki-finansowe": `${stockMeta.name} (${ticker}) — wyniki finansowe`,
    "analiza-techniczna": `${stockMeta.name} (${ticker}) — analiza techniczna`,
    wiadomosci: `${stockMeta.name} (${ticker}) — wiadomości i komunikaty ESPI`,
  };
  const pageUrl = `${SITE_URL}/spolka/${ticker}/${subtab}`;

  const html = renderBotHtml({
    title: titles[subtab] || `${stockMeta.name} (${ticker}) — WIGmarkets.pl`,
    description: `${h1s[subtab] || stockMeta.name}. ${truncateDesc(stockMeta.description, 100)}`,
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${ticker}`,
    bodyHtml: `
      <p><a href="${SITE_URL}/">Notowania GPW</a> &rsaquo; <a href="${SITE_URL}/spolka/${escapeHtml(ticker)}">${escapeHtml(stockMeta.name)} (${escapeHtml(ticker)})</a> &rsaquo; ${escapeHtml(subtab)}</p>
      <h1>${escapeHtml(h1s[subtab] || stockMeta.name)}</h1>
      <p>${escapeHtml(stockMeta.description)}</p>
      ${stockMeta.dividend ? `<p>Ostatnia dywidenda: ${fmtNum(stockMeta.dividend.divPerShare, 2)} zł/akcję (${fmtNum(stockMeta.dividend.divYield, 1)}%), dzień dywidendy: ${escapeHtml(stockMeta.dividend.exDate)}.</p>` : ""}
      <p><a href="${SITE_URL}/spolka/${escapeHtml(ticker)}">Przegląd i notowania ${escapeHtml(ticker)}</a></p>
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

  // Never intercept static SEO assets, API endpoints, or Vite assets
  if (path.startsWith("/_seo/") || path.startsWith("/api/") || path.startsWith("/assets/")) {
    return;
  }

  const userAgent = req.headers.get("user-agent") || "";
  if (!CRAWLER_RE.test(userAgent)) return;

  // 1. Homepage
  if (path === "/" || path === "") {
    return await handleHome(req.url);
  }

  // 2. Pre-rendered static routes from dist/_seo/
  if (path === "/edukacja" || path === "/edukacja/") {
    const html = await fetchSeoHtml(req.url, "/_seo/edukacja/index.html");
    if (html) return botResponse(html);
  }

  const catMatch = path.match(/^\/edukacja\/(podstawy|analiza|strategia)\/?$/);
  if (catMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/${catMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  if (path === "/edukacja/slowniczek" || path === "/edukacja/slowniczek/" || path === "/slowniczek" || path === "/slowniczek/") {
    const html = await fetchSeoHtml(req.url, "/_seo/edukacja/slowniczek/index.html");
    if (html) return botResponse(html);
  }

  const glossaryMatch = path.match(/^\/(?:edukacja\/)?slowniczek\/([a-z0-9-]+)\/?$/);
  if (glossaryMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/slowniczek/${glossaryMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const articleMatch = path.match(/^\/edukacja\/([a-z0-9-]+)\/?$/);
  if (articleMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/edukacja/${articleMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  if (path === "/analizy" || path === "/analizy/") {
    const html = await fetchSeoHtml(req.url, "/_seo/analizy/index.html");
    if (html) return botResponse(html);
  }

  const analysisMatch = path.match(/^\/spolka\/([A-Za-z0-9]+)\/analiza\/?$/);
  if (analysisMatch) {
    const ticker = analysisMatch[1].toUpperCase();
    const html = await fetchSeoHtml(req.url, `/_seo/spolka/${ticker}/analiza.html`);
    if (html) return botResponse(html);
  }

  if (path === "/dywidendy" || path === "/dywidendy/") {
    const html = await fetchSeoHtml(req.url, "/_seo/dywidendy/index.html");
    if (html) return botResponse(html);
  }

  if (path === "/portfolio" || path === "/portfolio/") {
    const html = await fetchSeoHtml(req.url, "/_seo/portfolio/index.html");
    if (html) return botResponse(html);
  }

  if (path === "/kalkulator-ike-ikze-oki" || path === "/kalkulator-ike-ikze-oki/") {
    const html = await fetchSeoHtml(req.url, "/_seo/kalkulator-ike-ikze-oki/index.html");
    if (html) return botResponse(html);
  }

  if (path === "/podsumowanie-sesji" || path === "/podsumowanie-sesji/") {
    const html = await fetchSeoHtml(req.url, "/_seo/podsumowanie-sesji/index.html");
    if (html) return botResponse(html);
  }

  const sessionMatch = path.match(/^\/podsumowanie-sesji\/(\d{4}-\d{2}-\d{2})\/?$/);
  if (sessionMatch) {
    const html = await fetchSeoHtml(req.url, `/_seo/podsumowanie-sesji/${sessionMatch[1]}.html`);
    if (html) return botResponse(html);
  }

  const stockSubMatch = path.match(/^\/spolka\/([A-Za-z0-9]+)\/(dywidenda|wyniki-finansowe|analiza-techniczna|wiadomosci)\/?$/);
  if (stockSubMatch) {
    const res = await handleStockSubPage(req.url, stockSubMatch[1].toUpperCase(), stockSubMatch[2].toLowerCase());
    if (res) return res;
  }

  // 2b. Expansion static routes from dist/_seo/
  const staticExactRoutes = {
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
  const cleanPath = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (staticExactRoutes[cleanPath]) {
    const html = await fetchSeoHtml(req.url, staticExactRoutes[cleanPath]);
    if (html) return botResponse(html);
  }

  const divYearMatch = cleanPath.match(/^\/dywidendy\/(2025|2026|2027)$/);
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
    [/^\/etf\/([a-z0-9-]+)$/, (m) => `/_seo/etf/${m[1]}.html`],
    [/^\/akcje-usa\/([A-Za-z0-9-]+)$/, (m) => `/_seo/akcje-usa/${m[1].toUpperCase()}.html`],
    [/^\/obligacje\/([a-z0-9-]+)$/, (m) => `/_seo/obligacje/${m[1].toLowerCase()}.html`],
    [/^\/kalkulatory\/([a-z0-9-]+)$/, (m) => `/_seo/kalkulatory/${m[1]}.html`],
    [/^\/raporty\/([a-z0-9-]+)$/, (m) => `/_seo/raporty/${m[1]}.html`],
  ];
  for (const [re, toPath] of prefixMap) {
    const m = cleanPath.match(re);
    if (m) {
      const html = await fetchSeoHtml(req.url, toPath(m));
      if (html) return botResponse(html);
    }
  }

  // 3. Dynamic bot routes (live API + lightweight metadata + fast fallback)
  const stockMatch = path.match(/^\/spolka\/([A-Za-z0-9]+)\/?$/);
  if (stockMatch) {
    const res = await handleStockDetail(req.url, stockMatch[1].toUpperCase());
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/rankingi" || path === "/rankingi/") {
    return await handleRankingsList(req.url);
  }

  const rankingMatch = path.match(/^\/rankingi\/([a-z0-9-]+)\/?$/);
  if (rankingMatch) {
    const res = await handleRankingDetail(req.url, rankingMatch[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/indeksy" || path === "/indeksy/") {
    return await handleIndicesList(req.url);
  }

  const indexMatch = path.match(/^\/indeksy\/([a-z0-9-]+)\/?$/);
  if (indexMatch) {
    const res = await handleIndexDetail(req.url, indexMatch[1]);
    if (res) return res;
    return notFoundBotResponse(req.url);
  }

  if (path === "/heatmapa" || path === "/heatmapa/") {
    return await handleHeatmap(req.url);
  }

  if (path === "/fear-greed" || path === "/fear-greed/" || path === "/indeks" || path === "/indeks/") {
    return await handleFearGreed(req.url);
  }

  if (path === "/wiadomosci" || path === "/wiadomosci/") {
    return await handleNews(req.url);
  }

  return notFoundBotResponse(req.url);
}

export const config = {
  matcher: [
    "/",
    "/fear-greed",
    "/indeks",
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
