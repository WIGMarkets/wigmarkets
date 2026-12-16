/**
 * Market-hours-aware Cache-Control helper for Vercel Serverless Functions.
 *
 * GPW trading session is Mon-Fri 09:00-17:05 Europe/Warsaw (we keep a buffer
 * window 08:45-17:20 for pre-open and closing auction settlement).
 * Outside session hours (~75% of the week: evenings, nights, weekends),
 * longer CDN s-maxage + stale-while-revalidate serve responses from Vercel
 * Edge in ~15-25ms without waking serverless functions or hitting upstream APIs.
 */

const WARSAW_PARTS_DTF = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function isGpwSessionWindow(date = new Date()) {
  try {
    const parts = WARSAW_PARTS_DTF.formatToParts(date);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    if (map.weekday === "Sat" || map.weekday === "Sun") return false;
    const mins = parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10);
    return mins >= 8 * 60 + 45 && mins <= 17 * 60 + 20;
  } catch {
    return true;
  }
}

export function marketCacheHeader({
  openMaxAge = 15,
  openSMaxAge = 60,
  openSwr = 300,
  closedMaxAge = 300,
  closedSMaxAge = 3600,
  closedSwr = 86400,
} = {}) {
  const open = isGpwSessionWindow();
  const maxAge = open ? openMaxAge : closedMaxAge;
  const sMaxAge = open ? openSMaxAge : closedSMaxAge;
  const swr = open ? openSwr : closedSwr;
  return `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`;
}
