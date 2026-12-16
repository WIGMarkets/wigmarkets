# CLAUDE.md — WIGmarkets.pl

## Projekt

WIGmarkets.pl to niezalezny polski portal gieldowy i edukacyjny — zrodlo orientacyjnych danych o spolkach notowanych na GPW (Gielda Papierow Wartosciowych w Warszawie). Portal oferuje notowania opoznione o min. 15 minut, opisowe profile fundamentalne i wskazniki techniczne, Indeks Nastrojow Rynku Akcji, screener, zestawienie dywidend, kalkulatory i lokalny portfel.

**Cel:** Stac sie najlepszym polskim narzedziem do analizy spolek GPW — czytelnym, szybkim i wizualnie na poziomie swiatowych fintech products.

**Grupa docelowa:** Polscy inwestorzy indywidualni — od poczatkujacych (potrzebuja kontekstu i wyjasnien) po zaawansowanych (potrzebuja szybkiego dostepu do danych). Srednio-zaawansowany uzytkownik to nasz primary persona.

**Jezyk interfejsu:** Polski. Wszelkie labele, naglowki, opisy, buttony, tooltips — po polsku. Angielski dopuszczalny w skrotach branzowych (P/E, EPS, RSI, MACD, SMA itp.).

## Stack technologiczny

| Warstwa | Technologia |
|---|---|
| Framework | React 18+ (Vite jako bundler/dev server) |
| Routing | React Router DOM (client-side SPA routing) |
| Hosting | Vercel (static SPA + Serverless Functions) |
| Backend/API | Vercel Serverless Functions (`/api` folder w roocie) — proxy do Yahoo Finance, cache, obliczenia |
| Styling | React inline styles + `src/lib/themes.js` (`LIGHT_THEME` / `DARK_THEME`) + zmienne CSS w `index.html` |
| Wykresy | Recharts (bar, line, pie) + Lightweight Charts by TradingView (wykresy cenowe) |
| Ikony | Lucide React (SVG, zadnych emoji) |
| State management | React hooks (useState, useEffect, useContext). Zustand jesli potrzebny global state. |
| Dane | Yahoo Finance API (via `/api` serverless proxy), dane cachowane, aktualizowane daily/intraday |
| Monospace/dane | Font z `tabular-nums` dla wszystkich wartosci liczbowych |
| Build | `vite build` → output do `dist/`, Vercel deployuje automatycznie |

## Komendy deweloperskie

```bash
npm install             # Instalacja zaleznosci
npm run dev             # Serwer deweloperski (http://localhost:5173)
npm run build           # Produkcyjny build + strony SEO + sitemap + RSS (output: dist/)
npm run preview         # Podglad produkcyjnego buildu
npm run legal:audit     # Automatyczny audyt zgodnosci prawnej (OBOWIAZKOWY przed commitem)
npm run legal:audit:strict # Tryb pre-push (blokuje tez niewypelnione pola [UZUPELNIJ:])
npm run seo:audit       # Audyt SEO i meta tagow
```

## Design System

### Filozofia

Instytucjonalny portal finansowy (klimat: Yahoo Finance / Financial Times / Koyfin). Zero estetyki „strony z AI / projektu krypto” — czyste krawędzie, wysoki kontrast, oszczędny kolor semantyczny i maksymalne zaufanie inwestorów.

**Zasada nadrzedna:** Dane mowia same za siebie — design im nie przeszkadza, a pomaga. Domyslny motyw dla nowych uzytkownikow to **Light Mode** (`localStorage.theme === "dark"` przelacza na neutralny grafitowy Dark Mode bez niebieskiego zafarbu Tailwind slate).

### Paleta kolorow (Light Mode domyslny + neutralny grafit Dark Mode)

```css
/* Light Mode (:root — domyslny) */
--bg-page: #F8F9FB;
--bg-card: #FFFFFF;
--bg-card-alt: #F1F5F9;
--bg-elevated: #E2E8F0;
--border: #E2E8F0;
--border-hover: #CBD5E1;
--text-primary: #0F172A;
--text-secondary: #475569;
--text-muted: #64748B;
--accent: #1E3A5F;         /* instytucjonalny granat — aktywne zakladki, przyciski */
--accent-solid: #1E3A5F;
--green: #059669;          /* WYLACZNIE wartosci procentowe i linie wykresow */
--red: #DC2626;            /* WYLACZNIE wartosci procentowe i linie wykresow */
--warning: #B45309;

/* Dark Mode ([data-theme="dark"] — neutralny karbón-grafit, zero niebieskiego zafarbu) */
--bg-page: #0C0C0E;
--bg-card: #151518;
--bg-card-alt: #1E1E22;
--bg-input: #0F0F12;
--bg-elevated: #29292F;
--border: #28282E;
--border-hover: #3E3E47;
--text-primary: #F5F5F7;
--text-secondary: #A8A8B2;
--text-muted: #858590;
--accent: #8BAAD0;         /* stonowany stalowy akcent do linkow */
--accent-solid: #F0F1F4;   /* platynowa biel dla aktywnych kontrolek */
--accent-text: #0C0C0E;    /* ciemny tekst na aktywnych kontrolkach */
--green: #22C55E;
--red: #EF4444;
--warning: #E5A93B;
```

