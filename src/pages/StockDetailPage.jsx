import { useParams, Navigate } from "react-router-dom";
import StockPage from "../components/StockPage.jsx";
import NotFoundPage from "./NotFoundPage.jsx";
import { COMMODITY_PAGES } from "../data/commodities-meta.js";
import { CURRENCY_PAGES } from "../data/currencies-meta.js";

const LEGACY_TICKER_REDIRECTS = {
  CCC: "MDV",
  SPL: "EBP",
};

const COMMODITY_BY_TICKER = Object.fromEntries(COMMODITY_PAGES.map(c => [c.ticker, `/surowce/${c.slug}`]));
const CURRENCY_BY_TICKER = Object.fromEntries(CURRENCY_PAGES.map(c => [c.ticker, `/waluty/${c.slug}`]));

export function StockPageRoute({ prices, changes, theme, watchlist, toggleWatch, liveStocks, allInstruments }) {
  const { ticker } = useParams();
  const upper = ticker?.toUpperCase();
  if (upper && LEGACY_TICKER_REDIRECTS[upper]) {
    return <Navigate to={`/spolka/${LEGACY_TICKER_REDIRECTS[upper]}`} replace />;
  }
  if (upper && COMMODITY_BY_TICKER[upper]) {
    return <Navigate to={COMMODITY_BY_TICKER[upper]} replace />;
  }
  if (upper && CURRENCY_BY_TICKER[upper]) {
    return <Navigate to={CURRENCY_BY_TICKER[upper]} replace />;
  }
  if (ticker && upper && ticker !== upper) {
    return <Navigate to={`/spolka/${upper}`} replace />;
  }
  const stock = (allInstruments || []).find(s => s.ticker === upper)
             || liveStocks?.find(s => s.ticker === upper);
  if (!stock) return <NotFoundPage theme={theme} />;
  return <StockPage stock={stock} prices={prices} changes={changes} theme={theme} watchlist={watchlist} toggleWatch={toggleWatch} liveStocks={liveStocks} />;
}
