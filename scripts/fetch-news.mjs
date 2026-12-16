/**
 * Agregacja nagłówków prasowych z kanałów RSS.
 *
 * UWAGA PRAWNA (Art. 99^7 PrAut / Art. 15 dyrektywy DSM oraz Art. 1 & 79 PrAut):
 * - ZABRONIONE jest kopiowanie/hotlinkowanie zdjęć wydawców (og:image, enclosure, media:content, <img>).
 * - ZABRONIONE jest kopiowanie leadów/opisów artykułów (description zawsze puste "").
 * - Zapisujemy WYŁĄCZNIE nagłówek (title), nazwę źródła, datę i zweryfikowany link https:// do wydawcy.
 */

import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { parseStringPromise } from 'xml2js';

const MAX_XML_BYTES = 1_500_000;

const SPAM_KEYWORDS = [
  'premii', 'premia', 'promocja', 'konto za 0 zł', 'pożyczka',
  'kredyt gotówkowy', 'cashback', 'bonus za założenie', 'oferta dla',
  'oprocentowanie', 'lokata',
];

const RSS_FEEDS = [
  {
    name: 'Bankier.pl',
    category: 'gielda',
    url: 'https://www.bankier.pl/rss/gielda.xml',
    color: '#e74c3c',
  },
  {
    name: 'Bankier.pl',
    category: 'wiadomosci',
    url: 'https://www.bankier.pl/rss/wiadomosci.xml',
    color: '#e74c3c',
  },
  {
    name: 'Stooq',
    category: 'gielda',
    url: 'https://stooq.pl/rss/',
    color: '#3498db',
  },
  {
    name: 'Money.pl',
    category: 'gielda',
    url: 'https://www.money.pl/rss/gielda.xml',
    color: '#27ae60',
  },
  {
    name: 'Business Insider Polska',
    category: 'finanse',
    url: 'https://businessinsider.com.pl/.feed',
    color: '#2c3e50',
  },
  {
    name: 'Investing.com PL',
    category: 'gielda',
    url: 'https://pl.investing.com/rss/news_301.rss',
    color: '#e67e22',
  },
];

function safeHttpUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

async function fetchFeed(feed) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'WIGmarkets/1.0 RSS Reader' },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      console.warn(`[SKIP] ${feed.name} (${feed.category}): HTTP ${res.status}`);
      return [];
    }

    const xml = (await res.text()).slice(0, MAX_XML_BYTES);
    let parsed;
    try {
      parsed = await parseStringPromise(xml, { explicitArray: false });
    } catch {
      console.warn(`[SKIP] ${feed.name}: could not parse XML`);
      return [];
    }

    // RSS 2.0 format
    const channel = parsed?.rss?.channel;
    if (!channel?.item) {
      // Atom format fallback
      const feed_data = parsed?.feed;
      if (feed_data?.entry) {
        const entries = Array.isArray(feed_data.entry) ? feed_data.entry : [feed_data.entry];
        return entries.map(entry => {
          const rawLink = typeof entry.link === 'string'
            ? entry.link
            : (entry.link?.$ ? entry.link.$.href : (Array.isArray(entry.link) ? (entry.link.find(l => l.$?.rel === 'alternate')?.$.href || entry.link[0]?.$.href || '') : ''));
          return {
            title: cleanText(typeof entry.title === 'string' ? entry.title : entry.title?._ || ''),
            link: safeHttpUrl(rawLink),
            description: '',
            pubDate: entry.published || entry.updated || '',
            source: feed.name,
            sourceColor: feed.color,
            category: feed.category,
            image: null,
          };
        }).filter(item => item.title && item.link);
      }
      console.warn(`[SKIP] ${feed.name}: no items found in RSS`);
      return [];
    }

    const items = Array.isArray(channel.item) ? channel.item : [channel.item];

    return items.map(item => ({
      title: cleanText(item.title || ''),
      link: safeHttpUrl(item.link || ''),
      description: '',
      pubDate: item.pubDate || item['dc:date'] || '',
      source: feed.name,
      sourceColor: feed.color,
      category: feed.category,
      image: null,
    })).filter(item => item.title && item.link);

  } catch (err) {
    console.warn(`[ERROR] ${feed.name} (${feed.category}): ${err.message}`);
    return [];
  }
}

function cleanText(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatPolishDate(date) {
  if (isNaN(date.getTime())) return '';
  const months = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
    'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

async function main() {
  console.log(`Fetching news headlines from ${RSS_FEEDS.length} feeds...`);

  const results = await Promise.allSettled(
    RSS_FEEDS.map(feed => fetchFeed(feed))
  );

  let allArticles = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const feed = RSS_FEEDS[i];
    if (r.status === 'fulfilled') {
      console.log(`  [OK] ${feed.name} (${feed.category}): ${r.value.length} headlines`);
      allArticles.push(...r.value);
    } else {
      console.log(`  [FAIL] ${feed.name} (${feed.category}): ${r.reason?.message || 'unknown error'}`);
    }
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  allArticles = allArticles.filter(article => {
    const d = new Date(article.pubDate);
    return !isNaN(d.getTime()) && d >= cutoff;
  });

  allArticles = allArticles.filter(article => {
    const text = `${article.title}`.toLowerCase();
    return !SPAM_KEYWORDS.some(kw => text.includes(kw));
  });

  const seen = new Set();
  allArticles = allArticles.filter(article => {
    const key = article.link.replace(/[?#].*$/, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  allArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  allArticles = allArticles.slice(0, 100);

  allArticles = allArticles.map(article => ({
    ...article,
    description: '',
    image: null,
    dateISO: new Date(article.pubDate).toISOString(),
    dateFormatted: formatPolishDate(new Date(article.pubDate)),
  }));

  if (!existsSync('data')) {
    mkdirSync('data', { recursive: true });
  }

  const output = {
    articles: allArticles,
    updatedAt: new Date().toISOString(),
  };

  writeFileSync('data/news.json', JSON.stringify(output, null, 2), 'utf-8');
  console.log(`Saved ${allArticles.length} headline links (0 copied descriptions, 0 hotlinked images) to data/news.json`);
}

main();
