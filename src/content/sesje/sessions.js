import SESSIONS_INDEX from "./index.json";

const POLISH_MONTHS_GENITIVE = [
  "stycznia",
  "lutego",
  "marca",
  "kwietnia",
  "maja",
  "czerwca",
  "lipca",
  "sierpnia",
  "września",
  "października",
  "listopada",
  "grudnia",
];

export const SESSIONS = [...(Array.isArray(SESSIONS_INDEX) ? SESSIONS_INDEX : [])].sort((a, b) =>
  String(b.date || "").localeCompare(String(a.date || ""))
);

export function getSessionMeta(date) {
  return SESSIONS.find((s) => s.date === date) || null;
}

/**
 * Returns chronological neighbors for a given session date:
 * `prev` is the older session, `next` is the newer session.
 */
export function getAdjacentSessions(date) {
  const idx = SESSIONS.findIndex((s) => s.date === date);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx + 1 < SESSIONS.length ? SESSIONS[idx + 1] : null,
    next: idx - 1 >= 0 ? SESSIONS[idx - 1] : null,
  };
}

export function formatPolishDate(dateStr) {
  const match = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr || "b.d.";
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = POLISH_MONTHS_GENITIVE[monthIdx] || match[2];
  return `${day} ${monthName} ${year}`;
}

export function formatShortDate(dateStr) {
  const match = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr || "b.d.";
  return `${match[3]}.${match[2]}.${match[1]}`;
}

const sessionModules = import.meta.glob(["./*.json", "!./index.json"], {
  import: "default",
});

export async function loadFullSession(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return null;
  const loader = sessionModules[`./${date}.json`];
  if (!loader) return null;
  return loader();
}
