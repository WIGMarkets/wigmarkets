// Vercel Edge Middleware
// Intercepts social media crawlers and serves them HTML with proper OG meta tags.
// Normal users get the standard SPA.

import glossaryData from "./src/data/glossary.json";
import { GPW_COMPANIES } from "./src/data/gpw-companies.js";
import companyDescriptions from "./src/data/company-descriptions.json";
import { RANKINGS } from "./src/data/rankings.js";
import { INDICES_BY_SLUG } from "./src/data/indices-meta.js";
import { getAnalysisByTicker } from "./src/data/analyses.js";
import articlesMeta from "./src/content/edukacja/articles-meta.json";

const CRAWLER_RE = /Twitterbot|facebookexternalhit|LinkedInBot|Slackbot|Discordbot|WhatsApp|Googlebot|bingbot/i;

const glossaryBySlug = Object.fromEntries(glossaryData.map(e => [e.slug, e]));
const tickerToName = Object.fromEntries(GPW_COMPANIES.map(c => [c.ticker, c.name]));
const rankingBySlug = Object.fromEntries(RANKINGS.map(r => [r.slug, r]));
const articleBySlug = Object.fromEntries(articlesMeta.map(a => [a.slug, a]));

function truncateDesc(str, max = 155) {
  if (!str || str.length <= max) return str || "";
  const cut = str.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max - 25 ? cut.slice(0, lastSpace) : cut) + "…";
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const CATEGORY_META = {
  podstawy: {
    label: "Podstawy",
    description: "Wszystko co musisz wiedzieć na start — jak działa giełda, jak otworzyć konto maklerskie, pierwsze kroki inwestora i podstawowe pojęcia rynku kapitałowego.",
  },
  analiza: {
    label: "Analiza",
    description: "Poznaj narzędzia analizy fundamentalnej i technicznej. Dowiedz się jak czytać sprawozdania finansowe, wskaźniki P/E, RSI, MACD i oceniać wartość spółek.",
  },
  strategia: {
    label: "Strategia",
    description: "Sprawdzone strategie inwestycyjne dla GPW: inwestowanie dywidendowe, value investing, growth investing, DCA i budowanie długoterminowego portfela.",
  },
};

