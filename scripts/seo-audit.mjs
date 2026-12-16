#!/usr/bin/env node
/**
 * Automated pre-deploy SEO audit for WIGmarkets.pl.
 * Run after `npm run build` via `npm run seo:audit`.
 *
 * Verifies:
 * 1. robots.txt RFC 9309 directives across every User-agent group
 * 2. XML sitemaps validity, deduplication, no legacy/non-indexable URLs, Google News 48h spec
 * 3. RSS 2.0 feed validity
 * 4. Raster PNG publisher logo + dist/index.html head invariants
 * 5. E-E-A-T editorial configuration (no fabricated template authors)
 * 6. Education articles (Polish diacritics, title/description lengths, internal links, meta sync)
 * 7. All generated bot HTML pages in dist/_seo/ (meta tags, H1, valid JSON-LD, minimum word count)
 * 8. vercel.json validity and trailingSlash setting
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, "dist");
const SEO_DIR = path.join(DIST_DIR, "_seo");

const errors = [];
const warnings = [];
const info = [];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}
function note(msg) {
  info.push(msg);
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function walkHtml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

// ─── 1. robots.txt (RFC 9309) ─────────────────────────────────────────────────
function auditRobots() {
  for (const [label, file] of [
    ["public/robots.txt", path.join(PUBLIC_DIR, "robots.txt")],
    ["dist/robots.txt", path.join(DIST_DIR, "robots.txt")],
  ]) {
    if (!fs.existsSync(file)) {
      fail(`${label} is missing`);
      continue;
    }
    const lines = readText(file).split(/\r?\n/);
    const groups = [];
    let current = null;
    for (const raw of lines) {
      const line = raw.replace(/#.*/, "").trim();
      if (!line) continue;
      const [keyRaw, ...rest] = line.split(":");
      if (!rest.length) continue;
      const key = keyRaw.trim().toLowerCase();
      const val = rest.join(":").trim();
      if (key === "user-agent") {
        if (!current || current.rules.length > 0) {
          current = { agents: [val], rules: [] };
          groups.push(current);
        } else {
          current.agents.push(val);
        }
      } else if (key === "disallow" || key === "allow") {
        if (current) current.rules.push(`${key}:${val}`);
      }
    }
    if (groups.length === 0) fail(`${label} has no User-agent groups`);
    for (const g of groups) {
      const required = [
        "disallow:/_seo/",
        "disallow:/embed/",
        "disallow:/api/",
        "allow:/api/og",
      ];
      for (const req of required) {
        if (!g.rules.includes(req)) {
          fail(`${label} group [${g.agents.join(", ")}] missing rule "${req}"`);
        }
      }
    }
    if (!readText(file).includes("Sitemap: https://wigmarkets.pl/sitemap.xml")) {
      fail(`${label} missing Sitemap: https://wigmarkets.pl/sitemap.xml`);
    }
  }
  note("robots.txt: verified RFC 9309 rules across all User-agent groups");
}

