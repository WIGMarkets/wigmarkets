import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { FOREX } from "../src/data/stocks.js";
import { ANALYSES } from "../src/data/analyses.js";
import { DIVIDENDS } from "../src/data/dividends.js";
import { INDICES_META } from "../src/data/indices-meta.js";
import { RANKINGS } from "../src/data/rankings.js";
import {
  TAX_CONFIG,
  TAX_CALC_SEO,
  COMPARISON_ROWS,
  TAX_FAQ_ITEMS,
  DEFAULT_CALCULATOR_INPUTS,
  calculateTaxComparison,
} from "../src/config/taxAccounts.js";
import {
  SITE_URL,
  getPageOgImage,
  getArticleOgImage,
  escapeHtml,
  renderRichTextHtml,
  truncateDesc,
  fmtNum,
  fmtPct,
  fmtPrice,
  fmtVol,
  publisherSchema,
  breadcrumbSchema,
  renderBotHtml,
} from "../src/lib/bot-html.js";
import {
  PUBLISHER,
  AUTHORS,
  getAuthorBySlug,
  getAuthorForCategory,
  getAuthorForAnalysis,
  buildAuthorJsonLd,
} from "../src/config/editorial.js";
import { getAllSectors, isIndexableSector } from "../src/data/sectors.js";
import { CURRENCY_PAGES, CURRENCY_CONVERSIONS } from "../src/data/currencies-meta.js";
import { COMMODITY_PAGES } from "../src/data/commodities-meta.js";
import { EDITORIAL_NEWS } from "../src/data/editorial-news.js";
import { ESPI_SEED } from "../src/data/espi-seed.js";
import { ETFS } from "../src/data/etfs.js";
import { US_STOCKS } from "../src/data/us-stocks.js";
import { TREASURY_BONDS } from "../src/data/bonds.js";
import { PERSONAL_FINANCE_DATA } from "../src/data/personal-finance.js";
import { CALCULATORS_CATALOG } from "../src/config/calculators.js";
import { EARNINGS_CALENDAR, MACRO_CALENDAR, IPO_CALENDAR } from "../src/data/calendars.js";
import { getReports } from "../src/data/reports.js";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "dist", "_seo");
const TODAY_ISO = new Date().toISOString().slice(0, 10);

const _gitDateCache = new Map();
function gitLastMod(relPath, fallback = "2026-12-10") {
  if (_gitDateCache.has(relPath)) return _gitDateCache.get(relPath);
  let out = fallback;
  try {
    const raw = execSync(`git log -1 --format=%cs -- "${relPath}"`, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) out = raw;
  } catch {}
  _gitDateCache.set(relPath, out);
  return out;
}

const CATEGORY_INFO = {
  podstawy: {
    label: "Podstawy",
    description:
      "Wszystko co musisz wiedzieć na start — jak działa giełda, jak otworzyć konto maklerskie, pierwsze kroki inwestora i podstawowe pojęcia rynku kapitałowego.",
  },
  analiza: {
    label: "Analiza",
    description:
      "Poznaj narzędzia analizy fundamentalnej i technicznej. Dowiedz się jak czytać sprawozdania finansowe, wskaźniki P/E, RSI, MACD i oceniać wartość spółek.",
  },
  strategia: {
    label: "Strategia",
    description:
      "Sprawdzone strategie inwestycyjne dla GPW: inwestowanie dywidendowe, value investing, growth investing, DCA i budowanie długoterminowego portfela.",
  },
};

