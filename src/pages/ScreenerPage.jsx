import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useSEO, SITE_URL } from "../lib/seo.js";
import ScreenerView from "../components/ScreenerView.jsx";

export default function ScreenerPage({ liveStocks = [], prices = {}, changes = {}, theme }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  useSEO({
    path: "/screener",
    title: "Screener akcji GPW — P/E, dywidendy, RSI | WIGmarkets.pl",
    description: `Zaawansowany skaner spółek GPW: filtruj ${liveStocks.length || 391} polskich spółek według wskaźnika C/Z (P/E), stopy dywidendy, kapitalizacji, RSI(14) i zmiany dziennej.`,
  });

  const handleQueryChange = (val) => {
    const trimmed = val.trim();
    if (trimmed) setSearchParams({ q: val }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Screener spółek GPW",
      url: `${SITE_URL}/screener`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      inLanguage: "pl-PL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Screener GPW", item: `${SITE_URL}/screener` },
      ],
    },
  ];

  return (
    <div style={{ maxWidth: 1360, margin: "0 auto", padding: "24px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: theme.textMuted, marginBottom: 12 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / <span>Screener GPW</span>
      </nav>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: theme.textBright, margin: "0 0 6px" }}>
        Screener spółek GPW
      </h1>
      <p style={{ fontSize: 14, color: theme.textSecondary, margin: "0 0 18px" }}>
        Filtruj {liveStocks.length} spółek z Giełdy Papierów Wartościowych w Warszawie według wyceny P/E, dywidendy, kapitalizacji i oscylatora RSI(14).
      </p>

      <ScreenerView
        stocks={liveStocks}
        prices={prices}
        changes={changes}
        theme={theme}
        initialQuery={initialQuery}
        onQueryChange={handleQueryChange}
        onSelect={(stock) => navigate(`/spolka/${stock.ticker}`)}
      />
    </div>
  );
}