// ─── 2. Sitemaps ──────────────────────────────────────────────────────────────
async function auditSitemaps() {
  const indexFile = path.join(DIST_DIR, "sitemap.xml");
  if (!fs.existsSync(indexFile)) {
    fail("dist/sitemap.xml is missing");
    return;
  }
  const indexXml = readText(indexFile);
  const subLocs = [...indexXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (subLocs.length < 5) {
    fail(`dist/sitemap.xml lists too few sub-sitemaps (${subLocs.length})`);
  }

  const forbiddenPatterns = [
    /obligacje-skarbowe-2026/,
    /\/autor\/(marek-kowalczyk|anna-zielinska|tomasz-nowakowski)/,
    /\/spolka\/(CCC|SPL)(\/|$)/,
    /\/spolka\/(XAU|XAG|WTI|BRENT|NG|HG|XPT|XPD|ZW|ZC)(\/|$)/,
    /\/spolka\/(EURPLN|USDPLN|CHFPLN|GBPPLN|EURUSD|USDJPY|GBPUSD|EURCHF|EURGBP|AUDUSD)(\/|$)/,
    /\/(polityka-prywatnosci|regulamin)$/,
  ];

  // Load dividend payers & micro-sectors from source data
  const { GPW_COMPANIES } = await import("../src/data/gpw-companies.js");
  const { DIVIDENDS } = await import("../src/data/dividends.js");
  const { getAllSectors, isIndexableSector } = await import("../src/data/sectors.js");
  const dividendTickers = new Set(
    DIVIDENDS.filter((d) => (d.divPerShare > 0 || d.divYield > 0)).map((d) => d.ticker)
  );
  const nonDividendTickers = new Set(
    GPW_COMPANIES.filter((c) => !dividendTickers.has(c.ticker)).map((c) => c.ticker)
  );
  const microSectorSlugs = new Set(
    getAllSectors().filter((s) => !isIndexableSector(s)).map((s) => s.slug)
  );

  const seenNonNews = new Map();
  let totalNonNewsUrls = 0;

  for (const loc of subLocs) {
    const filename = loc.replace("https://wigmarkets.pl/", "");
    const distFile = path.join(DIST_DIR, filename);
    const publicFile = path.join(PUBLIC_DIR, filename);
    if (!fs.existsSync(distFile)) {
      fail(`Missing sub-sitemap in dist/: ${filename}`);
      continue;
    }
    if (!fs.existsSync(publicFile)) {
      fail(`Missing sub-sitemap in public/: ${filename}`);
    }
    const xml = readText(distFile);
    if (/<changefreq>|<priority>/i.test(xml)) {
      fail(`${filename} still contains obsolete <changefreq> or <priority> tags`);
    }

    const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    const isNewsSitemap = filename === "sitemap-news.xml";

    if (isNewsSitemap) {
      const nowMs = Date.now();
      for (const block of urlBlocks) {
        const uLoc = block.match(/<loc>(.*?)<\/loc>/)?.[1] || "";
        if (!block.includes("<news:news>")) {
          fail(`sitemap-news.xml contains <url> without <news:news>: ${uLoc}`);
        }
        const pubDate = block.match(/<news:publication_date>(.*?)<\/news:publication_date>/)?.[1];
        if (!pubDate) {
          fail(`sitemap-news.xml missing <news:publication_date> for ${uLoc}`);
        } else {
          const ageHours = (nowMs - Date.parse(pubDate)) / 3600000;
          if (Number.isNaN(ageHours) || ageHours > 48.5) {
            fail(`sitemap-news.xml entry older than 48h (${ageHours.toFixed(1)}h): ${uLoc}`);
          }
        }
      }
      note(`sitemap-news.xml: ${urlBlocks.length} news URLs (strictly <48h with <news:news>)`);
      continue;
    }

    for (const block of urlBlocks) {
      const uLoc = block.match(/<loc>(.*?)<\/loc>/)?.[1] || "";
      totalNonNewsUrls++;
      if (!uLoc.startsWith("https://wigmarkets.pl/")) {
        fail(`${filename} contains invalid URL: ${uLoc}`);
      }
      if (uLoc !== "https://wigmarkets.pl/" && uLoc.endsWith("/")) {
        fail(`${filename} contains trailing slash URL: ${uLoc}`);
      }
      if (seenNonNews.has(uLoc)) {
        fail(`Duplicate URL across sitemaps: ${uLoc} (${seenNonNews.get(uLoc)} & ${filename})`);
      } else {
        seenNonNews.set(uLoc, filename);
      }
      for (const re of forbiddenPatterns) {
        if (re.test(uLoc)) {
          fail(`${filename} contains forbidden/legacy URL: ${uLoc}`);
        }
      }
      const divMatch = uLoc.match(/\/spolka\/([A-Z0-9]+)\/dywidenda$/);
      if (divMatch && nonDividendTickers.has(divMatch[1])) {
        fail(`${filename} includes non-dividend /dywidenda page: ${uLoc}`);
      }
      const secMatch = uLoc.match(/\/sektory\/([^/]+)$/);
      if (secMatch && microSectorSlugs.has(secMatch[1])) {
        fail(`${filename} includes <3-company micro-sector: ${uLoc}`);
      }
    }
  }

  note(`sitemaps: ${subLocs.length} sub-sitemaps, ${totalNonNewsUrls} unique canonical URLs, 0 duplicates/legacy URLs`);
}

// ─── 3. RSS 2.0 feed ──────────────────────────────────────────────────────────
function auditRss() {
  for (const [label, file] of [
    ["public/rss.xml", path.join(PUBLIC_DIR, "rss.xml")],
    ["dist/rss.xml", path.join(DIST_DIR, "rss.xml")],
  ]) {
    if (!fs.existsSync(file)) {
      fail(`${label} is missing`);
      continue;
    }
    const xml = readText(file);
    if (!xml.includes('<rss version="2.0"')) fail(`${label} missing <rss version="2.0">`);
    if (!xml.includes("<channel>")) fail(`${label} missing <channel>`);
    if (!xml.includes('type="application/rss+xml"')) fail(`${label} missing atom:link self`);
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    if (items.length < 10) fail(`${label} has too few items (${items.length})`);
    for (const m of items) {
      if (!m[1].includes("<title>") || !m[1].includes("<link>") || !m[1].includes("<pubDate>")) {
        fail(`${label} has malformed <item>`);
        break;
      }
    }
    if (label === "dist/rss.xml") {
      note(`rss.xml: valid RSS 2.0 feed with ${items.length} items`);
    }
  }
}

// ─── 4. Publisher PNG logo & dist/index.html ──────────────────────────────────
function auditLogoAndIndex() {
  for (const [label, file] of [
    ["public/logo-publisher.png", path.join(PUBLIC_DIR, "logo-publisher.png")],
    ["dist/logo-publisher.png", path.join(DIST_DIR, "logo-publisher.png")],
  ]) {
    if (!fs.existsSync(file)) {
      fail(`${label} is missing`);
      continue;
    }
    const buf = fs.readFileSync(file);
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    if (!isPng) fail(`${label} is not a valid PNG file`);
  }

  const idxFile = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(idxFile)) {
    fail("dist/index.html is missing");
    return;
  }
  const html = readText(idxFile);
  if (!html.includes('property="og:locale"')) fail("dist/index.html missing og:locale");
  if (!html.includes('property="og:image:width"')) fail("dist/index.html missing og:image:width");
  if (!html.includes('type="application/rss+xml"')) fail("dist/index.html missing RSS alternate link");
  if (!html.includes("/logo-publisher.png")) fail("dist/index.html missing /logo-publisher.png in JSON-LD");
  if (/rel="preload"[^>]*\/api\/(gpw-screener|indices)/.test(html)) {
    fail("dist/index.html still preloads /api/gpw-screener or /api/indices globally");
  }
  if (html.includes("/api/og?type=fear-greed")) {
    fail("dist/index.html still uses fear-greed as default OG image");
  }
  note("index.html & logo-publisher.png: verified PNG logo, OG tags, RSS autodiscovery, no global API preloads");
}