function writeOut(relPath, content) {
  const fullPath = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

function formatInlineMd(text) {
  const withLinks = renderRichTextHtml(text);
  return withLinks
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function markdownToHtml(md) {
  if (!md) return "";
  const lines = String(md).split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (r) =>
        r
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = parseRow(tableLines[0]);
      const dataRows = tableLines.slice(2).map(parseRow);
      out.push(
        `<table><thead><tr>${headers.map((h) => `<th>${formatInlineMd(h)}</th>`).join("")}</tr></thead><tbody>${dataRows
          .map((row) => `<tr>${row.map((c) => `<td>${formatInlineMd(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      );
      continue;
    }

    if (line.startsWith("- ")) {
      const items = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        items.push(`<li>${formatInlineMd(lines[i].trim().slice(2))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("- ") &&
      !lines[i].trim().startsWith("|")
    ) {
      paraLines.push(formatInlineMd(lines[i].trim()));
      i++;
    }
    if (paraLines.length) {
      out.push(`<p>${paraLines.join("<br />")}</p>`);
    }
  }

  return out.join("\n");
}

function renderArticleSections(sections) {
  if (!Array.isArray(sections)) return "";
  return sections
    .map((sec) => {
      switch (sec.type) {
        case "heading": {
          const tag = sec.level === 2 ? "h2" : "h3";
          return `<${tag}>${escapeHtml(sec.text)}</${tag}>`;
        }
        case "paragraph":
          return `<p>${renderRichTextHtml(sec.text)}</p>`;
        case "list": {
          const tag = sec.ordered ? "ol" : "ul";
          const items = (sec.items || []).map((it) => `<li>${renderRichTextHtml(it)}</li>`).join("");
          return `<${tag}>${items}</${tag}>`;
        }
        case "tip":
        case "warning":
        case "info": {
          const label =
            sec.type === "tip" ? "Wskazówka" : sec.type === "warning" ? "Uwaga" : "Informacja";
          return `<aside><p><strong>${label}:</strong> ${renderRichTextHtml(sec.text)}</p></aside>`;
        }
        case "code":
          return `<pre><code>${escapeHtml(sec.text)}</code></pre>`;
        case "image":
          if (!sec.caption && !sec.alt) return "";
          return `<figure><figcaption>${escapeHtml(sec.caption || sec.alt)}</figcaption></figure>`;
        case "interactive": {
          if (
            sec.component === "ComparisonTable" &&
            Array.isArray(sec.props?.headers) &&
            Array.isArray(sec.props?.rows)
          ) {
            const thead = `<thead><tr>${sec.props.headers
              .map((h) => `<th>${escapeHtml(h)}</th>`)
              .join("")}</tr></thead>`;
            const tbody = `<tbody>${sec.props.rows
              .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
              .join("")}</tbody>`;
            const heading = sec.props.title ? `<h3>${escapeHtml(sec.props.title)}</h3>` : "";
            return `${heading}<table>${thead}${tbody}</table>`;
          }
          return "";
        }
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n");
}

// ── Load source JSONs ────────────────────────────────────────────────────────
const companyDescriptions = readJson("src/data/company-descriptions.json");
const glossary = readJson("src/data/glossary.json");
const articlesMeta = readJson("src/content/edukacja/articles-meta.json");

const glossaryBySlug = Object.fromEntries(glossary.map((g) => [g.slug, g]));
const articleMetaBySlug = Object.fromEntries(articlesMeta.map((a) => [a.slug, a]));

// Clean output dir
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// ── 0. Complete A-Z Stocks Directory (/spolki) ───────────────────────────────
const sortedCompanies = [...GPW_COMPANIES].sort((a, b) => a.name.localeCompare(b.name, "pl"));
writeOut(
  "spolki/index.html",
  renderBotHtml({
    title: "Lista spółek GPW A–Z — katalog 391 emitentów | WIGmarkets.pl",
    description: `Pełny alfabetyczny katalog ${GPW_COMPANIES.length} spółek notowanych na GPW w Warszawie (WIG20, mWIG40, sWIG80 i szeroki WIG) z linkami do kursów i analiz.`,
    url: `${SITE_URL}/spolki`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: `Lista spółek GPW A–Z (${GPW_COMPANIES.length})`,
        url: `${SITE_URL}/spolki`,
        inLanguage: "pl-PL",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: sortedCompanies.length,
          itemListElement: sortedCompanies.slice(0, 100).map((c, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: `${c.name} (${c.ticker})`,
            url: `${SITE_URL}/spolka/${c.ticker}`,
          })),
        },
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Spółki GPW A–Z", item: `${SITE_URL}/spolki` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Spółki GPW A–Z</p>
      <h1>Katalog spółek GPW A–Z (${GPW_COMPANIES.length} emitentów)</h1>
      <p>Pełna alfabetyczna lista spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie wraz z przynależnością do indeksów (WIG20, mWIG40, sWIG80, WIG) oraz sektorów.</p>
      <table>
        <thead><tr><th>Spółka</th><th>Ticker</th><th>Sektor</th><th>Indeks</th></tr></thead>
        <tbody>
          ${sortedCompanies
            .map(
              (c) => `<tr>
                <td><a href="${SITE_URL}/spolka/${escapeHtml(c.ticker)}">${escapeHtml(c.name)}</a></td>
                <td><a href="${SITE_URL}/spolka/${escapeHtml(c.ticker)}">${escapeHtml(c.ticker)}</a></td>
                <td>${escapeHtml(c.sector || "GPW")}</td>
                <td>${escapeHtml(c.index || "WIG")}</td>
              </tr>`
            )
            .join("\n")}
        </tbody>
      </table>
    `,
  })
);

// ── 1. Education home, categories, and 50 full articles ──────────────────────
const eduHomeHtml = renderBotHtml({
  title: "Edukacja inwestycyjna GPW — poradniki | WIGmarkets.pl",
  description:
    "Naucz się inwestować na Giełdzie Papierów Wartościowych. 50 poradników, 70 definicji giełdowych i praktyczne narzędzia dla inwestorów indywidualnych na GPW.",
  url: `${SITE_URL}/edukacja`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Edukacja inwestycyjna GPW — WIGmarkets.pl",
      url: `${SITE_URL}/edukacja`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: articlesMeta.map((a, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: a.title,
          url: `${SITE_URL}/edukacja/${a.slug}`,
        })),
      },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Edukacja inwestycyjna", item: `${SITE_URL}/edukacja` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Edukacja</p>
    <h1>Edukacja inwestycyjna GPW</h1>
    <p>Kompendium wiedzy o inwestowaniu na Giełdzie Papierów Wartościowych w Warszawie: ${articlesMeta.length} poradników oraz <a href="${SITE_URL}/edukacja/slowniczek">słowniczek ${glossary.length} pojęć giełdowych</a>.</p>
    <section>
      <h2>Kategorie poradników</h2>
      <ul>
        ${Object.entries(CATEGORY_INFO)
          .map(
            ([key, info]) =>
              `<li><a href="${SITE_URL}/edukacja/${key}">${escapeHtml(info.label)}</a> — ${escapeHtml(info.description)}</li>`
          )
          .join("\n")}
      </ul>
    </section>
    <section>
      <h2>Wszystkie artykuły edukacyjne (${articlesMeta.length})</h2>
      <ul>
        ${articlesMeta
          .map(
            (a) =>
              `<li><a href="${SITE_URL}/edukacja/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a> (${escapeHtml(CATEGORY_INFO[a.category]?.label || a.category)}, ${a.readingTime || 5} min) — ${escapeHtml(a.metaDescription)}</li>`
          )
          .join("\n")}
      </ul>
    </section>
  `,
});
writeOut("edukacja/index.html", eduHomeHtml);

for (const [catKey, info] of Object.entries(CATEGORY_INFO)) {
  const catArticles = articlesMeta.filter((a) => a.category === catKey);
  const catHtml = renderBotHtml({
    title: `${info.label} — Edukacja giełdowa | WIGmarkets.pl`,
    description: info.description,
    url: `${SITE_URL}/edukacja/${catKey}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${info.label} — Edukacja inwestycyjna GPW`,
        url: `${SITE_URL}/edukacja/${catKey}`,
        itemListElement: catArticles.map((a, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: a.title,
          url: `${SITE_URL}/edukacja/${a.slug}`,
        })),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Edukacja", item: `${SITE_URL}/edukacja` },
        { name: info.label, item: `${SITE_URL}/edukacja/${catKey}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/edukacja">Edukacja</a> &rsaquo; ${escapeHtml(info.label)}</p>
      <h1>${escapeHtml(info.label)} — Edukacja inwestycyjna GPW</h1>
      <p>${escapeHtml(info.description)}</p>
      <ul>
        ${catArticles
          .map(
            (a) =>
              `<li><a href="${SITE_URL}/edukacja/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.metaDescription)}</li>`
          )
          .join("\n")}
      </ul>
    `,
  });
  writeOut(`edukacja/${catKey}.html`, catHtml);
}

for (const meta of articlesMeta) {
  const article = readJson(`src/content/edukacja/${meta.slug}.json`);
  const rawTitle = article.metaTitle || article.title;
  const pageTitle = /WIGmarkets/i.test(rawTitle) ? rawTitle : `${rawTitle} | WIGmarkets.pl`;
  const pageUrl = `${SITE_URL}/edukacja/${article.slug}`;
  const catLabel = CATEGORY_INFO[article.category]?.label || article.category;
  const authorObj = getAuthorForCategory(article.category);
  const articleImg = getArticleOgImage(article);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.metaDescription,
      image: articleImg,
      url: pageUrl,
      inLanguage: "pl-PL",
      datePublished: article.publishDate,
      dateModified: article.updatedDate || article.publishDate,
      author: buildAuthorJsonLd(authorObj),
      publisher: publisherSchema(),
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Edukacja", item: `${SITE_URL}/edukacja` },
      { name: catLabel, item: `${SITE_URL}/edukacja/${article.category}` },
      { name: article.title, item: pageUrl },
    ]),
  ];

  if (Array.isArray(article.faq) && article.faq.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: article.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  const faqHtml =
    Array.isArray(article.faq) && article.faq.length > 0
      ? `<section><h2>Najczęściej zadawane pytania (FAQ)</h2><dl>${article.faq
          .map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`)
          .join("\n")}</dl></section>`
      : "";

  const related = (article.relatedSlugs || [])
    .map((s) => articleMetaBySlug[s])
    .filter(Boolean);
  const relatedHtml =
    related.length > 0
      ? `<section><h2>Powiązane poradniki</h2><ul>${related
          .map((r) => `<li><a href="${SITE_URL}/edukacja/${escapeHtml(r.slug)}">${escapeHtml(r.title)}</a></li>`)
          .join("")}</ul></section>`
      : "";

  const html = renderBotHtml({
    title: pageTitle,
    description: article.metaDescription,
    url: pageUrl,
    image: articleImg,
    type: "article",
    publishedTime: article.publishDate,
    modifiedTime: article.updatedDate || article.publishDate,
    jsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/edukacja">Edukacja</a> &rsaquo; <a href="${SITE_URL}/edukacja/${escapeHtml(article.category)}">${escapeHtml(catLabel)}</a> &rsaquo; ${escapeHtml(article.title)}</p>
      <article>
        <h1>${escapeHtml(article.title)}</h1>
        <p><strong>Opracowanie:</strong> <a href="${SITE_URL}/autor/${escapeHtml(authorObj.slug)}">${escapeHtml(authorObj.name)}</a> · <strong>Aktualizacja:</strong> ${escapeHtml(article.updatedDate || article.publishDate)} · <strong>Czas czytania:</strong> ${escapeHtml(article.readingTime || 5)} min</p>
        <p>${escapeHtml(article.metaDescription)}</p>
        ${renderArticleSections(article.sections)}
        ${faqHtml}
      </article>
      ${relatedHtml}
    `,
  });
  writeOut(`edukacja/${article.slug}.html`, html);
}

// ── 2. Glossary index & 70 full term definitions ────────────────────────────
const sortedGlossary = [...glossary].sort((a, b) => a.term.localeCompare(b.term, "pl"));
const glossaryListHtml = renderBotHtml({
  title: "Słowniczek giełdowy GPW (70 pojęć) | WIGmarkets.pl",
  description: `${glossary.length} najważniejszych pojęć giełdowych wyjaśnionych prostym językiem. Akcje, wskaźniki, analiza techniczna i fundamentalna — kompendium wiedzy o GPW.`,
  url: `${SITE_URL}/edukacja/slowniczek`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "DefinedTermSet",
      name: "Słowniczek giełdowy WIGmarkets.pl",
      url: `${SITE_URL}/edukacja/slowniczek`,
      hasDefinedTerm: sortedGlossary.map((g) => ({
        "@type": "DefinedTerm",
        name: g.term,
        description: g.shortDef,
        url: `${SITE_URL}/edukacja/slowniczek/${g.slug}`,
      })),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Edukacja", item: `${SITE_URL}/edukacja` },
      { name: "Słowniczek giełdowy", item: `${SITE_URL}/edukacja/slowniczek` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/edukacja">Edukacja</a> &rsaquo; Słowniczek giełdowy</p>
    <h1>Słowniczek giełdowy GPW (${glossary.length} pojęć)</h1>
    <p>Najważniejsze pojęcia giełdowe wyjaśnione prostym językiem — wskaźniki wyceny, analiza techniczna i fundamentalna GPW.</p>
    <ul>
      ${sortedGlossary
        .map(
          (g) =>
            `<li><a href="${SITE_URL}/edukacja/slowniczek/${escapeHtml(g.slug)}"><strong>${escapeHtml(g.term)}</strong></a> — ${escapeHtml(g.shortDef)}</li>`
        )
        .join("\n")}
    </ul>
  `,
});
writeOut("edukacja/slowniczek/index.html", glossaryListHtml);

for (const entry of glossary) {
  const pageUrl = `${SITE_URL}/edukacja/slowniczek/${entry.slug}`;
  const paragraphs = String(entry.fullDef || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
    .join("\n");

  const relatedTerms = (entry.related || []).map((s) => glossaryBySlug[s]).filter(Boolean);
  const relatedHtml =
    relatedTerms.length > 0
      ? `<section><h2>Powiązane pojęcia</h2><ul>${relatedTerms
          .map(
            (r) =>
              `<li><a href="${SITE_URL}/edukacja/slowniczek/${escapeHtml(r.slug)}">${escapeHtml(r.term)}</a> — ${escapeHtml(r.shortDef)}</li>`
          )
          .join("")}</ul></section>`
      : "";

  const html = renderBotHtml({
    title: `${entry.term} — definicja giełdowa | WIGmarkets.pl`,
    description: `${entry.shortDef} Definicja, wzór i przykład zastosowania na GPW.`,
    url: pageUrl,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "DefinedTerm",
        name: entry.term,
        description: entry.shortDef,
        url: pageUrl,
        inDefinedTermSet: {
          "@type": "DefinedTermSet",
          name: "Słowniczek giełdowy WIGmarkets.pl",
          url: `${SITE_URL}/edukacja/slowniczek`,
        },
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Edukacja", item: `${SITE_URL}/edukacja` },
        { name: "Słowniczek", item: `${SITE_URL}/edukacja/slowniczek` },
        { name: entry.term, item: pageUrl },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/edukacja">Edukacja</a> &rsaquo; <a href="${SITE_URL}/edukacja/slowniczek">Słowniczek</a> &rsaquo; ${escapeHtml(entry.term)}</p>
      <article>
        <h1>${escapeHtml(entry.term)} — definicja giełdowa</h1>
        <p><strong>Kategoria:</strong> ${escapeHtml(entry.category)}</p>
        <p><strong>W skrócie:</strong> ${escapeHtml(entry.shortDef)}</p>
        <section>
          <h2>Pełne wyjaśnienie</h2>
          ${paragraphs}
        </section>
        ${entry.example ? `<section><h2>Przykład praktyczny</h2><p>${escapeHtml(entry.example)}</p></section>` : ""}
        ${entry.didYouKnow ? `<aside><p><strong>Czy wiesz, że…</strong> ${escapeHtml(entry.didYouKnow)}</p></aside>` : ""}
      </article>
      ${relatedHtml}
    `,
  });
  writeOut(`edukacja/slowniczek/${entry.slug}.html`, html);
}

// ── 3. Fundamental analyses list & 10 full analysis pages ────────────────────
const analysisAuthor = getAuthorForAnalysis();
const analysesListHtml = renderBotHtml({
  title: "Analizy fundamentalne spółek GPW | WIGmarkets.pl",
  description:
    "Kompleksowe analizy fundamentalne największych spółek GPW: wyniki finansowe, wycena, dywidendy, czynniki ryzyka i kluczowe wskaźniki P/E, P/B, ROE.",
  url: `${SITE_URL}/analizy`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Analizy fundamentalne spółek GPW — WIGmarkets.pl",
      url: `${SITE_URL}/analizy`,
      itemListElement: ANALYSES.map((a, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: a.title,
        url: `${SITE_URL}/spolka/${a.ticker}/analiza`,
      })),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Analizy fundamentalne", item: `${SITE_URL}/analizy` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Analizy fundamentalne</p>
    <h1>Analizy fundamentalne spółek GPW</h1>
    <p>Szczegółowe analizy fundamentalne ${ANALYSES.length} największych spółek z Giełdy Papierów Wartościowych w Warszawie: profil biznesowy, wyniki finansowe, wycena, polityka dywidendowa oraz czynniki ryzyka.</p>
    <table>
      <thead>
        <tr>
          <th>Spółka</th><th>Ticker</th><th>Ocena</th><th>Wycena modelowa</th><th>P/E</th><th>P/B</th><th>ROE</th><th>Dywidenda</th><th>Aktualizacja</th>
        </tr>
      </thead>
      <tbody>
        ${ANALYSES.map(
          (a) => `<tr>
            <td><a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}/analiza">${escapeHtml(a.name)}</a></td>
            <td><a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}">${escapeHtml(a.ticker)}</a></td>
            <td>${escapeHtml(a.recommendation)}</td>
            <td>${a.targetPrice != null ? `${fmtNum(a.targetPrice, 0)} zł` : "b.d."}</td>
            <td>${a.currentMetrics?.pe != null ? `${fmtNum(a.currentMetrics.pe, 1)}x` : "b.d."}</td>
            <td>${a.currentMetrics?.pb != null ? `${fmtNum(a.currentMetrics.pb, 2)}x` : "b.d."}</td>
            <td>${a.currentMetrics?.roe != null ? `${fmtNum(a.currentMetrics.roe, 1)}%` : "b.d."}</td>
            <td>${a.currentMetrics?.divYield != null ? `${fmtNum(a.currentMetrics.divYield, 1)}%` : "b.d."}</td>
            <td>${escapeHtml(a.updatedAt || a.publishedAt)}</td>
          </tr>`
        ).join("\n")}
      </tbody>
    </table>
  `,
});
writeOut("analizy/index.html", analysesListHtml);

for (const a of ANALYSES) {
  const pageUrl = `${SITE_URL}/spolka/${a.ticker}/analiza`;
  const rawTitle = a.seo?.title || `${a.name} (${a.ticker}) — analiza fundamentalna | WIGmarkets.pl`;
  const pageTitle = /WIGmarkets/i.test(rawTitle) ? rawTitle : `${rawTitle} | WIGmarkets.pl`;
  const m = a.currentMetrics || {};

  const html = renderBotHtml({
    title: pageTitle,
    description: a.seo?.description || a.summary,
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${a.ticker}`,
    type: "article",
    publishedTime: a.publishedAt,
    modifiedTime: a.updatedAt || a.publishedAt,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: a.title,
        description: a.summary,
        image: `${SITE_URL}/api/og?type=stock&ticker=${a.ticker}`,
        url: pageUrl,
        inLanguage: "pl-PL",
        mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
        datePublished: a.publishedAt,
        dateModified: a.updatedAt || a.publishedAt,
        author: buildAuthorJsonLd(analysisAuthor),
        publisher: publisherSchema(),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Analizy", item: `${SITE_URL}/analizy` },
        { name: `${a.name} (${a.ticker})`, item: `${SITE_URL}/spolka/${a.ticker}` },
        { name: "Analiza fundamentalna", item: pageUrl },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/analizy">Analizy</a> &rsaquo; <a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}">${escapeHtml(a.name)} (${escapeHtml(a.ticker)})</a> &rsaquo; Analiza fundamentalna</p>
      <article>
        <h1>${escapeHtml(a.title)}</h1>
        <p><strong>Opracowanie:</strong> <a href="${SITE_URL}/autor/${escapeHtml(analysisAuthor.slug)}">${escapeHtml(analysisAuthor.name)}</a> · <strong>Opublikowano:</strong> ${escapeHtml(a.publishedAt)} · <strong>Aktualizacja:</strong> ${escapeHtml(a.updatedAt || a.publishedAt)}</p>
        <p>${escapeHtml(a.summary)}</p>
        <p><strong>Ocena modelowa:</strong> ${escapeHtml(a.recommendation)} · <strong>Wycena orientacyjna:</strong> ${a.targetPrice != null ? `${fmtNum(a.targetPrice, 0)} zł` : "b.d."} (charakter wyłącznie informacyjno-edukacyjny).</p>
        <table>
          <thead><tr><th>Wskaźnik</th><th>Wartość</th></tr></thead>
          <tbody>
            <tr><td>Kapitalizacja</td><td>${escapeHtml(m.marketCap || "b.d.")}</td></tr>
            <tr><td>P/E</td><td>${m.pe != null ? `${fmtNum(m.pe, 1)}x` : "b.d."}</td></tr>
            <tr><td>P/B</td><td>${m.pb != null ? `${fmtNum(m.pb, 2)}x` : "b.d."}</td></tr>
            <tr><td>EV/EBITDA</td><td>${m.evEbitda != null ? `${fmtNum(m.evEbitda, 1)}x` : "b.d."}</td></tr>
            <tr><td>ROE</td><td>${m.roe != null ? `${fmtNum(m.roe, 1)}%` : "b.d."}</td></tr>
            <tr><td>Stopa dywidendy</td><td>${m.divYield != null ? `${fmtNum(m.divYield, 1)}%` : "b.d."}</td></tr>
          </tbody>
        </table>
        ${a.sections
          .map(
            (sec) => `<section><h2>${escapeHtml(sec.title)}</h2>${markdownToHtml(sec.content)}</section>`
          )
          .join("\n")}
        <p><a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}">Zobacz aktualny kurs i wykres ${escapeHtml(a.name)} (${escapeHtml(a.ticker)})</a></p>
      </article>
    `,
  });
  writeOut(`spolka/${a.ticker}/analiza.html`, html);
}

// ── 4. Dividends page (/dywidendy) ───────────────────────────────────────────
const activeDividends = DIVIDENDS
  .filter((d) => d.exDate && d.divPerShare > 0)
  .sort((a, b) => b.exDate.localeCompare(a.exDate));

const dividendsHtml = renderBotHtml({
  title: "Dywidendy GPW — kalendarz i ranking | WIGmarkets.pl",
  description:
    "Kalendarz dywidend GPW, ranking spółek o najwyższej stopie dywidendy oraz kalkulator dochodu pasywnego z akcji polskich spółek.",
  url: `${SITE_URL}/dywidendy`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Kalendarz i ranking dywidend GPW",
      url: `${SITE_URL}/dywidendy`,
      itemListElement: activeDividends.map((d, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: `${d.name} (${d.ticker}) — dywidenda ${fmtNum(d.divPerShare, 2)} zł (${fmtNum(d.divYield, 1)}%)`,
        url: `${SITE_URL}/spolka/${d.ticker}/dywidenda`,
      })),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Dywidendy GPW", item: `${SITE_URL}/dywidendy` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Dywidendy GPW</p>
    <h1>Dywidendy GPW — kalendarz wypłat i ranking spółek</h1>
    <p>Zestawienie ${activeDividends.length} wypłat dywidend spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie (kwota na akcję, stopa dywidendy, dzień dywidendy i dzień wypłaty). Przeglądaj według lat: <a href="${SITE_URL}/dywidendy/2025">dywidendy 2025</a> · <a href="${SITE_URL}/dywidendy/2026">dywidendy 2026</a> · <a href="${SITE_URL}/dywidendy/2027">dywidendy 2027</a>.</p>
    <table>
      <thead>
        <tr>
          <th>Spółka</th><th>Sektor</th><th>Dywidenda / akcję</th><th>Stopa</th><th>Dzień dywidendy</th><th>Dzień wypłaty</th><th>Seria</th><th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${activeDividends
          .map(
            (d) => `<tr>
              <td><a href="${SITE_URL}/spolka/${escapeHtml(d.ticker)}/dywidenda">${escapeHtml(d.name)} (${escapeHtml(d.ticker)})</a></td>
              <td>${escapeHtml(d.sector)}</td>
              <td>${fmtNum(d.divPerShare, 2)} zł</td>
              <td>${fmtNum(d.divYield, 1)}%</td>
              <td>${escapeHtml(d.exDate)}</td>
              <td>${escapeHtml(d.payDate || "b.d.")}</td>
              <td>${d.streak || 0}</td>
              <td>${escapeHtml(d.status || "")}</td>
            </tr>`
          )
          .join("\n")}
      </tbody>
    </table>
  `,
});
writeOut("dywidendy/index.html", dividendsHtml);

// ── 5. Portfolio page (/portfolio) ───────────────────────────────────────────
const portfolioHtml = renderBotHtml({
  title: "Portfel akcji GPW — śledzenie zysków | WIGmarkets.pl",
  description:
    "Darmowy tracker portfela akcji GPW, surowców i walut w czasie rzeczywistym bez zakładania konta. Monitoruj wycenę pozycji, zysk i zwrot procentowy.",
  url: `${SITE_URL}/portfolio`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Portfel inwestycyjny GPW — WIGmarkets.pl",
      url: `${SITE_URL}/portfolio`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Portfel inwestycyjny GPW", item: `${SITE_URL}/portfolio` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Portfel inwestycyjny GPW</p>
    <h1>Portfel inwestycyjny GPW — śledzenie zysków na żywo</h1>
    <p>Darmowe narzędzie do monitorowania własnego portfela akcji GPW (${GPW_COMPANIES.length} spółek), surowców i par walutowych bez rejestracji i podawania danych osobowych.</p>
    <section>
      <h2>Możliwości trackera portfela WIGmarkets.pl</h2>
      <ul>
        <li>Automatyczne pobieranie bieżących kursów akcji GPW (WIG20, mWIG40, sWIG80, WIG) oraz przeliczanie wartości rynkowej pozycji.</li>
        <li>Obliczanie kosztu zakupu, zysku lub straty kwotowej w PLN oraz stopy zwrotu w procentach dla każdej spółki i całego portfela.</li>
        <li>Pełna prywatność — wszystkie pozycje zapisywane są wyłącznie lokalnie w pamięci przeglądarki (<code>localStorage</code>) na Twoim urządzeniu.</li>
      </ul>
    </section>
    <section>
      <h2>Powiązane narzędzia inwestora GPW</h2>
      <ul>
        <li><a href="${SITE_URL}/spolki">Katalog wszystkich ${GPW_COMPANIES.length} spółek GPW A–Z</a></li>
        <li><a href="${SITE_URL}/kalkulator-ike-ikze-oki">Kalkulator IKE, IKZE i OKI 2027</a></li>
        <li><a href="${SITE_URL}/kalkulatory/podatek-belki-pit-38">Kalkulator podatku Belki (PIT-38)</a></li>
        <li><a href="${SITE_URL}/dywidendy">Kalendarz dywidend GPW</a></li>
        <li><a href="${SITE_URL}/rankingi">Rankingi spółek GPW</a></li>
      </ul>
    </section>
  `,
});
writeOut("portfolio/index.html", portfolioHtml);

// ── 5b. Tax calculator page (/kalkulator-ike-ikze-oki) ──────────────────────
const simPit12 = calculateTaxComparison({ ...DEFAULT_CALCULATOR_INPUTS, pitRateId: "pit12" });
const simPit32 = calculateTaxComparison({ ...DEFAULT_CALCULATOR_INPUTS, pitRateId: "pit32" });
const lim2026 = TAX_CONFIG.limits[2026];
const lim2027 = TAX_CONFIG.limits[2027];
const taxCalcUrl = `${SITE_URL}${TAX_CALC_SEO.path}`;

const taxCalcHtml = renderBotHtml({
  title: TAX_CALC_SEO.title,
  description: TAX_CALC_SEO.description,
  url: taxCalcUrl,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: TAX_CALC_SEO.h1,
      description: TAX_CALC_SEO.description,
      url: taxCalcUrl,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
      publisher: publisherSchema(),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: TAX_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Kalkulatory", item: `${SITE_URL}/kalkulatory` },
      { name: TAX_CALC_SEO.h1, item: taxCalcUrl },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/kalkulatory">Kalkulatory</a> &rsaquo; ${escapeHtml(TAX_CALC_SEO.h1)}</p>
    <article>
      <h1>${escapeHtml(TAX_CALC_SEO.h1)}</h1>
      <p>${escapeHtml(TAX_CALC_SEO.description)} Aktualizacja parametrów podatkowych: ${escapeHtml(TAX_CONFIG.lastUpdated)}.</p>
      <section>
        <h2>Oficjalne limity IKE, IKZE i OKI (2026 i 2027)</h2>
        <table>
          <thead><tr><th>Konto / Parametr</th><th>2026</th><th>2027</th></tr></thead>
          <tbody>
            <tr><td>IKE — roczny limit wpłat</td><td>${fmtNum(lim2026.ike, 0)} zł</td><td>${fmtNum(lim2027.ike, 0)} zł</td></tr>
            <tr><td>IKZE — limit podstawowy (etat)</td><td>${fmtNum(lim2026.ikzeStandard, 0)} zł</td><td>${fmtNum(lim2027.ikzeStandard, 2)} zł</td></tr>
            <tr><td>IKZE — limit JDG</td><td>${fmtNum(lim2026.ikzeJdg, 0)} zł</td><td>${fmtNum(lim2027.ikzeJdg, 2)} zł</td></tr>
            <tr><td>OKI — kwota wolna od podatku</td><td>Brak (start 01.01.2027)</td><td>${fmtNum(lim2027.okiTaxFree, 0)} zł (część bezpieczna ${fmtNum(lim2027.okiSavingsSubLimit, 0)} zł)</td></tr>
            <tr><td>OKI — stawka od nadwyżki</td><td>—</td><td>0,85% rocznie (w 2027 r.)</td></tr>
          </tbody>
        </table>
      </section>
      <section>
        <h2>Przykładowa symulacja podatkowa (${fmtNum(DEFAULT_CALCULATOR_INPUTS.initialCapital, 0)} zł start, ${fmtNum(DEFAULT_CALCULATOR_INPUTS.monthlyContribution, 0)} zł/mies., ${DEFAULT_CALCULATOR_INPUTS.years} lat, ${DEFAULT_CALCULATOR_INPUTS.annualReturnPct}%/rok)</h2>
        <p>Łącznie wpłacony kapitał własny: <strong>${fmtNum(simPit12.totalContributed, 0)} zł</strong>.</p>
        <table>
          <thead><tr><th>Konto</th><th>Netto (PIT 12%)</th><th>Różnica vs zwykłe (12%)</th><th>Netto (PIT 32%)</th><th>Różnica vs zwykłe (32%)</th></tr></thead>
          <tbody>
            <tr><td>Zwykłe konto (19% Belki)</td><td>${fmtNum(simPit12.accounts.standard.netFinal, 0)} zł</td><td>0 zł</td><td>${fmtNum(simPit32.accounts.standard.netFinal, 0)} zł</td><td>0 zł</td></tr>
            <tr><td>IKE</td><td>${fmtNum(simPit12.accounts.ike.netFinal, 0)} zł</td><td>+${fmtNum(simPit12.accounts.ike.taxSavedVsStandard, 0)} zł</td><td>${fmtNum(simPit32.accounts.ike.netFinal, 0)} zł</td><td>+${fmtNum(simPit32.accounts.ike.taxSavedVsStandard, 0)} zł</td></tr>
            <tr><td>IKZE</td><td>${fmtNum(simPit12.accounts.ikze.netFinal, 0)} zł</td><td>${simPit12.accounts.ikze.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit12.accounts.ikze.taxSavedVsStandard, 0)} zł</td><td>${fmtNum(simPit32.accounts.ikze.netFinal, 0)} zł</td><td>${simPit32.accounts.ikze.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit32.accounts.ikze.taxSavedVsStandard, 0)} zł</td></tr>
            <tr><td>OKI 2027</td><td>${fmtNum(simPit12.accounts.oki.netFinal, 0)} zł</td><td>${simPit12.accounts.oki.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit12.accounts.oki.taxSavedVsStandard, 0)} zł</td><td>${fmtNum(simPit32.accounts.oki.netFinal, 0)} zł</td><td>${simPit32.accounts.oki.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit32.accounts.oki.taxSavedVsStandard, 0)} zł</td></tr>
          </tbody>
        </table>
      </section>
      <section>
        <h2>Porównanie 4 kont: Zwykłe konto vs IKE vs IKZE vs OKI 2027</h2>
        <table>
          <thead><tr><th>Parametr</th><th>Zwykłe konto</th><th>IKE</th><th>IKZE</th><th>OKI 2027</th></tr></thead>
          <tbody>
            ${COMPARISON_ROWS.map(
              (r) => `<tr><td><strong>${escapeHtml(r.feature)}</strong></td><td>${escapeHtml(r.standard)}</td><td>${escapeHtml(r.ike)}</td><td>${escapeHtml(r.ikze)}</td><td>${escapeHtml(r.oki)}</td></tr>`
            ).join("\n")}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Najczęściej zadawane pytania (FAQ)</h2>
        <dl>${TAX_FAQ_ITEMS.map((item) => `<dt>${escapeHtml(item.question)}</dt><dd>${escapeHtml(item.answer)}</dd>`).join("\n")}</dl>
      </section>
      <section>
        <h2>Powiązane poradniki i narzędzia GPW</h2>
        <ul>
          <li><a href="${SITE_URL}/edukacja/ike-vs-ikze">IKE vs IKZE — co wybrać na GPW?</a></li>
          <li><a href="${SITE_URL}/edukacja/podatek-belki-pit-38">Podatek Belki i rozliczenie PIT-38</a></li>
          <li><a href="${SITE_URL}/dywidendy">Kalendarz i kalkulator dywidend GPW</a></li>
          <li><a href="${SITE_URL}/rankingi/najwyzsze-dywidendy">Ranking spółek o najwyższej stopie dywidendy na GPW</a></li>
        </ul>
      </section>
    </article>
  `,
});
writeOut("kalkulator-ike-ikze-oki/index.html", taxCalcHtml);

// ── 5c. Daily GPW session recaps (/podsumowanie-sesji & /:date) ──────────────
const sessionsIndexPath = path.join(ROOT, "src", "content", "sesje", "index.json");
const sessionsIndex = fs.existsSync(sessionsIndexPath)
  ? JSON.parse(fs.readFileSync(sessionsIndexPath, "utf8"))
  : [];
const sortedSessions = [...(Array.isArray(sessionsIndex) ? sessionsIndex : [])].sort((a, b) =>
  String(b.date || "").localeCompare(String(a.date || ""))
);

function fmtBotTurnover(pln) {
  if (pln == null || Number.isNaN(Number(pln)) || Number(pln) <= 0) return "b.d.";
  const n = Number(pln);
  if (n >= 1e9) return `${fmtNum(n / 1e9, 2)} mld zł`;
  if (n >= 1e6) return `${fmtNum(n / 1e6, 1)} mln zł`;
  if (n >= 1e3) return `${fmtNum(n / 1e3, 0)} tys. zł`;
  return `${fmtNum(n, 0)} zł`;
}

const sessionsArchiveHtml = renderBotHtml({
  title: "Podsumowanie sesji GPW — archiwum raportów | WIGmarkets.pl",
  description:
    "Codzienne podsumowania sesji Giełdy Papierów Wartościowych w Warszawie: zmiany WIG20, WIG, mWIG40, sWIG80, szerokość rynku, top 5 wzrostów, spadków i liderzy obrotów.",
  url: `${SITE_URL}/podsumowanie-sesji`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Podsumowanie sesji GPW — archiwum sesji",
      url: `${SITE_URL}/podsumowanie-sesji`,
      inLanguage: "pl-PL",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: sortedSessions.map((s, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: s.title,
          url: `${SITE_URL}/podsumowanie-sesji/${s.date}`,
        })),
      },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Podsumowanie sesji GPW", item: `${SITE_URL}/podsumowanie-sesji` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Podsumowanie sesji GPW</p>
    <h1>Podsumowanie sesji GPW — archiwum raportów dziennych</h1>
    <p>Codzienne raporty z zamknięcia Giełdy Papierów Wartościowych w Warszawie: zmiany głównych indeksów (WIG20, WIG, mWIG40, sWIG80), szerokość rynku, najsilniejsze i najsłabsze spółki oraz liderzy obrotów.</p>
    ${
      sortedSessions.length > 0
        ? `<table>
            <thead><tr><th>Data</th><th>Raport</th><th>WIG20</th><th>WIG</th><th>mWIG40</th><th>sWIG80</th></tr></thead>
            <tbody>
              ${sortedSessions
                .map(
                  (s) => `<tr>
                    <td>${escapeHtml(s.date)}</td>
                    <td><a href="${SITE_URL}/podsumowanie-sesji/${escapeHtml(s.date)}">${escapeHtml(s.title)}</a></td>
                    <td>${fmtPct(s.wig20?.changePct)}</td>
                    <td>${fmtPct(s.wig?.changePct)}</td>
                    <td>${fmtPct(s.mwig40?.changePct)}</td>
                    <td>${fmtPct(s.swig80?.changePct)}</td>
                  </tr>`
                )
                .join("\n")}
            </tbody>
          </table>`
        : `<p>Pierwszy raport pojawi się automatycznie po najbliższym zamknięciu sesji GPW.</p>`
    }
  `,
});
writeOut("podsumowanie-sesji/index.html", sessionsArchiveHtml);

let sessionCount = 0;
const gpwDesk = getAuthorBySlug("redakcja-gpw");
for (const entry of sortedSessions) {
  const sessionFilePath = path.join(ROOT, "src", "content", "sesje", `${entry.date}.json`);
  if (!fs.existsSync(sessionFilePath)) continue;
  const session = JSON.parse(fs.readFileSync(sessionFilePath, "utf8"));
  const pageUrl = `${SITE_URL}/podsumowanie-sesji/${session.date}`;
  const pubTime = session.generatedAt || `${session.date}T17:20:00+01:00`;
  const sessionOgImg = getPageOgImage(session.title, "Podsumowanie sesji GPW");

  const sessionJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: session.title,
      description: session.metaDescription,
      url: pageUrl,
      image: sessionOgImg,
      datePublished: pubTime,
      dateModified: pubTime,
      inLanguage: "pl-PL",
      author: buildAuthorJsonLd(gpwDesk),
      publisher: publisherSchema(),
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Podsumowanie sesji", item: `${SITE_URL}/podsumowanie-sesji` },
      { name: session.title, item: pageUrl },
    ]),
  ];

  if (Array.isArray(session.faq) && session.faq.length > 0) {
    sessionJsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: session.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  const renderMoversSection = (heading, rows, includeTurnover = false) => {
    if (!Array.isArray(rows) || rows.length === 0) return "";
    return `
      <section>
        <h2>${escapeHtml(heading)}</h2>
        <table>
          <thead><tr><th>#</th><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana</th>${includeTurnover ? "<th>Obrót</th><th>Wolumen</th>" : ""}</tr></thead>
          <tbody>
            ${rows
              .map(
                (r, idx) => `<tr>
                  <td>${idx + 1}</td>
                  <td><a href="${SITE_URL}/spolka/${escapeHtml(r.ticker)}">${escapeHtml(r.name)} (${escapeHtml(r.ticker)})</a></td>
                  <td>${escapeHtml(r.sector || "GPW")}</td>
                  <td>${fmtPrice(r.close)}</td>
                  <td>${fmtPct(r.changePct)}</td>
                  ${includeTurnover ? `<td>${fmtBotTurnover(r.turnoverPln)}</td><td>${fmtVol(r.volume)}</td>` : ""}
                </tr>`
              )
              .join("\n")}
          </tbody>
        </table>
      </section>`;
  };

  const idxRows = ["WIG20", "WIG", "mWIG40", "sWIG80"]
    .map((name) => {
      const idx = session.indices?.[name];
      if (!idx) return "";
      const slug = name.toLowerCase();
      return `<tr>
        <td><a href="${SITE_URL}/indeksy/${slug}">${name}</a></td>
        <td>${idx.value != null ? fmtNum(idx.value, 2) : "b.d."}</td>
        <td>${fmtPct(idx.changePct)}</td>
        <td>${idx.changePts != null ? `${idx.changePts > 0 ? "+" : ""}${fmtNum(idx.changePts, 2)} pkt` : "b.d."}</td>
      </tr>`;
    })
    .filter(Boolean)
    .join("\n");

  const wig20Row = Array.isArray(session.indices)
    ? session.indices.find((i) => i.code === "WIG20")
    : null;
  const datePl = session.date.split("-").reverse().join(".");
  const compactSessionTitle = wig20Row?.changePct != null
    ? `Sesja GPW ${datePl}: WIG20 ${fmtPct(wig20Row.changePct)} | WIGmarkets.pl`
    : `Podsumowanie sesji GPW ${datePl} | WIGmarkets.pl`;
  const sessionPageTitle =
    session.metaTitle && session.metaTitle.length <= 65 ? session.metaTitle : compactSessionTitle;

  const sessionHtml = renderBotHtml({
    title: sessionPageTitle,
    description: session.metaDescription,
    url: pageUrl,
    image: sessionOgImg,
    type: "article",
    publishedTime: pubTime,
    modifiedTime: pubTime,
    jsonLd: sessionJsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/podsumowanie-sesji">Podsumowanie sesji</a> &rsaquo; ${escapeHtml(session.date)}</p>
      <article>
        <h1>${escapeHtml(session.title)}</h1>
        <p>${escapeHtml(session.metaDescription)}</p>
        <section>
          <h2>Główne indeksy GPW</h2>
          <table><thead><tr><th>Indeks</th><th>Zamknięcie</th><th>Zmiana %</th><th>Zmiana pkt</th></tr></thead><tbody>${idxRows}</tbody></table>
        </section>
        <section>
          <h2>Szerokość rynku i sektory</h2>
          <p>Spośród ${session.breadth?.total ?? 0} monitorowanych spółek GPW wzrosło <strong>${session.breadth?.advancing ?? 0}</strong> (${fmtNum(session.breadth?.advancingPct, 1)}%), spadło <strong>${session.breadth?.declining ?? 0}</strong> (${fmtNum(session.breadth?.decliningPct, 1)}%), a bez zmian zakończyło <strong>${session.breadth?.unchanged ?? 0}</strong>.</p>
          ${
            session.sectors?.strongest || session.sectors?.weakest
              ? `<p>${session.sectors?.strongest ? `<strong>Najsilniejszy sektor:</strong> ${escapeHtml(session.sectors.strongest.name)} (${fmtPct(session.sectors.strongest.avgChangePct)}). ` : ""}${session.sectors?.weakest ? `<strong>Najsłabszy sektor:</strong> ${escapeHtml(session.sectors.weakest.name)} (${fmtPct(session.sectors.weakest.avgChangePct)}).` : ""}</p>`
              : ""
          }
          ${session.totalTurnoverPln > 0 ? `<p><strong>Łączny obrót monitorowanych spółek:</strong> ${fmtBotTurnover(session.totalTurnoverPln)}.</p>` : ""}
        </section>
        ${
          Array.isArray(session.commentary) && session.commentary.length > 0
            ? `<section><h2>Komentarz dnia</h2>${session.commentary.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}</section>`
            : ""
        }
        ${renderMoversSection("Top 5 wzrostów", session.topGainers, false)}
        ${renderMoversSection("Top 5 spadków", session.topLosers, false)}
        ${renderMoversSection("Liderzy obrotów", session.topTurnover, true)}
        ${
          Array.isArray(session.faq) && session.faq.length > 0
            ? `<section><h2>Najczęściej zadawane pytania (FAQ)</h2><dl>${session.faq.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join("\n")}</dl></section>`
            : ""
        }
        <p><a href="${SITE_URL}/podsumowanie-sesji">Zobacz wszystkie podsumowania sesji GPW</a></p>
      </article>
    `,
  });

  writeOut(`podsumowanie-sesji/${session.date}.html`, sessionHtml);
  sessionCount++;
}

// ── 6. Lightweight JSON metadata for dynamic middleware routes ───────────────
writeOut(
  "data/companies.json",
  JSON.stringify(
    GPW_COMPANIES.map((c) => ({
      ticker: c.ticker,
      stooq: c.stooq,
      name: c.name,
      sector: c.sector,
      index: c.index,
    }))
  )
);

writeOut("data/indices.json", JSON.stringify(INDICES_META));

writeOut(
  "data/rankings.json",
  JSON.stringify(
    RANKINGS.map((r) => ({
      slug: r.slug,
      title: r.title,
      description: r.description,
      sortBy: r.sortBy,
      sortOrder: r.sortOrder,
      valueKey: r.valueKey,
      valueFormat: r.valueFormat,
      valueLabel: r.valueLabel,
      seoTitle: r.seoTitle,
      seoDescription: r.seoDescription,
      related: r.related,
    }))
  )
);

writeOut(
  "data/editorial-news.json",
  JSON.stringify(
    EDITORIAL_NEWS.map((e) => ({
      slug: e.slug,
      title: e.title,
      summary: e.summary,
      category: e.category,
      publishedAt: e.publishedAt,
      authorSlug: e.authorSlug,
    }))
  )
);

writeOut("data/espi.json", JSON.stringify(ESPI_SEED));

const analysisTickers = new Set(ANALYSES.map((a) => a.ticker));
const latestDividendByTicker = new Map();
const dividendHistoryByTicker = new Map();
for (const d of activeDividends) {
  if (!latestDividendByTicker.has(d.ticker)) {
    latestDividendByTicker.set(d.ticker, {
      divPerShare: d.divPerShare,
      divYield: d.divYield,
      exDate: d.exDate,
      payDate: d.payDate,
      status: d.status,
      streak: d.streak,
    });
    if (Array.isArray(d.history) && d.history.length > 0) {
      dividendHistoryByTicker.set(d.ticker, d.history);
    }
  }
}

const bySector = new Map();
for (const c of GPW_COMPANIES) {
  if (!bySector.has(c.sector)) bySector.set(c.sector, []);
  bySector.get(c.sector).push({ ticker: c.ticker, name: c.name });
}

let stockJsonCount = 0;
for (const c of GPW_COMPANIES) {
  const desc = companyDescriptions[c.ticker] || {};
  const peers = (bySector.get(c.sector) || [])
    .filter((p) => p.ticker !== c.ticker)
    .slice(0, 6);
  writeOut(
    `data/stocks/${c.ticker}.json`,
    JSON.stringify({
      ticker: c.ticker,
      stooq: c.stooq,
      name: c.name,
      sector: desc.sector || c.sector,
      index: c.index,
      kind: "stock",
      description:
        desc.description ||
        `Kurs, analiza techniczna i fundamentalna spółki ${c.name} (${c.ticker}) na Giełdzie Papierów Wartościowych w Warszawie.`,
      founded: desc.founded || null,
      headquarters: desc.headquarters || null,
      indices: desc.indices || [c.index],
      hasAnalysis: analysisTickers.has(c.ticker),
      dividend: latestDividendByTicker.get(c.ticker) || null,
      dividendHistory: dividendHistoryByTicker.get(c.ticker) || [],
      peers,
    })
  );
  stockJsonCount++;
}

// Keep ONLY secondary Forex pairs that do NOT have dedicated /waluty/:slug pages (avoiding cannibalization)
const canonicalCurrencyTickers = new Set(CURRENCY_PAGES.map((c) => c.ticker));
for (const f of FOREX) {
  if (canonicalCurrencyTickers.has(f.ticker)) continue;
  writeOut(
    `data/stocks/${f.ticker}.json`,
    JSON.stringify({
      ticker: f.ticker,
      stooq: f.stooq,
      name: f.name,
      sector: f.sector || "Waluty",
      index: null,
      kind: "forex",
      description: `Aktualny kurs walutowy ${f.name} (${f.ticker}), wykres i analiza zmian na rynku Forex.`,
      founded: null,
      headquarters: null,
      indices: [],
      hasAnalysis: false,
      dividend: null,
      dividendHistory: [],
      peers: [],
    })
  );
  stockJsonCount++;
}

// ── 7. Rich static SEO pages (zero thin stubs!) ──────────────────────────────
let extraPagesCount = 0;
function writeSeoPage(relPath, opts) {
  writeOut(relPath, renderBotHtml(opts));
  extraPagesCount++;
}

// E-E-A-T
writeSeoPage("o-nas/index.html", {
  title: "O WIGmarkets.pl — misja i źródła danych | WIGmarkets.pl",
  description: PUBLISHER.mission,
  url: `${SITE_URL}/o-nas`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "O WIGmarkets.pl",
      url: `${SITE_URL}/o-nas`,
      mainEntity: {
        ...publisherSchema(),
        email: PUBLISHER.email,
        foundingDate: String(PUBLISHER.foundedYear),
        description: PUBLISHER.mission,
        address: { "@type": "PostalAddress", addressLocality: PUBLISHER.city, addressCountry: "PL" },
      },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "O nas", item: `${SITE_URL}/o-nas` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; O nas</p>
    <h1>O portalu WIGmarkets.pl</h1>
    <p>${escapeHtml(PUBLISHER.mission)}</p>
    <section>
      <h2>Zakres danych w serwisie</h2>
      <ul>
        <li>Notowania ${GPW_COMPANIES.length} spółek z głównego rynku GPW w Warszawie (WIG20, mWIG40, sWIG80, WIG).</li>
        <li>Oficjalne kursy walut NBP (Tabela A i C), 10 surowców, ${ETFS.length} funduszy ETF, ${US_STOCKS.length} akcji USA i ${TREASURY_BONDS.length} serii obligacji skarbowych.</li>
        <li>${CALCULATORS_CATALOG.length} kalkulatorów finansowych, ${articlesMeta.length} poradników edukacyjnych oraz słowniczek ${glossary.length} pojęć.</li>
      </ul>
    </section>
    <section>
      <h2>Standardy redakcyjne i źródła pierwotne</h2>
      <p>${escapeHtml(PUBLISHER.editorialPolicy)}</p>
      <ul>${PUBLISHER.dataSources.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      <p>${escapeHtml(PUBLISHER.correctionPolicy)}</p>
    </section>
    <section>
      <h2>Zespoły merytoryczne</h2>
      <ul>${AUTHORS.map((a) => `<li><a href="${SITE_URL}/autor/${a.slug}"><strong>${escapeHtml(a.name)}</strong></a> — ${escapeHtml(a.role)}</li>`).join("")}</ul>
      <p><a href="${SITE_URL}/redakcja">Redakcja</a> · <a href="${SITE_URL}/metodologia">Metodologia wyliczeń</a> · <a href="${SITE_URL}/kontakt">Kontakt</a></p>
    </section>
  `,
});

writeSeoPage("redakcja/index.html", {
  title: "Redakcja i zespoły analityczne | WIGmarkets.pl",
  description: "Poznaj zespoły redakcyjne WIGmarkets.pl, standardy weryfikacji źródeł pierwotnych (GPW, ESPI, NBP, GUS) i politykę korekt.",
  url: `${SITE_URL}/redakcja`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Redakcja", item: `${SITE_URL}/redakcja` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Redakcja</p>
    <h1>Redakcja i zespoły merytoryczne WIGmarkets.pl</h1>
    <p>${escapeHtml(PUBLISHER.editorialPolicy)}</p>
    <section>
      <h2>Działy redakcyjne</h2>
      <ul>${AUTHORS.map((a) => `<li><a href="${SITE_URL}/autor/${a.slug}"><strong>${escapeHtml(a.name)}</strong></a> (${escapeHtml(a.role)}) — ${escapeHtml(a.bio)}</li>`).join("")}</ul>
    </section>
    <section>
      <h2>Źródła danych i polityka korekt</h2>
      <p>${escapeHtml(PUBLISHER.correctionPolicy)}</p>
      <ul>${PUBLISHER.dataSources.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </section>
  `,
});

for (const a of AUTHORS) {
  const deskArticles = articlesMeta.filter((art) => getAuthorForCategory(art.category).slug === a.slug);
  const deskAnalyses = a.slug === AUTHORS[1].slug ? ANALYSES : [];
  writeSeoPage(`autor/${a.slug}.html`, {
    title: `${a.name} | Redakcja WIGmarkets.pl`,
    description: a.bio,
    url: `${SITE_URL}/autor/${a.slug}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url: `${SITE_URL}/autor/${a.slug}`,
        mainEntity: {
          "@type": "Organization",
          name: `${a.name} — WIGmarkets.pl`,
          description: a.bio,
          url: `${SITE_URL}/autor/${a.slug}`,
          parentOrganization: publisherSchema(),
        },
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Redakcja", item: `${SITE_URL}/redakcja` },
        { name: a.name, item: `${SITE_URL}/autor/${a.slug}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/redakcja">Redakcja</a> &rsaquo; ${escapeHtml(a.name)}</p>
      <h1>${escapeHtml(a.name)}</h1>
      <p><strong>${escapeHtml(a.role)}</strong></p>
      <p>${escapeHtml(a.bio)}</p>
      <p><strong>Zakres merytoryczny:</strong> ${escapeHtml(a.credentials)}</p>
      <p><strong>Specjalizacje:</strong> ${a.specialties.map(escapeHtml).join(", ")}.</p>
      ${
        deskAnalyses.length > 0
          ? `<section><h2>Opracowania fundamentalne (${deskAnalyses.length})</h2><ul>${deskAnalyses
              .map((an) => `<li><a href="${SITE_URL}/spolka/${an.ticker}/analiza">${escapeHtml(an.name)} (${an.ticker}) — analiza fundamentalna</a></li>`)
              .join("")}</ul></section>`
          : ""
      }
      <section>
        <h2>Publikacje i poradniki (${deskArticles.length})</h2>
        <ul>${deskArticles.map((art) => `<li><a href="${SITE_URL}/edukacja/${art.slug}">${escapeHtml(art.title)}</a></li>`).join("")}</ul>
      </section>
    `,
  });
}

writeSeoPage("metodologia/index.html", {
  title: "Metodologia danych i wskaźników | WIGmarkets.pl",
  description: "Źródła danych GPW, NBP, GUS oraz wzory wskaźników P/E, P/B, ROE, RSI(14), SMA50/200, MACD i GPW Fear & Greed Index.",
  url: `${SITE_URL}/metodologia`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Metodologia", item: `${SITE_URL}/metodologia` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Metodologia</p>
    <h1>Metodologia danych i wskaźników WIGmarkets.pl</h1>
    <p>Przejrzyste zestawienie źródeł danych rynkowych oraz wzorów matematycznych wykorzystywanych w screenerze, analizie technicznej, kalkulatorach i indeksie GPW Fear &amp; Greed.</p>
    <section>
      <h2>Źródła danych rynkowych</h2>
      <ul>${PUBLISHER.dataSources.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </section>
    <section>
      <h2>Wzory kluczowych wskaźników</h2>
      <table>
        <thead><tr><th>Wskaźnik</th><th>Wzór / definicja</th></tr></thead>
        <tbody>
          <tr><td>P/E (C/Z)</td><td>Kurs akcji / Zysk netto na akcję (EPS za ostatnie 12 miesięcy — TTM)</td></tr>
          <tr><td>P/B (C/WK)</td><td>Kurs akcji / Wartość księgowa na akcję (BVPS)</td></tr>
          <tr><td>Stopa dywidendy</td><td>(Dywidenda brutto na akcję / Bieżący kurs akcji) × 100%</td></tr>
          <tr><td>RSI (14)</td><td>Oscylator siły względnej wyliczany metodą Wildera z 14 ostatnich sesji zamknięcia (skala 0–100)</td></tr>
          <tr><td>SMA 50 / SMA 200</td><td>Prosta średnia arytmetyczna cen zamknięcia z odpowiednio 50 oraz 200 ostatnich sesji</td></tr>
          <tr><td>MACD (12, 26, 9)</td><td>Różnica wykładniczych średnich EMA(12) i EMA(26) wraz z 9-okresową linią sygnału</td></tr>
          <tr><td>GPW Fear &amp; Greed Index</td><td>Ważona agregacja 7 składowych rynku GPW w skali 0–100 (momentum WIG20, szerokość rynku, zmienność, nowe szczyty/dołki 52W, wolumen, sWIG80 vs WIG20, bezpieczne aktywa)</td></tr>
        </tbody>
      </table>
    </section>
    <p>Zastrzeżenie: prezentowane dane i wyliczenia mają charakter wyłącznie informacyjno-edukacyjny i nie stanowią rekomendacji inwestycyjnej w rozumieniu rozporządzenia MAR.</p>
  `,
});

for (const [slug, title, paragraphs] of [
  [
    "kontakt",
    "Kontakt z redakcją | WIGmarkets.pl",
    [
      `W sprawach redakcyjnych, zgłoszeń korekt danych rynkowych, propozycji współpracy medialnej lub integracji widgetów skontaktuj się pod adresem: ${PUBLISHER.email}.`,
      "Zgłoszenia dotyczące błędów w notowaniach, dywidendach lub parametrach kalkulatorów podatkowych weryfikujemy priorytetowo — w wiadomości podaj ticker spółki lub dokładny adres URL podstrony.",
      PUBLISHER.correctionPolicy,
    ],
  ],
  [
    "polityka-prywatnosci",
    "Polityka prywatności | WIGmarkets.pl",
    [
      "WIGmarkets.pl nie wymaga zakładania konta ani podawania danych osobowych do korzystania z notowań GPW, kalkulatorów, portfela i list obserwowanych.",
      "Listy obserwowanych spółek, pozycje portfela, alerty cenowe oraz preferencja motywu (jasny/ciemny) zapisywane są wyłącznie lokalnie w pamięci przeglądarki użytkownika (localStorage).",
      "Serwis korzysta z anonimowej analityki ruchu (Vercel Analytics) w celu poprawy wydajności oraz jakości publikowanych narzędzi.",
    ],
  ],
  [
    "regulamin",
    "Regulamin i zastrzeżenia prawne | WIGmarkets.pl",
    [
      "Serwis WIGmarkets.pl udostępnia notowania giełdowe, wskaźniki finansowe, kalkulatory oraz materiały edukacyjne wyłącznie w celach informacyjnych i edukacyjnych.",
      "Żadna treść publikowana w serwisie — w tym oceny modelowe, wskaźniki analizy technicznej czy kalkulatory podatkowe — nie stanowi rekomendacji inwestycyjnej ani porady prawnej lub podatkowej w rozumieniu przepisów prawa (rozporządzenie MAR / KNF).",
      "Mimo dokładania należytej staranności w weryfikacji danych ze źródeł publicznych, serwis nie ponosi odpowiedzialności za decyzje inwestycyjne podjęte na podstawie udostępnianych informacji.",
    ],
  ],
]) {
  writeSeoPage(`${slug}/index.html`, {
    title,
    description: paragraphs[0],
    url: `${SITE_URL}/${slug}`,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: title.split(" | ")[0], item: `${SITE_URL}/${slug}` },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; ${escapeHtml(title.split(" | ")[0])}</p>
      <h1>${escapeHtml(title.split(" | ")[0])}</h1>
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
      <p><a href="${SITE_URL}/o-nas">O WIGmarkets.pl</a> · <a href="${SITE_URL}/redakcja">Redakcja</a> · <a href="${SITE_URL}/metodologia">Metodologia</a></p>
    `,
  });
}

// Sectors & Compare
const allSectors = getAllSectors();
writeSeoPage("sektory/index.html", {
  title: "Sektory GPW — przegląd branż i spółek | WIGmarkets.pl",
  description: `Przegląd ${allSectors.length} sektorów Giełdy Papierów Wartościowych w Warszawie wraz z liczbą notowanych spółek i charakterystyką branż.`,
  url: `${SITE_URL}/sektory`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Sektory GPW",
      url: `${SITE_URL}/sektory`,
      itemListElement: allSectors.filter(isIndexableSector).map((s, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: s.name,
        url: `${SITE_URL}/sektory/${s.slug}`,
      })),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Sektory GPW", item: `${SITE_URL}/sektory` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Sektory GPW</p>
    <h1>Sektory Giełdy Papierów Wartościowych (GPW)</h1>
    <p>Zestawienie branż obecnych na głównym rynku GPW w Warszawie (${GPW_COMPANIES.length} spółek pogrupowanych sektorowo).</p>
    <table>
      <thead><tr><th>Sektor</th><th>Liczba spółek</th><th>Charakterystyka</th></tr></thead>
      <tbody>
        ${allSectors
          .map(
            (s) => `<tr>
              <td><a href="${SITE_URL}/sektory/${s.slug}">${escapeHtml(s.name)}</a></td>
              <td>${s.companies.length}</td>
              <td>${escapeHtml(truncateDesc(s.description, 140))}</td>
            </tr>`
          )
          .join("\n")}
      </tbody>
    </table>
  `,
});

for (const s of allSectors) {
  const indexable = isIndexableSector(s);
  writeSeoPage(`sektory/${s.slug}.html`, {
    title: `Sektor ${s.name} GPW — lista spółek | WIGmarkets.pl`,
    description: `Wszystkie spółki z sektora ${s.name} na GPW (${s.companies.length} firm): aktualne kursy, kapitalizacja, P/E oraz dywidendy.`,
    url: `${SITE_URL}/sektory/${s.slug}`,
    robots: indexable ? undefined : "noindex, follow",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `Spółki GPW z sektora ${s.name}`,
        url: `${SITE_URL}/sektory/${s.slug}`,
        itemListElement: s.companies.slice(0, 30).map((c, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${c.name} (${c.ticker})`,
          url: `${SITE_URL}/spolka/${c.ticker}`,
        })),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Sektory GPW", item: `${SITE_URL}/sektory` },
        { name: s.name, item: `${SITE_URL}/sektory/${s.slug}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/sektory">Sektory GPW</a> &rsaquo; ${escapeHtml(s.name)}</p>
      <h1>Sektor ${escapeHtml(s.name)} — spółki GPW (${s.companies.length})</h1>
      <p>${escapeHtml(s.description)}</p>
      <table>
        <thead><tr><th>Spółka</th><th>Ticker</th><th>Indeks GPW</th></tr></thead>
        <tbody>
          ${s.companies
            .map((c) => `<tr><td><a href="${SITE_URL}/spolka/${c.ticker}">${escapeHtml(c.name)}</a></td><td>${c.ticker}</td><td>${escapeHtml(c.index || "WIG")}</td></tr>`)
            .join("\n")}
        </tbody>
      </table>
      <section>
        <h2>Analiza sektora ${escapeHtml(s.name)} na GPW</h2>
        <p>Na Giełdzie Papierów Wartościowych w Warszawie w sektorze <strong>${escapeHtml(s.name)}</strong> klasyfikujemy obecnie ${s.companies.length} ${s.companies.length === 1 ? "spółkę" : s.companies.length < 5 ? "spółki" : "spółek"}. Porównując emitentów z tej samej branży warto zestawić wskaźniki wyceny (<a href="${SITE_URL}/edukacja/wskaznik-pe">P/E</a>, <a href="${SITE_URL}/edukacja/wskaznik-pb">P/B</a>, <a href="${SITE_URL}/edukacja/wskaznik-roe">ROE</a>), kapitalizację rynkową, płynność obrotu oraz politykę dywidendową.</p>
        <p><a href="${SITE_URL}/sektory">Zobacz wszystkie sektory GPW</a> · <a href="${SITE_URL}/screener">Filtruj spółki w screenerze GPW</a> · <a href="${SITE_URL}/spolki">Pełna lista spółek GPW A–Z</a> · <a href="${SITE_URL}/dywidendy">Kalendarz dywidend</a></p>
      </section>
    `,
  });
}

