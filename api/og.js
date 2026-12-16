import { ImageResponse } from "@vercel/og";
import { readFileSync } from "fs";
import path from "path";
import { GPW_COMPANIES } from "../src/data/gpw-companies.js";
import { singleParam } from "./_validate.js";

const CANONICAL_ORIGIN = "https://wigmarkets.pl";
const GPW_BY_TICKER = new Map(GPW_COMPANIES.map((c) => [c.ticker, c]));

// Hyperscript helper — replaces JSX which isn't supported in Node.js serverless runtime
function h(type, props, ...children) {
  const flat = children.flat(Infinity).filter(c => c != null && c !== false);
  return {
    type,
    props: {
      ...(props || {}),
      children: flat.length === 0 ? undefined : flat.length === 1 ? flat[0] : flat,
    },
    key: null,
  };
}

// --- Polish-capable IBM Plex Sans font loader (server-side only, cached per serverless instance) ---
let _cachedFontsPromise = null;
async function loadBrandFonts() {
  if (_cachedFontsPromise) return _cachedFontsPromise;
  _cachedFontsPromise = (async () => {
    try {
      const cssResp = await fetch(
        "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;700&subset=latin-ext&display=swap",
        {
          headers: {
            // Request TTF/WOFF supported by Satori
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/50.0.2661.102 Safari/537.36",
          },
        }
      );
      if (!cssResp.ok) {
        _cachedFontsPromise = null;
        return [];
      }
      const css = await cssResp.text();
      const fontBlocks = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)];
      const targets = [];
      for (const m of fontBlocks) {
        const block = m[1];
        const weightM = block.match(/font-weight:\s*(\d+)/);
        const urlM = block.match(/src:\s*url\(([^)]+)\)/);
        if (weightM && urlM) {
          const weight = Number(weightM[1]);
          if ((weight === 400 || weight === 700) && !targets.some((t) => t.weight === weight)) {
            targets.push({ weight, url: urlM[1].replace(/['"]/g, "") });
          }
        }
      }
      const loaded = await Promise.all(
        targets.map(async (t) => {
          const r = await fetch(t.url);
          if (!r.ok) return null;
          return {
            name: "IBM Plex Sans",
            data: await r.arrayBuffer(),
            weight: t.weight,
            style: "normal",
          };
        })
      );
      const valid = loaded.filter(Boolean);
      if (valid.length === 0) _cachedFontsPromise = null;
      return valid;
    } catch {
      _cachedFontsPromise = null;
      return [];
    }
  })();
  return _cachedFontsPromise;
}

// --- Sentiment Index helpers ---
function fgColor(value) {
  if (value <= 24) return "#ef4444";
  if (value <= 44) return "#f97316";
  if (value <= 55) return "#eab308";
  if (value <= 74) return "#22c55e";
  return "#10b981";
}

function fgLabel(value) {
  const s = Math.round(value);
  if (s <= 24) return "Skrajna panika";
  if (s <= 44) return "Strach";
  if (s <= 55) return "Neutralny";
  if (s <= 74) return "Optymizm";
  return "Skrajny optymizm";
}

function readLatestSentimentFromDisk() {
  try {
    const filePath = path.join(process.cwd(), "data", "fear-greed-history.json");
    const arr = JSON.parse(readFileSync(filePath, "utf8"));
    if (Array.isArray(arr) && arr.length > 0) {
      return arr[arr.length - 1];
    }
  } catch {}
  return null;
}

function formatPolishIsoDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });
}

// --- Stock helpers ---
function formatPrice(v) {
  if (v == null || isNaN(v)) return "b.d.";
  return v.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " zł";
}