**Dyscyplina kolorow (TWARDA ZASADA):**
1. **Cena / kurs akcji** ma ZAWSZE kolor neutralny (`#0F172A` w jasnym / `#F8FAFC` w ciemnym). Nigdy nie kolorujemy kursu akcji na zielono ani czerwono.
2. **Zielony i czerwony** (`#059669`/`#DC2626` w jasnym, `#22C55E`/`#EF4444` w ciemnym) sa zarezerwowane WYLACZNIE dla wartosci procentowych (zmiana 24h, 7d, 1M, YTD) oraz linii/swiec wykresu — bez ciezkich neonowych pigulek w tle.
3. **Akcent marki:** Instytucjonalny granat (`#1E3A5F` / `#0F172A` dla aktywnych elementow). Zakaz uzywania jaskrawego `#3b82f6`.

### Typografia

```css
/* Font stack */
--font-ui: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif;
--font-mono: 'Noto Sans Mono', 'SF Mono', 'Menlo', monospace;

/* Wartosci liczbowe, ceny, tickery */
/* ZAWSZE: font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1, "zero" 0; */
/* Zakaz JetBrains Mono (przekreslone zera wygladaja jak narzedzie dev/crypto) oraz faux-bold (800) */
```

### Geometria, karty i badge'e

- **Ostre zaokraglenia:** Karty i tabele `border-radius: 4px`, przyciski/inputy/badge'e `border-radius: 4px`. Zero duzych zaokraglen (`12–20px`), zero zbednych cieni, poswiat i gradientow.
- **Brak "card soup" i "icon-itis":** Zakladki na stronie glownej to plaskie zakladki z dolnym podkresleniem (bez pigułek, ramek i dekoracyjnych ikon); paski indeksow i moverow tworza jeden zintegrowany blok rozdzielony liniami `1px`.
- **Wskazniki sentymentu (Fear & Greed / Analiza techniczna):** Zawsze czysta, liniowa skala strefowa z pionowym znacznikiem i neutralna liczba glowna — NIGDY teczowy predkosciomierz (rainbow arc) ani teczowe paski postepu.
- **Ramki:** Cienkie, ostre `1px solid var(--border)`.
- **Kontenery w flex-column:** Kazdy kontener wyrownany `margin: 0 auto` (np. `Breadcrumbs`) musi miec `width: 100%`, zeby nie wycentrowal sie w osi poprzecznej.
- **Jednolite znaczniki tickerow (`CompanyMonogram`):** Neutralne szare tlo (`--badge-bg`), cienka ramka (`--badge-border`) i wyrazny ticker (`--badge-text`) w `var(--font-mono)` — bez losowo kolorowych/sektorowych kwadratow.

### Standardy layoutu i nawigacji

- **Logo:** Czyste `WIGmarkets` bez podtytulow marketingowych.
- **Strona glowna (`/`):** Domyslna zakladka to tabela `Akcje GPW`. Kafelki w `Popularne` nie wyswietlaja komunikatu o braku wzmianek na Reddit ani zdublowanej etykiety `zmiana 24h:`.
- **Karta spolki (`/spolka/:ticker`):** Kontener `max-width: 1280px` (`max-w-7xl`), breadcrumb wyrownany do lewej krawedzi kontenera. Nad zagieciem ekranu na desktopie uklad 2-kolumnowy: lewa (~69%) glowny wykres, prawa (~31%) zwarty panel **„Kluczowe wskazniki”**. Ocena techniczna/sentyment znajduje sie w sekcji analizy technicznej wraz z krotkim opisem metodologii, a nie w naglowku ceny.

### Ikony

Biblioteka: **Lucide React** (`lucide-react`) — spojna, lekka, open-source, doskonala dla fintech UI.

```bash
npm install lucide-react
```

```jsx
import { TrendingUp, TrendingDown, Star, Search, ChevronDown, ExternalLink, Info } from 'lucide-react';

// Domyslne props dla spojnosci:
<TrendingUp size={16} strokeWidth={2} className="text-emerald-500" />
```