function htmlShell({ title, description, image, url, jsonLd, type = "website" }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const img = image ? escapeHtml(image) : "";
  const u = escapeHtml(url);
  const ogType = escapeHtml(type);
  const imgTags = img
    ? `  <meta property="og:image" content="${img}" />\n  <meta name="twitter:image" content="${img}" />\n  <meta name="twitter:card" content="summary_large_image" />`
    : `  <meta name="twitter:card" content="summary" />`;
  const ldTag = jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : "";
  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <title>${t}</title>
  <meta name="description" content="${d}" />
  <meta property="og:title" content="${t}" />
  <meta property="og:description" content="${d}" />
${imgTags}
  <meta property="og:url" content="${u}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="WIGmarkets.pl" />
  <meta name="twitter:title" content="${t}" />
  <meta name="twitter:description" content="${d}" />
  <link rel="canonical" href="${u}" />${ldTag}
</head>
<body>
  <p>Redirecting to <a href="${u}">${t}</a>...</p>
</body>
</html>`;
}

export default function middleware(req) {
  const userAgent = req.headers.get("user-agent") || "";

  // Only intercept crawlers
  if (!CRAWLER_RE.test(userAgent)) return;

  const url = new URL(req.url);
  const path = url.pathname;
  const base = "https://wigmarkets.pl";

  // Fear & Greed page
  if (path === "/fear-greed" || path === "/indeks") {
    return new Response(
      htmlShell({
        title: "GPW Fear & Greed Index — WIGmarkets.pl",
        description:
          "Sprawdź aktualny sentyment rynku GPW. Wskaźnik obliczany z 7 składowych: momentum, szerokość rynku, zmienność, nowe szczyty, wolumen, małe vs duże spółki, popyt na bezpieczne aktywa.",
        image: `${base}/api/og?type=fear-greed`,
        url: `${base}/fear-greed`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Stock fundamental analysis page (/spolka/:ticker/analiza)
  const analysisMatch = path.match(/^\/spolka\/([A-Za-z0-9]+)\/analiza\/?$/);
  if (analysisMatch) {
    const ticker = analysisMatch[1].toUpperCase();
    const analysis = getAnalysisByTicker(ticker);
    if (analysis) {
      const pageUrl = `${base}/spolka/${ticker}/analiza`;
      const rawTitle = analysis.seo?.title || `${analysis.name} — analiza fundamentalna | WIGmarkets.pl`;
      const title = /WIGmarkets/i.test(rawTitle) ? rawTitle : `${rawTitle} | WIGmarkets.pl`;
      const desc = truncateDesc(analysis.seo?.description || analysis.summary);
      return new Response(
        htmlShell({
          title,
          description: desc,
          image: `${base}/api/og?type=stock&ticker=${ticker}`,
          url: pageUrl,
          type: "article",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": analysis.title,
            "description": analysis.summary,
            "url": pageUrl,
            "mainEntityOfPage": { "@type": "WebPage", "@id": pageUrl },
            "datePublished": analysis.publishedAt,
            "dateModified": analysis.updatedAt || analysis.publishedAt,
            "author": { "@type": "Organization", "name": analysis.author || "WIGmarkets Research" },
            "publisher": { "@type": "Organization", "name": "WIGmarkets.pl", "url": base },
          },
        }),
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  }

  // Stock detail page (/spolka/PKN)
  const stockMatch = path.match(/^\/spolka\/([A-Za-z0-9]+)\/?$/);
  if (stockMatch) {
    const ticker = stockMatch[1].toUpperCase();
    const name = tickerToName[ticker] || ticker;
    const descData = companyDescriptions[ticker];
    const rawDesc = descData?.description ||
      `Kurs, analiza techniczna i fundamentalna spółki ${name} (${ticker}) na Giełdzie Papierów Wartościowych w Warszawie.`;
    const shortDesc = truncateDesc(rawDesc);
    const pageUrl = `${base}/spolka/${ticker}`;
    return new Response(
      htmlShell({
        title: `${name} (${ticker}) — kurs akcji GPW — WIGmarkets.pl`,
        description: shortDesc,
        image: `${base}/api/og?type=stock&ticker=${ticker}`,
        url: pageUrl,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": name,
          "description": shortDesc,
          "url": pageUrl,
        },
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Analyses list page (/analizy)
  if (path === "/analizy" || path === "/analizy/") {
    return new Response(
      htmlShell({
        title: "Analizy fundamentalne spółek GPW — WIGmarkets.pl",
        description: "Kompleksowe analizy fundamentalne największych spółek GPW: wyniki finansowe, wycena, dywidendy, ryzyka i rekomendacje inwestycyjne.",
        url: `${base}/analizy`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Dividends page (/dywidendy)
  if (path === "/dywidendy" || path === "/dywidendy/") {
    return new Response(
      htmlShell({
        title: "Dywidendy GPW — kalendarz, ranking i kalkulator — WIGmarkets.pl",
        description: "Kalendarz dywidend GPW, ranking spółek o najwyższej stopie dywidendy oraz kalkulator dochodu pasywnego z akcji polskich spółek.",
        url: `${base}/dywidendy`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Market news page (/wiadomosci)
  if (path === "/wiadomosci" || path === "/wiadomosci/") {
    return new Response(
      htmlShell({
        title: "Wiadomości giełdowe GPW — najnowsze newsy rynkowe — WIGmarkets.pl",
        description: "Najnowsze wiadomości ze spółek GPW i rynków finansowych agregowane z polskich serwisów ekonomicznych.",
        url: `${base}/wiadomosci`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Portfolio page (/portfolio)
  if (path === "/portfolio" || path === "/portfolio/") {
    return new Response(
      htmlShell({
        title: "Portfel inwestycyjny GPW — śledzenie zysków — WIGmarkets.pl",
        description: "Monitoruj swój portfel akcji GPW, surowców i walut w czasie rzeczywistym. Śledź wycenę pozycji, zysk i zmianę dzienną.",
        url: `${base}/portfolio`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Indices list page (/indeksy)
  if (path === "/indeksy" || path === "/indeksy/") {
    return new Response(
      htmlShell({
        title: "Indeksy giełdowe — GPW i światowe — WIGmarkets.pl",
        description: "Notowania indeksów giełdowych w czasie rzeczywistym: WIG20, WIG, mWIG40, sWIG80, S&P 500, DAX, NASDAQ i więcej.",
        url: `${base}/indeksy`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Index detail page (/indeksy/:slug)
  const indexMatch = path.match(/^\/indeksy\/([a-z0-9-]+)\/?$/);
  if (indexMatch) {
    const slug = indexMatch[1];
    const meta = INDICES_BY_SLUG[slug];
    if (meta) {
      const isPLIndex = meta.region === "Polska";
      const pageUrl = `${base}/indeksy/${slug}`;
      return new Response(
        htmlShell({
          title: `${meta.name} — kurs, wykres${isPLIndex && meta.name !== "WIG" ? ", skład indeksu" : ""} — WIGmarkets.pl`,
          description: isPLIndex
            ? `Aktualny kurs indeksu ${meta.name}, wykres${meta.components ? `, skład ${meta.components} spółek GPW` : ""}. Śledź ${meta.name === "WIG20" ? "główny" : ""} indeks polskiej giełdy w czasie rzeczywistym.`
            : `Aktualny kurs indeksu ${meta.name}, wykres i zmiana. Śledź ${meta.fullName} w czasie rzeczywistym.`,
          url: pageUrl,
        }),
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  }

  // Education home page (/edukacja)
  if (path === "/edukacja" || path === "/edukacja/") {
    return new Response(
      htmlShell({
        title: "Edukacja inwestycyjna GPW — WIGmarkets.pl",
        description: "Naucz się inwestować na Giełdzie Papierów Wartościowych. Artykuły, poradniki i narzędzia dla inwestorów indywidualnych na GPW.",
        url: `${base}/edukacja`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Education category page (/edukacja/(podstawy|analiza|strategia))
  const eduCatMatch = path.match(/^\/edukacja\/(podstawy|analiza|strategia)\/?$/);
  if (eduCatMatch) {
    const category = eduCatMatch[1];
    const cat = CATEGORY_META[category];
    return new Response(
      htmlShell({
        title: `${cat.label} — Edukacja inwestycyjna | WIGmarkets.pl`,
        description: truncateDesc(cat.description, 160),
        url: `${base}/edukacja/${category}`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Glossary term detail page (/edukacja/slowniczek/:slug)
  const glossaryTermMatch = path.match(/^\/edukacja\/slowniczek\/([a-z0-9-]+)\/?$/);
  if (glossaryTermMatch) {
    const slug = glossaryTermMatch[1];
    const entry = glossaryBySlug[slug];
    if (entry) {
      return new Response(
        htmlShell({
          title: `${entry.term} — Słowniczek giełdowy — WIGmarkets.pl`,
          description: `${entry.shortDef} Definicja, wzór, przykład.`,
          url: `${base}/edukacja/slowniczek/${slug}`,
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "DefinedTerm",
            "name": entry.term,
            "description": entry.shortDef,
            "url": `${base}/edukacja/slowniczek/${slug}`,
            "inDefinedTermSet": {
              "@type": "DefinedTermSet",
              "name": "Słowniczek giełdowy WIGmarkets.pl",
              "url": `${base}/edukacja/slowniczek`,
            },
          },
        }),
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  }

  // Glossary list page (/edukacja/slowniczek)
  if (path === "/edukacja/slowniczek" || path === "/edukacja/slowniczek/") {
    return new Response(
      htmlShell({
        title: "Słowniczek giełdowy — WIGmarkets.pl",
        description: `${glossaryData.length} najważniejszych pojęć giełdowych wyjaśnionych prostym językiem. Akcje, wskaźniki, analiza techniczna i fundamentalna — kompendium wiedzy o GPW.`,
        url: `${base}/edukacja/slowniczek`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Rankings list page (/rankingi)
  if (path === "/rankingi" || path === "/rankingi/") {
    return new Response(
      htmlShell({
        title: "Rankingi GPW — WIGmarkets.pl",
        description: "Automatycznie aktualizowane rankingi spółek na Giełdzie Papierów Wartościowych. Wzrosty, spadki, dywidendy, kapitalizacja i więcej.",
        url: `${base}/rankingi`,
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Ranking detail page (/rankingi/:slug)
  const rankingMatch = path.match(/^\/rankingi\/([a-z0-9-]+)\/?$/);
  if (rankingMatch) {
    const slug = rankingMatch[1];
    const ranking = rankingBySlug[slug];
    if (ranking) {
      return new Response(
        htmlShell({
          title: `${ranking.seoTitle} — WIGmarkets.pl`,
          description: ranking.seoDescription,
          url: `${base}/rankingi/${slug}`,
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "ItemList",
            "name": ranking.seoTitle,
            "url": `${base}/rankingi/${slug}`,
          },
        }),
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  }

  // Heatmap page (/heatmapa)
  if (path === "/heatmapa" || path === "/heatmapa/") {
    return new Response(
      htmlShell({
        title: "Heatmapa GPW — Mapa rynku giełdowego w czasie rzeczywistym — WIGmarkets.pl",
        description: "Interaktywna heatmapa Giełdy Papierów Wartościowych w Warszawie. Zobacz które spółki rosną a które spadają. 226 spółek GPW na jednej mapie.",
        url: `${base}/heatmapa`,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "Heatmapa GPW",
          "description": "Interaktywna mapa rynku giełdowego GPW",
          "url": `${base}/heatmapa`,
          "applicationCategory": "FinanceApplication",
        },
      }),
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Education article page (/edukacja/:slug)
  const articleMatch = path.match(/^\/edukacja\/([a-z0-9-]+)\/?$/);
  if (articleMatch) {
    const slug = articleMatch[1];
    const article = articleBySlug[slug];
    if (article) {
      const pageUrl = `${base}/edukacja/${slug}`;
      const rawTitle = article.metaTitle || article.title;
      const title = /WIGmarkets/i.test(rawTitle) ? rawTitle : `${rawTitle} | WIGmarkets.pl`;
      return new Response(
        htmlShell({
          title,
          description: truncateDesc(article.metaDescription),
          image: article.featuredImage ? `${base}${article.featuredImage}` : "",
          url: pageUrl,
          type: "article",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": article.title,
            "description": article.metaDescription,
            "url": pageUrl,
            "datePublished": article.publishDate,
            "dateModified": article.updatedDate || article.publishDate,
            "author": { "@type": "Organization", "name": article.author || "Redakcja WIGmarkets" },
            "publisher": { "@type": "Organization", "name": "WIGmarkets.pl", "url": base },
          },
        }),
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  }

  // All other pages — let them through (will use index.html default OG tags)
}

export const config = {
  matcher: [
    "/fear-greed",
    "/indeks",
    "/spolka/:path*",
    "/analizy",
    "/dywidendy",
    "/wiadomosci",
    "/portfolio",
    "/indeksy",
    "/indeksy/:path*",
    "/edukacja",
    "/edukacja/slowniczek",
    "/edukacja/slowniczek/:path*",
    "/edukacja/:path*",
    "/rankingi",
    "/rankingi/:path*",
    "/heatmapa",
  ],
};