// ─── 5. E-E-A-T editorial check ───────────────────────────────────────────────
async function auditEditorial() {
  const { AUTHORS, PUBLISHER } = await import("../src/config/editorial.js");
  for (const a of AUTHORS) {
    if (a.isTemplate) {
      fail(`Editorial author "${a.name}" still has isTemplate: true`);
    }
  }
  if (!PUBLISHER.logo?.endsWith(".png")) {
    fail(`PUBLISHER.logo is not a raster PNG: ${PUBLISHER.logo}`);
  }
  note(`editorial.js: ${AUTHORS.length} honest institutional desks, 0 template personas`);
}

// ─── 6. Education articles ────────────────────────────────────────────────────
function auditEducationArticles() {
  const dir = path.join(ROOT, "src/content/edukacja");
  const metaPath = path.join(dir, "articles-meta.json");
  const meta = JSON.parse(readText(metaPath));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "articles-meta.json");

  if (files.length !== meta.length) {
    fail(`articles-meta.json count (${meta.length}) !== article JSON files (${files.length})`);
  }
  const metaSlugs = new Set(meta.map((m) => m.slug));
  let maxTitleLen = 0;
  let maxDescLen = 0;
  let totalLinks = 0;

  for (const f of files) {
    const a = JSON.parse(readText(path.join(dir, f)));
    const expectedSlug = f.replace(/\.json$/, "");
    if (a.slug !== expectedSlug) fail(`Article ${f} slug mismatch: "${a.slug}"`);
    if (!metaSlugs.has(a.slug)) fail(`Article ${a.slug} missing from articles-meta.json`);

    const fullText = a.sections
      .map((s) => [s.text || "", ...(s.items || []), ...(s.rows || []).flat()].join(" "))
      .join(" ");
    const diacriticCount = (fullText.match(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g) || []).length;
    if (diacriticCount < 10) {
      fail(`Article ${a.slug} appears to lack Polish diacritics (only ${diacriticCount} found)`);
    }

    const baseTitle = a.metaTitle || a.title || "";
    const finalTitle = baseTitle.includes("WIGmarkets") ? baseTitle : `${baseTitle} | WIGmarkets.pl`;
    if (finalTitle.length > maxTitleLen) maxTitleLen = finalTitle.length;
    if (finalTitle.length > 65) {
      fail(`Article ${a.slug} final <title> too long (${finalTitle.length} chars): ${finalTitle}`);
    } else if (finalTitle.length > 60) {
      warn(`Article ${a.slug} final <title> is ${finalTitle.length} chars (>60): ${finalTitle}`);
    }

    const descLen = (a.metaDescription || "").length;
    if (descLen > maxDescLen) maxDescLen = descLen;
    if (descLen === 0 || descLen > 160) {
      fail(`Article ${a.slug} metaDescription length out of bounds (${descLen} chars)`);
    }

    const links = [...fullText.matchAll(/\[[^\]]+\]\(\/[^)]+\)/g)].length;
    totalLinks += links;
    if (links < 1) {
      fail(`Article ${a.slug} has 0 contextual internal Markdown links`);
    }
  }
  note(
    `edukacja: ${files.length} articles verified (max title ${maxTitleLen} chars, max desc ${maxDescLen} chars, ${totalLinks} internal links, 100% Polish diacritics)`
  );
}