**Zasady uzycia ikon:**

- NIGDY nie uzywaj emoji w UI. Emoji renderuja sie niespoznie miedzy systemami (Windows vs Mac vs Android), nie skalujesz ich precyzyjnie i nie kontrolujesz koloru. Zawsze SVG z Lucide.
- Rozmiary: 16px (inline z tekstem, tabele), 20px (buttony, nav), 24px (hero elements, empty states)
- `strokeWidth`: 2 (domyslnie), 1.5 (dla wiekszych ikon 24px+)
- Kolor: via Tailwind `className` — nigdy inline color prop
- Ikony rynkowe: `TrendingUp` (wzrost, zielony), `TrendingDown` (spadek, czerwony), `Minus` (bez zmian, muted)
- Ikona gwiazdki (watchlist): `Star` — outline = nie obserwujesz, filled = obserwujesz (`fill="currentColor"`)
- Kazda ikona w nawigacji/toolbarze MUSI miec towarzyszacy `<span>` z tekstem LUB `title`/`aria-label` dla dostepnosci

**Mapowanie zastosowan:**

| Kontekst | Ikony |
|---|---|
| Nawigacja | Search, Bell, Sun/Moon, Star, ChevronDown, Menu |
| Akcje | Star (watchlist), Plus (portfolio), ExternalLink (linki zewn.) |
| Dane rynkowe | TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownRight |
| Sekcje | ChevronDown/ChevronUp (collapse), Maximize2 (fullscreen chart) |
| Informacyjne | Info (tooltips), HelpCircle (wyjasnienia), AlertTriangle (warning) |
| Tabele | ArrowUpDown (sortowanie), Download (CSV export), Filter |

### Komponenty — wspolne wzorce

**Karty (Card):**
- bg: `var(--bg-card)`, border: `1px solid var(--border-subtle)`, border-radius: `var(--card-radius)`
- Hover: `border-color: var(--border-hover)`, `transform: translateY(-1px)`, `transition: all 0.2s ease`
- Padding: `var(--card-padding)`

**Pill Badge:**
- Maly zaokraglony element z tlem i tekstem
- Warianty: up (zielone bg + zielony tekst), down (czerwone), neutral (niebieskie), muted (szare)
- `padding: 2px 8px`, `border-radius: 6px`, `font-size: 12-13px`, `font-weight: 500`

**Tabele:**
- Header: `text-secondary`, uppercase, `letter-spacing: 0.05em`, `font-size: 11px`, sticky
- Wiersz: `border-bottom: 1px solid var(--border-subtle)`
- Hover: `bg: var(--bg-elevated)`
- Zebra striping: NIE stosujemy. Uzywamy hover i subtelnych borders.

**Buttons:**
- Primary: `bg: var(--color-neutral)`, white text, `border-radius: 8px`
- Ghost: transparent bg, `border: 1px solid var(--border-default)`, `text-secondary`
- Hover: subtle brightness increase, nie dramatyczne zmiany

**Tooltip / micro-kontekst:**
- Przy wskaznikach technicznych i fundamentalnych — krotki tekst wyjasniajacy co dana wartosc oznacza
- `font-size: 12px`, `color: var(--text-muted)`, kursywa LUB w nawiasach

## Architektura projektu

```
wigmarkets/
├── api/                        # Vercel Serverless Functions (Node.js)
│   ├── stock.js                # /api/stock?ticker=PKN — dane spolki
│   ├── market.js               # /api/market — dane rynkowe (WIG20, WIG)
│   └── ...                     # Inne endpointy API
├── public/                     # Statyczne assety (logo SVG, favicons, OG images)
├── src/
│   ├── components/
│   │   ├── ui/                 # Atomic components (Button, Badge, Card, Tooltip)
│   │   ├── charts/             # Chart components (PriceChart, BarChart, GaugeChart)
│   │   ├── stock/              # Stock-specific (StockHero, KeyMetrics, TechnicalAnalysis)
│   │   ├── market/             # Market-wide (FearGreedIndex, SectorDominance, MarketTicker)
│   │   └── layout/             # Navbar, Footer, Sidebar, Breadcrumbs
│   ├── pages/                  # Route-level components (mapped via React Router)
│   │   ├── Home.jsx            # Strona glowna — dashboard GPW
│   │   ├── StockDetail.jsx     # Profil spolki (/stock/:ticker)
│   │   ├── Screener.jsx        # Screener akcji
│   │   └── Dividends.jsx       # Kalendarz dywidend
│   ├── lib/
│   │   ├── utils.js            # Formattery (formatPrice, formatVolume, formatPercent)
│   │   ├── api.js              # fetch() calls do /api/* endpointow
│   │   └── constants.js        # Stale (sektory, indeksy, config)
│   ├── hooks/                  # Custom hooks (useStock, useWatchlist, usePortfolio)
│   ├── data/                   # Statyczne dane (gpw-companies.js itp.)
│   ├── styles/
│   │   └── globals.css         # CSS variables, base styles, Tailwind imports
│   ├── App.jsx                 # React Router setup, route definitions
│   └── main.jsx                # Entry point (ReactDOM.createRoot)
├── CLAUDE.md                   # Ten plik — design system & project guidelines
├── index.html                  # Vite HTML entry point
├── vite.config.js              # Vite config (plugins, proxy, aliases)
├── vercel.json                 # Vercel config (rewrites SPA → index.html, serverless)
├── tailwind.config.js          # Tailwind config
└── package.json
```