const COMPARE_PAIRS = [
  "pko-vs-peo", "pkn-vs-kgh", "cdr-vs-11b", "dnp-vs-zab",
  "lpp-vs-mdv", "ebp-vs-ing", "xtp-vs-gpw", "alr-vs-mbk",
  "pge-vs-tpe", "ale-vs-pzu", "acp-vs-cdr", "bdx-vs-dom",
];
const companyByTicker = new Map(GPW_COMPANIES.map((c) => [c.ticker, c]));

writeSeoPage("porownaj/index.html", {
  title: "Porównywarka spółek GPW — zestawienie 1 na 1 | WIGmarkets.pl",
  description: "Porównaj dwie dowolne spółki z GPW w Warszawie obok siebie: kursy, zmiany 24h i 7d, kapitalizacja, wskaźnik P/E oraz stopa dywidendy.",
  url: `${SITE_URL}/porownaj`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Porównywarka spółek GPW", item: `${SITE_URL}/porownaj` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Porównywarka spółek</p>
    <h1>Porównywarka spółek GPW — zestawienie 1 na 1</h1>
    <p>Zestaw obok siebie dowolne dwie spółki notowane na Giełdzie Papierów Wartościowych w Warszawie, aby porównać ich kursy, kapitalizację, wycenę P/E, stopy dywidend oraz przynależność indeksową.</p>
    <section>
      <h2>Najpopularniejsze porównania spółek GPW</h2>
      <ul>
        ${COMPARE_PAIRS.map((p) => {
          const [tA, tB] = p.toUpperCase().split("-VS-");
          const cA = companyByTicker.get(tA);
          const cB = companyByTicker.get(tB);
          return `<li><a href="${SITE_URL}/porownaj/${p}">${escapeHtml(cA?.name || tA)} (${tA}) vs ${escapeHtml(cB?.name || tB)} (${tB})</a></li>`;
        }).join("\n")}
      </ul>
    </section>
  `,
});

for (const pair of COMPARE_PAIRS) {
  const [tA, tB] = pair.toUpperCase().split("-VS-");
  const cA = companyByTicker.get(tA);
  const cB = companyByTicker.get(tB);
  if (cA && cB) {
    const descA = companyDescriptions[cA.ticker]?.description || "";
    const descB = companyDescriptions[cB.ticker]?.description || "";
    const divA = latestDividendByTicker.get(cA.ticker);
    const divB = latestDividendByTicker.get(cB.ticker);
    const fullPairTitle = `${cA.name} (${cA.ticker}) vs ${cB.name} (${cB.ticker}) | WIGmarkets.pl`;
    const pairTitle = fullPairTitle.length <= 65
      ? fullPairTitle
      : `${cA.ticker} vs ${cB.ticker} — porównanie spółek GPW | WIGmarkets.pl`;
    writeSeoPage(`porownaj/${pair}.html`, {
      title: pairTitle,
      description: `Bezpośrednie porównanie akcji ${cA.name} (${cA.ticker}) i ${cB.name} (${cB.ticker}) na GPW: sektor, indeks, dywidendy i wycena.`,
      url: `${SITE_URL}/porownaj/${pair}`,
      jsonLd: breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Porównywarka", item: `${SITE_URL}/porownaj` },
        { name: `${cA.ticker} vs ${cB.ticker}`, item: `${SITE_URL}/porownaj/${pair}` },
      ]),
      bodyHtml: `
        <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/porownaj">Porównywarka spółek</a> &rsaquo; ${cA.ticker} vs ${cB.ticker}</p>
        <h1>${escapeHtml(cA.name)} (${cA.ticker}) vs ${escapeHtml(cB.name)} (${cB.ticker}) — porównanie GPW</h1>
        <p>Bezpośrednie zestawienie dwóch spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie. Pełne bieżące notowania, wskaźniki P/E i stopy zwrotu 24h/7d ładowane są na żywo w interaktywnej porównywarce.</p>
        <table>
          <thead><tr><th>Parametr</th><th><a href="${SITE_URL}/spolka/${cA.ticker}">${escapeHtml(cA.name)} (${cA.ticker})</a></th><th><a href="${SITE_URL}/spolka/${cB.ticker}">${escapeHtml(cB.name)} (${cB.ticker})</a></th></tr></thead>
          <tbody>
            <tr><td>Sektor GPW</td><td>${escapeHtml(cA.sector)}</td><td>${escapeHtml(cB.sector)}</td></tr>
            <tr><td>Indeks</td><td>${escapeHtml(cA.index)}</td><td>${escapeHtml(cB.index)}</td></tr>
            <tr><td>Ostatnia dywidenda</td><td>${divA ? `${fmtNum(divA.divPerShare, 2)} zł (${fmtNum(divA.divYield, 1)}%)` : "b.d."}</td><td>${divB ? `${fmtNum(divB.divPerShare, 2)} zł (${fmtNum(divB.divYield, 1)}%)` : "b.d."}</td></tr>
            <tr><td>Profil spółki</td><td><a href="${SITE_URL}/spolka/${cA.ticker}">Notowania ${cA.ticker}</a></td><td><a href="${SITE_URL}/spolka/${cB.ticker}">Notowania ${cB.ticker}</a></td></tr>
          </tbody>
        </table>
        <section><h2>O spółce ${escapeHtml(cA.name)} (${cA.ticker})</h2><p>${escapeHtml(descA)}</p></section>
        <section><h2>O spółce ${escapeHtml(cB.name)} (${cB.ticker})</h2><p>${escapeHtml(descB)}</p></section>
      `,
    });
  }
}

// Currencies, Commodities, Screener
writeSeoPage("waluty/index.html", {
  title: "Kursy walut NBP i Forex — EUR, USD, CHF, GBP | WIGmarkets.pl",
  description: "Aktualne kursy walut w Polsce: oficjalna tabela A i C NBP, notowania Forex na żywo oraz kalkulator walutowy PLN.",
  url: `${SITE_URL}/waluty`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Waluty i kursy NBP", item: `${SITE_URL}/waluty` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Waluty i kursy NBP</p>
    <h1>Kursy walut NBP i rynek Forex</h1>
    <p>Bieżące notowania głównych par walutowych względem polskiego złotego (EUR/PLN, USD/PLN, CHF/PLN, GBP/PLN) oraz oficjalne <a href="${SITE_URL}/waluty/kursy-nbp">kursy średnie NBP (Tabela A i C)</a> i <a href="${SITE_URL}/waluty/kalkulator-walutowy">kalkulator walutowy</a>.</p>
    <table>
      <thead><tr><th>Para</th><th>Waluta</th><th>Opis</th></tr></thead>
      <tbody>
        ${CURRENCY_PAGES.map((c) => `<tr><td><a href="${SITE_URL}/waluty/${c.slug}">${escapeHtml(c.pairName)}</a></td><td>${escapeHtml(c.name)}</td><td>${escapeHtml(truncateDesc(c.description, 120))}</td></tr>`).join("\n")}
      </tbody>
    </table>
    <section>
      <h2>Popularne przeliczniki walut na PLN</h2>
      <ul>${CURRENCY_CONVERSIONS.map((cv) => `<li><a href="${SITE_URL}/waluty/przelicznik/${cv.slug}">${cv.amount} ${cv.code} na PLN</a></li>`).join("")}</ul>
    </section>
  `,
});

