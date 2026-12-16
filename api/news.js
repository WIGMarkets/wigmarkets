import { promises as fsp } from 'fs';
import path from 'path';
import { parseStringPromise } from 'xml2js';
import { GPW_COMPANIES } from '../src/data/gpw-companies.js';

function slugifyEspi(str) {
  return String(str || 'espi')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function matchCompanyTicker(title = '') {
  const upper = title.toUpperCase();
  for (const c of GPW_COMPANIES) {
    const cleanName = c.name.replace(/\s+S\.?A\.?$/i, '').trim().toUpperCase();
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
      headers: { 'User-Agent': 'WIGmarkets-ESPI-Reader/1.0' },
    });
    if (!res.ok) return null;
    const xml = await res.text();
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
  res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=3600');
  const tickerFilter = (req.query?.ticker || '').toUpperCase();
  const limit = Math.min(50, Math.max(1, parseInt(req.query?.limit || '25', 10) || 25));

  let rawItems = await fetchRssXml('https://www.bankier.pl/rss/espi.xml');
  if (!rawItems || rawItems.length === 0) {
    rawItems = await fetchRssXml('https://news.google.com/rss/search?q=ESPI+GPW+raport+bie%C5%BC%C4%85cy&hl=pl&gl=PL&ceid=PL:pl');
  }

  let items = (rawItems || []).map((it, idx) => {
    const title = String(it.title || '').trim();
    const pubDate = it.pubDate ? new Date(it.pubDate) : new Date();
    const dateISO = isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();
    const ticker = matchCompanyTicker(title);
    const id = `${dateISO.slice(0, 10)}-${idx + 1}`;
    return {
      id,
      slug: `${id}-${slugifyEspi(title)}`,
      title,
      description: String(it.description || '').replace(/<[^>]*>/g, '').trim(),
      link: String(it.link || ''),
      ticker,
      dateISO,
      dateFormatted: pubDate.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      category: /dywidend/i.test(title) ? 'Dywidenda' : /wynik|raport okresowy|skonsolidowan/i.test(title) ? 'Wyniki' : /akcjonariusz|zawiadomienie|transakcj/i.test(title) ? 'Akcjonariat' : 'Raport bieżący',
    };
  });

  if (tickerFilter) {
    items = items.filter((x) => x.ticker === tickerFilter || x.title.toUpperCase().includes(tickerFilter));
  }

  return res.status(200).json({
    items: items.slice(0, limit),
    total: items.length,
    updatedAt: new Date().toISOString(),
  });
}

export default async function handler(req, res) {
  if (req.query?.type === 'espi') {
    return handleEspi(req, res);
  }
  try {
    const newsPath = path.join(process.cwd(), 'data', 'news.json');

    let raw;
    try {
      raw = JSON.parse(await fsp.readFile(newsPath, 'utf-8'));
    } catch {
      return res.status(200).json({ articles: [], updatedAt: null });
    }

    // Support both new format { articles, updatedAt } and legacy array format
    const articles = Array.isArray(raw) ? raw : (raw.articles || []);
    const updatedAt = raw.updatedAt || (await fsp.stat(newsPath)).mtime.toISOString();

    const { source, days, limit, q } = req.query;

    let filtered = articles;

    if (q) {
      const needle = q.toLowerCase();
      filtered = filtered.filter(a =>
        (a.title || '').toLowerCase().includes(needle) ||
        (a.description || '').toLowerCase().includes(needle)
      );
    }

    if (source) {
      filtered = filtered.filter(a => a.source.toLowerCase().includes(source.toLowerCase()));
    }

    if (days) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - parseInt(days));
      filtered = filtered.filter(a => new Date(a.dateISO) >= cutoff);
    }

    if (limit) {
      filtered = filtered.slice(0, parseInt(limit));
    }

    res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=3600');
    res.json({
      articles: filtered,
      total: filtered.length,
      updatedAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