**Wazne konwencje:**

- `/api` folder MUSI byc w roocie (wymaganie Vercel Serverless Functions)
- `gpw-companies.js` i inne pliki danych → przenieS do `src/data/`
- Glowny komponent aplikacji (`wigmarkets.jsx`) → powinien byc w `src/` jako `App.jsx`
- Routing: React Router DOM z `<BrowserRouter>`, definiowany w `App.jsx`
- Vercel rewrites: `vercel.json` musi przekierowywac wszystkie non-API routes do `index.html` (SPA fallback)

## Konwencje nazewnictwa

- Komponenty: PascalCase (`StockHero.jsx`, `FearGreedIndex.jsx`)
- Utility functions: camelCase (`formatPrice`, `getChangeColor`)
- CSS classes: Tailwind utilities (nie custom CSS classes, chyba ze absolutnie konieczne)
- Pliki danych/lib: camelCase (`stockData.js`, `apiHelpers.js`)

## Formatowanie danych — utility functions

Zawsze uzywaj spojnych formatterow:

```js
// Ceny: "109,94 zl" — polska notacja (przecinek dziesietny), z waluta
formatPrice(109.94) // → "109,94 zl"

// Duze liczby: "127,6 mld zl", "134.9 mln", "1.2 mln"
formatLargeNumber(127600000000) // → "127,6 mld"
formatLargeNumber(134900000)    // → "134,9 mln"
formatLargeNumber(1200000)      // → "1,2 mln"

// Procenty: "+1,46%" z kolorem, "▲ +1,46%" ze strzalka
formatPercent(1.46)  // → "+1,46%"  // zielony
formatPercent(-1.40) // → "-1,40%"  // czerwony

// Wskazniki: "19,84x" (z "x" suffix dla mnoznikow)
formatMultiple(19.84) // → "19,84x"
```

**WAZNE:** Polska notacja liczbowa — przecinek jako separator dziesietny, kropka lub spacja jako separator tysiecy. "1 200 000" lub "1.200.000", NIE "1,200,000".

## Endpointy API

### `GET /api/stooq?symbol={symbol}`

Pojedyncza spolka — kurs, wolumen, zmiana.

**Parametry:** `symbol` (wymagany) — symbol stooq (np. `pkn`, `cdr`, `xau`)

**Odpowiedz:**
```json
{ "symbol": "pkn", "close": 106.5, "volume": 312000, "change24h": 1.23, "change7d": -0.45 }
```

### `GET /api/gpw-bulk?symbols={symbols}`

Batch — wiele spolek jednoczesnie (max 300).

**Parametry:** `symbols` (wymagany) — symbole stooq, rozdzielone przecinkami (np. `pkn,cdr,pko`)

**Odpowiedz:**
```json
{
  "pkn": { "close": 106.5, "volume": 312000, "change24h": 1.23, "change7d": -0.45, "sparkline": [104.2, 105.1, 106.5] },
  "cdr": { "close": 182.4, "volume": 423000, "change24h": -2.90, "change7d": -4.15, "sparkline": [190.0, 185.2, 182.4] }
}
```

**Cache:** `s-maxage=30, stale-while-revalidate=60`

### `GET /api/gpw-screener`

Pelna lista ~330 spolek GPW z cenami i fundamentals.

**Parametry:** brak

**Odpowiedz:**
```json
{
  "ok": true,
  "stocks": [{ "id": 1, "ticker": "ALE", "stooq": "ale", "name": "Allegro.eu", "sector": "E-commerce", "cap": 24600, "pe": 22.1, "div": null }],
  "quotes": { "ALE": { "close": 38.72, "volume": 389000, "change24h": -3.21, "change7d": 0 } },
  "ts": "2026-02-20T12:00:00.000Z"
}
```

**Cache:** `s-maxage=86400, stale-while-revalidate=3600` (24h)

