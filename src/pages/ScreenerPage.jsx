import { useNavigate, Link } from "react-router-dom";
import { useSEO } from "../lib/seo.js";
import ScreenerView from "../components/ScreenerView.jsx";

export default function ScreenerPage({ liveStocks = [], prices = {}, changes = {}, theme }) {
  const navigate = useNavigate();

  useSEO({
    path: "/screener",
    title: "Screener akcji GPW — filtruj spółki po P/E, dywidendzie, RSI i kapitalizacji | WIGmarkets.pl",
    description: "Zaawansowany skaner spółek GPW: filtruj 391 polskich spółek według wskaźnika C/Z (P/E), stopy dywidendy, kapitalizacji, RSI(14) i zmiany dziennej.",
  });

  return (
    <div style={{ maxWidth: 1360, margin: "0 auto", padding: "24px 20px 64px", fontFamily: "var(--font-ui)", color: theme.text }}>
      <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 12 }}>
        <Link to="/" style={{ color: theme.textSecondary, textDecoration: "none" }}>Strona główna</Link> / Screener GPW
      </div>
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
        onSelect={(stock) => navigate(`/spolka/${stock.ticker}`)}
      />
    </div>
  );
}