writeSeoPage("waluty/kursy-nbp.html", {
  title: "Kursy średnie NBP dzisiaj — Tabela A i C | WIGmarkets.pl",
  description: "Dzisiejsze oficjalne kursy średnie walut Narodowego Banku Polskiego (Tabela A) oraz kursy kupna i sprzedaży (Tabela C).",
  url: `${SITE_URL}/waluty/kursy-nbp`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Waluty", item: `${SITE_URL}/waluty` },
    { name: "Kursy średnie NBP", item: `${SITE_URL}/waluty/kursy-nbp` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/waluty">Waluty</a> &rsaquo; Kursy NBP</p>
    <h1>Oficjalne kursy walut NBP (Tabela A i Tabela C)</h1>
    <p>Narodowy Bank Polski publikuje oficjalną Tabelę A kursów średnich walut obcych w dni robocze pomiędzy godziną 11:45 a 12:15, a Tabelę C kursów kupna i sprzedaży między 7:45 a 8:15. Kursy średnie NBP służą m.in. do rozliczeń podatkowych (PIT-38 dla dywidend i akcji zagranicznych z dnia roboczego poprzedzającego uzyskanie przychodu) oraz księgowości.</p>
    <section>
      <h2>Główne waluty w tabeli NBP</h2>
      <ul>${CURRENCY_PAGES.filter((c) => c.pairName.endsWith("/PLN")).map((c) => `<li><a href="${SITE_URL}/waluty/${c.slug}">${escapeHtml(c.name)} (${escapeHtml(c.pairName)})</a> — ${escapeHtml(truncateDesc(c.description, 130))}</li>`).join("")}</ul>
    </section>
    <p><a href="${SITE_URL}/waluty/kalkulator-walutowy">Przelicz waluty w kalkulatorze NBP</a> · <a href="${SITE_URL}/kalkulatory/podatek-belki-pit-38">Kalkulator podatku Belki i PIT-38</a></p>
  `,
});

writeSeoPage("waluty/kalkulator-walutowy.html", {
  title: "Kalkulator walutowy — przelicznik NBP | WIGmarkets.pl",
  description: "Przelicz EUR, USD, CHF, GBP, CZK, NOK, SEK i JPY na PLN według aktualnego kursu średniego NBP i rynku Forex.",
  url: `${SITE_URL}/waluty/kalkulator-walutowy`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Kalkulator walutowy NBP — WIGmarkets.pl",
      url: `${SITE_URL}/waluty/kalkulator-walutowy`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Waluty", item: `${SITE_URL}/waluty` },
      { name: "Kalkulator walutowy", item: `${SITE_URL}/waluty/kalkulator-walutowy` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/waluty">Waluty</a> &rsaquo; Kalkulator walutowy</p>
    <h1>Kalkulator walutowy — przelicznik walut NBP i Forex</h1>
    <p>Interaktywny przelicznik walut obcych na polskie złote (PLN) wykorzystujący aktualne kursy średnie z oficjalnej Tabeli A Narodowego Banku Polskiego oraz notowania międzybankowe Forex.</p>
    <section>
      <h2>Najczęściej sprawdzane kwoty</h2>
      <ul>${CURRENCY_CONVERSIONS.map((cv) => `<li><a href="${SITE_URL}/waluty/przelicznik/${cv.slug}">Ile to ${cv.amount} ${cv.code} na PLN?</a></li>`).join("")}</ul>
    </section>
    <section>
      <h2>Wszystkie pary walutowe</h2>
      <ul>${CURRENCY_PAGES.map((c) => `<li><a href="${SITE_URL}/waluty/${c.slug}">${escapeHtml(c.pairName)} — ${escapeHtml(c.name)}</a></li>`).join("")}</ul>
    </section>
  `,
});

for (const c of CURRENCY_PAGES) {
  const relatedConvs = CURRENCY_CONVERSIONS.filter((cv) => cv.parentSlug === c.slug);
  writeSeoPage(`waluty/${c.slug}.html`, {
    title: c.seoTitle.length > 62 ? `${c.pairName} — kurs ${c.name.toLowerCase()} i NBP | WIGmarkets.pl` : c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}/waluty/${c.slug}`,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Waluty", item: `${SITE_URL}/waluty` },
      { name: c.pairName, item: `${SITE_URL}/waluty/${c.slug}` },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/waluty">Waluty</a> &rsaquo; ${escapeHtml(c.pairName)}</p>
      <h1>${escapeHtml(c.name)} (${escapeHtml(c.pairName)}) — kurs na żywo i NBP</h1>
      <p>${escapeHtml(c.description)}</p>
      <section>
        <h2>Jak śledzić kurs ${escapeHtml(c.pairName)}?</h2>
        <p>Na karcie pary walutowej ${escapeHtml(c.pairName)} porównasz bieżący kurs międzybankowy Forex (zmiana 24h, interaktywny wykres 1M/3M/1R/5R) z oficjalnym kursem średnim Narodowego Banku Polskiego z Tabeli A oraz przeliczysz dowolną kwotę w kalkulatorze walutowym.</p>
      </section>
      ${relatedConvs.length ? `<section><h2>Popularne przeliczenia ${escapeHtml(c.code)} na PLN</h2><ul>${relatedConvs.map((cv) => `<li><a href="${SITE_URL}/waluty/przelicznik/${cv.slug}">${cv.amount} ${cv.code} na PLN</a></li>`).join("")}</ul></section>` : ""}
      <p><a href="${SITE_URL}/waluty/kursy-nbp">Tabela kursów średnich NBP</a> · <a href="${SITE_URL}/waluty/kalkulator-walutowy">Kalkulator walutowy</a></p>
    `,
  });
}

