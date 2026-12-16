/**
 * Lokalna warstwa społecznościowa (UGC) oparta na localStorage.
 * Zaprojektowana z czystym interfejsem gotowym pod przyszłe podpięcie backendu / DB.
 */

const SENTIMENT_KEY = "wm_community_sentiment_v1";
const NOTES_KEY = "wm_community_notes_v1";

function hashSymbol(sym) {
  let h = 0;
  for (let i = 0; i < sym.length; i++) h = (h * 31 + sym.charCodeAt(i)) >>> 0;
  return h;
}

function readMap(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

function writeMap(key, map) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

export function getSentiment(symbol) {
  const key = String(symbol || "GPW").toUpperCase();
  const h = hashSymbol(key);
  const seedBull = 12 + (h % 29);
  const seedBear = 6 + ((h >> 3) % 18);

  const map = readMap(SENTIMENT_KEY);
  const userVote = map[key] || null;
  const bulls = seedBull + (userVote === "bull" ? 1 : 0);
  const bears = seedBear + (userVote === "bear" ? 1 : 0);
  const total = bulls + bears;

  return {
    bulls,
    bears,
    bullPct: total ? Math.round((bulls / total) * 100) : 50,
    userVote,
  };
}

export function castSentimentVote(symbol, vote) {
  const key = String(symbol || "GPW").toUpperCase();
  if (vote !== "bull" && vote !== "bear") return getSentiment(key);
  const map = readMap(SENTIMENT_KEY);
  map[key] = vote;
  writeMap(SENTIMENT_KEY, map);
  return getSentiment(key);
}

export function getNotes(symbol) {
  const key = String(symbol || "GPW").toUpperCase();
  const map = readMap(NOTES_KEY);
  return Array.isArray(map[key]) ? map[key] : [];
}

export function addNote(symbol, authorName, stance, text) {
  const key = String(symbol || "GPW").toUpperCase();
  const cleanText = String(text || "").trim().slice(0, 400);
  const cleanAuthor = String(authorName || "Inwestor").trim().slice(0, 40) || "Inwestor";
  if (cleanText.length < 5) return { ok: false, error: "Notatka musi mieć co najmniej 5 znaków." };

  const map = readMap(NOTES_KEY);
  const list = Array.isArray(map[key]) ? map[key] : [];
  const next = [
    {
      id: `${Date.now()}`,
      author: cleanAuthor,
      stance: ["Pozytywny", "Neutralny", "Negatywny"].includes(stance) ? stance : "Neutralny",
      text: cleanText,
      createdAt: new Date().toISOString().slice(0, 10),
    },
    ...list,
  ].slice(0, 20);
  map[key] = next;
  writeMap(NOTES_KEY, map);
  return { ok: true, notes: next };
}