### `GET /api/history?symbol={symbol}&interval={interval}`

Historia cen OHLC.

**Parametry:**
- `symbol` (wymagany) — symbol stooq
- `interval` (opcjonalny) — `1d` (domyslnie, zakres 1 rok) lub `1h` (zakres 7 dni)

**Odpowiedz:**
```json
{
  "prices": [
    { "date": "2025-01-01", "open": 103.0, "high": 105.5, "low": 102.8, "close": 104.2 },
    { "date": "2025-01-02", "open": 104.2, "high": 107.0, "low": 104.0, "close": 106.5 }
  ]
}
```

### `GET /api/intraday?symbol={symbol}`

Dane intraday (5-minutowe bary) z ostatniego dnia handlowego.

**Parametry:** `symbol` (wymagany) — symbol stooq

**Odpowiedz:**
```json
{
  "prices": [
    { "time": "09:00", "open": 104.0, "high": 104.5, "low": 103.8, "close": 104.2 },
    { "time": "09:05", "open": 104.2, "high": 104.8, "low": 104.1, "close": 104.6 }
  ]
}
```

### `GET /api/indices`

Indeksy GPW (WIG20, WIG, mWIG40, sWIG80).

**Parametry:** brak

**Odpowiedz:**
```json
[
  { "name": "WIG20", "value": 2341.87, "change24h": 0.82, "sparkline": [{ "date": "2025-01-01", "close": 2300.0 }] }
]
```

**Cache:** `s-maxage=30, stale-while-revalidate=60`

### `GET /api/fundamentals?symbol={symbol}`

Dane fundamentalne spolki (income statement, balance sheet, key statistics).

**Parametry:** `symbol` (wymagany) — symbol stooq

**Odpowiedz:**
```json
{
  "symbol": "pkn",
  "years": [2024, 2023, 2022, 2021],
  "annual": [{ "year": 2024, "revenue": 120000, "netIncome": 8500, "ebitda": 15000 }],
  "current": { "revenue": 120000, "netIncome": 8500, "ebitda": 15000, "eps": 12.5, "bookValue": 95.2, "netDebt": 25000 }
}
```

Wartosci revenue/netIncome/ebitda/netDebt w **milionach PLN**. EPS i bookValue w **PLN/akcje**.

### `GET /api/news?q={query}&limit={limit}`

Wiadomosci rynkowe z Google News RSS.

**Parametry:**
- `q` (opcjonalny) — fraza wyszukiwania (domyslnie: `GPW gielda akcje spolki`)
- `limit` (opcjonalny) — max wynikow (domyslnie: 10, max: 30)

**Odpowiedz:**
```json
{
  "items": [{ "title": "PKN Orlen...", "link": "https://...", "pubDate": "2026-02-20T10:00:00Z", "source": "Bankier.pl" }]
}
```

### `GET /api/reddit`

Endpoint wylaczony ze wzgledow prawnych (zakaz nieautoryzowanego scrapingu Reddit `.json` bez licencji API). Zwraca pusta strukture `{ ranked: [], postsScanned: 0, disabled: true }`.

## Przeplyw danych

### Zrodla danych

Wszystkie dane rynkowe pochodza z **Yahoo Finance API**, proxy'owane przez serverless functions w `api/`:

1. **Yahoo Finance v8/chart** (bez auth) — dane cenowe: close, volume, OHLC, sparkline
2. **Yahoo Finance v7/quote** (wymaga crumb + cookie) — ceny + fundamentals (marketCap, P/E, divYield)
3. **Yahoo Finance v10/quoteSummary** (wymaga crumb + cookie) — income statement, balance sheet, EPS
4. **Google News RSS** — agregacja wylacznie naglowkow (bez kopiowania leadow/zdjec) z obowiazkowymi linkami do wydawcow
5. **Oficjalne API NBP** (`api.nbp.pl`) — tabele kursowe A i C

**WAZNE (licencje danych rynkowych):** Notowania GPW z Yahoo Finance / Stooq sa tymczasowe i opoznione min. 15 minut. Przed komercyjnym skalowaniem serwisu nalezy podpiac komercyjna licencje GPW / autoryzowanego vendora danych.

### Persystencja lokalna (localStorage / sessionStorage)

| Klucz | Dane |
|---|---|
| `theme` | `"light"` (domyslny) / `"dark"` — tryb jasny / neutralny grafitowy ciemny |
| `watchlist` | JSON array tickerow obserwowanych |
| `portfolio_v1` | JSON array pozycji portfela (wylacznie lokalnie) |
| `price_alerts_v1` | JSON array alertow cenowych (wylacznie lokalnie) |
| `wm_community_notes_v1` | Prywatne notatki uzytkownika (wylacznie lokalnie, bez sztucznych glosow) |
| `wm_cache_*` | Krotkotrwala pamiec podreczna notowan |
| `wm_vite_preload_reload` | `sessionStorage` — ochrona przed petla przeladowan po deployu |