for (const cv of CURRENCY_CONVERSIONS) {
  const parent = CURRENCY_PAGES.find((c) => c.slug === cv.parentSlug);
  writeSeoPage(`waluty/przelicznik/${cv.slug}.html`, {
    title: `${cv.amount} ${cv.code} na PLN — przelicznik NBP | WIGmarkets.pl`,
    description: `Sprawdź ile złotych kosztuje ${cv.amount} ${cv.code} według aktualnego kursu średniego NBP (Tabela A) oraz rynku Forex.`,
    url: `${SITE_URL}/waluty/przelicznik/${cv.slug}`,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Waluty", item: `${SITE_URL}/waluty` },
      { name: `${cv.amount} ${cv.code} na PLN`, item: `${SITE_URL}/waluty/przelicznik/${cv.slug}` },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/waluty">Waluty</a> &rsaquo; ${cv.amount} ${cv.code} na PLN</p>
      <h1>${cv.amount} ${cv.code} na PLN — przelicznik i kurs ${escapeHtml(parent?.pairName || `${cv.code}/PLN`)}</h1>
      <p>Sprawdź aktualną wartość <strong>${cv.amount} ${cv.code}</strong> w polskich złotych (PLN) na podstawie bieżącego kursu międzybankowego Forex oraz oficjalnej Tabeli A Narodowego Banku Polskiego.</p>
      ${parent ? `<p>${escapeHtml(parent.description)}</p>` : ""}
      <section>
        <h2>Zasady przeliczania ${cv.code} na złote</h2>
        <p>Kurs rynkowy Forex zmienia się w trybie ciągłym 24 godziny na dobę od poniedziałku do piątku, natomiast kurs średni NBP publikowany jest raz dziennie w dni robocze ok. godziny 12:00 i stanowi oficjalny przelicznik w rozliczeniach księgowych oraz podatkowych (m.in. PIT-38).</p>
        <p>Zobacz także: <a href="${SITE_URL}/waluty/${escapeHtml(cv.parentSlug)}">Pełny wykres i analiza ${escapeHtml(parent?.pairName || cv.code)}</a> · <a href="${SITE_URL}/waluty/kursy-nbp">Tabela kursów NBP</a> · <a href="${SITE_URL}/waluty/kalkulator-walutowy">Kalkulator walutowy</a>.</p>
      </section>
    `,
  });
}

writeSeoPage("surowce/index.html", {
  title: "Surowce — ceny złota, srebra, ropy i miedzi | WIGmarkets.pl",
  description: "Aktualne notowania 10 kluczowych surowców na rynkach światowych: złoto, srebro, ropa WTI, gaz ziemny, miedź, platyna, pallad i zboża.",
  url: `${SITE_URL}/surowce`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Surowce", item: `${SITE_URL}/surowce` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Surowce</p>
    <h1>Notowania surowców na żywo</h1>
    <p>Ceny metali szlachetnych, surowców energetycznych, miedzi oraz surowców rolnych w USD i orientacyjnym przeliczeniu na PLN.</p>
    <table>
      <thead><tr><th>Surowiec</th><th>Symbol</th><th>Kategoria</th><th>Jednostka</th></tr></thead>
      <tbody>
        ${COMMODITY_PAGES.map((c) => `<tr><td><a href="${SITE_URL}/surowce/${c.slug}">${escapeHtml(c.name)}</a></td><td>${c.ticker}</td><td>${escapeHtml(c.sector)}</td><td>${escapeHtml(c.unit)}</td></tr>`).join("\n")}
      </tbody>
    </table>
  `,
});

for (const c of COMMODITY_PAGES) {
  writeSeoPage(`surowce/${c.slug}.html`, {
    title: c.seoTitle.length > 62 ? `Cena ${c.name.toLowerCase()} (${c.ticker}) — wykres | WIGmarkets.pl` : c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}/surowce/${c.slug}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FinancialProduct",
        name: `${c.name} (${c.ticker})`,
        description: c.description,
        category: c.sector,
        url: `${SITE_URL}/surowce/${c.slug}`,
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Surowce", item: `${SITE_URL}/surowce` },
        { name: c.name, item: `${SITE_URL}/surowce/${c.slug}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/surowce">Surowce</a> &rsaquo; ${escapeHtml(c.name)}</p>
      <h1>${escapeHtml(c.name)} (${c.ticker}) — cena i wykres na żywo</h1>
      <p>${escapeHtml(c.description)}</p>
      <table>
        <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Nazwa surowca</td><td>${escapeHtml(c.name)}</td></tr>
          <tr><td>Symbol rynkowy</td><td>${c.ticker}</td></tr>
          <tr><td>Kategoria</td><td>${escapeHtml(c.sector)}</td></tr>
          <tr><td>Jednostka kwotowania</td><td>${escapeHtml(c.unit)} (oraz przeliczenie na PLN przez kurs USD/PLN)</td></tr>
        </tbody>
      </table>
      <p>Zobacz powiązane surowce: ${COMMODITY_PAGES.filter((x) => x.slug !== c.slug).slice(0, 6).map((x) => `<a href="${SITE_URL}/surowce/${x.slug}">${escapeHtml(x.name)}</a>`).join(" · ")}.</p>
      <p><a href="${SITE_URL}/edukacja/inwestowanie-zloto-surowce">Poradnik: jak inwestować w złoto i surowce</a> · <a href="${SITE_URL}/waluty/kurs-dolara-usd-pln">Aktualny kurs dolara USD/PLN</a></p>
    `,
  });
}

writeSeoPage("screener/index.html", {
  title: "Screener akcji GPW — P/E, dywidendy, RSI | WIGmarkets.pl",
  description: `Zaawansowany skaner ${GPW_COMPANIES.length} spółek GPW: filtruj akcje po wskaźniku P/E, stopie dywidendy, kapitalizacji, sektorze i oscylatorze RSI(14).`,
  url: `${SITE_URL}/screener`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Screener spółek GPW — WIGmarkets.pl",
      url: `${SITE_URL}/screener`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Screener GPW", item: `${SITE_URL}/screener` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Screener GPW</p>
    <h1>Screener spółek GPW (${GPW_COMPANIES.length} spółek)</h1>
    <p>Interaktywny skaner akcji Giełdy Papierów Wartościowych w Warszawie umożliwiający wielokryterialne filtrowanie emitentów z WIG20, mWIG40, sWIG80 oraz szerokiego indeksu WIG.</p>
    <section>
      <h2>Dostępne kryteria filtrowania</h2>
      <ul>
        <li><strong>Wyszukiwanie po nazwie, tickerze i sektorze</strong> (obsługa parametru <code>?q=</code>).</li>
        <li><strong>Wskaźnik C/Z (P/E):</strong> zakres minimalny i maksymalny dla wyszukiwania spółek value.</li>
        <li><strong>Minimalna stopa dywidendy (%):</strong> szybkie wyłanianie spółek dywidendowych.</li>
        <li><strong>Kapitalizacja rynkowa:</strong> Small cap (&lt;1 mld zł), Mid cap (1–5 mld zł), Large cap (&gt;5 mld zł).</li>
        <li><strong>Oscylator RSI (14):</strong> strefa wyprzedania (&lt;30), neutralna (30–70) oraz wykupienia (&gt;70).</li>
        <li><strong>Kierunek zmiany 24h i sektor GPW:</strong> selekcja liderów sesji w wybranych branżach.</li>
      </ul>
    </section>
    <section>
      <h2>Gotowe zestawienia i rankingi</h2>
      <ul>
        <li><a href="${SITE_URL}/rankingi/najtansze-spolki-pe">Najtańsze spółki GPW według P/E</a></li>
        <li><a href="${SITE_URL}/rankingi/najwyzsze-dywidendy">Spółki o najwyższej stopie dywidendy</a></li>
        <li><a href="${SITE_URL}/rankingi/spolki-wig20">Wszystkie spółki z indeksu WIG20</a></li>
        <li><a href="${SITE_URL}/spolki">Pełny katalog spółek GPW A–Z</a></li>
      </ul>
    </section>
  `,
});

// ESPI & Editorial News
writeSeoPage("espi/index.html", {
  title: "Komunikaty ESPI i EBI GPW — raporty bieżące | WIGmarkets.pl",
  description: "Oficjalne komunikaty ESPI i EBI spółek notowanych na GPW w Warszawie: szacunki wyników, rekomendacje dywidendowe, zmiany akcjonariatu i raporty bieżące.",
  url: `${SITE_URL}/espi`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Komunikaty ESPI i EBI GPW",
      url: `${SITE_URL}/espi`,
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Komunikaty ESPI / EBI", item: `${SITE_URL}/espi` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Komunikaty ESPI / EBI</p>
    <h1>Komunikaty ESPI / EBI — raporty bieżące GPW</h1>
    <p>Bieżący strumień raportów spółek notowanych na GPW w Warszawie z kategoryzacją na wyniki finansowe, dywidendy, akcjonariat oraz raporty bieżące.</p>
    <section>
      <h2>Wybrane komunikaty ESPI</h2>
      <ul>
        ${ESPI_SEED.map(
          (item) => `<li><a href="${SITE_URL}/espi/${escapeHtml(item.slug)}"><strong>${escapeHtml(item.title)}</strong></a> (${escapeHtml(item.category)} · ${escapeHtml(item.dateFormatted)}) — ${escapeHtml(item.description)} [<a href="${SITE_URL}/spolka/${escapeHtml(item.ticker)}">${escapeHtml(item.ticker)}</a>]</li>`
        ).join("\n")}
      </ul>
    </section>
    <p><a href="${SITE_URL}/wiadomosci/jak-czytac-komunikaty-espi-i-ebi-przewodnik-inwestora">Poradnik: jak czytać komunikaty ESPI i EBI na GPW</a></p>
  `,
});

for (const item of ESPI_SEED) {
  const comp = companyByTicker.get(item.ticker);
  const compDesc = companyDescriptions[item.ticker]?.description || "";
  writeSeoPage(`espi/${item.slug}.html`, {
    title: `${truncateDesc(item.title, 46)} | WIGmarkets.pl`,
    description: item.description,
    url: `${SITE_URL}/espi/${item.slug}`,
    type: "article",
    publishedTime: item.dateISO,
    modifiedTime: item.dateISO,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "ESPI / EBI", item: `${SITE_URL}/espi` },
      { name: item.title, item: `${SITE_URL}/espi/${item.slug}` },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/espi">Komunikaty ESPI/EBI</a> &rsaquo; Raport</p>
      <article>
        <h1>${escapeHtml(item.title)}</h1>
        <p><strong>Kategoria:</strong> ${escapeHtml(item.category)} · <strong>Data publikacji:</strong> ${escapeHtml(item.dateFormatted)} · <strong>Emitent:</strong> <a href="${SITE_URL}/spolka/${escapeHtml(item.ticker)}">${escapeHtml(comp?.name || item.ticker)} (${escapeHtml(item.ticker)})</a>${comp?.sector ? ` · <strong>Sektor:</strong> ${escapeHtml(comp.sector)}` : ""}</p>
        <p>${escapeHtml(item.description)}</p>
        ${compDesc ? `<section><h2>Profil emitenta — ${escapeHtml(comp?.name || item.ticker)}</h2><p>${escapeHtml(compDesc)}</p></section>` : ""}
        <section>
          <h2>Znaczenie komunikatów ESPI i EBI na GPW</h2>
          <p>System ESPI (Elektroniczny System Przekazywania Informacji) służy emitentom z GPW w Warszawie do publikacji raportów bieżących, informacji poufnych (MAR) oraz raportów okresowych. Raporty mają charakter wyłącznie informacyjny i nie stanowią rekomendacji inwestycyjnej.</p>
          <p><a href="${SITE_URL}/spolka/${escapeHtml(item.ticker)}">Notowania i wykres ${escapeHtml(item.ticker)}</a> · <a href="${SITE_URL}/spolka/${escapeHtml(item.ticker)}/wyniki-finansowe">Wyniki finansowe ${escapeHtml(item.ticker)}</a> · <a href="${SITE_URL}/spolka/${escapeHtml(item.ticker)}/wiadomosci">Wiadomości ${escapeHtml(item.ticker)}</a> · <a href="${SITE_URL}/espi">Wszystkie komunikaty ESPI/EBI</a> · <a href="${SITE_URL}/wiadomosci/jak-czytac-komunikaty-espi-i-ebi-przewodnik-inwestora">Jak czytać raporty ESPI?</a></p>
        </section>
      </article>
    `,
  });
}

for (const art of EDITORIAL_NEWS) {
  const author = getAuthorBySlug(art.authorSlug);
  const img = `${SITE_URL}/api/og?type=article&title=${encodeURIComponent(art.title)}&category=${encodeURIComponent(art.category)}`;
  writeSeoPage(`wiadomosci/${art.slug}.html`, {
    title: `${truncateDesc(art.title, 48)} | WIGmarkets.pl`,
    description: art.summary,
    url: `${SITE_URL}/wiadomosci/${art.slug}`,
    image: img,
    type: "article",
    publishedTime: art.publishedAt,
    modifiedTime: art.publishedAt,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: art.title,
        description: art.summary,
        image: img,
        inLanguage: "pl-PL",
        datePublished: art.publishedAt,
        dateModified: art.publishedAt,
        author: buildAuthorJsonLd(author),
        publisher: publisherSchema(),
        mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/wiadomosci/${art.slug}` },
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Wiadomości", item: `${SITE_URL}/wiadomosci` },
        { name: art.title, item: `${SITE_URL}/wiadomosci/${art.slug}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/wiadomosci">Wiadomości</a> &rsaquo; ${escapeHtml(art.category)}</p>
      <article>
        <h1>${escapeHtml(art.title)}</h1>
        <p><strong>Opracowanie:</strong> <a href="${SITE_URL}/autor/${author.slug}">${escapeHtml(author.name)}</a> · <strong>Data:</strong> ${escapeHtml(art.publishedAt.slice(0, 10))}</p>
        <p><strong>${escapeHtml(art.summary)}</strong></p>
        ${art.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n")}
        ${
          art.tickers?.length
            ? `<p><strong>Powiązane instrumenty:</strong> ${art.tickers
                .map((t) => `<a href="${SITE_URL}${t.startsWith("ETFB") ? `/etf/${t.toLowerCase()}` : `/spolka/${t}`}">${t}</a>`)
                .join(" · ")}</p>`
            : ""
        }
      </article>
      <p><a href="${SITE_URL}/wiadomosci">Wszystkie wiadomości giełdowe GPW</a></p>
    `,
  });
}

