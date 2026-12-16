import fs from "fs";
import path from "path";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { COMMODITIES, FOREX } from "../src/data/stocks.js";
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
  DEFAULT_OG_IMAGE,
  getArticleOgImage,
  escapeHtml,
  truncateDesc,
  fmtNum,
  fmtPct,
  fmtPrice,
  fmtVol,
  renderBotHtml,
} from "../src/lib/bot-html.js";
import { PUBLISHER, AUTHORS, getAuthorBySlug, getAuthorForCategory, getAuthorForAnalysis } from "../src/config/editorial.js";
import { getAllSectors } from "../src/data/sectors.js";
import { CURRENCY_PAGES, CURRENCY_CONVERSIONS } from "../src/data/currencies-meta.js";
import { COMMODITY_PAGES } from "../src/data/commodities-meta.js";
import { EDITORIAL_NEWS } from "../src/data/editorial-news.js";
import { ETFS } from "../src/data/etfs.js";
import { US_STOCKS } from "../src/data/us-stocks.js";
import { TREASURY_BONDS } from "../src/data/bonds.js";
import { PERSONAL_FINANCE_DATA } from "../src/data/personal-finance.js";
import { CALCULATORS_CATALOG } from "../src/config/calculators.js";
import { EARNINGS_CALENDAR, MACRO_CALENDAR, IPO_CALENDAR } from "../src/data/calendars.js";
import { getReports } from "../src/data/reports.js";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "dist", "_seo");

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
  const escaped = escapeHtml(text);
  return escaped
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

    // Markdown table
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

    // Unordered list
    if (line.startsWith("- ")) {
      const items = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        items.push(`<li>${formatInlineMd(lines[i].trim().slice(2))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-list, non-table lines)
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
          return `<p>${escapeHtml(sec.text)}</p>`;
        case "list": {
          const tag = sec.ordered ? "ol" : "ul";
          const items = (sec.items || []).map((it) => `<li>${escapeHtml(it)}</li>`).join("");
          return `<${tag}>${items}</${tag}>`;
        }
        case "tip":
        case "warning":
        case "info": {
          const label =
            sec.type === "tip" ? "Wskazówka" : sec.type === "warning" ? "Uwaga" : "Informacja";
          return `<aside><p><strong>${label}:</strong> ${escapeHtml(sec.text)}</p></aside>`;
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

// ── 1. Education home, categories, and 50 full articles ──────────────────────
const eduHomeHtml = renderBotHtml({
  title: "Edukacja inwestycyjna GPW — WIGmarkets.pl",
  description:
    "Naucz się inwestować na Giełdzie Papierów Wartościowych. Artykuły, poradniki i narzędzia dla inwestorów indywidualnych na GPW.",
  url: `${SITE_URL}/edukacja`,
  jsonLd: {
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
  bodyHtml: `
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
    title: `${info.label} — Edukacja inwestycyjna | WIGmarkets.pl`,
    description: info.description,
    url: `${SITE_URL}/edukacja/${catKey}`,
    jsonLd: {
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
      datePublished: article.publishDate,
      dateModified: article.updatedDate || article.publishDate,
      author: { "@type": "Person", name: authorObj.name, jobTitle: authorObj.role, url: `${SITE_URL}/autor/${authorObj.slug}` },
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Edukacja", item: `${SITE_URL}/edukacja` },
        { "@type": "ListItem", position: 3, name: catLabel, item: `${SITE_URL}/edukacja/${article.category}` },
        { "@type": "ListItem", position: 4, name: article.title, item: pageUrl },
      ],
    },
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
    jsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/edukacja">Edukacja</a> &rsaquo; <a href="${SITE_URL}/edukacja/${escapeHtml(article.category)}">${escapeHtml(catLabel)}</a> &rsaquo; ${escapeHtml(article.title)}</p>
      <article>
        <h1>${escapeHtml(article.title)}</h1>
        <p><strong>Autor:</strong> <a href="${SITE_URL}/autor/${escapeHtml(authorObj.slug)}">${escapeHtml(authorObj.name)}</a> · <strong>Aktualizacja:</strong> ${escapeHtml(article.updatedDate || article.publishDate)} · <strong>Czas czytania:</strong> ${escapeHtml(article.readingTime || 5)} min</p>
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
  title: "Słowniczek giełdowy — WIGmarkets.pl",
  description: `${glossary.length} najważniejszych pojęć giełdowych wyjaśnionych prostym językiem. Akcje, wskaźniki, analiza techniczna i fundamentalna — kompendium wiedzy o GPW.`,
  url: `${SITE_URL}/edukacja/slowniczek`,
  jsonLd: {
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
    title: `${entry.term} — Słowniczek giełdowy — WIGmarkets.pl`,
    description: `${entry.shortDef} Definicja, wzór, przykład.`,
    url: pageUrl,
    jsonLd: {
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
const analysesListHtml = renderBotHtml({
  title: "Analizy fundamentalne spółek GPW — WIGmarkets.pl",
  description:
    "Kompleksowe analizy fundamentalne największych spółek GPW: wyniki finansowe, wycena, dywidendy, ryzyka i rekomendacje inwestycyjne.",
  url: `${SITE_URL}/analizy`,
  jsonLd: {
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
  bodyHtml: `
    <h1>Analizy fundamentalne spółek GPW</h1>
    <p>Szczegółowe analizy fundamentalne ${ANALYSES.length} największych spółek z Giełdy Papierów Wartościowych w Warszawie: profil biznesowy, wyniki finansowe, wycena, polityka dywidendowa oraz czynniki ryzyka.</p>
    <table>
      <thead>
        <tr>
          <th>Spółka</th>
          <th>Ticker</th>
          <th>Rekomendacja</th>
          <th>Cena docelowa</th>
          <th>P/E</th>
          <th>P/B</th>
          <th>ROE</th>
          <th>Dywidenda</th>
          <th>Aktualizacja</th>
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
  const rawTitle = a.seo?.title || `${a.name} — analiza fundamentalna | WIGmarkets.pl`;
  const pageTitle = /WIGmarkets/i.test(rawTitle) ? rawTitle : `${rawTitle} | WIGmarkets.pl`;
  const m = a.currentMetrics || {};

  const html = renderBotHtml({
    title: pageTitle,
    description: a.seo?.description || a.summary,
    url: pageUrl,
    image: `${SITE_URL}/api/og?type=stock&ticker=${a.ticker}`,
    type: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.summary,
      url: pageUrl,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      datePublished: a.publishedAt,
      dateModified: a.updatedAt || a.publishedAt,
      author: { "@type": "Organization", name: a.author || "WIGmarkets Research" },
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
    },
    bodyHtml: `
      <p><a href="${SITE_URL}/analizy">Analizy</a> &rsaquo; <a href="${SITE_URL}/spolka/${escapeHtml(a.ticker)}">${escapeHtml(a.name)} (${escapeHtml(a.ticker)})</a> &rsaquo; Analiza fundamentalna</p>
      <article>
        <h1>${escapeHtml(a.title)}</h1>
        <p><strong>Autor:</strong> ${escapeHtml(a.author)} · <strong>Opublikowano:</strong> ${escapeHtml(a.publishedAt)} · <strong>Aktualizacja:</strong> ${escapeHtml(a.updatedAt || a.publishedAt)}</p>
        <p>${escapeHtml(a.summary)}</p>
        <p><strong>Rekomendacja:</strong> ${escapeHtml(a.recommendation)} · <strong>Cena docelowa:</strong> ${a.targetPrice != null ? `${fmtNum(a.targetPrice, 0)} zł` : "b.d."}</p>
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
  title: "Dywidendy GPW — kalendarz, ranking i kalkulator — WIGmarkets.pl",
  description:
    "Kalendarz dywidend GPW, ranking spółek o najwyższej stopie dywidendy oraz kalkulator dochodu pasywnego z akcji polskich spółek.",
  url: `${SITE_URL}/dywidendy`,
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Kalendarz i ranking dywidend GPW",
    url: `${SITE_URL}/dywidendy`,
    itemListElement: activeDividends.map((d, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${d.name} (${d.ticker}) — dywidenda ${fmtNum(d.divPerShare, 2)} zł (${fmtNum(d.divYield, 1)}%)`,
      url: `${SITE_URL}/spolka/${d.ticker}`,
    })),
  },
  bodyHtml: `
    <h1>Dywidendy GPW — kalendarz wypłat i ranking spółek</h1>
    <p>Zestawienie ${activeDividends.length} wypłat dywidend spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie (kwota na akcję, stopa dywidendy, dzień dywidendy i dzień wypłaty).</p>
    <table>
      <thead>
        <tr>
          <th>Spółka</th>
          <th>Sektor</th>
          <th>Dywidenda / akcję</th>
          <th>Stopa dywidendy</th>
          <th>Dzień dywidendy</th>
          <th>Dzień wypłaty</th>
          <th>Seria (lata)</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${activeDividends
          .map(
            (d) => `<tr>
              <td><a href="${SITE_URL}/spolka/${escapeHtml(d.ticker)}">${escapeHtml(d.name)} (${escapeHtml(d.ticker)})</a></td>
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
  title: "Portfel inwestycyjny GPW — śledzenie zysków — WIGmarkets.pl",
  description:
    "Monitoruj swój portfel akcji GPW, surowców i walut w czasie rzeczywistym. Śledź wycenę pozycji, zysk i zmianę dzienną.",
  url: `${SITE_URL}/portfolio`,
  bodyHtml: `
    <h1>Portfel inwestycyjny GPW</h1>
    <p>Narzędzie do śledzenia własnego portfela akcji GPW, surowców i par walutowych w czasie rzeczywistym — wycena pozycji, zysk/strata oraz udział w portfelu zapisywane lokalnie w przeglądarce.</p>
    <ul>
      <li><a href="${SITE_URL}/">Przeglądaj notowania ${GPW_COMPANIES.length} spółek GPW</a></li>
      <li><a href="${SITE_URL}/dywidendy">Sprawdź kalendarz dywidend GPW</a></li>
      <li><a href="${SITE_URL}/rankingi">Zobacz rankingi spółek GPW</a></li>
    </ul>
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
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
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
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: TAX_CALC_SEO.h1, item: taxCalcUrl },
      ],
    },
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; ${escapeHtml(TAX_CALC_SEO.h1)}</p>
    <article>
      <h1>${escapeHtml(TAX_CALC_SEO.h1)}</h1>
      <p>${escapeHtml(TAX_CALC_SEO.description)} Aktualizacja parametrów podatkowych: ${escapeHtml(TAX_CONFIG.lastUpdated)}.</p>

      <section>
        <h2>Oficjalne limity IKE, IKZE i OKI (2026 i 2027)</h2>
        <table>
          <thead>
            <tr><th>Konto / Parametr</th><th>2026</th><th>2027</th></tr>
          </thead>
          <tbody>
            <tr><td>IKE — roczny limit wpłat</td><td>${fmtNum(lim2026.ike, 0)} zł</td><td>${fmtNum(lim2027.ike, 0)} zł</td></tr>
            <tr><td>IKZE — limit podstawowy (etat)</td><td>${fmtNum(lim2026.ikzeStandard, 0)} zł</td><td>${fmtNum(lim2027.ikzeStandard, 2)} zł</td></tr>
            <tr><td>IKZE — limit JDG (działalność gospodarcza)</td><td>${fmtNum(lim2026.ikzeJdg, 0)} zł</td><td>${fmtNum(lim2027.ikzeJdg, 2)} zł</td></tr>
            <tr><td>OKI — kwota wolna od podatku od aktywów</td><td>Brak (start 01.01.2027)</td><td>${fmtNum(lim2027.okiTaxFree, 0)} zł (w tym ${fmtNum(lim2027.okiSavingsSubLimit, 0)} zł część bezpieczna)</td></tr>
            <tr><td>OKI — stawka podatku od nadwyżki ponad limit</td><td>—</td><td>0,85% rocznie (w 2027 r.)</td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Przykładowa symulacja podatkowa (${fmtNum(DEFAULT_CALCULATOR_INPUTS.initialCapital, 0)} zł start, ${fmtNum(DEFAULT_CALCULATOR_INPUTS.monthlyContribution, 0)} zł/mies., ${DEFAULT_CALCULATOR_INPUTS.years} lat, ${DEFAULT_CALCULATOR_INPUTS.annualReturnPct}%/rok)</h2>
        <p>Łącznie wpłacony kapitał własny: <strong>${fmtNum(simPit12.totalContributed, 0)} zł</strong>.</p>
        <table>
          <thead>
            <tr><th>Konto</th><th>Końcowa kwota netto (PIT 12%)</th><th>Różnica vs zwykłe konto (PIT 12%)</th><th>Końcowa kwota netto (PIT 32%)</th><th>Różnica vs zwykłe konto (PIT 32%)</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Zwykłe konto maklerskie (19% Belki)</td>
              <td>${fmtNum(simPit12.accounts.standard.netFinal, 0)} zł</td>
              <td>0 zł</td>
              <td>${fmtNum(simPit32.accounts.standard.netFinal, 0)} zł</td>
              <td>0 zł</td>
            </tr>
            <tr>
              <td>IKE</td>
              <td>${fmtNum(simPit12.accounts.ike.netFinal, 0)} zł</td>
              <td>+${fmtNum(simPit12.accounts.ike.taxSavedVsStandard, 0)} zł</td>
              <td>${fmtNum(simPit32.accounts.ike.netFinal, 0)} zł</td>
              <td>+${fmtNum(simPit32.accounts.ike.taxSavedVsStandard, 0)} zł</td>
            </tr>
            <tr>
              <td>IKZE (ze zwrotem PIT i 10% ryczałtem)</td>
              <td>${fmtNum(simPit12.accounts.ikze.netFinal, 0)} zł</td>
              <td>${simPit12.accounts.ikze.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit12.accounts.ikze.taxSavedVsStandard, 0)} zł</td>
              <td>${fmtNum(simPit32.accounts.ikze.netFinal, 0)} zł</td>
              <td>${simPit32.accounts.ikze.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit32.accounts.ikze.taxSavedVsStandard, 0)} zł</td>
            </tr>
            <tr>
              <td>OKI 2027</td>
              <td>${fmtNum(simPit12.accounts.oki.netFinal, 0)} zł</td>
              <td>${simPit12.accounts.oki.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit12.accounts.oki.taxSavedVsStandard, 0)} zł</td>
              <td>${fmtNum(simPit32.accounts.oki.netFinal, 0)} zł</td>
              <td>${simPit32.accounts.oki.taxSavedVsStandard >= 0 ? "+" : ""}${fmtNum(simPit32.accounts.oki.taxSavedVsStandard, 0)} zł</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Porównanie 4 kont: Zwykłe konto vs IKE vs IKZE vs OKI 2027</h2>
        <table>
          <thead>
            <tr><th>Parametr</th><th>Zwykłe konto</th><th>IKE</th><th>IKZE</th><th>OKI 2027</th></tr>
          </thead>
          <tbody>
            ${COMPARISON_ROWS.map(
              (r) => `<tr>
                <td><strong>${escapeHtml(r.feature)}</strong></td>
                <td>${escapeHtml(r.standard)}</td>
                <td>${escapeHtml(r.ike)}</td>
                <td>${escapeHtml(r.ikze)}</td>
                <td>${escapeHtml(r.oki)}</td>
              </tr>`
            ).join("\n")}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Najczęściej zadawane pytania (FAQ)</h2>
        <dl>
          ${TAX_FAQ_ITEMS.map(
            (item) => `<dt>${escapeHtml(item.question)}</dt><dd>${escapeHtml(item.answer)}</dd>`
          ).join("\n")}
        </dl>
      </section>

      <section>
        <h2>Powiązane poradniki i narzędzia GPW</h2>
        <ul>
          <li><a href="${SITE_URL}/edukacja/ike-vs-ikze">IKE vs IKZE — co wybrać na GPW?</a></li>
          <li><a href="${SITE_URL}/edukacja/podatek-belki-pit-38">Podatek Belki i rozliczenie PIT-38</a></li>
          <li><a href="${SITE_URL}/dywidendy">Kalendarz i kalkulator dywidend GPW</a></li>
          <li><a href="${SITE_URL}/rankingi/najwyzsze-dywidendy">Ranking spółek o najwyższej stopie dywidendy na GPW</a></li>
          <li><a href="${SITE_URL}/">Notowania ${GPW_COMPANIES.length} spółek GPW na żywo</a></li>
        </ul>
      </section>
    </article>
  `,
});
writeOut("kalkulator-ike-ikze-oki/index.html", taxCalcHtml);

// ── 5c. Daily GPW session recaps (/podsumowanie-sesji & /podsumowanie-sesji/:date)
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
  title: "Podsumowanie sesji GPW — archiwum sesji — WIGmarkets.pl",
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
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Podsumowanie sesji GPW", item: `${SITE_URL}/podsumowanie-sesji` },
      ],
    },
  ],
  bodyHtml: `
    <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; Podsumowanie sesji GPW</p>
    <h1>Podsumowanie sesji GPW — archiwum raportów dziennych</h1>
    <p>Codzienne raporty z zamknięcia Giełdy Papierów Wartościowych w Warszawie: zmiany głównych indeksów (WIG20, WIG, mWIG40, sWIG80), szerokość rynku, najsilniejsze i najsłabsze spółki oraz liderzy obrotów.</p>
    ${
      sortedSessions.length > 0
        ? `<table>
            <thead>
              <tr><th>Data</th><th>Raport</th><th>WIG20</th><th>WIG</th><th>mWIG40</th><th>sWIG80</th></tr>
            </thead>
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
for (const entry of sortedSessions) {
  const sessionFilePath = path.join(ROOT, "src", "content", "sesje", `${entry.date}.json`);
  if (!fs.existsSync(sessionFilePath)) continue;
  const session = JSON.parse(fs.readFileSync(sessionFilePath, "utf8"));
  const pageUrl = `${SITE_URL}/podsumowanie-sesji/${session.date}`;

  const sessionJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: session.title,
      description: session.metaDescription,
      url: pageUrl,
      image: DEFAULT_OG_IMAGE,
      datePublished: session.generatedAt || `${session.date}T17:20:00+01:00`,
      dateModified: session.generatedAt || `${session.date}T17:20:00+01:00`,
      inLanguage: "pl-PL",
      author: { "@type": "Organization", name: "Redakcja WIGmarkets" },
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Podsumowanie sesji", item: `${SITE_URL}/podsumowanie-sesji` },
        { "@type": "ListItem", position: 3, name: session.title, item: pageUrl },
      ],
    },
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
          <thead>
            <tr>
              <th>#</th><th>Spółka</th><th>Sektor</th><th>Kurs</th><th>Zmiana</th>
              ${includeTurnover ? "<th>Obrót</th><th>Wolumen</th>" : ""}
            </tr>
          </thead>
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

  const sessionHtml = renderBotHtml({
    title: session.metaTitle || `${session.title} — WIGmarkets.pl`,
    description: session.metaDescription,
    url: pageUrl,
    type: "article",
    jsonLd: sessionJsonLd,
    bodyHtml: `
      <p><a href="${SITE_URL}/">Strona główna</a> &rsaquo; <a href="${SITE_URL}/podsumowanie-sesji">Podsumowanie sesji</a> &rsaquo; ${escapeHtml(session.date)}</p>
      <article>
        <h1>${escapeHtml(session.title)}</h1>
        <p>${escapeHtml(session.metaDescription)}</p>

        <section>
          <h2>Główne indeksy GPW</h2>
          <table>
            <thead><tr><th>Indeks</th><th>Zamknięcie</th><th>Zmiana %</th><th>Zmiana pkt</th></tr></thead>
            <tbody>${idxRows}</tbody>
          </table>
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
            ? `<section><h2>Najczęściej zadawane pytania (FAQ)</h2><dl>${session.faq
                .map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`)
                .join("\n")}</dl></section>`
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

const analysisTickers = new Set(ANALYSES.map((a) => a.ticker));
const latestDividendByTicker = new Map();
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
      peers,
    })
  );
  stockJsonCount++;
}

for (const c of COMMODITIES) {
  writeOut(
    `data/stocks/${c.ticker}.json`,
    JSON.stringify({
      ticker: c.ticker,
      stooq: c.stooq,
      name: c.name,
      sector: c.sector || "Surowce",
      index: null,
      kind: "commodity",
      description: `Notowania surowca ${c.name} (${c.ticker}), wykres historyczny i zmiana dzienna na WIGmarkets.pl.`,
      founded: null,
      headquarters: null,
      indices: [],
      hasAnalysis: false,
      dividend: null,
      peers: [],
    })
  );
  stockJsonCount++;
}

for (const f of FOREX) {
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
      peers: [],
    })
  );
  stockJsonCount++;
}

// ── 7. E-E-A-T, Sectors, Compare, Currencies, Commodities, ETF, US, Bonds, Calculators, Calendars, PR ──
let extraPagesCount = 0;
function writeSeoPage(relPath, opts) {
  writeOut(relPath, renderBotHtml(opts));
  extraPagesCount++;
}

// E-E-A-T
writeSeoPage("o-nas/index.html", {
  title: "O WIGmarkets.pl — misja, standardy redakcyjne i źródła danych",
  description: PUBLISHER.mission,
  url: `${SITE_URL}/o-nas`,
  bodyHtml: `<h1>O portalu WIGmarkets.pl</h1><p>${escapeHtml(PUBLISHER.mission)}</p><p>${escapeHtml(PUBLISHER.editorialPolicy)}</p>`,
});
writeSeoPage("redakcja/index.html", {
  title: "Redakcja i autorzy WIGmarkets.pl — eksperci rynku kapitałowego",
  description: "Poznaj zespół redakcyjny WIGmarkets.pl.",
  url: `${SITE_URL}/redakcja`,
  bodyHtml: `<h1>Redakcja i autorzy WIGmarkets.pl</h1><ul>${AUTHORS.map(a => `<li><a href="${SITE_URL}/autor/${a.slug}"><strong>${escapeHtml(a.name)}</strong></a> — ${escapeHtml(a.role)}</li>`).join("")}</ul>`,
});
for (const a of AUTHORS) {
  writeSeoPage(`autor/${a.slug}.html`, {
    title: `${a.name} — ${a.role} | WIGmarkets.pl`,
    description: a.bio,
    url: `${SITE_URL}/autor/${a.slug}`,
    jsonLd: { "@context": "https://schema.org", "@type": "Person", name: a.name, jobTitle: a.role, url: `${SITE_URL}/autor/${a.slug}` },
    bodyHtml: `<h1>${escapeHtml(a.name)}</h1><p><strong>${escapeHtml(a.role)}</strong></p><p>${escapeHtml(a.bio)}</p>`,
  });
}
writeSeoPage("metodologia/index.html", {
  title: "Metodologia danych i wskaźników — WIGmarkets.pl",
  description: "Źródła danych GPW, NBP, GUS i wzory wskaźników P/E, P/B, ROE, RSI, SMA oraz GPW Fear & Greed Index.",
  url: `${SITE_URL}/metodologia`,
  bodyHtml: `<h1>Metodologia danych i wskaźników</h1><p>Notowania GPW, USA i ETF pobierane są przez proxy serwerowe; kursy średnie i kupna/sprzedaży z oficjalnego API NBP; komunikaty z ESPI/EBI.</p>`,
});
for (const [slug, title, body] of [
  ["kontakt", "Kontakt z redakcją — WIGmarkets.pl", `Kontakt: ${PUBLISHER.email}`],
  ["polityka-prywatnosci", "Polityka prywatności — WIGmarkets.pl", "WIGmarkets.pl zapisuje portfel, watchlistę i alerty lokalnie w pamięci przeglądarki (localStorage)."],
  ["regulamin", "Regulamin i zastrzeżenia prawne — WIGmarkets.pl", "Treści w serwisie mają charakter wyłącznie informacyjno-edukacyjny i nie stanowią rekomendacji inwestycyjnej."],
]) {
  writeSeoPage(`${slug}/index.html`, {
    title,
    description: body,
    url: `${SITE_URL}/${slug}`,
    bodyHtml: `<h1>${escapeHtml(title.split(" — ")[0])}</h1><p>${escapeHtml(body)}</p>`,
  });
}

// Sectors & Compare
const allSectors = getAllSectors();
writeSeoPage("sektory/index.html", {
  title: "Sektory GPW — przegląd branż i spółek giełdowych | WIGmarkets.pl",
  description: `Przegląd ${allSectors.length} sektorów GPW w Warszawie.`,
  url: `${SITE_URL}/sektory`,
  bodyHtml: `<h1>Sektory Giełdy Papierów Wartościowych (GPW)</h1><ul>${allSectors.map(s => `<li><a href="${SITE_URL}/sektory/${s.slug}">${escapeHtml(s.name)}</a> (${s.companies.length} spółek)</li>`).join("")}</ul>`,
});
for (const s of allSectors) {
  writeSeoPage(`sektory/${s.slug}.html`, {
    title: `Sektor ${s.name} GPW — lista spółek, kursy, wycena | WIGmarkets.pl`,
    description: s.description,
    url: `${SITE_URL}/sektory/${s.slug}`,
    bodyHtml: `<h1>Sektor ${escapeHtml(s.name)} — spółki GPW (${s.companies.length})</h1><p>${escapeHtml(s.description)}</p><ul>${s.companies.map(c => `<li><a href="${SITE_URL}/spolka/${c.ticker}">${escapeHtml(c.name)} (${c.ticker})</a></li>`).join("")}</ul>`,
  });
}

const COMPARE_PAIRS = [
  "pko-vs-peo", "pkn-vs-kgh", "cdr-vs-11b", "dnp-vs-zab",
  "lpp-vs-mdv", "ebp-vs-ing", "xtp-vs-gpw", "alr-vs-mbk",
  "pge-vs-tpe", "ale-vs-pzu", "acp-vs-cdr", "bdx-vs-dom",
];
const companyByTicker = new Map(GPW_COMPANIES.map(c => [c.ticker, c]));
writeSeoPage("porownaj/index.html", {
  title: "Porównywarka spółek GPW — zestawienie wskaźników 1 na 1 | WIGmarkets.pl",
  description: "Porównaj dwie dowolne spółki z GPW obok siebie.",
  url: `${SITE_URL}/porownaj`,
  bodyHtml: `<h1>Porównywarka spółek GPW</h1><ul>${COMPARE_PAIRS.map(p => `<li><a href="${SITE_URL}/porownaj/${p}">${p.toUpperCase()}</a></li>`).join("")}</ul>`,
});
for (const pair of COMPARE_PAIRS) {
  const [tA, tB] = pair.toUpperCase().split("-VS-");
  const cA = companyByTicker.get(tA);
  const cB = companyByTicker.get(tB);
  if (cA && cB) {
    writeSeoPage(`porownaj/${pair}.html`, {
      title: `${cA.name} (${cA.ticker}) vs ${cB.name} (${cB.ticker}) — porównanie spółek GPW | WIGmarkets.pl`,
      description: `Bezpośrednie porównanie akcji ${cA.name} (${cA.ticker}) i ${cB.name} (${cB.ticker}) na GPW.`,
      url: `${SITE_URL}/porownaj/${pair}`,
      bodyHtml: `<h1>${escapeHtml(cA.name)} (${cA.ticker}) vs ${escapeHtml(cB.name)} (${cB.ticker})</h1><p>Porównanie wyceny, sektora i indeksu: <a href="${SITE_URL}/spolka/${cA.ticker}">${escapeHtml(cA.name)}</a> vs <a href="${SITE_URL}/spolka/${cB.ticker}">${escapeHtml(cB.name)}</a>.</p>`,
    });
  }
}

// Currencies, Commodities, Screener
writeSeoPage("waluty/index.html", {
  title: "Kursy walut NBP i Forex — EUR, USD, CHF, GBP na żywo | WIGmarkets.pl",
  description: "Aktualne kursy walut w Polsce: oficjalna tabela A i C NBP, notowania Forex i kalkulator walutowy.",
  url: `${SITE_URL}/waluty`,
  bodyHtml: `<h1>Kursy walut NBP i rynek Forex</h1><ul>${CURRENCY_PAGES.map(c => `<li><a href="${SITE_URL}/waluty/${c.slug}">${escapeHtml(c.pairName)} — ${escapeHtml(c.name)}</a></li>`).join("")}</ul>`,
});
writeSeoPage("waluty/kursy-nbp.html", {
  title: "Kursy średnie NBP dzisiaj — Tabela A i Tabela C | WIGmarkets.pl",
  description: "Dzisiejsze oficjalne kursy średnie walut NBP.",
  url: `${SITE_URL}/waluty/kursy-nbp`,
  bodyHtml: `<h1>Oficjalne kursy walut NBP (Tabela A i C)</h1><p>Aktualna tabela kursów średnich Narodowego Banku Polskiego.</p>`,
});
writeSeoPage("waluty/kalkulator-walutowy.html", {
  title: "Kalkulator walutowy — przelicznik walut NBP i Forex | WIGmarkets.pl",
  description: "Przelicz EUR, USD, CHF, GBP i inne waluty na PLN według aktualnego kursu średniego NBP.",
  url: `${SITE_URL}/waluty/kalkulator-walutowy`,
  bodyHtml: `<h1>Kalkulator walutowy (kursy NBP)</h1><ul>${CURRENCY_CONVERSIONS.map(cv => `<li><a href="${SITE_URL}/waluty/przelicznik/${cv.slug}">${cv.amount} ${cv.code} na PLN</a></li>`).join("")}</ul>`,
});
for (const c of CURRENCY_PAGES) {
  writeSeoPage(`waluty/${c.slug}.html`, {
    title: c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}/waluty/${c.slug}`,
    bodyHtml: `<h1>${escapeHtml(c.name)} (${escapeHtml(c.pairName)}) — kurs na żywo i NBP</h1><p>${escapeHtml(c.description)}</p>`,
  });
}
for (const cv of CURRENCY_CONVERSIONS) {
  writeSeoPage(`waluty/przelicznik/${cv.slug}.html`, {
    title: `Ile to ${cv.amount} ${cv.code} na PLN? Przelicznik ${cv.code}/PLN | WIGmarkets.pl`,
    description: `Sprawdź ile złotych kosztuje ${cv.amount} ${cv.code} według aktualnego kursu średniego NBP i Forex.`,
    url: `${SITE_URL}/waluty/przelicznik/${cv.slug}`,
    bodyHtml: `<h1>${cv.amount} ${cv.code} na PLN — przelicznik walutowy</h1><p>Aktualny przelicznik ${cv.amount} ${cv.code} na polskie złote.</p>`,
  });
}
writeSeoPage("surowce/index.html", {
  title: "Surowce — notowania złota, srebra, ropy WTI, gazu i miedzi | WIGmarkets.pl",
  description: "Aktualne ceny surowców na rynkach światowych: złoto, srebro, ropa WTI, gaz ziemny i miedź.",
  url: `${SITE_URL}/surowce`,
  bodyHtml: `<h1>Notowania surowców na żywo</h1><ul>${COMMODITY_PAGES.map(c => `<li><a href="${SITE_URL}/surowce/${c.slug}">${escapeHtml(c.name)} (${c.ticker})</a></li>`).join("")}</ul>`,
});
for (const c of COMMODITY_PAGES) {
  writeSeoPage(`surowce/${c.slug}.html`, {
    title: c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}/surowce/${c.slug}`,
    bodyHtml: `<h1>${escapeHtml(c.name)} (${c.ticker}) — cena i wykres na żywo</h1><p>${escapeHtml(c.description)}</p>`,
  });
}
writeSeoPage("screener/index.html", {
  title: "Screener akcji GPW — filtruj spółki po P/E, dywidendzie, RSI i kapitalizacji | WIGmarkets.pl",
  description: `Zaawansowany skaner ${GPW_COMPANIES.length} spółek GPW.`,
  url: `${SITE_URL}/screener`,
  bodyHtml: `<h1>Screener spółek GPW</h1><p>Filtruj ${GPW_COMPANIES.length} spółek GPW według P/E, stopy dywidendy, kapitalizacji i RSI(14).</p>`,
});

// ESPI & Editorial News
writeSeoPage("espi/index.html", {
  title: "Komunikaty ESPI i EBI GPW — raporty bieżące spółek | WIGmarkets.pl",
  description: "Oficjalne komunikaty ESPI i EBI spółek notowanych na GPW w Warszawie.",
  url: `${SITE_URL}/espi`,
  bodyHtml: `<h1>Komunikaty ESPI / EBI — raporty bieżące GPW</h1><p>Bieżący strumień raportów spółek GPW.</p>`,
});
for (const art of EDITORIAL_NEWS) {
  const author = getAuthorBySlug(art.authorSlug);
  const img = `${SITE_URL}/api/og?type=article&title=${encodeURIComponent(art.title)}&category=${encodeURIComponent(art.category)}`;
  writeSeoPage(`wiadomosci/${art.slug}.html`, {
    title: `${art.title} | WIGmarkets.pl`,
    description: art.summary,
    url: `${SITE_URL}/wiadomosci/${art.slug}`,
    image: img,
    type: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: art.title,
      description: art.summary,
      image: img,
      datePublished: art.publishedAt,
      dateModified: art.publishedAt,
      author: { "@type": "Person", name: author.name, url: `${SITE_URL}/autor/${author.slug}` },
      publisher: { "@type": "Organization", name: "WIGmarkets.pl", url: SITE_URL },
    },
    bodyHtml: `<h1>${escapeHtml(art.title)}</h1><p>${escapeHtml(art.summary)}</p>${art.paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join("")}`,
  });
}

// ETF, US Stocks, Bonds, Personal Finance
writeSeoPage("etf/index.html", {
  title: "Fundusze ETF dla Polaków — VWCE, CSPX, SXR8, Beta ETF GPW | WIGmarkets.pl",
  description: `Baza ${ETFS.length} najpopularniejszych funduszy ETF UCITS i Beta ETF na GPW.`,
  url: `${SITE_URL}/etf`,
  bodyHtml: `<h1>Fundusze ETF — UCITS i GPW Beta ETF (${ETFS.length})</h1><ul>${ETFS.map(e => `<li><a href="${SITE_URL}/etf/${e.slug}">${escapeHtml(e.ticker)} — ${escapeHtml(e.name)}</a> (TER ${e.ter}%)</li>`).join("")}</ul>`,
});
for (const e of ETFS) {
  writeSeoPage(`etf/${e.slug}.html`, {
    title: `${e.ticker} — ${e.name} | kurs, TER, ISIN | WIGmarkets.pl`,
    description: e.description,
    url: `${SITE_URL}/etf/${e.slug}`,
    bodyHtml: `<h1>${escapeHtml(e.name)} (${e.ticker})</h1><p>${escapeHtml(e.description)}</p><p>ISIN: ${e.isin} · TER: ${e.ter}% · Indeks: ${escapeHtml(e.indexTracked)}</p>`,
  });
}
writeSeoPage("akcje-usa/index.html", {
  title: "Akcje USA i światowe (S&P 500, Nasdaq) — kursy na żywo | WIGmarkets.pl",
  description: `Notowania ${US_STOCKS.length} najpopularniejszych akcji z USA i Europy po polsku.`,
  url: `${SITE_URL}/akcje-usa`,
  bodyHtml: `<h1>Akcje USA i spółki globalne (${US_STOCKS.length})</h1><ul>${US_STOCKS.map(s => `<li><a href="${SITE_URL}/akcje-usa/${s.ticker}">${escapeHtml(s.name)} (${s.ticker})</a> — ${escapeHtml(s.exchange)}</li>`).join("")}</ul>`,
});
for (const s of US_STOCKS) {
  writeSeoPage(`akcje-usa/${s.ticker}.html`, {
    title: `${s.name} (${s.ticker}) — kurs akcji USA, wykres i wycena | WIGmarkets.pl`,
    description: `Aktualny kurs akcji ${s.name} (${s.ticker}) na giełdzie ${s.exchange} w USD i PLN.`,
    url: `${SITE_URL}/akcje-usa/${s.ticker}`,
    bodyHtml: `<h1>${escapeHtml(s.name)} (${s.ticker}) — kurs akcji i analiza</h1><p>Giełda: ${escapeHtml(s.exchange)} · Sektor: ${escapeHtml(s.sector)}</p>`,
  });
}
writeSeoPage("obligacje/index.html", {
  title: "Obligacje Skarbowe 2026/2027 — EDO, COI, TOS, ROR oprocentowanie | WIGmarkets.pl",
  description: "Zestawienie detalicznych obligacji Skarbu Państwa.",
  url: `${SITE_URL}/obligacje`,
  bodyHtml: `<h1>Detaliczne Obligacje Skarbowe</h1><ul>${TREASURY_BONDS.map(b => `<li><a href="${SITE_URL}/obligacje/${b.series}">${escapeHtml(b.name)}</a> — ${b.firstYearRate}%</li>`).join("")}</ul>`,
});
for (const b of TREASURY_BONDS) {
  writeSeoPage(`obligacje/${b.series}.html`, {
    title: `${b.code} — ${b.name} | oprocentowanie, zasady, kalkulator | WIGmarkets.pl`,
    description: b.description,
    url: `${SITE_URL}/obligacje/${b.series}`,
    bodyHtml: `<h1>${escapeHtml(b.name)}</h1><p>${escapeHtml(b.description)}</p>`,
  });
}
writeSeoPage("finanse-osobiste/index.html", {
  title: "Finanse osobiste — stopy NBP, WIBOR, lokaty i obligacje | WIGmarkets.pl",
  description: "Aktualne stopy procentowe NBP, WIBOR 3M/6M, POLSTR i porównanie bezpiecznego oszczędzania.",
  url: `${SITE_URL}/finanse-osobiste`,
  bodyHtml: `<h1>Finanse osobiste — stopy NBP, WIBOR i oszczędzanie</h1><ul>${PERSONAL_FINANCE_DATA.nbpRates.map(r => `<li>${escapeHtml(r.name)}: ${r.value}%</li>`).join("")}</ul>`,
});

// Calculators Hub & 7 Calculators
writeSeoPage("kalkulatory/index.html", {
  title: "Kalkulatory finansowe i giełdowe — IKE, obligacje, kredyt, PIT-38 | WIGmarkets.pl",
  description: `Zestaw ${CALCULATORS_CATALOG.length} darmowych kalkulatorów inwestora i finansów osobistych.`,
  url: `${SITE_URL}/kalkulatory`,
  bodyHtml: `<h1>Kalkulatory finansowe i inwestycyjne</h1><ul>${CALCULATORS_CATALOG.map(c => `<li><a href="${SITE_URL}${c.path}">${escapeHtml(c.title)}</a> — ${escapeHtml(c.shortDesc)}</li>`).join("")}</ul>`,
});
for (const c of CALCULATORS_CATALOG) {
  if (c.slug === "ike-ikze-oki") continue;
  writeSeoPage(`kalkulatory/${c.slug}.html`, {
    title: c.seoTitle,
    description: c.seoDescription,
    url: `${SITE_URL}${c.path}`,
    jsonLd: { "@context": "https://schema.org", "@type": "WebApplication", name: c.title, url: `${SITE_URL}${c.path}`, applicationCategory: "FinanceApplication" },
    bodyHtml: `<h1>${escapeHtml(c.title)}</h1><p>${escapeHtml(c.shortDesc)}</p>`,
  });
}

// Calendars & Annual Dividends
writeSeoPage("kalendarz-wynikow/index.html", {
  title: "Kalendarz wyników finansowych GPW i USA — terminy raportów | WIGmarkets.pl",
  description: "Harmonogram publikacji raportów kwartalnych i rocznych GPW i USA.",
  url: `${SITE_URL}/kalendarz-wynikow`,
  bodyHtml: `<h1>Kalendarz wyników finansowych GPW i USA</h1><ul>${EARNINGS_CALENDAR.map(e => `<li>${e.date}: ${escapeHtml(e.ticker)} (${e.symbol}) — ${escapeHtml(e.report)}</li>`).join("")}</ul>`,
});
writeSeoPage("kalendarz-makro/index.html", {
  title: "Kalendarz makroekonomiczny — decyzje RPP, Fed, EBC, inflacja CPI | WIGmarkets.pl",
  description: "Posiedzenia RPP, FOMC, EBC oraz odczyty inflacji CPI.",
  url: `${SITE_URL}/kalendarz-makro`,
  bodyHtml: `<h1>Kalendarz makroekonomiczny</h1><ul>${MACRO_CALENDAR.map(m => `<li>${m.date} (${escapeHtml(m.region)}): ${escapeHtml(m.event)}</li>`).join("")}</ul>`,
});
writeSeoPage("ipo/index.html", {
  title: "Kalendarz IPO GPW — debiuty giełdowe w Warszawie | WIGmarkets.pl",
  description: "Przegląd debiutów giełdowych IPO na GPW w Warszawie.",
  url: `${SITE_URL}/ipo`,
  bodyHtml: `<h1>Kalendarz IPO i debiuty na GPW</h1><ul>${IPO_CALENDAR.map(i => `<li>${escapeHtml(i.company)} (${i.ticker}) — ${i.year} (${escapeHtml(i.ipoPrice)})</li>`).join("")}</ul>`,
});
for (const yr of ["2025", "2026", "2027"]) {
  const yrDivs = activeDividends.filter(d => String(d.exDate).startsWith(yr));
  writeSeoPage(`dywidendy/${yr}.html`, {
    title: `Kalendarz dywidend GPW ${yr} — terminy i stopy wypłat | WIGmarkets.pl`,
    description: `Wypłaty dywidend spółek GPW w ${yr} roku.`,
    url: `${SITE_URL}/dywidendy/${yr}`,
    bodyHtml: `<h1>Kalendarz dywidend GPW ${yr}</h1><p>Liczba wypłat w zestawie dla roku ${yr}: ${yrDivs.length}.</p><ul>${yrDivs.slice(0, 40).map(d => `<li><a href="${SITE_URL}/spolka/${d.ticker}">${escapeHtml(d.name)} (${d.ticker})</a>: ${fmtNum(d.divPerShare, 2)} zł (${fmtNum(d.divYield, 1)}%), ex-date ${d.exDate}</li>`).join("")}</ul>`,
  });
}

// Widgets & Digital PR Reports
writeSeoPage("widgety/index.html", {
  title: "Darmowe widgety giełdowe na stronę i bloga | WIGmarkets.pl",
  description: "Osadź bezpłatny widget GPW Fear & Greed Index lub Heatmapę GPW.",
  url: `${SITE_URL}/widgety`,
  bodyHtml: `<h1>Darmowe widgety GPW dla blogów i portali</h1><p>Konfigurator kodu iframe dla Fear &amp; Greed Index oraz Heatmapy GPW.</p>`,
});
const reportsList = getReports();
writeSeoPage("raporty/index.html", {
  title: "Raporty rynkowe GPW — dane, statystyki i opracowania | WIGmarkets.pl",
  description: "Autorskie raporty danych z polskiego rynku akcji.",
  url: `${SITE_URL}/raporty`,
  bodyHtml: `<h1>Raporty rynkowe WIGmarkets.pl</h1><ul>${reportsList.map(r => `<li><a href="${SITE_URL}/raporty/${r.slug}">${escapeHtml(r.title)}</a></li>`).join("")}</ul>`,
});
for (const r of reportsList) {
  writeSeoPage(`raporty/${r.slug}.html`, {
    title: `${r.title} | WIGmarkets.pl`,
    description: r.summary,
    url: `${SITE_URL}/raporty/${r.slug}`,
    type: "article",
    bodyHtml: `<h1>${escapeHtml(r.title)}</h1><p>${escapeHtml(r.summary)}</p><ul>${r.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`,
  });
}

// ── 8. Multi-file Sitemap XML generation (written to public/ and dist/) ──────
const TODAY_ISO = new Date().toISOString().slice(0, 10);
function buildUrlSetXml(entries) {
  const urls = entries.map(e => `  <url>
    <loc>${escapeHtml(e.loc)}</loc>
    <lastmod>${escapeHtml(e.lastmod || TODAY_ISO)}</lastmod>
    <changefreq>${escapeHtml(e.changefreq || "weekly")}</changefreq>
    <priority>${escapeHtml(String(e.priority || "0.7"))}</priority>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function writeSitemapFile(filename, xmlContent) {
  fs.writeFileSync(path.join(ROOT, "public", filename), xmlContent, "utf8");
  const distDir = path.join(ROOT, "dist");
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, filename), xmlContent, "utf8");
  }
}

