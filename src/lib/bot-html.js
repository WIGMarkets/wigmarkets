export const SITE_URL = "https://wigmarkets.pl";
export const PUBLISHER_LOGO = `${SITE_URL}/logo-publisher.png`;
export const FEAR_GREED_OG_IMAGE = `${SITE_URL}/api/og?type=fear-greed`;
export const DEFAULT_OG_IMAGE = `${SITE_URL}/api/og?type=page&title=${encodeURIComponent("WIGmarkets.pl — Notowania GPW i Edukacja")}&subtitle=${encodeURIComponent("Akcje GPW · WIG20 · Kalkulatory · Edukacja")}`;
export const DEFAULT_ROBOTS = "index, follow, max-image-preview:large";

export function getPageOgImage(title, subtitle = "Notowania GPW · Analizy · Narzędzia") {
  if (!title) return DEFAULT_OG_IMAGE;
  return `${SITE_URL}/api/og?type=page&title=${encodeURIComponent(String(title).slice(0, 110))}&subtitle=${encodeURIComponent(String(subtitle).slice(0, 70))}`;
}

export function getArticleOgImage(article) {
  if (!article) return DEFAULT_OG_IMAGE;
  if (article.featuredImage && !article.featuredImage.startsWith("/images/edukacja/")) {
    return article.featuredImage.startsWith("http")
      ? article.featuredImage
      : `${SITE_URL}${article.featuredImage}`;
  }
  const title = article.title || "Edukacja inwestycyjna GPW";
  const category = article.category || "edukacja";
  return `${SITE_URL}/api/og?type=article&title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}`;
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escapes HTML and turns safe internal Markdown links `[label](/path)` into `<a href="...">`.
 */
export function renderRichTextHtml(str) {
  const escaped = escapeHtml(str);
  return escaped.replace(
    /\[([^\]]+)\]\((\/[a-zA-Z0-9/_-]*)\)/g,
    (_, label, href) => `<a href="${SITE_URL}${href}">${label}</a>`
  );
}

export function truncateDesc(str, max = 155) {
  if (!str) return "";
  const clean = String(str).replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max - 25 ? cut.slice(0, lastSpace) : cut) + "…";
}

export function fmtPrice(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  return `${Number(v).toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`;
}

