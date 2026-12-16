import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import { fetchNbpRates, fetchBulk } from "../lib/api.js";
import { FOREX } from "../data/stocks.js";
import { CURRENCY_PAGES, CURRENCY_CONVERSIONS } from "../data/currencies-meta.js";
import { fmt, changeFmt, changeColor } from "../lib/formatters.js";

export default function CurrenciesPage({ theme, mode = "hub" }) {
  const [nbp, setNbp] = useState(null);
  const [forexQuotes, setForexQuotes] = useState({});
  const [amount, setAmount] = useState(100);
  const [fromCode, setFromCode] = useState("EUR");
  const [toCode, setToCode] = useState("PLN");

  const metaByMode = {
    hub: {
      path: "/waluty",
      title: "Kursy walut NBP i Forex — EUR, USD, CHF, GBP | WIGmarkets.pl",
      description: "Kursy walut w Polsce: oficjalna tabela A i C NBP, orientacyjne notowania Forex (dane opóźnione: EUR/PLN, USD/PLN, CHF/PLN, GBP/PLN) oraz kalkulator walutowy.",
      h1: "Kursy walut NBP i rynek Forex",
    },
    nbp: {
      path: "/waluty/kursy-nbp",
      title: "Kursy średnie NBP dzisiaj — Tabela A i Tabela C | WIGmarkets.pl",
      description: "Dzisiejsze oficjalne kursy średnie walut Narodowego Banku Polskiego (Tabela A oraz kursy kupna i sprzedaży Tabela C).",
      h1: "Oficjalne kursy walut NBP (Tabela A i C)",
    },
    calc: {
      path: "/waluty/kalkulator-walutowy",
      title: "Kalkulator walutowy — przelicznik walut NBP i Forex | WIGmarkets.pl",
      description: "Szybki kalkulator walutowy online: przelicz EUR, USD, CHF, GBP, CZK i inne waluty na PLN według aktualnego kursu średniego NBP.",
      h1: "Kalkulator walutowy (kursy NBP)",
    },
  }[mode];

  useSEO(metaByMode);

  useEffect(() => {
    let cancelled = false;
    fetchNbpRates().then((d) => { if (!cancelled && d) setNbp(d); });
    const plnPairs = FOREX.slice(0, 20).map((f) => f.stooq);
    fetchBulk(plnPairs).then((d) => { if (!cancelled && d) setForexQuotes(d); });
    return () => { cancelled = true; };
  }, []);

  const rateMap = useMemo(() => {
    const map = { PLN: 1 };
    for (const r of nbp?.ratesA || []) {
      map[r.code] = r.mid;
    }
    return map;
  }, [nbp]);

  const converted = useMemo(() => {
    const rFrom = rateMap[fromCode];
    const rTo = rateMap[toCode];
    if (!rFrom || !rTo) return null;
    return (Number(amount) || 0) * (rFrom / rTo);
  }, [amount, fromCode, toCode, rateMap]);

  const buySellMap = useMemo(() => {
    const m = new Map();
    for (const r of nbp?.ratesC || []) m.set(r.code, r);
    return m;
  }, [nbp]);

  const availableCodes = useMemo(() => ["PLN", ...(nbp?.ratesA || []).map((r) => r.code)], [nbp]);

  const cardStyle = {
    background: theme.bgCard,
    border: `1px solid ${theme.border}`,
    borderRadius: 4,
    padding: 20,
    marginBottom: 22,
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: metaByMode.h1,
    url: `${SITE_URL}${metaByMode.path}`,
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Waluty
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 700, color: theme.textBright, margin: "0 0 8px" }}>{metaByMode.h1}</h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 18px", lineHeight: 1.6 }}>
        {metaByMode.description}
      </p>

      {/* Subnav */}
      <div style={{ display: "flex", gap: 16, borderBottom: `1px solid ${theme.border}`, marginBottom: 22, overflowX: "auto" }}>
        {[
          { to: "/waluty", label: "Przegląd walut", active: mode === "hub" },
          { to: "/waluty/kursy-nbp", label: "Tabela NBP (A i C)", active: mode === "nbp" },
          { to: "/waluty/kalkulator-walutowy", label: "Kalkulator walutowy", active: mode === "calc" },
        ].map((t) => (
          <Link
            key={t.to}
            to={t.to}
            style={{
              padding: "10px 2px",
              fontSize: 13.5,
              fontWeight: t.active ? 600 : 500,
              color: t.active ? theme.textBright : theme.textSecondary,
              borderBottom: t.active ? `2px solid ${theme.accentLine || theme.accent}` : "2px solid transparent",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Calculator */}
      <section style={cardStyle}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Przelicznik walutowy {nbp?.effectiveDate ? `(kurs NBP z ${nbp.effectiveDate})` : ""}
        </h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{
              width: 140, padding: "9px 12px", borderRadius: 4,
              border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright,
              fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 600,
            }}
          />
          <select
            value={fromCode}
            onChange={(e) => setFromCode(e.target.value)}
            style={{ padding: "9px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontFamily: "var(--font-mono)" }}
          >
            {availableCodes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button
            type="button"
            onClick={() => { setFromCode(toCode); setToCode(fromCode); }}
            style={{ padding: "9px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgCardAlt, color: theme.textBright, cursor: "pointer" }}
          >
            Zamień
          </button>
          <select
            value={toCode}
            onChange={(e) => setToCode(e.target.value)}
            style={{ padding: "9px 12px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontFamily: "var(--font-mono)" }}
          >
            {availableCodes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div style={{ fontSize: 18, fontWeight: 700, color: theme.textBright, fontFamily: "var(--font-mono)", marginLeft: "auto" }}>
            {converted != null ? `${fmt(converted, 2)} ${toCode}` : "b.d."}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
          {CURRENCY_CONVERSIONS.map((cv) => (
            <Link
              key={cv.slug}
              to={`/waluty/przelicznik/${cv.slug}`}
              style={{
                fontSize: 12, padding: "5px 10px", borderRadius: 4,
                background: theme.bgCardAlt, border: `1px solid ${theme.border}`,
                color: theme.textSecondary, textDecoration: "none",
              }}
            >
              {cv.amount} {cv.code} na PLN
            </Link>
          ))}
        </div>
      </section>

      {/* Main currency pages grid */}
      <section style={cardStyle}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 14px" }}>
          Główne pary walutowe (dane orientacyjne, opóźnione)
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
          {CURRENCY_PAGES.map((cp) => {
            const q = forexQuotes[cp.stooq];
            const nbpRate = rateMap[cp.code];
            return (
              <Link
                key={cp.slug}
                to={`/waluty/${cp.slug}`}
                style={{
                  display: "block", padding: 14, background: theme.bgCardAlt,
                  border: `1px solid ${theme.border}`, borderRadius: 4, textDecoration: "none", color: "inherit",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: theme.textBright }}>{cp.pairName}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: q?.change24h != null ? changeColor(q.change24h, theme) : theme.textMuted }}>
                    {q?.change24h != null ? changeFmt(q.change24h) : "b.d."}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: theme.textSecondary, marginBottom: 6 }}>{cp.name}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 16, fontWeight: 700, color: theme.textBright }}>
                  {q?.close != null ? fmt(q.close, 4) : (nbpRate ? fmt(nbpRate, 4) : "b.d.")}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* NBP Table */}
      <section style={cardStyle}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: "0 0 12px" }}>
          Tabela kursów średnich NBP {nbp?.tableNo ? `(${nbp.tableNo}, ${nbp.effectiveDate})` : ""}
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, fontSize: 11, textTransform: "uppercase" }}>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Waluta</th>
                <th style={{ textAlign: "left", padding: "8px 10px" }}>Kod</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Kurs średni (A)</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Kupno (C)</th>
                <th style={{ textAlign: "right", padding: "8px 10px" }}>Sprzedaż (C)</th>
              </tr>
            </thead>
            <tbody>
              {(nbp?.ratesA || []).map((r) => {
                const cRow = buySellMap.get(r.code);
                return (
                  <tr key={r.code} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td style={{ padding: "9px 10px", color: theme.textBright, textTransform: "capitalize" }}>{r.currency}</td>
                    <td style={{ padding: "9px 10px", fontFamily: "var(--font-mono)", fontWeight: 700 }}>{r.code}</td>
                    <td style={{ padding: "9px 10px", textAlign: "right", fontFamily: "var(--font-mono)", fontWeight: 600, color: theme.textBright }}>{fmt(r.mid, 4)} zł</td>
                    <td style={{ padding: "9px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>{cRow?.bid != null ? `${fmt(cRow.bid, 4)} zł` : "b.d."}</td>
                    <td style={{ padding: "9px 10px", textAlign: "right", fontFamily: "var(--font-mono)", color: theme.textSecondary }}>{cRow?.ask != null ? `${fmt(cRow.ask, 4)} zł` : "b.d."}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12, fontSize: 11.5, color: theme.textMuted, lineHeight: 1.55 }}>
          Źródło tabel kursowych A i C: oficjalne publiczne API Narodowego Banku Polskiego (
          <a href="https://nbp.pl/statystyka-i-sprawozdawczosc/kursy/" target="_blank" rel="noopener noreferrer" style={{ color: theme.accent }}>nbp.pl</a>
          {nbp?.effectiveDateA ? ` · data tabeli A: ${nbp.effectiveDateA}` : ""}). Kursy rynkowe Forex mają charakter orientacyjny i mogą być opóźnione o min. 15 minut.
        </div>
      </section>
    </div>
  );
}
