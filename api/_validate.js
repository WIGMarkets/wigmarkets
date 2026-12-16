import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { COMMODITIES, FOREX } from "../src/data/stocks.js";
import { US_STOCKS } from "../src/data/us-stocks.js";
import { ETFS } from "../src/data/etfs.js";
import { CURRENCY_PAGES } from "../src/data/currencies-meta.js";
import { COMMODITY_PAGES } from "../src/data/commodities-meta.js";

const EXTRA_SYMBOLS = [
  "wig20", "wig", "mwig40", "swig80",
  "sp500", "nasdaq", "djia", "dax", "ftse", "cac40", "nikkei", "hsi",
  "xau", "xag", "cl.f", "ng.f", "hg.f", "weat.us", "corn.us", "soy.us", "xpt", "xpd",
  "11b", "11c", "1at",
  "etfbw20tr", "etfbm40tr", "etfbs80tr", "etfbtbsp", "etfbspxpl", "etfbndxpl",
];

const ALLOWED_SYMBOLS = new Set(EXTRA_SYMBOLS);
for (const c of GPW_COMPANIES) {
  if (c.stooq) ALLOWED_SYMBOLS.add(c.stooq.toLowerCase());
  if (c.ticker) ALLOWED_SYMBOLS.add(c.ticker.toLowerCase());
}
for (const item of [...COMMODITIES, ...FOREX, ...US_STOCKS, ...ETFS, ...CURRENCY_PAGES, ...COMMODITY_PAGES]) {
  if (item.stooq) ALLOWED_SYMBOLS.add(item.stooq.toLowerCase());
  if (item.ticker) ALLOWED_SYMBOLS.add(item.ticker.toLowerCase());
}

const SYMBOL_FORMAT_RE = /^[a-z0-9.^=_-]{1,20}$/i;
const FOREX_PAIR_RE = /^[a-z]{6}$/i;

/**
 * Safely extract a single string query parameter (guards against HTTP Parameter Pollution arrays).
 */
export function singleParam(val) {
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val) && typeof val[0] === "string") return val[0].trim();
  return "";
}

/**
 * Validate symbol against format regex and WIGmarkets instrument allowlist (prevents open-proxy abuse).
 */
export function isAllowedSymbol(raw) {
  if (typeof raw !== "string") return false;
  const s = raw.trim().toLowerCase();
  if (!s || !SYMBOL_FORMAT_RE.test(s)) return false;
  return ALLOWED_SYMBOLS.has(s) || FOREX_PAIR_RE.test(s);
}

/**
 * Validate an external HTTP/HTTPS URL (blocks javascript:, data:, vbscript:, etc.).
 */
export function safeHttpUrl(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch {
    return "";
  }
}