## Checklista zgodnosci prawnej (OBOWIAZKOWA przed kazdym commitem i pushem)

**KAZDA zmiana w projekcie (kod, dane, teksty, kalkulatory, API, workflow, naglowki) MUSI przejsc ponizsza kontrole prawna przed commitem i przed `git push`.** Automatyczna weryfikacje uruchamia `npm run legal:audit` oraz hook `.git/hooks/pre-push` (`npm run legal:audit:strict`).

1. **Zakaz fabrykowanych danych i manipulacji rynkowej (MAR art. 12/15, ustawa o PNPR):**
   - ZERO zmyslonych komunikatow ESPI (`src/data/espi-seed.js` musi pozostac pusty `[]`).
   - ZERO udawanych glosow spolecznosci / losowych licznikow (`seedBull`, `seedBear`, `hashSymbol`).
   - ZERO losowych wykresow sparkline (`Math.random()` w wykresach — gdy brak danych, wyswietl `b.d.`).
   - ZERO wymyslonych danych makro/NBP/dywidend ze stemplem dzisiejszej daty — w razie awarii API zwroc HTTP `503` + `Cache-Control: no-store` i uczciwy komunikat o braku danych.
   - Podsumowania sesji (`scripts/generate-daily-recap.mjs`) nie moga byc publikowane jako zamkniecie sesji przed `17:15` CET/CEST.
2. **Zakaz nieautoryzowanych rekomendacji inwestycyjnych (MAR UE 596/2014, MiFID II, art. 76 UOIF):**
   - ZERO ocen „Kupuj” / „Trzymaj” / „Sprzedaj”, cen docelowych (`targetPrice`), wycen „fair value”, progow wejscia („nie przeplacaj powyzej...”) oraz etykiet „Tania”/„Droga” w analizach i na kartach spolek.
   - ZERO Schema.org `FinancialProduct` z `Offer` lub `provider: WIGmarkets.pl`.
   - Obowiazkowe, widoczne zastrzezenia MAR/MiFID na stronach analiz, spolek, kalkulatorow, artykulow i w stopce.
3. **Uczciwe oznaczanie opoznien danych i znakow towarowych (UOKiK, PWP art. 156):**
   - ZERO etykiet „na zywo”, „w czasie rzeczywistym” lub „LIVE” przy opoznionych danych GPW/ETF/USA/indeksow — oznaczaj uczciwie jako „opoznione min. 15 min” lub „dane EOD”.
   - Nazwa autorskiego indeksu nastrojow to **„Indeks Nastrojow Rynku Akcji”** (nie „GPW Fear & Greed Index”), z klauzula braku powiazan z GPW S.A., GPW Benchmark S.A., KNF, NBP i CNN.
   - Logo `WIGmarkets` renderowane jednolicie (bez wyodrebniania samego znaku „WIG”).
4. **Prawo autorskie, prawa wydawcow prasowych i zakaz scrapingu (art. 99^7 PrAut, DSM art. 15):**
   - ZERO hotlinkowania zdjec prasowych (`image: null` w `data/news.json`, brak `fetchOGImage`) i ZERO kopiowania leadow/streszczen (`description: ""` w `data/news.json`).
   - Obowiazkowy bezposredni link `<a href="https://...">` z atrybutem `rel="noopener noreferrer"` do zrodla kazdego naglowka (rowniez w `middleware.js` i stronach dla botow).
   - ZERO scrapingu Bankier.pl (`new-charts/get-data`), Reddit `.json` i baz konkurencji; ZERO sub-redystrybucji notowan GPW w iframe (`/embed/heatmapa` wylaczony).