// ETF, US Stocks, Bonds, Personal Finance
writeSeoPage("etf/index.html", {
  title: "Fundusze ETF dla Polaków — VWCE, CSPX, Beta ETF | WIGmarkets.pl",
  description: `Baza ${ETFS.length} najpopularniejszych funduszy ETF UCITS oraz Beta ETF notowanych na GPW: opłaty TER, kody ISIN, akumulacja dywidend i brokerzy w Polsce.`,
  url: `${SITE_URL}/etf`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Fundusze ETF", item: `${SITE_URL}/etf` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Fundusze ETF</p>
    <h1>Fundusze ETF — UCITS i GPW Beta ETF (${ETFS.length})</h1>
    <p>Zestawienie najważniejszych funduszy indeksowych ETF dostępnych dla polskich inwestorów (w tym na rachunkach IKE i IKZE): światowe akcje, S&amp;P 500, Nasdaq-100, GPW WIG20/mWIG40/sWIG80 oraz obligacje.</p>
    <table>
      <thead><tr><th>Ticker</th><th>Nazwa funduszu</th><th>Indeks</th><th>TER</th><th>Typ</th><th>ISIN</th></tr></thead>
      <tbody>
        ${ETFS.map((e) => `<tr><td><a href="${SITE_URL}/etf/${e.slug}">${e.ticker}</a></td><td><a href="${SITE_URL}/etf/${e.slug}">${escapeHtml(e.name)}</a></td><td>${escapeHtml(e.indexTracked)}</td><td>${fmtNum(e.ter, 2)}%</td><td>${escapeHtml(e.distribution)}</td><td>${e.isin}</td></tr>`).join("\n")}
      </tbody>
    </table>
  `,
});

for (const e of ETFS) {
  writeSeoPage(`etf/${e.slug}.html`, {
    title: `${e.ticker} — kurs, TER ${fmtNum(e.ter, 2)}%, ISIN | WIGmarkets.pl`,
    description: `${e.name} (${e.ticker}, ISIN ${e.isin}): opłata roczna TER ${e.ter}%, indeks ${e.indexTracked}, dystrybucja ${e.distribution} i dostępność w Polsce.`,
    url: `${SITE_URL}/etf/${e.slug}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FinancialProduct",
        name: e.name,
        description: e.description,
        url: `${SITE_URL}/etf/${e.slug}`,
        category: e.category,
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Fundusze ETF", item: `${SITE_URL}/etf` },
        { name: e.ticker, item: `${SITE_URL}/etf/${e.slug}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/etf">Fundusze ETF</a> &rsaquo; ${e.ticker}</p>
      <h1>${escapeHtml(e.name)} (${e.ticker})</h1>
      <p>${escapeHtml(e.description)}</p>
      <table>
        <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Ticker</td><td>${e.ticker}</td></tr>
          <tr><td>Kod ISIN</td><td>${e.isin}</td></tr>
          <tr><td>Koszt roczny (TER)</td><td>${fmtNum(e.ter, 2)}%</td></tr>
          <tr><td>Polityka dywidend</td><td>${e.distribution === "Acc" ? "Akumulujący (Acc — reinwestuje dywidendy)" : "Dystrybucyjny (Dist — wypłaca dywidendy)"}</td></tr>
          <tr><td>Śledzony indeks</td><td>${escapeHtml(e.indexTracked)}</td></tr>
          <tr><td>Dostawca</td><td>${escapeHtml(e.provider)}</td></tr>
          <tr><td>Domicyl / Waluta</td><td>${escapeHtml(e.domicile)} · ${escapeHtml(e.currency)}</td></tr>
          <tr><td>Replikacja</td><td>${escapeHtml(e.replication)}</td></tr>
          <tr><td>Brokerzy w Polsce</td><td>${escapeHtml((e.brokersPL || []).join(", "))}</td></tr>
        </tbody>
      </table>
      <p><a href="${SITE_URL}/kalkulator-ike-ikze-oki">Oblicz korzyść podatkową z inwestycji w ETF na IKE/IKZE/OKI</a> · <a href="${SITE_URL}/etf">Zobacz wszystkie fundusze ETF</a></p>
    `,
  });
}

writeSeoPage("akcje-usa/index.html", {
  title: "Akcje USA i światowe (S&P 500, Nasdaq) | WIGmarkets.pl",
  description: `Notowania ${US_STOCKS.length} najpopularniejszych spółek z USA i Europy (Apple, NVIDIA, Microsoft, Tesla, Amazon) w USD i przeliczeniu na PLN.`,
  url: `${SITE_URL}/akcje-usa`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Akcje USA", item: `${SITE_URL}/akcje-usa` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Akcje USA</p>
    <h1>Akcje USA i spółki globalne (${US_STOCKS.length})</h1>
    <p>Notowania najpopularniejszych spółek amerykańskich (NYSE, NASDAQ) oraz europejskich wraz z orientacyjnym przeliczeniem ceny akcji na polskiego złotego (PLN).</p>
    <table>
      <thead><tr><th>Spółka</th><th>Ticker</th><th>Giełda</th><th>Sektor</th></tr></thead>
      <tbody>
        ${US_STOCKS.map((s) => `<tr><td><a href="${SITE_URL}/akcje-usa/${s.ticker}">${escapeHtml(s.name)}</a></td><td>${s.ticker}</td><td>${escapeHtml(s.exchange)}</td><td>${escapeHtml(s.sector)}</td></tr>`).join("\n")}
      </tbody>
    </table>
  `,
});

for (const s of US_STOCKS) {
  const peerUs = US_STOCKS.filter((x) => x.ticker !== s.ticker && x.sector === s.sector).slice(0, 5);
  writeSeoPage(`akcje-usa/${s.ticker}.html`, {
    title: `${s.name} (${s.ticker}) — kurs akcji USA | WIGmarkets.pl`,
    description: `Aktualny kurs akcji ${s.name} (${s.ticker}) na giełdzie ${s.exchange} w USD i przeliczeniu na PLN, wykres historyczny oraz wskaźniki wyceny P/E.`,
    url: `${SITE_URL}/akcje-usa/${s.ticker}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Corporation",
        name: s.name,
        tickerSymbol: `${s.exchange}:${s.ticker}`,
        url: `${SITE_URL}/akcje-usa/${s.ticker}`,
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Akcje USA", item: `${SITE_URL}/akcje-usa` },
        { name: `${s.name} (${s.ticker})`, item: `${SITE_URL}/akcje-usa/${s.ticker}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/akcje-usa">Akcje USA</a> &rsaquo; ${s.ticker}</p>
      <h1>${escapeHtml(s.name)} (${s.ticker}) — kurs akcji USA i analiza</h1>
      <p>${escapeHtml(s.name)} (${s.ticker}) to spółka notowana na giełdzie ${escapeHtml(s.exchange)}, działająca w sektorze ${escapeHtml(s.sector)}. Na WIGmarkets.pl sprawdzisz aktualny kurs akcji w USD wraz z przeliczeniem na PLN (według bieżącego kursu USD/PLN), kapitalizację rynkową, wskaźnik P/E oraz zakres 52-tygodniowy.</p>
      <table>
        <thead><tr><th>Parametr</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Nazwa spółki</td><td>${escapeHtml(s.name)}</td></tr>
          <tr><td>Symbol (Ticker)</td><td>${escapeHtml(s.exchange)}:${s.ticker}</td></tr>
          <tr><td>Sektor</td><td>${escapeHtml(s.sector)}</td></tr>
          <tr><td>Waluta notowań</td><td>USD (przeliczenie orientacyjne na PLN w karcie spółki)</td></tr>
          <tr><td>Rozliczenie podatkowe w Polsce</td><td>19% podatek Belki (PIT-38), dywidendy USA z formularzem W-8BEN (15% WHT + 4% dopłaty w Polsce)</td></tr>
        </tbody>
      </table>
      ${
        peerUs.length
          ? `<section><h2>Inne spółki USA z sektora ${escapeHtml(s.sector)}</h2><ul>${peerUs
              .map((p) => `<li><a href="${SITE_URL}/akcje-usa/${p.ticker}">${escapeHtml(p.name)} (${p.ticker})</a></li>`)
              .join("")}</ul></section>`
          : ""
      }
      <p><a href="${SITE_URL}/kalkulatory/podatek-belki-pit-38">Kalkulator PIT-38 i dywidend zagranicznych</a> · <a href="${SITE_URL}/waluty/kurs-dolara-usd-pln">Kurs dolara USD/PLN</a></p>
    `,
  });
}

