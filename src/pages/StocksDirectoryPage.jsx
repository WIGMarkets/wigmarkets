import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { GPW_COMPANIES } from "../data/gpw-companies.js";
import { useSEO, SITE_URL } from "../lib/seo.js";

export default function StocksDirectoryPage({ theme }) {
  const [query, setQuery] = useState("");
  const [indexFilter, setIndexFilter] = useState("ALL");

  useSEO({
    path: "/spolki",
    title: "Lista spółek GPW A–Z — katalog 391 emitentów | WIGmarkets.pl",
    description: `Pełny alfabetyczny katalog ${GPW_COMPANIES.length} spółek notowanych na GPW w Warszawie (WIG20, mWIG40, sWIG80 i szeroki WIG) z bezpośrednimi linkami do kursów i analiz.`,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...GPW_COMPANIES]
      .filter((c) => indexFilter === "ALL" || c.index === indexFilter)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().includes(q) || (c.sector || "").toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, "pl"));
  }, [query, indexFilter]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const c of filtered) {
      const ch = (c.name[0] || "#").toUpperCase();
      const letter = /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(ch) ? ch : "0–9";
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(c);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "pl"));
  }, [filtered]);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Lista wszystkich spółek GPW A–Z (${GPW_COMPANIES.length})`,
      url: `${SITE_URL}/spolki`,
      inLanguage: "pl-PL",
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: GPW_COMPANIES.length,
        itemListElement: GPW_COMPANIES.slice(0, 100).map((c, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${c.name} (${c.ticker})`,
          url: `${SITE_URL}/spolka/${c.ticker}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Spółki GPW A–Z", item: `${SITE_URL}/spolki` },
      ],
    },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / <span>Spółki GPW A–Z</span>
      </nav>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Katalog spółek GPW A–Z ({GPW_COMPANIES.length} emitentów)
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 20px", lineHeight: 1.6, maxWidth: 820 }}>
        Pełna alfabetyczna lista aktywnych spółek notowanych na Giełdzie Papierów Wartościowych w Warszawie. Wybierz spółkę, aby zobaczyć bieżący kurs, wykres, wskaźniki P/E, dywidendy i analizę techniczną.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 18 }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtruj po nazwie, tickerze lub sektorze…"
          style={{
            padding: "8px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`,
            background: theme.bgCard, color: theme.textBright, fontSize: 13.5, minWidth: 260,
          }}
        />
        {["ALL", "WIG20", "mWIG40", "sWIG80", "WIG"].map((idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setIndexFilter(idx)}
            style={{
              padding: "7px 12px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${indexFilter === idx ? theme.accent : theme.border}`,
              background: indexFilter === idx ? theme.accentSolid : theme.bgCard,
              color: indexFilter === idx ? theme.accentText : theme.textSecondary,
            }}
          >
            {idx === "ALL" ? "Wszystkie" : idx}
          </button>
        ))}
      </div>

      {/* Alphabet quick jump */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 24 }}>
        {grouped.map(([letter]) => (
          <a
            key={letter}
            href={`#litera-${letter}`}
            style={{
              padding: "4px 9px", borderRadius: 4, border: `1px solid ${theme.border}`,
              background: theme.bgCard, color: theme.textBright, fontSize: 12,
              fontFamily: "var(--font-mono)", fontWeight: 600, textDecoration: "none",
            }}
          >
            {letter}
          </a>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {grouped.map(([letter, list]) => (
          <section key={letter} id={`litera-${letter}`} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 18 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: theme.textBright, margin: "0 0 12px", paddingBottom: 8, borderBottom: `1px solid ${theme.border}` }}>
              {letter} <span style={{ fontSize: 12, color: theme.textMuted, fontWeight: 500 }}>({list.length})</span>
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
              {list.map((c) => (
                <Link
                  key={c.ticker}
                  to={`/spolka/${c.ticker}`}
                  style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
                    padding: "8px 10px", borderRadius: 4, border: `1px solid ${theme.border}`,
                    background: theme.bgCardAlt, textDecoration: "none", color: "inherit", fontSize: 13,
                  }}
                >
                  <span style={{ color: theme.textBright, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.name}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, fontWeight: 700, color: theme.accent, flexShrink: 0 }}>
                    {c.ticker}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
