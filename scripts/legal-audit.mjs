#!/usr/bin/env node
/**
 * Automatyczny audyt zgodności prawnej WIGmarkets.pl
 * Uruchamiany ręcznie (`npm run legal:audit`) oraz automatycznie przez `.git/hooks/pre-push`
 * (`npm run legal:audit:strict`).
 *
 * Flagi:
 *   --strict-placeholders   Traktuje niewypełnione pola [UZUPEŁNIJ: ...] jako BŁĄD blokujący push.
 */
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const STRICT_PLACEHOLDERS = process.argv.includes("--strict-placeholders");

const errors = [];
const warnings = [];

function addError(rule, file, detail) {
  errors.push({ rule, file, detail });
}

function addWarning(rule, file, detail) {
  warnings.push({ rule, file, detail });
}

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, "utf8");
}

function walkFiles(dirRel, exts) {
  const start = path.join(ROOT, dirRel);
  if (!fs.existsSync(start)) return [];
  const out = [];
  const walk = (curr) => {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (!exts || exts.some((ext) => entry.name.endsWith(ext))) {
        out.push(path.relative(ROOT, full));
      }
    }
  };
  walk(start);
  return out;
}

// 1. Zakaz fabrykowanych komunikatów ESPI (MAR art. 12 / 15)
{
  const espiSeed = readText("src/data/espi-seed.js");
  if (!espiSeed || !/export\s+const\s+ESPI_SEED\s*=\s*\[\s*\]/.test(espiSeed)) {
    addError("MAR/ESPI", "src/data/espi-seed.js", "ESPI_SEED musi pozostać pustą tablicą [] — zakaz fabrykowanych komunikatów ESPI.");
  }
}

// 2. Zakaz udawanych głosów społeczności i losowych wykresów sparkline (PNPR / UOKiK)
{
  for (const rel of ["src/lib/communityStore.js", "src/components/CommunityPulse.jsx"]) {
    const txt = readText(rel);
    if (txt && /(seedBull|seedBear|hashSymbol)/.test(txt)) {
      addError("PNPR/FakeVotes", rel, "Wykryto zakazane syntetyczne głosy społeczności (seedBull/seedBear/hashSymbol).");
    }
  }
  const spark = readText("src/components/Sparkline.jsx");
  if (spark && /(generateSparkline|Math\.random)/.test(spark)) {
    addError("PNPR/FakeSparkline", "src/components/Sparkline.jsx", "Wykryto losowo generowany wykres cenowy (generateSparkline / Math.random).");
  }
}