writeSeoPage("obligacje/index.html", {
  title: "Obligacje Skarbowe — EDO, COI, TOS, ROR | WIGmarkets.pl",
  description: "Kompletne zestawienie 8 serii detalicznych obligacji Skarbu Państwa: oprocentowanie, marże ponad inflację, kapitalizacja odsetek i zasady wykupu.",
  url: `${SITE_URL}/obligacje`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Obligacje skarbowe", item: `${SITE_URL}/obligacje` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Obligacje skarbowe</p>
    <h1>Detaliczne Obligacje Skarbowe — porównanie wszystkich serii</h1>
    <p>Zestawienie detalicznych obligacji Skarbu Państwa dostępnych dla inwestorów indywidualnych w Polsce (cena emisyjna 100 zł za sztukę). Oblicz dokładny zysk netto w <a href="${SITE_URL}/kalkulatory/obligacje-skarbowe">kalkulatorze obligacji skarbowych</a>.</p>
    <table>
      <thead><tr><th>Seria</th><th>Nazwa</th><th>Okres</th><th>1. okres</th><th>Konstrukcja</th><th>Opłata wykupu</th></tr></thead>
      <tbody>
        ${TREASURY_BONDS.map(
          (b) => `<tr><td><a href="${SITE_URL}/obligacje/${b.series}">${b.code}</a></td><td><a href="${SITE_URL}/obligacje/${b.series}">${escapeHtml(b.name)}</a></td><td>${b.durationYears} lat</td><td>${fmtNum(b.firstYearRate, 2)}%</td><td>${escapeHtml(b.rateType)}</td><td>${fmtNum(b.earlyRedemptionFee, 2)} zł</td></tr>`
        ).join("\n")}
      </tbody>
    </table>
  `,
});

for (const b of TREASURY_BONDS) {
  writeSeoPage(`obligacje/${b.series}.html`, {
    title: `${b.code} — obligacje skarbowe, oprocentowanie | WIGmarkets.pl`,
    description: `${b.name}: oprocentowanie w 1. okresie ${fmtNum(b.firstYearRate, 2)}%, ${b.rateType}, opłata za przedterminowy wykup ${fmtNum(b.earlyRedemptionFee, 2)} zł.`,
    url: `${SITE_URL}/obligacje/${b.series}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FinancialProduct",
        name: b.name,
        description: b.description,
        url: `${SITE_URL}/obligacje/${b.series}`,
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Obligacje skarbowe", item: `${SITE_URL}/obligacje` },
        { name: b.code, item: `${SITE_URL}/obligacje/${b.series}` },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/obligacje">Obligacje skarbowe</a> &rsaquo; ${b.code}</p>
      <h1>${escapeHtml(b.name)}</h1>
      <p>${escapeHtml(b.description)}</p>
      <table>
        <thead><tr><th>Parametr serii ${b.code}</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Okres oszczędzania</td><td>${b.durationYears} lat</td></tr>
          <tr><td>Oprocentowanie w 1. okresie</td><td>${fmtNum(b.firstYearRate, 2)}%</td></tr>
          <tr><td>Konstrukcja oprocentowania</td><td>${escapeHtml(b.rateType)}</td></tr>
          <tr><td>Marża ponad inflację / stopę NBP</td><td>${b.marginPct > 0 ? `+${fmtNum(b.marginPct, 2)} p.p.` : "Brak (oprocentowanie stałe)"}</td></tr>
          <tr><td>Kapitalizacja odsetek</td><td>${escapeHtml(b.capitalization)}</td></tr>
          <tr><td>Opłata za przedterminowy wykup</td><td>${fmtNum(b.earlyRedemptionFee, 2)} zł od 1 obligacji (100 zł)</td></tr>
          <tr><td>Cena emisyjna 1 obligacji</td><td>${b.minInvestment} zł</td></tr>
        </tbody>
      </table>
      <p><a href="${SITE_URL}/kalkulatory/obligacje-skarbowe">Symuluj zysk z ${b.code} w kalkulatorze obligacji</a> · <a href="${SITE_URL}/kalkulatory/lokata-vs-obligacje">Porównaj obligacje z lokatą bankową</a> · <a href="${SITE_URL}/edukacja/obligacje-skarbowe">Przewodnik po obligacjach skarbowych</a></p>
    `,
  });
}

writeSeoPage("finanse-osobiste/index.html", {
  title: "Finanse osobiste — stopy NBP, WIBOR, obligacje | WIGmarkets.pl",
  description: "Aktualne stopy procentowe NBP, stawki WIBOR 3M/6M, POLSTR oraz porównanie bezpiecznych form oszczędzania: lokaty, konta i obligacje skarbowe.",
  url: `${SITE_URL}/finanse-osobiste`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Finanse osobiste", item: `${SITE_URL}/finanse-osobiste` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Finanse osobiste</p>
    <h1>Finanse osobiste — stopy NBP, WIBOR i bezpieczne oszczędzanie</h1>
    <p>Kluczowe wskaźniki kosztu pieniądza w Polsce: aktualne stopy procentowe Narodowego Banku Polskiego, stawki referencyjne kredytów hipotecznych oraz zestawienie oprocentowania bezpiecznych instrumentów.</p>
    <section>
      <h2>Aktualne stopy procentowe NBP</h2>
      <table>
        <thead><tr><th>Stopa NBP</th><th>Poziom</th></tr></thead>
        <tbody>
          ${PERSONAL_FINANCE_DATA.nbpRates.map((r) => `<tr><td>${escapeHtml(r.name)}</td><td>${fmtNum(r.value, 2)}%</td></tr>`).join("\n")}
        </tbody>
      </table>
    </section>
    <p><a href="${SITE_URL}/obligacje">Obligacje skarbowe EDO, COI, TOS</a> · <a href="${SITE_URL}/kalkulatory/kredyt-hipoteczny">Kalkulator kredytu hipotecznego</a> · <a href="${SITE_URL}/kalkulatory/lokata-vs-obligacje">Lokata vs obligacje skarbowe</a></p>
  `,
});

// Calculators Hub & 7 Calculators (FULL FAQ + JSON-LD!)
writeSeoPage("kalkulatory/index.html", {
  title: "Kalkulatory finansowe i giełdowe (8 narzędzi) | WIGmarkets.pl",
  description: `Zestaw ${CALCULATORS_CATALOG.length} darmowych kalkulatorów inwestora: IKE/IKZE/OKI 2027, obligacje skarbowe, procent składany, podatek Belki PIT-38, kredyt hipoteczny i dywidendy.`,
  url: `${SITE_URL}/kalkulatory`,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Kalkulatory finansowe i giełdowe WIGmarkets.pl",
      url: `${SITE_URL}/kalkulatory`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: CALCULATORS_CATALOG.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.title,
          url: `${SITE_URL}${c.path}`,
        })),
      },
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Kalkulatory finansowe", item: `${SITE_URL}/kalkulatory` },
    ]),
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Kalkulatory finansowe</p>
    <h1>Kalkulatory finansowe i inwestycyjne (${CALCULATORS_CATALOG.length} narzędzi)</h1>
    <p>Zestaw bezpłatnych symulatorów wspierających decyzje finansowe i podatkowe polskich inwestorów indywidualnych.</p>
    <ul>
      ${CALCULATORS_CATALOG.map((c) => `<li><a href="${SITE_URL}${c.path}"><strong>${escapeHtml(c.title)}</strong></a> (${escapeHtml(c.category)}) — ${escapeHtml(c.shortDesc)}</li>`).join("\n")}
    </ul>
  `,
});

for (const c of CALCULATORS_CATALOG) {
  if (c.slug === "ike-ikze-oki") continue;
  const others = CALCULATORS_CATALOG.filter((x) => x.slug !== c.slug);
  const calcJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: c.title,
      description: c.seoDescription,
      url: `${SITE_URL}${c.path}`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
      publisher: publisherSchema(),
    },
    breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Kalkulatory", item: `${SITE_URL}/kalkulatory` },
      { name: c.title, item: `${SITE_URL}${c.path}` },
    ]),
  ];
  if (Array.isArray(c.faq) && c.faq.length > 0) {
    calcJsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: c.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  writeSeoPage(`kalkulatory/${c.slug}.html`, {
    title: c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}${c.path}`,
    jsonLd: calcJsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/kalkulatory">Kalkulatory</a> &rsaquo; ${escapeHtml(c.title)}</p>
      <article>
        <h1>${escapeHtml(c.title)}</h1>
        <p>${escapeHtml(c.shortDesc)}</p>
        <p>${escapeHtml(c.seoDescription)}</p>
        ${
          Array.isArray(c.faq) && c.faq.length > 0
            ? `<section><h2>Najczęstsze pytania (FAQ)</h2><dl>${c.faq.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join("\n")}</dl></section>`
            : ""
        }
        <section>
          <h2>Pozostałe kalkulatory WIGmarkets.pl</h2>
          <ul>${others.map((o) => `<li><a href="${SITE_URL}${o.path}">${escapeHtml(o.title)}</a> — ${escapeHtml(o.shortDesc)}</li>`).join("\n")}</ul>
        </section>
      </article>
    `,
  });
}

// Calendars & Annual Dividends
writeSeoPage("kalendarz-wynikow/index.html", {
  title: "Kalendarz wyników finansowych GPW i USA | WIGmarkets.pl",
  description: "Harmonogram publikacji raportów kwartalnych, półrocznych i rocznych największych spółek GPW oraz USA.",
  url: `${SITE_URL}/kalendarz-wynikow`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Kalendarz wyników", item: `${SITE_URL}/kalendarz-wynikow` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Kalendarz wyników</p>
    <h1>Kalendarz wyników finansowych GPW i USA</h1>
    <p>Zestawienie planowanych dat publikacji sprawozdań okresowych kluczowych emitentów z warszawskiej giełdy oraz amerykańskiego indeksu S&amp;P 500.</p>
    <table>
      <thead><tr><th>Data</th><th>Spółka</th><th>Symbol</th><th>Raport</th></tr></thead>
      <tbody>
        ${EARNINGS_CALENDAR.map((e) => `<tr><td>${escapeHtml(e.date)}</td><td>${escapeHtml(e.ticker)}</td><td>${escapeHtml(e.symbol)}</td><td>${escapeHtml(e.report)}</td></tr>`).join("\n")}
      </tbody>
    </table>
    <p><a href="${SITE_URL}/edukacja/sezon-wynikow-gpw">Poradnik: jak inwestować w sezonie wyników na GPW</a></p>
  `,
});

writeSeoPage("kalendarz-makro/index.html", {
  title: "Kalendarz makroekonomiczny — RPP, Fed, CPI | WIGmarkets.pl",
  description: "Terminarz posiedzeń RPP, FOMC (Fed), EBC oraz kluczowych odczytów inflacji CPI i PKB wpływających na GPW i kurs złotego.",
  url: `${SITE_URL}/kalendarz-makro`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Kalendarz makro", item: `${SITE_URL}/kalendarz-makro` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Kalendarz makroekonomiczny</p>
    <h1>Kalendarz makroekonomiczny (RPP, Fed, EBC, CPI)</h1>
    <p>Najważniejsze publikacje danych makroekonomicznych i decyzje banków centralnych w Polsce, strefie euro oraz Stanach Zjednoczonych.</p>
    <table>
      <thead><tr><th>Data</th><th>Region</th><th>Wydarzenie</th></tr></thead>
      <tbody>
        ${MACRO_CALENDAR.map((m) => `<tr><td>${escapeHtml(m.date)}</td><td>${escapeHtml(m.region)}</td><td>${escapeHtml(m.event)}</td></tr>`).join("\n")}
      </tbody>
    </table>
  `,
});

writeSeoPage("ipo/index.html", {
  title: "Kalendarz IPO GPW — debiuty giełdowe | WIGmarkets.pl",
  description: "Przegląd najważniejszych debiutów giełdowych IPO na Giełdzie Papierów Wartościowych w Warszawie, cen z ofert publicznych oraz nowych emitentów.",
  url: `${SITE_URL}/ipo`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Kalendarz IPO GPW", item: `${SITE_URL}/ipo` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Kalendarz IPO</p>
    <h1>Kalendarz IPO i debiuty na GPW</h1>
    <p>Przegląd ostatnich oraz planowanych debiutów giełdowych na głównym parkiecie Giełdy Papierów Wartościowych w Warszawie.</p>
    <table>
      <thead><tr><th>Spółka</th><th>Ticker</th><th>Rok</th><th>Cena IPO</th></tr></thead>
      <tbody>
        ${IPO_CALENDAR.map((i) => `<tr><td>${escapeHtml(i.company)}</td><td>${escapeHtml(i.ticker)}</td><td>${escapeHtml(i.year)}</td><td>${escapeHtml(i.ipoPrice)}</td></tr>`).join("\n")}
      </tbody>
    </table>
    <p><a href="${SITE_URL}/edukacja/ipo-debiuty-gieldowe">Poradnik: jak zapisać się na akcje w debiucie IPO</a></p>
  `,
});

for (const yr of ["2025", "2026", "2027"]) {
  const yrDivs = activeDividends.filter((d) => String(d.exDate).startsWith(yr));
  writeSeoPage(`dywidendy/${yr}.html`, {
    title: `Kalendarz dywidend GPW ${yr} — wypłaty | WIGmarkets.pl`,
    description: `Zestawienie wypłat dywidend spółek GPW w ${yr} roku: kwota na akcję, stopa dywidendy, dzień ustalenia prawa (ex-date) i dzień wypłaty.`,
    url: `${SITE_URL}/dywidendy/${yr}`,
    jsonLd: breadcrumbSchema([
      { name: "Strona główna", item: SITE_URL },
      { name: "Dywidendy GPW", item: `${SITE_URL}/dywidendy` },
      { name: `Dywidendy ${yr}`, item: `${SITE_URL}/dywidendy/${yr}` },
    ]),
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/dywidendy">Dywidendy GPW</a> &rsaquo; ${yr}</p>
      <h1>Kalendarz dywidend GPW ${yr}</h1>
      <p>Zestawienie wypłat dywidend spółek notowanych na GPW w Warszawie przypadających na rok ${yr}. Liczba zarejestrowanych wypłat: <strong>${yrDivs.length}</strong>. Przejdź do innych roczników: <a href="${SITE_URL}/dywidendy/2025">2025</a> · <a href="${SITE_URL}/dywidendy/2026">2026</a> · <a href="${SITE_URL}/dywidendy/2027">2027</a> · <a href="${SITE_URL}/dywidendy">Pełny kalendarz dywidend</a>.</p>
      ${
        yrDivs.length > 0
          ? `<table>
              <thead><tr><th>Spółka</th><th>Dywidenda / akcję</th><th>Stopa</th><th>Ex-date</th><th>Status</th></tr></thead>
              <tbody>
                ${yrDivs.slice(0, 60).map((d) => `<tr><td><a href="${SITE_URL}/spolka/${d.ticker}/dywidenda">${escapeHtml(d.name)} (${d.ticker})</a></td><td>${fmtNum(d.divPerShare, 2)} zł</td><td>${fmtNum(d.divYield, 1)}%</td><td>${escapeHtml(d.exDate)}</td><td>${escapeHtml(d.status || "")}</td></tr>`).join("\n")}
              </tbody>
            </table>`
          : `<p>Harmonogram wypłat za rok ${yr} jest uzupełniany na bieżąco po publikacji rekomendacji zarządów i uchwał WZA spółek GPW. Zobacz <a href="${SITE_URL}/dywidendy">bieżący ranking spółek dywidendowych</a> oraz <a href="${SITE_URL}/kalkulatory/dywidendowy">kalkulator dochodu pasywnego z dywidend</a>.</p>`
      }
    `,
  });
}

// Widgets & Digital PR Reports
writeSeoPage("widgety/index.html", {
  title: "Darmowe widgety giełdowe GPW na stronę | WIGmarkets.pl",
  description: "Osadź bezpłatny, lekki widget GPW Fear & Greed Index lub Heatmapy GPW na swoim blogu finansowym lub portalu za pomocą prostego kodu iframe.",
  url: `${SITE_URL}/widgety`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Widgety GPW", item: `${SITE_URL}/widgety` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Widgety na stronę</p>
    <h1>Darmowe widgety giełdowe GPW dla blogów i portali</h1>
    <p>Udostępnij czytelnikom bieżące dane z polskiego rynku kapitałowego bez opłat i bez rejestracji. Wybierz motyw (jasny lub ciemny) i wklej gotowy kod HTML <code>&lt;iframe&gt;</code>.</p>
    <ul>
      <li><strong>Widget GPW Fear &amp; Greed Index</strong> — aktualny poziom nastrojów polskiego rynku akcji (0–100) z automatyczną aktualizacją.</li>
      <li><strong>Widget Heatmapa GPW</strong> — interaktywny podgląd zmian kursów największych spółek GPW.</li>
    </ul>
    <p><a href="${SITE_URL}/fear-greed">Zobacz pełny GPW Fear &amp; Greed Index</a> · <a href="${SITE_URL}/heatmapa">Pełnoekranowa Heatmapa GPW</a> · <a href="${SITE_URL}/raporty">Raporty rynkowe do cytowania</a></p>
  `,
});

const reportsList = getReports();
writeSeoPage("raporty/index.html", {
  title: "Raporty rynkowe GPW — dane i statystyki | WIGmarkets.pl",
  description: "Autorskie raporty statystyczne z polskiego rynku akcji: raport dywidendowy GPW, barometr nastrojów Fear & Greed i mapa sektorowa 391 spółek.",
  url: `${SITE_URL}/raporty`,
  jsonLd: breadcrumbSchema([
    { name: "Strona główna", item: SITE_URL },
    { name: "Raporty rynkowe", item: `${SITE_URL}/raporty` },
  ]),
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Raporty rynkowe</p>
    <h1>Raporty rynkowe WIGmarkets.pl</h1>
    <p>Opracowania statystyczne oparte na danych GPW, historii dywidend oraz autorskim indeksie sentymentu — gotowe do cytowania w mediach i na blogach inwestycyjnych.</p>
    <ul>${reportsList.map((r) => `<li><a href="${SITE_URL}/raporty/${r.slug}"><strong>${escapeHtml(r.title)}</strong></a> (${escapeHtml(r.publishedAt)}) — ${escapeHtml(r.summary)}</li>`).join("\n")}</ul>
  `,
});

for (const r of reportsList) {
  const author = getAuthorBySlug(r.authorSlug);
  const pageUrl = `${SITE_URL}/raporty/${r.slug}`;
  writeSeoPage(`raporty/${r.slug}.html`, {
    title: `${truncateDesc(r.title, 48)} | WIGmarkets.pl`,
    description: r.summary,
    url: pageUrl,
    type: "article",
    publishedTime: r.publishedAt,
    modifiedTime: r.publishedAt,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Report",
        headline: r.title,
        description: r.summary,
        datePublished: r.publishedAt,
        url: pageUrl,
        author: buildAuthorJsonLd(author),
        publisher: publisherSchema(),
      },
      breadcrumbSchema([
        { name: "Strona główna", item: SITE_URL },
        { name: "Raporty", item: `${SITE_URL}/raporty` },
        { name: r.title, item: pageUrl },
      ]),
    ],
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/raporty">Raporty rynkowe</a> &rsaquo; Raport</p>
      <article>
        <h1>${escapeHtml(r.title)}</h1>
        <p><strong>Opracowanie:</strong> <a href="${SITE_URL}/autor/${author.slug}">${escapeHtml(author.name)}</a> · <strong>Data publikacji:</strong> ${escapeHtml(r.publishedAt)}</p>
        <p>${escapeHtml(r.summary)}</p>
        <section>
          <h2>Kluczowe wnioski</h2>
          <ul>${r.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
        </section>
        <section>
          <h2>${escapeHtml(r.tableTitle)}</h2>
          <table>
            <thead><tr>${r.tableHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
            <tbody>${r.tableRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("\n")}</tbody>
          </table>
        </section>
      </article>
    `,
  });
}

