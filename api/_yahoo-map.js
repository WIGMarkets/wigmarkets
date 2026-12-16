// Shared Yahoo Finance symbol mapping used by all API handlers.
// GPW stocks: default is uppercase(stooq) + ".WA" (e.g. "pkn" → "PKN.WA")
// Commodities, forex, and special cases are listed explicitly.

const YAHOO_MAP = {
  // GPW indices — Yahoo Finance uses .WA suffix for Polish indices (not ^ prefix)
  "wig20":  "WIG20.WA",
  "wig":    "WIG.WA",
  "mwig40": "MWIG40.WA",
  "swig80": "SWIG80.WA",
  // World indices
  "sp500":  "^GSPC",   // S&P 500
  "nasdaq": "^IXIC",   // NASDAQ Composite
  "djia":   "^DJI",    // Dow Jones Industrial Average
  "dax":    "^GDAXI",  // DAX (Germany)
  "ftse":   "^FTSE",   // FTSE 100 (UK)
  "cac40":  "^FCHI",   // CAC 40 (France)
  "nikkei": "^N225",   // Nikkei 225 (Japan)
  "hsi":    "^HSI",    // Hang Seng (Hong Kong)
  // GPW stocks with non-standard Yahoo Finance tickers (numeric prefix or special notes)
  "11b":  "11B.WA",   // 11 bit studios (numeric prefix)
  "1at":  "1AT.WA",   // Atal SA (numeric prefix)
  "11c":  "11B.WA",   // legacy alias
  // Commodities
  "xau":     "GC=F",
  "xag":     "SI=F",
  "cl.f":    "CL=F",
  "ng.f":    "NG=F",
  "hg.f":    "HG=F",
  "weat.us": "WEAT",
  "corn.us": "CORN",
  "soy.us":  "SOYB",
  "xpt":     "PL=F",
  "xpd":     "PA=F",
};

const FOREX_RE = /^[a-z]{6}$/;
const EU_SUFFIX_RE = /\.(de|l|as|pa|mi|wa)$/i;

export function toYahoo(stooq) {
  const s = stooq.toLowerCase();
  if (YAHOO_MAP[s]) return YAHOO_MAP[s];
  if (FOREX_RE.test(s)) return s.toUpperCase() + "=X";
  if (s.endsWith(".us")) return s.slice(0, -3).toUpperCase();
  if (EU_SUFFIX_RE.test(s)) return s.toUpperCase();
  return s.toUpperCase() + ".WA";
}

export const YF_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
};