// --- Sentiment Index OG image (no SSRF loopback — reads bundled JSON directly) ---
async function fearGreedImage(res) {
  const fonts = await loadBrandFonts();
  const latest = readLatestSentimentFromDisk();

  const fontFamily = fonts.length ? '"IBM Plex Sans", sans-serif' : "sans-serif";
  const value = typeof latest?.value === "number" ? latest.value : 50;
  const label = latest?.label ?? fgLabel(value);
  const color = fgColor(value);
  const dateStr = latest?.date ? `Sesja: ${formatPolishIsoDate(latest.date)}` : "Odczyt po zamknięciu sesji";

  const cx = 140, cy = 140, r = 110;
  const angle = Math.PI + (value / 100) * Math.PI;
  const dx = cx + r * Math.cos(angle);
  const dy = cy + r * Math.sin(angle);

  const imageResponse = new ImageResponse(
    h("div", { style: { width: "1200px", height: "630px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: "#09090b", fontFamily, position: "relative" } },
      h("div", { style: { position: "absolute", top: "0", left: "0", right: "0", bottom: "0", display: "flex", background: `radial-gradient(ellipse at center, ${color}15 0%, transparent 65%)` } }),
      h("div", { style: { display: "flex", alignItems: "center", fontSize: "22px", marginBottom: "8px" } },
        h("span", { style: { color: "#f4f4f5", fontWeight: 700 } }, "WIGmarkets"),
        h("span", { style: { color: "#63636e", fontSize: "18px" } }, ".pl")
      ),
      h("div", { style: { fontSize: "18px", color: "#71717a", marginBottom: "36px", letterSpacing: "0.10em", textTransform: "uppercase" } }, "Indeks Nastrojów Rynku Akcji"),
      h("div", { style: { display: "flex", marginBottom: "12px" } },
        h("svg", { width: "280", height: "160", viewBox: "0 0 280 160" },
          h("path", { d: "M 20 140 A 110 110 0 0 1 260 140", fill: "none", stroke: "#222228", "stroke-width": "18", "stroke-linecap": "round" }),
          h("path", { d: "M 20 140 A 110 110 0 0 1 71.3 43.2", fill: "none", stroke: "#ef4444", "stroke-width": "18", "stroke-linecap": "round", opacity: "0.85" }),
          h("path", { d: "M 71.3 43.2 A 110 110 0 0 1 127.8 31.2", fill: "none", stroke: "#f97316", "stroke-width": "18", opacity: "0.85" }),
          h("path", { d: "M 127.8 31.2 A 110 110 0 0 1 152.2 31.2", fill: "none", stroke: "#eab308", "stroke-width": "18", opacity: "0.85" }),
          h("path", { d: "M 152.2 31.2 A 110 110 0 0 1 208.7 43.2", fill: "none", stroke: "#22c55e", "stroke-width": "18", opacity: "0.85" }),
          h("path", { d: "M 208.7 43.2 A 110 110 0 0 1 260 140", fill: "none", stroke: "#10b981", "stroke-width": "18", "stroke-linecap": "round", opacity: "0.85" }),
          h("circle", { cx: dx, cy: dy, r: "10", fill: color, opacity: "0.4" }),
          h("circle", { cx: dx, cy: dy, r: "6", fill: color }),
          h("circle", { cx: dx, cy: dy, r: "3", fill: "white", opacity: "0.9" })
        )
      ),
      h("div", { style: { fontSize: "96px", fontWeight: 700, color: color, lineHeight: "1", marginBottom: "6px" } }, String(value)),
      h("div", { style: { fontSize: "30px", fontWeight: 700, color: color, marginBottom: "28px" } }, label),
      h("div", { style: { fontSize: "15px", color: "#52525b" } }, dateStr),
      h("div", { style: { position: "absolute", bottom: "36px", display: "flex", gap: "8px", alignItems: "center" } },
        h("span", { style: { color: "#ef4444", fontSize: "12px" } }, "Skrajna panika"),
        h("div", { style: { width: "280px", height: "6px", borderRadius: "3px", display: "flex", background: "linear-gradient(to right, #ef4444, #f97316, #eab308, #22c55e, #10b981)" } }),
        h("span", { style: { color: "#10b981", fontSize: "12px" } }, "Skrajny optymizm")
      )
    ),
    { width: 1200, height: 630, ...(fonts.length ? { fonts } : {}) }
  );

  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=600");
  res.send(buffer);
}

// --- Stock OG image (strict GPW allowlist + hardcoded canonical origin, zero SSRF) ---
async function stockImage(res, company) {
  const ticker = company.ticker;
  const stooqSym = company.stooq || ticker.toLowerCase();
  const [fonts, stockData] = await Promise.all([
    loadBrandFonts(),
    (async () => {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 5000);
        const resp = await fetch(`${CANONICAL_ORIGIN}/api/stooq?symbol=${encodeURIComponent(stooqSym)}`, {
          signal: ctrl.signal,
          headers: { "User-Agent": "WIGmarkets-OG-Generator/1.0" },
        });
        clearTimeout(t);
        if (resp.ok) return await resp.json();
      } catch {}
      return null;
    })(),
  ]);

  const fontFamily = fonts.length ? '"IBM Plex Sans", sans-serif' : "sans-serif";
  const price = stockData?.close;
  const change = stockData?.change24h;
  const changeStr = change != null ? (change >= 0 ? "+" : "") + change.toFixed(2) + "%" : "b.d.";
  const changeColor = change == null ? "#71717a" : change >= 0 ? "#22c55e" : "#ef4444";
  const changeBg = change == null ? "#71717a15" : change >= 0 ? "#22c55e18" : "#ef444418";

  const imageResponse = new ImageResponse(
    h("div", { style: { width: "1200px", height: "630px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: "#09090b", fontFamily, position: "relative" } },
      h("div", { style: { position: "absolute", top: "32px", left: "40px", display: "flex", alignItems: "center", fontSize: "20px" } },
        h("span", { style: { color: "#f4f4f5", fontWeight: 700 } }, "WIGmarkets"),
        h("span", { style: { color: "#63636e", fontSize: "16px" } }, ".pl")
      ),
      h("div", { style: { position: "absolute", top: "0", left: "0", right: "0", height: "300px", display: "flex", background: `radial-gradient(ellipse at center top, ${changeColor}10 0%, transparent 70%)` } }),
      h("div", { style: { fontSize: "16px", color: "#52525b", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "10px" } }, company.name),
      h("div", { style: { fontSize: "72px", fontWeight: 700, color: "#f4f4f5", lineHeight: "1", marginBottom: "20px", letterSpacing: "-1px" } }, ticker),
      h("div", { style: { fontSize: "56px", fontWeight: 700, color: "#e4e4e7", lineHeight: "1", marginBottom: "20px" } }, price != null ? formatPrice(price) : "\u2014"),
      h("div", { style: { display: "flex", alignItems: "center", gap: "8px", padding: "8px 24px", borderRadius: "12px", background: changeBg } },
        h("span", { style: { fontSize: "28px", fontWeight: 700, color: changeColor } }, changeStr),
        h("span", { style: { fontSize: "16px", color: "#71717a" } }, "24h (opóźnione 15 min)")
      ),
      h("div", { style: { position: "absolute", bottom: "32px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "#52525b" } },
        h("span", null, `wigmarkets.pl/spolka/${ticker}`),
        h("span", { style: { color: "#3f3f46" } }, "\u2022"),
        h("span", null, "Dane informacyjne (opóźnione min. 15 min)")
      )
    ),
    { width: 1200, height: 630, ...(fonts.length ? { fonts } : {}) }
  );

  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=600");
  res.send(buffer);
}

// Sanitize editorial OG titles against phishing/spoofing (block URLs, emails, phone numbers)
function sanitizeEditorialText(raw, fallback, maxLen) {
  const s = String(raw || "").replace(/[\r\n\t]+/g, " ").trim();
  if (!s) return fallback;
  if (/https?:\/\/|www\.|@|\+?\d[\d\s-]{7,}/i.test(s)) return fallback;
  return s.slice(0, maxLen);
}

// --- Article / Page OG image ---
async function editorialImage(res, title, subtitle) {
  const fonts = await loadBrandFonts();
  const fontFamily = fonts.length ? '"IBM Plex Sans", sans-serif' : "sans-serif";
  const safeTitle = sanitizeEditorialText(title, "WIGmarkets.pl — Portal Giełdowy i Finansowy", 100);
  const safeSub = sanitizeEditorialText(subtitle, "Akcje GPW · WIG20 · Kalkulatory · Edukacja", 65);

  const imageResponse = new ImageResponse(
    h("div", { style: { width: "1200px", height: "630px", display: "flex", flexDirection: "column", justifyContent: "space-between", backgroundColor: "#0C0C0E", padding: "56px 64px", fontFamily, position: "relative" } },
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" } },
        h("div", { style: { display: "flex", alignItems: "center", fontSize: "26px" } },
          h("span", { style: { color: "#F5F5F7", fontWeight: 700 } }, "WIGmarkets"),
          h("span", { style: { color: "#858590", fontSize: "20px" } }, ".pl")
        ),
        h("div", { style: { fontSize: "16px", color: "#8BAAD0", border: "1px solid #28282E", backgroundColor: "#151518", padding: "6px 14px", borderRadius: "4px", textTransform: "uppercase", letterSpacing: "0.08em" } }, safeSub)
      ),
      h("div", { style: { display: "flex", flexDirection: "column", gap: "18px", maxWidth: "1020px" } },
        h("div", { style: { width: "64px", height: "4px", backgroundColor: "#22C55E", borderRadius: "2px" } }),
        h("div", { style: { fontSize: safeTitle.length > 65 ? "44px" : "54px", fontWeight: 700, color: "#F5F5F7", lineHeight: "1.18" } }, safeTitle)
      ),
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #28282E", paddingTop: "20px", fontSize: "16px", color: "#A8A8B2" } },
        h("span", null, "wigmarkets.pl — Dane GPW (opóźnione), NBP, ETF i edukacja"),
        h("span", { style: { color: "#858590" } }, "Portal informacyjno-edukacyjny")
      )
    ),
    { width: 1200, height: 630, ...(fonts.length ? { fonts } : {}) }
  );

  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=3600");
  res.send(buffer);
}

// --- Main handler ---
export default async function handler(req, res) {
  const type = singleParam(req.query?.type) || "page";

  if (type === "stock") {
    const ticker = singleParam(req.query?.ticker).toUpperCase();
    const company = GPW_BY_TICKER.get(ticker);
    if (!company) {
      res.setHeader("Cache-Control", "no-store");
      res.status(400).json({ error: "Invalid or unknown ticker parameter" });
      return;
    }
    return stockImage(res, company);
  }

  if (type === "fear-greed") {
    return fearGreedImage(res);
  }

  const title = singleParam(req.query?.title) || "WIGmarkets.pl — Notowania GPW i edukacja finansowa";
  const sub = singleParam(req.query?.category) || singleParam(req.query?.subtitle) || "Akcje GPW · WIG20 · Kalkulatory · Edukacja";
  return editorialImage(res, title, sub);
}