// ── 8. Multi-file Sitemaps (accurate lastmod, clean XML, valid Google News!) ──
function buildUrlSetXml(entries) {
  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${escapeHtml(e.loc)}</loc>
    <lastmod>${escapeHtml(e.lastmod)}</lastmod>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function writePublicAndDist(filename, content) {
  fs.writeFileSync(path.join(ROOT, "public", filename), content, "utf8");
  const distDir = path.join(ROOT, "dist");
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, filename), content, "utf8");
  }
}

const calcLastMod = gitLastMod("src/config/calculators.js", "2026-12-10");
const taxLastMod = TAX_CONFIG.lastUpdated || gitLastMod("src/config/taxAccounts.js", "2026-12-10");
const sectorsLastMod = gitLastMod("src/data/sectors.js", "2026-12-10");
const divLastMod = gitLastMod("src/data/dividends.js", "2026-12-10");
const calLastMod = gitLastMod("src/data/calendars.js", "2026-12-10");
const editorialLastMod = gitLastMod("src/config/editorial.js", "2026-12-16");
const bondsLastMod = gitLastMod("src/data/bonds.js", "2026-12-10");
const etfsLastMod = gitLastMod("src/data/etfs.js", "2026-12-10");
const glossaryLastMod = gitLastMod("src/data/glossary.json", "2026-03-01");
const latestSessionDate = sortedSessions[0]?.date || TODAY_ISO;
const latestAnalysisDate = ANALYSES.reduce((max, a) => ((a.updatedAt || a.publishedAt) > max ? a.updatedAt || a.publishedAt : max), "2026-02-26");

const coreEntries = [
  { loc: `${SITE_URL}/`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/spolki`, lastmod: gitLastMod("src/data/gpw-companies.js", "2026-12-10") },
  { loc: `${SITE_URL}/heatmapa`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/screener`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/fear-greed`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/wiadomosci`, lastmod: TODAY_ISO },
  ...EDITORIAL_NEWS.map((n) => ({ loc: `${SITE_URL}/wiadomosci/${n.slug}`, lastmod: n.publishedAt.slice(0, 10) })),
  { loc: `${SITE_URL}/podsumowanie-sesji`, lastmod: latestSessionDate },
  ...sortedSessions.map((s) => ({ loc: `${SITE_URL}/podsumowanie-sesji/${s.date}`, lastmod: s.date })),
  { loc: `${SITE_URL}/espi`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/dywidendy`, lastmod: divLastMod },
  { loc: `${SITE_URL}/dywidendy/2025`, lastmod: "2026-06-01" },
  { loc: `${SITE_URL}/dywidendy/2026`, lastmod: divLastMod },
  { loc: `${SITE_URL}/dywidendy/2027`, lastmod: divLastMod },
  { loc: `${SITE_URL}/kalendarz-wynikow`, lastmod: calLastMod },
  { loc: `${SITE_URL}/kalendarz-makro`, lastmod: calLastMod },
  { loc: `${SITE_URL}/ipo`, lastmod: calLastMod },
  { loc: `${SITE_URL}/kalkulatory`, lastmod: calcLastMod },
  ...CALCULATORS_CATALOG.map((c) => ({
    loc: `${SITE_URL}${c.path}`,
    lastmod: c.slug === "ike-ikze-oki" ? taxLastMod : calcLastMod,
  })),
  { loc: `${SITE_URL}/sektory`, lastmod: sectorsLastMod },
  ...allSectors.filter(isIndexableSector).map((s) => ({ loc: `${SITE_URL}/sektory/${s.slug}`, lastmod: sectorsLastMod })),
  { loc: `${SITE_URL}/porownaj`, lastmod: sectorsLastMod },
  ...COMPARE_PAIRS.map((p) => ({ loc: `${SITE_URL}/porownaj/${p}`, lastmod: sectorsLastMod })),
  { loc: `${SITE_URL}/analizy`, lastmod: latestAnalysisDate },
  { loc: `${SITE_URL}/raporty`, lastmod: reportsList[0]?.publishedAt || "2026-12-10" },
  ...reportsList.map((r) => ({ loc: `${SITE_URL}/raporty/${r.slug}`, lastmod: r.publishedAt })),
  { loc: `${SITE_URL}/widgety`, lastmod: gitLastMod("src/pages/WidgetsPage.jsx", "2026-12-10") },
  { loc: `${SITE_URL}/portfolio`, lastmod: gitLastMod("src/components/PortfolioPage.jsx", "2026-12-16") },
  { loc: `${SITE_URL}/o-nas`, lastmod: editorialLastMod },
  { loc: `${SITE_URL}/redakcja`, lastmod: editorialLastMod },
  ...AUTHORS.map((a) => ({ loc: `${SITE_URL}/autor/${a.slug}`, lastmod: editorialLastMod })),
  { loc: `${SITE_URL}/metodologia`, lastmod: gitLastMod("src/pages/MethodologyPage.jsx", "2026-12-10") },
  { loc: `${SITE_URL}/kontakt`, lastmod: gitLastMod("src/pages/LegalPage.jsx", "2026-12-10") },
];

const stockEntries = [
  ...GPW_COMPANIES.map((c) => ({ loc: `${SITE_URL}/spolka/${c.ticker}`, lastmod: TODAY_ISO })),
  ...ANALYSES.map((a) => ({ loc: `${SITE_URL}/spolka/${a.ticker}/analiza`, lastmod: a.updatedAt || a.publishedAt })),
];

// Only include /dywidenda in sitemap for companies with real dividend records!
const top60Stocks = GPW_COMPANIES.filter((c) => c.index === "WIG20" || c.index === "mWIG40").slice(0, 60);
const stockSubEntries = [];
for (const c of top60Stocks) {
  if (latestDividendByTicker.has(c.ticker)) {
    stockSubEntries.push({ loc: `${SITE_URL}/spolka/${c.ticker}/dywidenda`, lastmod: divLastMod });
  }
  stockSubEntries.push({ loc: `${SITE_URL}/spolka/${c.ticker}/wyniki-finansowe`, lastmod: TODAY_ISO });
  stockSubEntries.push({ loc: `${SITE_URL}/spolka/${c.ticker}/analiza-techniczna`, lastmod: TODAY_ISO });
  stockSubEntries.push({ loc: `${SITE_URL}/spolka/${c.ticker}/wiadomosci`, lastmod: TODAY_ISO });
}

const marketEntries = [
  { loc: `${SITE_URL}/indeksy`, lastmod: TODAY_ISO },
  ...INDICES_META.map((i) => ({ loc: `${SITE_URL}/indeksy/${i.slug}`, lastmod: TODAY_ISO })),
  { loc: `${SITE_URL}/rankingi`, lastmod: TODAY_ISO },
  ...RANKINGS.map((r) => ({ loc: `${SITE_URL}/rankingi/${r.slug}`, lastmod: TODAY_ISO })),
  { loc: `${SITE_URL}/waluty`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/waluty/kursy-nbp`, lastmod: TODAY_ISO },
  { loc: `${SITE_URL}/waluty/kalkulator-walutowy`, lastmod: gitLastMod("src/data/currencies-meta.js", "2026-12-10") },
  ...CURRENCY_PAGES.map((c) => ({ loc: `${SITE_URL}/waluty/${c.slug}`, lastmod: TODAY_ISO })),
  ...CURRENCY_CONVERSIONS.map((cv) => ({ loc: `${SITE_URL}/waluty/przelicznik/${cv.slug}`, lastmod: TODAY_ISO })),
  { loc: `${SITE_URL}/surowce`, lastmod: TODAY_ISO },
  ...COMMODITY_PAGES.map((c) => ({ loc: `${SITE_URL}/surowce/${c.slug}`, lastmod: TODAY_ISO })),
  { loc: `${SITE_URL}/etf`, lastmod: etfsLastMod },
  ...ETFS.map((e) => ({ loc: `${SITE_URL}/etf/${e.slug}`, lastmod: etfsLastMod })),
  { loc: `${SITE_URL}/akcje-usa`, lastmod: TODAY_ISO },
  ...US_STOCKS.map((s) => ({ loc: `${SITE_URL}/akcje-usa/${s.ticker}`, lastmod: TODAY_ISO })),
  { loc: `${SITE_URL}/obligacje`, lastmod: bondsLastMod },
  ...TREASURY_BONDS.map((b) => ({ loc: `${SITE_URL}/obligacje/${b.series}`, lastmod: bondsLastMod })),
  { loc: `${SITE_URL}/finanse-osobiste`, lastmod: gitLastMod("src/data/personal-finance.js", "2026-12-10") },
];

const latestEduDate = articlesMeta.reduce((max, a) => ((a.updatedDate || a.publishDate || "") > max ? a.updatedDate || a.publishDate : max), "2026-02-26");
const eduEntries = [
  { loc: `${SITE_URL}/edukacja`, lastmod: latestEduDate },
  ...Object.keys(CATEGORY_INFO).map((k) => ({ loc: `${SITE_URL}/edukacja/${k}`, lastmod: latestEduDate })),
  ...articlesMeta.map((a) => ({ loc: `${SITE_URL}/edukacja/${a.slug}`, lastmod: a.updatedDate || a.publishDate || latestEduDate })),
  { loc: `${SITE_URL}/edukacja/slowniczek`, lastmod: glossaryLastMod },
  ...glossary.map((g) => ({ loc: `${SITE_URL}/edukacja/slowniczek/${g.slug}`, lastmod: glossaryLastMod })),
];

// Google News Sitemap: STRICTLY articles published within the last 48 hours, EVERY <url> has <news:news>
const nowMs = Date.now();
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
const newsCandidates = [
  ...EDITORIAL_NEWS.map((n) => ({
    loc: `${SITE_URL}/wiadomosci/${n.slug}`,
    pubDate: n.publishedAt,
    title: n.title,
  })),
  ...sortedSessions.map((s) => ({
    loc: `${SITE_URL}/podsumowanie-sesji/${s.date}`,
    pubDate: `${s.date}T17:20:00+01:00`,
    title: s.title,
  })),
].filter((item) => {
  const ts = Date.parse(item.pubDate);
  return Number.isFinite(ts) && nowMs - ts <= FORTY_EIGHT_HOURS_MS && ts <= nowMs + 24 * 60 * 60 * 1000;
});

const newsXmlItems = newsCandidates
  .map(
    (n) => `  <url>
    <loc>${escapeHtml(n.loc)}</loc>
    <news:news>
      <news:publication><news:name>WIGmarkets.pl</news:name><news:language>pl</news:language></news:publication>
      <news:publication_date>${escapeHtml(n.pubDate)}</news:publication_date>
      <news:title>${escapeHtml(n.title)}</news:title>
    </news:news>
  </url>`
  )
  .join("\n");

const newsSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${newsXmlItems}\n</urlset>\n`;

writePublicAndDist("sitemap-core.xml", buildUrlSetXml(coreEntries));
writePublicAndDist("sitemap-spolki.xml", buildUrlSetXml(stockEntries));
writePublicAndDist("sitemap-spolki-sub.xml", buildUrlSetXml(stockSubEntries));
writePublicAndDist("sitemap-rynki.xml", buildUrlSetXml(marketEntries));
writePublicAndDist("sitemap-edukacja.xml", buildUrlSetXml(eduEntries));
writePublicAndDist("sitemap-news.xml", newsSitemapXml);

const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${SITE_URL}/sitemap-core.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-spolki.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-spolki-sub.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-rynki.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-edukacja.xml</loc><lastmod>${latestEduDate}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-news.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
</sitemapindex>
`;
writePublicAndDist("sitemap.xml", sitemapIndexXml);

// ── 9. RSS 2.0 Feed (/rss.xml) ───────────────────────────────────────────────
const rssItems = [
  ...sortedSessions.map((s) => ({
    title: s.title,
    link: `${SITE_URL}/podsumowanie-sesji/${s.date}`,
    description: s.metaDescription || s.title,
    pubDate: new Date(`${s.date}T17:20:00+01:00`).toUTCString(),
    ts: Date.parse(`${s.date}T17:20:00+01:00`),
    category: "Podsumowanie sesji GPW",
  })),
  ...EDITORIAL_NEWS.map((n) => ({
    title: n.title,
    link: `${SITE_URL}/wiadomosci/${n.slug}`,
    description: n.summary,
    pubDate: new Date(n.publishedAt).toUTCString(),
    ts: Date.parse(n.publishedAt),
    category: n.category,
  })),
  ...reportsList.map((r) => ({
    title: r.title,
    link: `${SITE_URL}/raporty/${r.slug}`,
    description: r.summary,
    pubDate: new Date(`${r.publishedAt}T10:00:00+01:00`).toUTCString(),
    ts: Date.parse(`${r.publishedAt}T10:00:00+01:00`),
    category: "Raporty rynkowe",
  })),
]
  .filter((x) => Number.isFinite(x.ts))
  .sort((a, b) => b.ts - a.ts)
  .slice(0, 30);

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>WIGmarkets.pl — Podsumowania sesji i wiadomości GPW</title>
    <link>${SITE_URL}/</link>
    <description>Codzienne podsumowania sesji GPW, depesze redakcyjne i raporty rynkowe z Giełdy Papierów Wartościowych w Warszawie.</description>
    <language>pl-PL</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems
  .map(
    (item) => `    <item>
      <title>${escapeHtml(item.title)}</title>
      <link>${escapeHtml(item.link)}</link>
      <guid isPermaLink="true">${escapeHtml(item.link)}</guid>
      <pubDate>${escapeHtml(item.pubDate)}</pubDate>
      <category>${escapeHtml(item.category)}</category>
      <description>${escapeHtml(item.description)}</description>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>
`;
writePublicAndDist("rss.xml", rssXml);

const totalSitemapUrls =
  coreEntries.length +
  stockEntries.length +
  stockSubEntries.length +
  marketEntries.length +
  eduEntries.length;

console.log(
  `[generate-bot-pages] Generated ${articlesMeta.length} articles, ${glossary.length} glossary terms, ${ANALYSES.length} analyses, ${sessionCount} session recaps, ${stockJsonCount} stock JSONs, ${extraPagesCount + 1} expansion pages, 6 sitemaps (${totalSitemapUrls} unique URLs + ${newsCandidates.length} <48h Google News entries), and rss.xml (${rssItems.length} items).`
);