5. **Prawidlowe kalkulatory, podatki, obligacje, brokerzy (UOKiK, ustawa o kredycie hipotecznym, ESMA, Omnibus):**
   - Kalkulatory musza odzwierciedlac aktualne prawo: strata PIT-38 do 100% / 5 mln zl (art. 9 ust. 3 PIT), limit odliczenia WHT z umowy UPO (15%, dopata 4% przy 30% bez W-8BEN), oplaty za wczesniejszy wykup obligacji (EDO 3 zl, COI 2 zl, TOS 1 zl), oficjalne stawki MF/NBP/GUS (dane niepotwierdzone oznaczone jako `szacunek`).
   - Kalkulator hipoteczny musi miec klauzule RRSO / ustawa o kredycie hipotecznym / art. 66 KC.
   - Tabele brokerow: ZERO arbitralnych ocen gwiazdkowych (dyrektywa Omnibus), aktualne standardowe prowizje z nakazem weryfikacji TOiP, pelne ostrzezenie o ryzyku **ESMA CFD** oraz poprawne reguly KDPW (max 20 100 EUR, nie BFG dla akcji) i progu KNF SSR (`0,1%`).
   - Kazda nowa strona/artykul przed publikacja sprawdzona pod katem poprawnych tickerow (`XTB`, `ETFBW20TR`, `FM40`), oficjalnych kodow ISIN z KID oraz linkow wylacznie do oficjalnych rejestrow (`espi.knf.gov.pl`, `gpw.pl`, `nbp.pl`, `obligacjeskarbowe.pl`).
6. **RODO, PKE, UŚUDE, DSA, AI Act, Open Source i bezpieczenstwo:**
   - Czcionki hostowane WYLACZNIE lokalnie (`@fontsource/*`) — ZERO wywolan do `fonts.googleapis.com` / `fonts.gstatic.com`.
   - Przed kazdym pushem na produkcje (`main`) wszystkie dane uslugodawcy w `src/config/editorial.js` (`OPERATOR`) musza byc wypelnione (ZERO pozostalych `[UZUPELNIJ:`).
   - Wszystkie nowe klucze `localStorage`/`sessionStorage` musza zostac dopisane do `§6` Polityki prywatnosci (`src/pages/LegalPage.jsx` i `scripts/generate-bot-pages.mjs`).
   - Zachowuj atrybucje Open Source (**TradingView Lightweight Charts — Apache 2.0** w stopce i Regulaminie) oraz klauzule przejrzystosci AI Act (art. 50).
   - Kazdy nowy endpoint `/api/*` musi uzywac `api/_validate.js` (`singleParam`, allowlista symboli, `safeHttpUrl`), nie wyciekac `err.message`, ustawiac `Cache-Control` dopiero po sukcesie i miec bezpieczenstwo naglowkow w `vercel.json` (HSTS, CSP, nosniff, X-Frame-Options).
   - **WCAG 2.1 AA:** ZERO `outline: "none"`, kazdy klikalny element dostepny z klawiatury (`tabIndex`, `Enter`/`Space`), zachowane `<main id="main-content">` i skip-link.
7. **Prawo prasowe — pozycjonowanie edukacyjno-narzedziowe (art. 20 / 45 Prawa prasowego):**
   - ZERO Schema.org `"@type": "NewsArticle"` ani `"NewsMediaOrganization"` — uzywaj neutralnych `"Article"` i `"Organization"`.
   - ZERO mapy Google News (`public/sitemap-news.xml`, tagow `<news:news>`, wpisu w `robots.txt` / `sitemap.xml`).
   - ZERO prasowych etykiet UI/metadanych („Redakcja WIGmarkets”, „Redakcja i autorzy”, „depesze redakcyjne”) — uzywaj neutralnych okreslen „Zespol merytoryczny” / „Zespol WIGmarkets.pl” / „Opracowania rynkowe” (przy zachowaniu dzialajacych tras `/redakcja` i `/autor/:slug` bez 404).
   - **Przed kazdym commitem i pushem uruchom:** `npm run build && npm run legal:audit && npm run seo:audit` (a przed pushem na `main`: `npm run legal:audit:strict`).

## Zmienne srodowiskowe

Projekt **nie wymaga** zadnych zmiennych srodowiskowych. Wszystkie API (Yahoo Finance, Google News, Reddit) sa publiczne i nie wymagaja kluczy API. Crumb auth do Yahoo jest pobierany dynamicznie w runtime.

Pliki `.env`, `.env.local`, `.env.*.local` sa w `.gitignore` na wypadek przyszlego uzycia.

## Anti-patterns — czego NIGDY nie robimy

### Design