// 3. Zakaz nieautoryzowanych rekomendacji inwestycyjnych (MAR UE 596/2014)
{
  const marTargets = [
    "src/data/analyses.js",
    "src/pages/StockAnalysisPage.jsx",
    "src/pages/AnalysesListPage.jsx",
    ...walkFiles("src/components/analysis", [".js", ".jsx"]),
  ];
  const marPatterns = [
    { re: /\brecommendation\s*:/, label: "pole recommendation:" },
    { re: /\btargetPrice\s*:/, label: "pole targetPrice:" },
    { re: /Rekomendacja:\s*(Kupuj|Trzymaj|Sprzedaj)/i, label: "etykieta Rekomendacja: Kupuj/Trzymaj/Sprzedaj" },
    { re: /cena\s+docelowa/i, label: "fraza 'cena docelowa'" },
    { re: /nie\s+przepłacaj\s+powyżej/i, label: "próg wejścia 'nie przepłacaj powyżej'" },
  ];
  for (const rel of marTargets) {
    const txt = readText(rel);
    if (!txt) continue;
    for (const p of marPatterns) {
      if (p.re.test(txt)) {
        addError("MAR/Recommendation", rel, `Wykryto niedozwoloną rekomendację inwestycyjną (${p.label}).`);
      }
    }
  }

  // Zakaz werdyktów Tania/Droga i FinancialProduct+Offer
  const stockPage = readText("src/components/StockPage.jsx");
  if (stockPage) {
    if (/["']Tania["']|["']Droga["']/.test(stockPage)) {
      addError("MAR/ValuationLabel", "src/components/StockPage.jsx", "Wykryto wartościujące etykiety 'Tania'/'Droga' zamiast neutralnego porównania do sektora.");
    }
    if (/"@type":\s*"FinancialProduct"/.test(stockPage)) {
      addError("Schema/MiFID", "src/components/StockPage.jsx", "Niedozwolony typ Schema.org FinancialProduct z ofertą na karcie spółki.");
    }
  }
  for (const rel of ["src/pages/EtfDetailPage.jsx", "middleware.js"]) {
    const txt = readText(rel);
    if (txt && /"@type":\s*"FinancialProduct"/.test(txt)) {
      addError("Schema/MiFID", rel, "Niedozwolony typ Schema.org FinancialProduct.");
    }
  }
}

// 4. Zakaz wprowadzających w błąd etykiet "na żywo" / "w czasie rzeczywistym" przy opóźnionych notowaniach
{
  const liveTargets = [
    "index.html",
    "public/llms.txt",
    "middleware.js",
    ...walkFiles("src/pages", [".js", ".jsx"]),
    ...walkFiles("src/components", [".js", ".jsx"]),
    ...walkFiles("src/lib", [".js", ".jsx"]),
    ...walkFiles("src/data", [".js"]),
  ];
  const liveRe = /(notowania\s+[^.\n]{0,30}na\s+żywo|kursy\s+[^.\n]{0,30}na\s+żywo|dane\s+na\s+żywo|w\s+czasie\s+rzeczywistym|>\s*LIVE\s*<|["']●\s*LIVE["']|["']LIVE["'])/i;
  for (const rel of liveTargets) {
    const txt = readText(rel);
    if (!txt) continue;
    if (liveRe.test(txt)) {
      addError("UOKiK/DelayedQuotes", rel, "Wykryto wprowadzającą w błąd etykietę 'na żywo' / 'w czasie rzeczywistym' / 'LIVE' przy opóźnionych danych.");
    }
  }
}

// 5. RODO + CSP: Zakaz zewnętrznych Google Fonts
{
  const fontTargets = ["index.html", "middleware.js", ...walkFiles("src", [".js", ".jsx", ".css"])];
  for (const rel of fontTargets) {
    const txt = readText(rel);
    if (txt && /fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(txt)) {
      addError("RODO/GoogleFonts", rel, "Wykryto zewnętrzne odwołanie do Google Fonts — czcionki muszą być hostowane lokalnie (@fontsource).");
    }
  }
}

// 6. Prawa wydawców prasowych, zakaz scrapingu i sub-redystrybucji
{
  for (const rel of ["scripts/fetch-news.mjs", "api/news.js"]) {
    const txt = readText(rel);
    if (txt && /fetchOGImage/.test(txt)) {
      addError("PrAut/Scraping", rel, "Wykryto zakazane pobieranie og:image ze stron wydawców (fetchOGImage).");
    }
  }

  const newsRaw = readText("data/news.json");
  if (newsRaw) {
    try {
      const parsed = JSON.parse(newsRaw);
      const items = Array.isArray(parsed) ? parsed : (parsed.articles || parsed.items || []);
      let badImg = 0;
      let badDesc = 0;
      let badLink = 0;
      for (const it of items) {
        if (it.image) badImg++;
        if (typeof it.description === "string" && it.description.trim().length > 0) badDesc++;
        if (!/^https?:\/\//i.test(String(it.link || ""))) badLink++;
      }
      if (badImg > 0) addError("PrAut/Hotlinking", "data/news.json", `${badImg} wpisów zawiera hotlinkowane obrazy prasowe (pole image musi być null).`);
      if (badDesc > 0) addError("PrAut/PressRights", "data/news.json", `${badDesc} wpisów zawiera skopiowane leady prasowe (description musi być puste).`);
      if (badLink > 0) addError("PrAut/Attribution", "data/news.json", `${badLink} wpisów nie ma poprawnego linku https:// do wydawcy.`);
    } catch (e) {
      addError("Data/JSON", "data/news.json", `Niepoprawny JSON: ${e.message}`);
    }
  }

  const apiAndScripts = [...walkFiles("api", [".js"]), ...walkFiles("scripts", [".js", ".mjs"])];
  for (const rel of apiAndScripts) {
    if (rel === "scripts/legal-audit.mjs") continue;
    const txt = readText(rel);
    if (!txt) continue;
    if (/bankier\.pl\/new-charts\/get-data/i.test(txt)) {
      addError("Scraping/Bankier", rel, "Wykryto nieautoryzowane zapytanie do wewnętrznego API Bankier.pl.");
    }
    if (/reddit\.com\/r\/[^\s"'`]+\.json/i.test(txt)) {
      addError("Scraping/Reddit", rel, "Wykryto nieautoryzowany scraping Reddit .json.");
    }
  }

  const ogApi = readText("api/og.js");
  if (ogApi && /x-forwarded-host|req\.headers\.host/i.test(ogApi)) {
    addError("Security/SSRF", "api/og.js", "Wykryto podatność SSRF poprzez ufanie nagłówkowi Host / X-Forwarded-Host.");
  }

  const botGen = readText("scripts/generate-bot-pages.mjs");
  if (botGen && /\bexecSync\s*\(/.test(botGen)) {
    addError("Security/CommandInjection", "scripts/generate-bot-pages.mjs", "Użyj execFileSync zamiast execSync.");
  }
}

// 7. Bezpieczeństwo nagłówków HTTP (vercel.json) i GitHub Actions
{
  const vercelTxt = readText("vercel.json");
  if (!vercelTxt) {
    addError("Security/Headers", "vercel.json", "Brak pliku vercel.json.");
  } else {
    for (const hdr of [
      "Strict-Transport-Security",
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "X-Frame-Options",
    ]) {
      if (!vercelTxt.includes(hdr)) {
        addError("Security/Headers", "vercel.json", `Brak wymaganego nagłówka bezpieczeństwa: ${hdr}.`);
      }
    }
  }

  for (const wf of walkFiles(".github/workflows", [".yml", ".yaml"])) {
    const txt = readText(wf);
    if (txt && /stefanzweifel\/git-auto-commit-action/i.test(txt)) {
      addError("Security/SupplyChain", wf, "Zastąp zewnętrzną akcję stefanzweifel/git-auto-commit-action natywnym git commit/push.");
    }
  }
}

// 8. Regresje merytoryczne / prawne w treściach i tabelach
{
  const contentFiles = [
    ...walkFiles("src/content/edukacja", [".json"]),
    ...walkFiles("src/data", [".js", ".json"]),
    ...walkFiles("src/components/edukacja", [".js", ".jsx"]),
  ];
  const badPatterns = [
    { re: /espi\.com\.pl/i, rule: "Factual/ESPI", msg: "Nieoficjalna domena espi.com.pl (użyj espi.knf.gov.pl)." },
    { re: /wigmarkets\.com/i, rule: "Factual/Domain", msg: "Literówka domeny wigmarkets.com zamiast wigmarkets.pl." },
    { re: /bossaStation/i, rule: "Factual/Broker", msg: "Nieistniejąca nazwa platformy bossaStation (użyj bossaWeb / NOL3)." },
    { re: /CDM Pekao/i, rule: "Factual/Broker", msg: "Nieaktualna nazwa CDM Pekao (użyj BM Pekao)." },
    { re: /\bmBroker\b/i, rule: "Factual/Broker", msg: "Nieaktualna/błędna nazwa mBroker (użyj BM mBanku / eMakler)." },
    { re: /SEKOperator\.pl/i, rule: "Factual/ESPI", msg: "Nieistniejący serwis SEKOperator.pl." },
    { re: /Lyxor WIG20|LYX0YD/i, rule: "Factual/ETF", msg: "Wycofany/zlikwidowany fundusz Lyxor WIG20 (LYX0YD)." },
    { re: /\bBETAW20TR\b|\bBETAM40TR\b|\bBETASP500\b|\bBETANAS100\b/, rule: "Factual/ETF", msg: "Błędny ticker Beta ETF (użyj ETFBW20TR / ETFBM40TR / ETFBSPXPL / ETFBNDXPL)." },
    { re: /przekraczające\s+0,2%\s+kapitału|powyżej\s+0,2%\s+kapitału/i, rule: "Law/SSR", msg: "Nieaktualny próg raportowania pozycji krótkich KNF (0,2% zamiast 0,1% wg UE 2022/27)." },
  ];
  for (const rel of contentFiles) {
    const txt = readText(rel);
    if (!txt) continue;
    for (const bp of badPatterns) {
      if (bp.re.test(txt)) {
        addError(bp.rule, rel, bp.msg);
      }
    }
  }

  const cmpTable = readText("src/components/edukacja/interactive/ComparisonTable.jsx");
  if (cmpTable && /StarRating/.test(cmpTable)) {
    addError("Omnibus/Ratings", "src/components/edukacja/interactive/ComparisonTable.jsx", "Wykryto arbitralne oceny gwiazdkowe (StarRating) naruszające wymogi przejrzystości dyrektywy Omnibus.");
  }
}

// 9. Dokumenty prawne, atrybucja Apache 2.0 (TradingView), RSS i WCAG 2.1 AA
{
  const footer = readText("src/components/layout/Footer.jsx");
  if (!footer || !/TradingView/i.test(footer) || !/15\s*min/i.test(footer)) {
    addError("OSS/Footer", "src/components/layout/Footer.jsx", "Stopka musi zawierać atrybucję TradingView Lightweight Charts (Apache 2.0) oraz informację o opóźnieniu 15 min.");
  }

  const legalPage = readText("src/pages/LegalPage.jsx");
  if (!legalPage) {
    addError("Legal/Pages", "src/pages/LegalPage.jsx", "Brak strony prawnej LegalPage.jsx.");
  } else {
    for (const token of ["RODO", "UŚUDE", "DSA", "PKE", "AI Act", "Apache License"]) {
      if (!legalPage.includes(token)) {
        addError("Legal/Pages", "src/pages/LegalPage.jsx", `Brak wymaganej sekcji prawnej zawierającej: ${token}.`);
      }
    }
  }

  for (const rel of walkFiles("src", [".js", ".jsx"])) {
    const txt = readText(rel);
    if (txt && /outline:\s*["']none["']/.test(txt)) {
      addError("WCAG/Focus", rel, "Wykryto outline: 'none' usuwające wskaźnik fokusu klawiaturowego (WCAG 2.1 AA).");
    }
  }

  const rss = readText("public/rss.xml");
  if (rss && /\bNaN\b/.test(rss)) {
    addError("Data/RSS", "public/rss.xml", "Plik public/rss.xml zawiera wartość NaN — uruchom npm run build.");
  }
}

// 10. Kontrola wypełnienia danych usługodawcy [UZUPEŁNIJ: ...]
{
  const placeholderFiles = [
    ...walkFiles("src", [".js", ".jsx", ".json"]),
    ...walkFiles("scripts", [".js", ".mjs"]),
  ].filter((f) => f !== "scripts/legal-audit.mjs");

  for (const rel of placeholderFiles) {
    const txt = readText(rel);
    if (!txt) continue;
    const matches = txt.match(/\[UZUPEŁNIJ:[^\]]*\]/g);
    if (matches && matches.length > 0) {
      const msg = `Niewypełnione pola danych usługodawcy (${matches.length} szt.): ${matches.slice(0, 3).join(", ")}${matches.length > 3 ? "…" : ""}`;
      if (STRICT_PLACEHOLDERS) {
        addError("USUDE/RODO/Placeholders", rel, `${msg} — uzupełnij przed pushem na produkcję!`);
      } else {
        addWarning("USUDE/RODO/Placeholders", rel, `${msg} — wymagane uzupełnienie przed pushem na produkcję.`);
      }
    }
  }
}

// 11. Zabezpieczenie przed kwalifikacją jako prasa periodyczna (art. 20 / 45 Prawa prasowego)
{
  const schemaTargets = [
    "middleware.js",
    ...walkFiles("src", [".js", ".jsx"]),
    ...walkFiles("scripts", [".js", ".mjs"]).filter((f) => f !== "scripts/legal-audit.mjs" && f !== "scripts/seo-audit.mjs"),
  ];
  for (const rel of schemaTargets) {
    const txt = readText(rel);
    if (!txt) continue;
    if (/"@type":\s*"(NewsArticle|NewsMediaOrganization)"/.test(txt)) {
      addError("PrawoPrasowe/Schema", rel, "Wykryto typ Schema.org NewsArticle / NewsMediaOrganization — użyj neutralnego typu Article / Organization.");
    }
  }

  if (fs.existsSync(path.join(ROOT, "public/sitemap-news.xml"))) {
    addError("PrawoPrasowe/NewsSitemap", "public/sitemap-news.xml", "Plik public/sitemap-news.xml (Google News) nie powinien istnieć — serwis jest portalem edukacyjno-narzędziowym.");
  }
  for (const rel of ["public/sitemap.xml", "public/robots.txt", "public/llms.txt", "scripts/generate-bot-pages.mjs"]) {
    const txt = readText(rel);
    if (!txt) continue;
    if (/<news:news>|xmlns:news|sitemap-news\.xml/i.test(txt)) {
      // Allow explicit cleanup unlink of stale sitemap-news.xml in generate-bot-pages.mjs only
      const cleaned = rel === "scripts/generate-bot-pages.mjs"
        ? txt.replace(/for\s*\(const staleNewsMap[\s\S]*?\}\n/g, "")
        : txt;
      if (/<news:news>|xmlns:news|sitemap-news\.xml/i.test(cleaned)) {
        addError("PrawoPrasowe/NewsSitemap", rel, "Wykryto odwołanie do mapy Google News (sitemap-news.xml / <news:news>).");
      }
    }
  }

  const pressLabelTargets = [
    "src/components/layout/Footer.jsx",
    "src/components/MobileDrawer.jsx",
    "src/pages/EditorialPage.jsx",
    "src/pages/NewsArticlePage.jsx",
    "src/pages/HomePage.jsx",
    "src/components/NewsPage.jsx",
    "src/lib/bot-html.js",
    "middleware.js",
    "public/llms.txt",
    ...walkFiles("src/content/edukacja", [".json"]),
  ];
  const pressLabelRe = /(Redakcja\s+WIGmarkets|Redakcja\s+i\s+|>\s*Redakcja\s*<|\[Redakcja\]|depesz[ey]?\s+redakcyjn|działy\s+redakcyjne|standardy\s+redakcyjne|komentarze\s+rynkowe\s+redakcji)/i;
  for (const rel of pressLabelTargets) {
    const txt = readText(rel);
    if (txt && pressLabelRe.test(txt)) {
      addError("PrawoPrasowe/Labels", rel, "Wykryto prasowe etykiety UI/metadanych ('Redakcja' / 'depesze redakcyjne') — użyj neutralnych określeń ('Zespół merytoryczny' / 'Opracowania rynkowe').");
    }
  }
}

// Raport końcowy
console.log("\n══════════════════════════════════════════════════════════════");
console.log("  AUDYT ZGODNOŚCI PRAWNEJ — WIGmarkets.pl");
console.log(`  Tryb: ${STRICT_PLACEHOLDERS ? "STRICT (pre-push)" : "DEV (lokalny)"}`);
console.log("══════════════════════════════════════════════════════════════");

if (warnings.length > 0) {
  console.log(`\n⚠️  OSTRZEŻENIA (${warnings.length}):`);
  for (const w of warnings) {
    console.log(`  - [${w.rule}] ${w.file}: ${w.detail}`);
  }
}

if (errors.length > 0) {
  console.error(`\n❌ BŁĘDY PRAWNE BLOKUJĄCE (${errors.length}):`);
  for (const e of errors) {
    console.error(`  - [${e.rule}] ${e.file}: ${e.detail}`);
  }
  console.error("\nNapraw wszystkie powyższe naruszenia przed commitem / pushem.\n");
  process.exit(1);
}

console.log("\n✅ Audyt prawny zakończony pomyślnie (0 błędów blokujących).\n");
process.exit(0);
