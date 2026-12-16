import { promises as fsp } from "fs";
import path from "path";
import { parseStringPromise } from "xml2js";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { singleParam, safeHttpUrl } from "./_validate.js";

const MAX_XML_BYTES = 1_500_000;

function slugifyEspi(str) {
  return String(str || "espi")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function matchCompanyTicker(title = "") {
  const upper = title.toUpperCase();
  for (const c of GPW_COMPANIES) {
    const cleanName = c.name.replace(/\s+S\.?A\.?$/i, "").trim().toUpperCase();
    if (cleanName.length >= 4 && upper.includes(cleanName)) return c.ticker;
    if (new RegExp(`\\b${c.ticker}\\b`).test(upper)) return c.ticker;
  }
  return null;
}

async function fetchRssXml(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "WIGmarkets-ESPI-Reader/1.0" },
    });
    if (!res.ok) return null;
    const xml = (await res.text()).slice(0, MAX_XML_BYTES);
    const parsed = await parseStringPromise(xml, { explicitArray: false });
    const items = parsed?.rss?.channel?.item || [];
    return Array.isArray(items) ? items : [items];
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function handleEspi(req, res) {
  const tickerFilter = singleParam(req.query?.ticker).toUpperCase().slice(0, 12);
  const rawLimit = parseInt(singleParam(req.query?.limit) || "25", 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, rawLimit)) : 25;

  let sourceLabel = "Bankier.pl RSS (ESPI)";
  let rawItems = await fetchRssXml("https://www.bankier.pl/rss/espi.xml");
  if (!rawItems || rawItems.length === 0) {
    sourceLabel = "Google News RSS";
    rawItems = await fetchRssXml("https://news.google.com/rss/search?q=ESPI+GPW+raport+bie%C5%BC%C4%85cy&hl=pl&gl=PL&ceid=PL:pl");
  }

  // Zgodność z art. 99^7 PrAut: wyłącznie nagłówek + metadane + bezpośredni link https:// do źródła (bez kopiowania treści opisu)
  let items = (rawItems || []).map((it, idx) => {
    const title = String(it.title || "").replace(/<[^>]*>/g, "").trim();
    const link = safeHttpUrl(it.link);
    const pubDate = it.pubDate ? new Date(it.pubDate) : new Date();
    const dateISO = Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();
    const ticker = matchCompanyTicker(title);
    const id = `${dateISO.slice(0, 10)}-${idx + 1}`;
    return {
      id,
      slug: `${id}-${slugifyEspi(title)}`,
      title,
      description: "",
      link,
      source: sourceLabel,
      ticker,
      dateISO,
      dateFormatted: pubDate.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      category: /dywidend/i.test(title) ? "Dywidenda" : /wynik|raport okresowy|skonsolidowan/i.test(title) ? "Wyniki" : /akcjonariusz|zawiadomienie|transakcj/i.test(title) ? "Akcjonariat" : "Raport bieżący",
    };
  }).filter((item) => item.title && item.link);

  if (tickerFilter) {
    items = items.filter((x) => x.ticker === tickerFilter || x.title.toUpperCase().includes(tickerFilter));
  }

  if (items.length > 0) {
    res.setHeader("Cache-Control", "public, max-age=120, s-maxage=300, stale-while-revalidate=3600");
  } else {
    res.setHeader("Cache-Control", "no-store");
  }

  return res.status(200).json({
    items: items.slice(0, limit),
    total: items.length,
    updatedAt: new Date().toISOString(),
  });
}

export default async function handler(req, res) {
  if (singleParam(req.query?.type) === "espi") {
    return handleEspi(req, res);
  }
  try {
    const newsPath = path.join(process.cwd(), "data", "news.json");

    let raw;
    try {
      raw = JSON.parse(await fsp.readFile(newsPath, "utf-8"));
    } catch {
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json({ articles: [], updatedAt: null });
    }

    const rawArticles = Array.isArray(raw) ? raw : (raw.articles || []);
    const updatedAt = raw.updatedAt || (await fsp.stat(newsPath)).mtime.toISOString();

    // Enforce Art. 99^7 PrAut & XSS hygiene at serve-time as well
    let filtered = rawArticles
      .map((a) => ({
        ...a,
        link: safeHttpUrl(a.link),
        description: "",
        image: null,
      }))
      .filter((a) => a.title && a.link);

    const q = singleParam(req.query?.q);
    const source = singleParam(req.query?.source);
    const daysParam = singleParam(req.query?.days);
    const limitParam = singleParam(req.query?.limit);

    if (q) {
      const needle = q.toLowerCase();
      filtered = filtered.filter((a) => (a.title || "").toLowerCase().includes(needle));
    }

    if (source) {
      const srcNeedle = source.toLowerCase();
      filtered = filtered.filter((a) => String(a.source || "").toLowerCase().includes(srcNeedle));
    }

    if (daysParam) {
      const daysNum = parseInt(daysParam, 10);
      if (Number.isFinite(daysNum) && daysNum > 0) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - Math.min(365, daysNum));
        filtered = filtered.filter((a) => new Date(a.dateISO) >= cutoff);
      }
    }

    if (limitParam) {
      const limitNum = parseInt(limitParam, 10);
      if (Number.isFinite(limitNum) && limitNum > 0) {
        filtered = filtered.slice(0, Math.min(100, limitNum));
      }
    }

    res.setHeader("Cache-Control", "public, max-age=120, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).json({
      articles: filtered,
      total: filtered.length,
      updatedAt,
    });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ error: "News service temporarily unavailable" });
  }
}
