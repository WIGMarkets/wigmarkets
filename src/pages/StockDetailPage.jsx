import { useParams, Navigate } from "react-router-dom";
import StockPage from "../components/StockPage.jsx";

const LEGACY_TICKER_REDIRECTS = {
  CCC: "MDV",
  SPL: "EBP",
};

export function StockPageRoute({ prices, changes, theme, watchlist, toggleWatch, liveStocks, allInstruments }) {
  const { ticker } = useParams();
  const upper = ticker?.toUpperCase();
  if (upper && LEGACY_TICKER_REDIRECTS[upper]) {
    return <Navigate to={`/spolka/${LEGACY_TICKER_REDIRECTS[upper]}`} replace />;
  }
  const stock = (allInstruments || []).find(s => s.ticker === upper)
             || liveStocks?.find(s => s.ticker === upper);
  if (!stock) return <Navigate to="/" replace />;
  return <StockPage stock={stock} prices={prices} changes={changes} theme={theme} watchlist={watchlist} toggleWatch={toggleWatch} liveStocks={liveStocks} />;
}
