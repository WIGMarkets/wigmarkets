/**
 * Endpoint /api/reddit wyłączony ze względu na zgodność z Reddit Data API Terms
 * (zakaz nieautoryzowanego scrapingu endpointów .json bez OAuth / licencji API)
 * oraz usunięcie podatności ReDoS / RegExp Injection.
 *
 * Aby ponownie włączyć trendy Reddit w przyszłości, należy zarejestrować aplikację OAuth
 * zgodnie z Reddit API Terms i walidować tickery wyłącznie przeciw statycznej liście GPW_COMPANIES.
 */
export default async function handler(_req, res) {
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.status(200).json({
    ranked: [],
    postsScanned: 0,
    disabled: true,
    reason: "Unauthenticated Reddit JSON scraping disabled for API ToS compliance.",
  });
}
