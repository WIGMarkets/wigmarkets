/**
 * Prywatne notatki użytkownika zapisywane WYŁĄCZNIE lokalnie w localStorage przeglądarki.
 *
 * UWAGA PRAWNA (UOKiK / Omnibus art. 7 pkt 25-26 u.p.n.p.r. oraz MAR art. 12 ust. 1 lit. c):
 * ZABRONIONE jest generowanie jakichkolwiek syntetycznych / fikcyjnych głosów,
 * liczników społeczności lub ocen nastroju z funkcji hashujących bez realnego,
 * zweryfikowanego backendu. Ten moduł przechowuje wyłącznie prywatne notatki
 * zapisane lokalnie na urządzeniu użytkownika.
 */

const NOTES_KEY = "wm_community_notes_v1";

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

export function getNotes(symbol) {
  const key = String(symbol || "GPW").toUpperCase();
  const map = readMap(NOTES_KEY);
  return Array.isArray(map[key]) ? map[key] : [];
}

export function addNote(symbol, authorName, stance, text) {
  const key = String(symbol || "GPW").toUpperCase();
  const cleanText = String(text || "").trim().slice(0, 400);
  const cleanAuthor = String(authorName || "Moja notatka").trim().slice(0, 40) || "Moja notatka";
  if (cleanText.length < 5) return { ok: false, error: "Notatka musi mieć co najmniej 5 znaków." };

  const map = readMap(NOTES_KEY);
  const list = Array.isArray(map[key]) ? map[key] : [];
  const next = [
    {
      id: `${Date.now()}`,
      author: cleanAuthor,
      stance: ["Pozytywne", "Neutralne", "Ostrożne"].includes(stance) ? stance : "Neutralne",
      text: cleanText,
      createdAt: new Date().toISOString().slice(0, 10),
    },
    ...list,
  ].slice(0, 20);
  map[key] = next;
  writeMap(NOTES_KEY, map);
  return { ok: true, notes: next };
}

export function deleteNote(symbol, noteId) {
  const key = String(symbol || "GPW").toUpperCase();
  const map = readMap(NOTES_KEY);
  const list = Array.isArray(map[key]) ? map[key] : [];
  const next = list.filter((n) => n.id !== noteId);
  map[key] = next;
  writeMap(NOTES_KEY, map);
  return next;
}
