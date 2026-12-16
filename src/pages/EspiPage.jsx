import { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fetchEspiFilings } from "../lib/api.js";
import NotFoundPage from "./NotFoundPage.jsx";

function safeHttpUrl(url) {
  try {
    const parsed = new URL(String(url || ""));
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch {
    return "";
  }
}

const CATEGORIES = ["Wszystkie", "Wyniki", "Dywidenda", "Akcjonariat", "Raport bieżący"];

export default function EspiPage({ theme }) {
  const { slug } = useParams();
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("Wszystkie");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchEspiFilings("", 40).then((d) => {
      if (!cancelled) {
        setItems(Array.isArray(d?.items) ? d.items : []);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) {
        setItems([]);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const selectedItem = useMemo(
    () => (slug ? items.find((i) => i.slug === slug) : null),
    [slug, items]
  );

  const isMissingSlug = Boolean(slug) && !loading && !selectedItem;

  useSEO(!isMissingSlug ? {
    path: slug && selectedItem ? `/espi/${slug}` : "/espi",
    title: selectedItem
      ? `${selectedItem.title} — Komunikat ESPI/EBI | WIGmarkets.pl`
      : "Komunikaty ESPI i EBI GPW — przegląd nagłówków | WIGmarkets.pl",
    description: selectedItem
      ? (selectedItem.description || selectedItem.title)
      : "Agregacja nagłówków komunikatów ESPI i EBI spółek notowanych na GPW w Warszawie z linkami do źródeł. Oficjalnym źródłem raportów jest system ESPI KNF i GPW.",
  } : null);

  if (isMissingSlug) return <NotFoundPage theme={theme} />;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (category !== "Wszystkie" && it.category !== category) return false;
      if (q) {
        const hay = `${it.title} ${it.ticker || ""} ${it.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, category, query]);

  if (slug && selectedItem) {
    return (
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
        <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
          <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link>
          {" / "}
          <Link to="/espi" style={{ color: theme.textSecondary, textDecoration: "none" }}>Komunikaty ESPI/EBI</Link>
          {" / "}
          Raport
        </div>
        <article style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 24 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10, fontSize: 12, color: theme.textMuted }}>
            <span>{selectedItem.category}</span>
            <span>·</span>
            <span>{selectedItem.dateFormatted || selectedItem.dateISO}</span>
            {selectedItem.ticker && (
              <>
                <span>·</span>
                <Link to={`/spolka/${selectedItem.ticker}`} style={{ color: theme.accent, fontWeight: 700, fontFamily: "var(--font-mono)", textDecoration: "none" }}>
                  {selectedItem.ticker}
                </Link>
              </>
            )}
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: theme.textBright, margin: "0 0 14px", lineHeight: 1.35 }}>
            {selectedItem.title}
          </h1>
          <p style={{ fontSize: 14.5, color: theme.textSecondary, lineHeight: 1.65, margin: "0 0 18px" }}>
            Pełna treść raportu bieżącego dostępna jest bezpośrednio u wydawcy lub w oficjalnym systemie ESPI KNF / GPW.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {safeHttpUrl(selectedItem.link) && (
              <a
                href={safeHttpUrl(selectedItem.link)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "8px 14px", background: theme.accentSolid, color: theme.accentText,
                  borderRadius: 4, fontSize: 13, fontWeight: 600, textDecoration: "none",
                }}
              >
                Przejdź do źródła komunikatu ↗
              </a>
            )}
            <a
              href="https://www.gpw.pl/komunikaty"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: "8px 14px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
                color: theme.textBright, borderRadius: 4, fontSize: 13, fontWeight: 600, textDecoration: "none",
              }}
            >
              Oficjalne ESPI na GPW.pl ↗
            </a>
            <Link
              to="/espi"
              style={{
                padding: "8px 14px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
                color: theme.textBright, borderRadius: 4, fontSize: 13, fontWeight: 600, textDecoration: "none",
              }}
            >
              Wszystkie komunikaty ESPI
            </Link>
          </div>
        </article>
      </div>
    );
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Komunikaty ESPI i EBI GPW",
    url: `${SITE_URL}/espi`,
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Komunikaty ESPI i EBI
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>
        Komunikaty ESPI / EBI — raporty bieżące GPW
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 12px", lineHeight: 1.6 }}>
        Agregacja nagłówków raportów bieżących i okresowych spółek notowanych na GPW w Warszawie z zewnętrznych kanałów RSS (wyłącznie charakter poglądowy).
        Wiążącym, oficjalnym źródłem komunikatów ESPI/EBI jest{" "}
        <a href="https://espi.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>
          system ESPI KNF
        </a>{" "}
        oraz{" "}
        <a href="https://www.gpw.pl/komunikaty" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>
          GPW.pl
        </a>.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 18 }}>
        <input
          type="search"
          placeholder="Szukaj po tickerze lub treści (np. PKO, dywidenda)…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            flex: "1 1 260px", padding: "9px 12px", borderRadius: 4,
            border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
            fontSize: 13.5,
          }}
        />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: "7px 12px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
                  border: `1px solid ${active ? theme.accent : theme.border}`,
                  background: active ? theme.accentBg : theme.bgCard,
                  color: active ? theme.textBright : theme.textSecondary,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {loading && <div style={{ fontSize: 13, color: theme.textMuted, marginBottom: 12 }}>Odświeżanie strumienia ESPI…</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {!loading && filtered.length === 0 && (
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20, fontSize: 13.5, color: theme.textSecondary, lineHeight: 1.6 }}>
            Brak bieżących nagłówków ESPI/EBI do wyświetlenia w kanale agregacyjnym. Sprawdź oficjalne komunikaty bezpośrednio w{" "}
            <a href="https://espi.knf.gov.pl/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent, fontWeight: 600 }}>
              ESPI KNF ↗
            </a>{" "}
            lub na{" "}
            <a href="https://www.gpw.pl/komunikaty" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent, fontWeight: 600 }}>
              GPW.pl ↗
            </a>.
          </div>
        )}
        {filtered.map((item) => {
          const safeLink = safeHttpUrl(item.link);
          return (
            <div key={item.id} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {item.ticker && (
                    <Link
                      to={`/spolka/${item.ticker}`}
                      style={{
                        fontFamily: "var(--font-mono)", fontSize: 11.5, fontWeight: 700,
                        padding: "2px 7px", borderRadius: 4, background: theme.bgCardAlt,
                        border: `1px solid ${theme.border}`, color: theme.textBright, textDecoration: "none",
                      }}
                    >
                      {item.ticker}
                    </Link>
                  )}
                  <span style={{ fontSize: 11.5, color: theme.accent, fontWeight: 600 }}>{item.category}</span>
                </div>
                <span style={{ fontSize: 12, color: theme.textMuted, fontFamily: "var(--font-mono)" }}>
                  {item.dateFormatted || item.dateISO}
                </span>
              </div>
              {safeLink ? (
                <a href={safeLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: 15, fontWeight: 700, color: theme.textBright, textDecoration: "none", display: "block", marginBottom: 4 }}>
                  {item.title} <span style={{ fontSize: 12, color: theme.accent, fontWeight: 500 }}>↗</span>
                </a>
              ) : (
                <div style={{ fontSize: 15, fontWeight: 700, color: theme.textBright, marginBottom: 4 }}>
                  {item.title}
                </div>
              )}
              {item.source && (
                <div style={{ fontSize: 11.5, color: theme.textMuted }}>Źródło kanału: {item.source}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