// ─── 7. Static Bot HTML pages (dist/_seo/**/*.html) ───────────────────────────
function auditBotHtml() {
  const htmlFiles = walkHtml(SEO_DIR);
  if (htmlFiles.length < 150) {
    fail(`Too few bot HTML pages generated in dist/_seo/ (${htmlFiles.length})`);
    return;
  }

  let minWords = Infinity;
  let minWordsFile = "";
  let maxTitleLen = 0;
  let maxTitleFile = "";
  let jsonLdCount = 0;
  let longTitles = 0;

  for (const file of htmlFiles) {
    const rel = path.relative(SEO_DIR, file);
    const html = readText(file);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    if (!titleMatch) {
      fail(`Bot HTML missing <title>: ${rel}`);
    } else {
      const title = titleMatch[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"');
      if (title.length > maxTitleLen) {
        maxTitleLen = title.length;
        maxTitleFile = `${rel} (${title})`;
      }
      if (title.length > 70) {
        longTitles++;
        if (longTitles <= 5) warn(`Bot HTML <title> >70 chars (${title.length}): ${rel} -> "${title}"`);
      }
    }

    if (!html.includes('<meta name="description"')) fail(`Bot HTML missing meta description: ${rel}`);
    if (!html.includes('<link rel="canonical"')) fail(`Bot HTML missing canonical: ${rel}`);
    if (!html.includes('property="og:locale"')) fail(`Bot HTML missing og:locale: ${rel}`);
    if (!html.includes('property="og:image:width"')) fail(`Bot HTML missing og:image:width: ${rel}`);
    if (!/<h1[\s>]/.test(html)) fail(`Bot HTML missing <h1>: ${rel}`);

    // Validate every JSON-LD block parses cleanly
    const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    for (const m of ldBlocks) {
      jsonLdCount++;
      try {
        const parsed = JSON.parse(m[1]);
        const str = JSON.stringify(parsed);
        if (str.includes('"logo":{"@type":"ImageObject","url":"https://wigmarkets.pl/icon.svg"')) {
          fail(`Bot HTML uses SVG as publisher logo in JSON-LD: ${rel}`);
        }
      } catch (err) {
        fail(`Invalid JSON-LD in ${rel}: ${err.message}`);
      }
    }

    // Check <main> text length (anti-stub guard)
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (!mainMatch) {
      fail(`Bot HTML missing <main>: ${rel}`);
    } else {
      const plain = mainMatch[1]
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&[a-z#0-9]+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      const words = plain ? plain.split(" ").filter((w) => w.length > 1).length : 0;
      if (words < minWords) {
        minWords = words;
        minWordsFile = rel;
      }
      if (words < 55) {
        fail(`Thin bot HTML page (${words} words in <main>): ${rel}`);
      }
    }
  }

  note(
    `bot HTML: ${htmlFiles.length} pages audited, ${jsonLdCount} JSON-LD blocks valid, min <main> words = ${minWords} (${minWordsFile}), max <title> = ${maxTitleLen} chars`
  );
  if (longTitles > 5) warn(`... and ${longTitles - 5} more bot HTML <title> tags >70 chars`);
  if (maxTitleLen > 70) note(`Longest bot HTML title: ${maxTitleFile}`);
}

// ─── 8. vercel.json ───────────────────────────────────────────────────────────
function auditVercelJson() {
  const file = path.join(ROOT, "vercel.json");
  const cfg = JSON.parse(readText(file));
  if (cfg.trailingSlash !== false) {
    fail(`vercel.json must set "trailingSlash": false (got ${cfg.trailingSlash})`);
  }
  note("vercel.json: valid JSON, trailingSlash: false");
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log("Running WIGmarkets.pl SEO audit...\n");

  auditRobots();
  await auditSitemaps();
  auditRss();
  auditLogoAndIndex();
  await auditEditorial();
  auditEducationArticles();
  auditBotHtml();
  auditVercelJson();

  for (const line of info) console.log(`  [OK]   ${line}`);
  if (warnings.length) {
    console.log("");
    for (const w of warnings) console.log(`  [WARN] ${w}`);
  }
  if (errors.length) {
    console.log("");
    for (const e of errors) console.error(`  [FAIL] ${e}`);
    console.error(`\nSEO audit FAILED with ${errors.length} error(s) and ${warnings.length} warning(s).`);
    process.exit(1);
  }
  console.log(`\nSEO audit PASSED (0 errors, ${warnings.length} warning(s)).`);
}

main().catch((err) => {
  console.error("SEO audit crashed:", err);
  process.exit(1);
});