const coreEntries = [
  { loc: `${SITE_URL}/`, lastmod: TODAY_ISO, changefreq: "daily", priority: "1.0" },
  { loc: `${SITE_URL}/heatmapa`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/screener`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/fear-greed`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" },
  { loc: `${SITE_URL}/wiadomosci`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/espi`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/dywidendy`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/dywidendy/2025`, lastmod: "2026-06-01", changefreq: "monthly", priority: "0.7" },
  { loc: `${SITE_URL}/dywidendy/2026`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/dywidendy/2027`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/kalendarz-wynikow`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/kalendarz-makro`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/ipo`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.7" },
  { loc: `${SITE_URL}/kalkulatory`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.9" },
  ...CALCULATORS_CATALOG.map(c => ({ loc: `${SITE_URL}${c.path}`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.9" })),
  { loc: `${SITE_URL}/sektory`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  ...allSectors.map(s => ({ loc: `${SITE_URL}/sektory/${s.slug}`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.7" })),
  { loc: `${SITE_URL}/porownaj`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.7" },
  ...COMPARE_PAIRS.map(p => ({ loc: `${SITE_URL}/porownaj/${p}`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.7" })),
  { loc: `${SITE_URL}/analizy`, lastmod: "2026-02-26", changefreq: "weekly", priority: "0.8" },
  { loc: `${SITE_URL}/raporty`, lastmod: "2026-12-10", changefreq: "monthly", priority: "0.8" },
  ...reportsList.map(r => ({ loc: `${SITE_URL}/raporty/${r.slug}`, lastmod: r.publishedAt, changefreq: "monthly", priority: "0.8" })),
  { loc: `${SITE_URL}/widgety`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.7" },
  { loc: `${SITE_URL}/portfolio`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.5" },
  { loc: `${SITE_URL}/o-nas`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.6" },
  { loc: `${SITE_URL}/redakcja`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.6" },
  ...AUTHORS.map(a => ({ loc: `${SITE_URL}/autor/${a.slug}`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.6" })),
  { loc: `${SITE_URL}/metodologia`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.6" },
  { loc: `${SITE_URL}/kontakt`, lastmod: TODAY_ISO, changefreq: "yearly", priority: "0.4" },
  { loc: `${SITE_URL}/polityka-prywatnosci`, lastmod: TODAY_ISO, changefreq: "yearly", priority: "0.3" },
  { loc: `${SITE_URL}/regulamin`, lastmod: TODAY_ISO, changefreq: "yearly", priority: "0.3" },
];

const stockEntries = [
  ...GPW_COMPANIES.map(c => ({ loc: `${SITE_URL}/spolka/${c.ticker}`, lastmod: TODAY_ISO, changefreq: "daily", priority: c.index === "WIG20" ? "0.9" : "0.7" })),
  ...ANALYSES.map(a => ({ loc: `${SITE_URL}/spolka/${a.ticker}/analiza`, lastmod: a.updatedAt || a.publishedAt, changefreq: "monthly", priority: "0.8" })),
];

const top60Stocks = GPW_COMPANIES.filter(c => c.index === "WIG20" || c.index === "mWIG40").slice(0, 60);
const stockSubEntries = [];
for (const c of top60Stocks) {
  for (const sub of ["dywidenda", "wyniki-finansowe", "analiza-techniczna", "wiadomosci"]) {
    stockSubEntries.push({ loc: `${SITE_URL}/spolka/${c.ticker}/${sub}`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.7" });
  }
}

const marketEntries = [
  { loc: `${SITE_URL}/indeksy`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" },
  ...INDICES_META.map(i => ({ loc: `${SITE_URL}/indeksy/${i.slug}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" })),
  { loc: `${SITE_URL}/rankingi`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" },
  ...RANKINGS.map(r => ({ loc: `${SITE_URL}/rankingi/${r.slug}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" })),
  { loc: `${SITE_URL}/waluty`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/waluty/kursy-nbp`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  { loc: `${SITE_URL}/waluty/kalkulator-walutowy`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.9" },
  ...CURRENCY_PAGES.map(c => ({ loc: `${SITE_URL}/waluty/${c.slug}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" })),
  ...CURRENCY_CONVERSIONS.map(cv => ({ loc: `${SITE_URL}/waluty/przelicznik/${cv.slug}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.7" })),
  { loc: `${SITE_URL}/surowce`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" },
  ...COMMODITY_PAGES.map(c => ({ loc: `${SITE_URL}/surowce/${c.slug}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" })),
  { loc: `${SITE_URL}/etf`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.9" },
  ...ETFS.map(e => ({ loc: `${SITE_URL}/etf/${e.slug}`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" })),
  { loc: `${SITE_URL}/akcje-usa`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.9" },
  ...US_STOCKS.map(s => ({ loc: `${SITE_URL}/akcje-usa/${s.ticker}`, lastmod: TODAY_ISO, changefreq: "daily", priority: "0.8" })),
  { loc: `${SITE_URL}/obligacje`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.9" },
  ...TREASURY_BONDS.map(b => ({ loc: `${SITE_URL}/obligacje/${b.series}`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.8" })),
  { loc: `${SITE_URL}/finanse-osobiste`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
];

const eduEntries = [
  { loc: `${SITE_URL}/edukacja`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  ...Object.keys(CATEGORY_INFO).map(k => ({ loc: `${SITE_URL}/edukacja/${k}`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.7" })),
  ...articlesMeta.map(a => ({ loc: `${SITE_URL}/edukacja/${a.slug}`, lastmod: a.updatedDate || a.publishDate || TODAY_ISO, changefreq: "monthly", priority: "0.8" })),
  { loc: `${SITE_URL}/edukacja/slowniczek`, lastmod: TODAY_ISO, changefreq: "weekly", priority: "0.8" },
  ...glossary.map(g => ({ loc: `${SITE_URL}/edukacja/slowniczek/${g.slug}`, lastmod: TODAY_ISO, changefreq: "monthly", priority: "0.7" })),
];

const newsXmlItems = [
  ...EDITORIAL_NEWS.map(n => `  <url>
    <loc>${escapeHtml(`${SITE_URL}/wiadomosci/${n.slug}`)}</loc>
    <lastmod>${n.publishedAt.slice(0, 10)}</lastmod>
    <news:news>
      <news:publication><news:name>WIGmarkets.pl</news:name><news:language>pl</news:language></news:publication>
      <news:publication_date>${escapeHtml(n.publishedAt)}</news:publication_date>
      <news:title>${escapeHtml(n.title)}</news:title>
    </news:news>
  </url>`),
  `  <url><loc>${SITE_URL}/podsumowanie-sesji</loc><lastmod>${TODAY_ISO}</lastmod></url>`,
  ...sortedSessions.map(s => `  <url>
    <loc>${escapeHtml(`${SITE_URL}/podsumowanie-sesji/${s.date}`)}</loc>
    <lastmod>${escapeHtml(s.date)}</lastmod>
    <news:news>
      <news:publication><news:name>WIGmarkets.pl</news:name><news:language>pl</news:language></news:publication>
      <news:publication_date>${escapeHtml(`${s.date}T17:20:00+01:00`)}</news:publication_date>
      <news:title>${escapeHtml(s.title)}</news:title>
    </news:news>
  </url>`),
].join("\n");
const newsSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${newsXmlItems}\n</urlset>\n`;

writeSitemapFile("sitemap-core.xml", buildUrlSetXml(coreEntries));
writeSitemapFile("sitemap-spolki.xml", buildUrlSetXml(stockEntries));
writeSitemapFile("sitemap-spolki-sub.xml", buildUrlSetXml(stockSubEntries));
writeSitemapFile("sitemap-rynki.xml", buildUrlSetXml(marketEntries));
writeSitemapFile("sitemap-edukacja.xml", buildUrlSetXml(eduEntries));
writeSitemapFile("sitemap-news.xml", newsSitemapXml);

const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${SITE_URL}/sitemap-core.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-spolki.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-spolki-sub.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-rynki.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-edukacja.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
  <sitemap><loc>${SITE_URL}/sitemap-news.xml</loc><lastmod>${TODAY_ISO}</lastmod></sitemap>
</sitemapindex>
`;
writeSitemapFile("sitemap.xml", sitemapIndexXml);

const totalSitemapUrls = coreEntries.length + stockEntries.length + stockSubEntries.length + marketEntries.length + eduEntries.length + EDITORIAL_NEWS.length + sortedSessions.length + 1;

console.log(
  `[generate-bot-pages] Generated SEO assets in dist/_seo/: ${articlesMeta.length} articles, ${glossary.length} glossary terms, ${ANALYSES.length} analyses, ${sessionCount} session recaps, ${stockJsonCount} instrument metadata files, ${extraPagesCount} expansion pages, ${totalSitemapUrls} sitemap URLs.`
);