export function fmtPct(v) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  const n = Number(v);
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function fmtNum(v, digits = 2) {
  if (v == null || Number.isNaN(Number(v))) return "b.d.";
  return Number(v).toLocaleString("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtCapMln(mln) {
  if (mln == null || Number.isNaN(Number(mln)) || Number(mln) <= 0) return "b.d.";
  const n = Number(mln);
  if (n >= 1000) {
    return `${(n / 1000).toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mld zł`;
  }
  return `${Math.round(n).toLocaleString("pl-PL")} mln zł`;
}

export function fmtVol(v) {
  if (v == null || Number.isNaN(Number(v)) || Number(v) <= 0) return "b.d.";
  const n = Number(v);
  if (n >= 1e9) return `${(n / 1e9).toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mld`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mln`;
  if (n >= 1e3) return `${(n / 1e3).toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} tys.`;
  return `${Math.round(n).toLocaleString("pl-PL")}`;
}

export function publisherSchema() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "WIGmarkets.pl",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: PUBLISHER_LOGO,
      width: 512,
      height: 512,
    },
  };
}

export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: it.name,
      item: it.item,
    })),
  };
}

function serializeJsonLd(ld) {
  return JSON.stringify(ld).replace(/<\/script/gi, "<\\/script");
}

const NAV_LINKS = [
  { href: `${SITE_URL}/`, label: "Notowania GPW" },
  { href: `${SITE_URL}/spolki`, label: "Spółki A–Z" },
  { href: `${SITE_URL}/heatmapa`, label: "Heatmapa" },
  { href: `${SITE_URL}/screener`, label: "Screener" },
  { href: `${SITE_URL}/indeksy`, label: "Indeksy" },
  { href: `${SITE_URL}/sektory`, label: "Sektory" },
  { href: `${SITE_URL}/waluty`, label: "Waluty NBP" },
  { href: `${SITE_URL}/surowce`, label: "Surowce" },
  { href: `${SITE_URL}/etf`, label: "ETF-y" },
  { href: `${SITE_URL}/akcje-usa`, label: "Akcje USA" },
  { href: `${SITE_URL}/obligacje`, label: "Obligacje" },
  { href: `${SITE_URL}/rankingi`, label: "Rankingi" },
  { href: `${SITE_URL}/dywidendy`, label: "Dywidendy" },
  { href: `${SITE_URL}/kalkulatory`, label: "Kalkulatory" },
  { href: `${SITE_URL}/analizy`, label: "Analizy" },
  { href: `${SITE_URL}/espi`, label: "ESPI/EBI" },
  { href: `${SITE_URL}/podsumowanie-sesji`, label: "Podsumowanie sesji" },
  { href: `${SITE_URL}/fear-greed`, label: "Fear & Greed" },
  { href: `${SITE_URL}/wiadomosci`, label: "Wiadomości" },
  { href: `${SITE_URL}/edukacja`, label: "Edukacja" },
  { href: `${SITE_URL}/edukacja/slowniczek`, label: "Słowniczek" },
];

export function renderBotHtml({
  title,
  description,
  url,
  image,
  type = "website",
  robots = DEFAULT_ROBOTS,
  publishedTime,
  modifiedTime,
  noCanonical = false,
  jsonLd,
  bodyHtml,
}) {
  const t = escapeHtml(title);
  const d = escapeHtml(truncateDesc(description, 160));
  const u = escapeHtml(url);
  const ogType = escapeHtml(type);
  const resolvedImage =
    image ||
    (url === `${SITE_URL}/`
      ? DEFAULT_OG_IMAGE
      : getPageOgImage(String(title || "").replace(/\s*[|—–-]\s*WIGmarkets\.pl$/i, "")));
  const img = resolvedImage ? escapeHtml(resolvedImage) : "";
  const imgTags = img
    ? `  <meta property="og:image" content="${img}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${t}" />
  <meta name="twitter:image" content="${img}" />
  <meta name="twitter:card" content="summary_large_image" />`
    : `  <meta name="twitter:card" content="summary" />`;

  const articleTimeTags = [
    type === "article" && publishedTime ? `  <meta property="article:published_time" content="${escapeHtml(publishedTime)}" />` : "",
    type === "article" && (modifiedTime || publishedTime)
      ? `  <meta property="article:modified_time" content="${escapeHtml(modifiedTime || publishedTime)}" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const canonicalTag = noCanonical ? "" : `  <link rel="canonical" href="${u}" />\n`;

  const ldItems = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : (jsonLd ? [jsonLd] : []);
  const ldTags = ldItems
    .map((item) => `  <script type="application/ld+json">${serializeJsonLd(item)}</script>`)
    .join("\n");

  const navHtml = NAV_LINKS
    .map((item) => `<a href="${item.href}">${escapeHtml(item.label)}</a>`)
    .join(" · ");

  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${t}</title>
  <meta name="description" content="${d}" />
  <meta name="robots" content="${escapeHtml(robots || DEFAULT_ROBOTS)}" />
  <meta property="og:locale" content="pl_PL" />
  <meta property="og:title" content="${t}" />
  <meta property="og:description" content="${d}" />
${imgTags}
  <meta property="og:url" content="${u}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="WIGmarkets.pl" />
${articleTimeTags ? `${articleTimeTags}\n` : ""}  <meta name="twitter:title" content="${t}" />
  <meta name="twitter:description" content="${d}" />
${canonicalTag}  <link rel="alternate" type="application/rss+xml" title="WIGmarkets.pl — Podsumowania sesji i opracowania GPW" href="${SITE_URL}/rss.xml" />
${ldTags}
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0d1117; color: #e6edf3; margin: 0; line-height: 1.6; }
    header, main, footer { max-width: 1024px; margin: 0 auto; padding: 16px 20px; }
    header { border-bottom: 1px solid #30363d; }
    footer { border-top: 1px solid #30363d; font-size: 13px; color: #8b949e; margin-top: 32px; }
    nav { font-size: 14px; margin-top: 8px; }
    a { color: #58a6ff; text-decoration: none; }
    a:hover { text-decoration: underline; }
    h1, h2, h3 { color: #f0f6fc; line-height: 1.3; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
    th, td { border: 1px solid #30363d; padding: 8px 10px; text-align: left; }
    th { background: #161b22; color: #f0f6fc; }
    aside { border-left: 3px solid #3b82f6; background: #161b22; padding: 10px 14px; margin: 14px 0; }
    dt { font-weight: 700; margin-top: 12px; color: #f0f6fc; }
    dd { margin: 4px 0 10px 0; }
  </style>
</head>
<body>
  <header>
    <div><strong><a href="${SITE_URL}/">WIGmarkets.pl</a></strong> — Notowania GPW, analizy i narzędzia inwestora</div>
    <nav aria-label="Główna nawigacja">${navHtml}</nav>
  </header>
  <main>
${bodyHtml}
  </main>
  <footer>
    <p>WIGmarkets.pl — dane giełdowe i treści edukacyjne mają charakter wyłącznie informacyjny i nie stanowią rekomendacji inwestycyjnej w rozumieniu przepisów prawa.</p>
    <p><a href="${SITE_URL}/o-nas">O nas</a> · <a href="${SITE_URL}/redakcja">Zespół merytoryczny</a> · <a href="${SITE_URL}/metodologia">Metodologia</a> · <a href="${SITE_URL}/spolki">Spółki GPW A–Z</a> · <a href="${SITE_URL}/edukacja">Edukacja</a> · <a href="${SITE_URL}/analizy">Analizy</a> · <a href="${SITE_URL}/raporty">Raporty</a> · <a href="${SITE_URL}/edukacja/slowniczek">Słowniczek</a> · <a href="${SITE_URL}/rss.xml">RSS</a> · <a href="${SITE_URL}/sitemap.xml">Mapa strony</a> · <a href="${SITE_URL}/llms.txt">llms.txt</a></p>
  </footer>
</body>
</html>`;
}