- Kolorowe ikonki-badge'e (fioletowe "P", zielone "ZN" itp.) oraz losowo/sektorowo kolorowe kwadraty tickerow — to wizualny szum w stylu kryptowalut; uzywamy jednolitych neutralnych badge'y
- Kolorowanie ceny akcji na zielono/czerwono lub neonowe pigulki za procentami — cena jest ZAWSZE neutralna, a zielony/czerwony dotycza wylacznie wartosci procentowych i wykresu
- Jaskrawy niebieski `#3b82f6` oraz niebieski zafarb Tailwind slate w Dark Mode — uzywamy instytucjonalnego granatu (`#1E3A5F`) i neutralnego grafitu (`#0B0D10`)
- Duze zaokraglenia (`12–20px`), poswiaty (`box-shadow` glow) i gradientowe karty — stosujemy ostre `4–6px` i cienkie ramki `1px solid`
- Generyczne fonty: Roboto, Arial jako primary font oraz `JetBrains Mono` z przekreslonym zerem (uzywamy `IBM Plex Sans` + `Noto Sans Mono` z `tabular-nums` i `zero: 0`)
- Teczowe predkosciomierze SVG (rainbow speedometer gauges) oraz kolorowe paski postepu dla pod-wskaznikow sentymentu
- Dekoracyjne ikony przy zakladkach nawigacyjnych i naglowkach kart ("icon-itis") oraz zbedne zagniezdzone ramki w kartach ("card soup")
- Agresywne CTA: "KUPUJ" / "SPRZEDAJ" w duzych kolorowych przyciskach — jestesmy portalem informacyjnym, nie brokerem. Sygnaly techniczne opisujemy jako "Pozytywny" / "Neutralny" / "Negatywny"
- Purple gradients na bialym tle — typowy "AI slop"
- Zbyt ciasne row heights w tabelach (<44px) — dane musza oddychac
- Ikony bez labeli — kazda ikona w navie musi miec tooltip lub tekst
- Emoji w UI — nigdy. Zawsze SVG ikony z Lucide React. Emoji sa niesporine cross-platform, niestylowalne i nieprofesjonalne
- Jednorodne dark mode — bez depth system wyglada plasko. Zawsze uzywaj min. 3 poziomow surface
- Zebra striping w tabelach — zamiast tego: hover state + subtle borders

### Kod

- Inline styles — uzywaj Tailwind classes
- Hardcoded kolory w JSX — zawsze CSS variables lub Tailwind config
- Brak obslugi null/undefined — jesli dane sa niedostepne, pokaz "b.d." (brak danych) w muted color, nie "—", "0", "null" czy pusty string
- `console.log` w produkcji — czysc przed deployem
- Gigantyczne komponenty — max ~200 linii na komponent, potem wydzielaj

### UX

- Wall of data bez hierarchii — kazda strona musi miec jasny focal point
- Brak disclaimerow przy sygnalach technicznych — zawsze dodawaj "Nie stanowi rekomendacji inwestycyjnej"
- Brak loading states — kazdy komponent z danymi musi miec skeleton/pulse loading
- Brak hover/active states — kazdy klikalny element musi miec feedback

## Wskazowki dla Claude Code

1. **Zanim zaczniesz kodowac** nowa strone lub komponent — najpierw opisz krotko plan (jakie sekcje, jaki layout, jakie dane). Potem koduj.
2. **Spojnosc > Kreatywnosc** — nowe elementy musza wygladac jak czesc tego samego systemu. Sprawdz istniejace komponenty zanim stworzysz nowy.
3. **Mobile-first responsywnosc** — zawsze mysl o tym, jak komponent wyglada na 375px. Tabele dostaja horizontal scroll, gridy stack sie do single-column.
4. **Dane po polsku** — labele, naglowki, opisy UI, buttony, placeholder tekst — wszystko po polsku. Komentarze w kodzie moga byc po angielsku.
5. **Testy wizualne** — po stworzeniu komponentu, sprawdz czy:
   - Hierarchia wizualna jest jasna (co jest najwazniejsze?)
   - Spacing jest konsystentny (nie "na oko")
   - Kolory semantyczne sa prawidlowe (zielony=wzrost, czerwony=spadek)
   - Font mono jest uzyty dla WSZYSTKICH wartosci liczbowych
   - Brak danych jest obsluzony ("b.d." zamiast crash)
6. **Pracuj na branchu wskazanym w instrukcjach** — nigdy nie pushuj bezposrednio na `main` bez jawnego pozwolenia
7. **Testuj build i zgodnosc prawna przed commitem i pushem** — ZAWSZE uruchom `npm run build && npm run legal:audit && npm run seo:audit` (hook `.git/hooks/pre-push` wymusza `npm run legal:audit:strict` przed kazdym `git push`)
8. **Preferuj male, focused commity** — kazdy commit powinien robic jedna rzecz; opisuj "co" i "dlaczego"
9. **Zachowuj kompatybilnosc z Vercel** — API handlery musza eksportowac `default async function handler(req, res)`; file-based routing
10. **Symbole stooq lowercase, tickery uppercase** — zachowuj te konwencje we wszystkich nowych danych
11. **Nie modyfikuj `gpw-companies.js` bez potrzeby** — to master lista; zmiany wplywaja na caly projekt
12. **Formatuj liczby po polsku** — uzywaj formatterow z `utils.js` (locale `pl-PL`), nie `.toFixed()`
