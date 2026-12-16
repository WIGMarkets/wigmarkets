import { useState, useEffect } from "react";
import { getNotes, addNote, deleteNote } from "../lib/communityStore.js";

export default function CommunityPulse({ symbol, name, theme }) {
  const [notes, setNotes] = useState(() => getNotes(symbol));
  const [author, setAuthor] = useState("");
  const [stance, setStance] = useState("Neutralne");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    setNotes(getNotes(symbol));
  }, [symbol]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = addNote(symbol, author, stance, text);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setErr("");
    setText("");
    setNotes(res.notes);
  };

  const handleDelete = (noteId) => {
    setNotes(deleteNote(symbol, noteId));
  };

  return (
    <section style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20, marginTop: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: 0 }}>
          Twoje prywatne notatki — {name || symbol}
        </h2>
        <span style={{ fontSize: 11.5, color: theme.textMuted }}>
          Zapisywane wyłącznie lokalnie w Twojej przeglądarce (niewidoczne dla innych)
        </span>
      </div>

      {/* Notes form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input
            type="text"
            placeholder="Etykieta notatki (opcjonalnie)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            style={{ flex: "1 1 160px", padding: "7px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
          />
          <select
            aria-label="Własne nastawienie"
            value={stance}
            onChange={(e) => setStance(e.target.value)}
            style={{ padding: "7px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
          >
            <option value="Pozytywne">Nastawienie: Pozytywne</option>
            <option value="Neutralne">Nastawienie: Neutralne</option>
            <option value="Ostrożne">Nastawienie: Ostrożne</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder={`Dodaj własną prywatną obserwację o ${symbol}…`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{ flex: "1 1 260px", padding: "8px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
          />
          <button
            type="submit"
            style={{
              padding: "8px 16px", borderRadius: 4, border: "none",
              background: theme.accentSolid, color: theme.accentText, fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}
          >
            Zapisz lokalnie
          </button>
        </div>
        {err && <div style={{ fontSize: 12, color: theme.red, marginTop: 6 }}>{err}</div>}
      </form>

      {/* Notes list */}
      {notes.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {notes.map((n) => (
            <div key={n.id} style={{ padding: "10px 12px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, color: theme.textMuted, marginBottom: 4, gap: 8 }}>
                <span><strong style={{ color: theme.textBright }}>{n.author}</strong> · {n.stance}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span>{n.createdAt}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id)}
                    aria-label="Usuń notatkę"
                    style={{ background: "none", border: "none", color: theme.textMuted, cursor: "pointer", fontSize: 11.5, padding: 0, textDecoration: "underline" }}
                  >
                    Usuń
                  </button>
                </span>
              </div>
              <div style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.5 }}>{n.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 12.5, color: theme.textMuted }}>
          Brak własnych notatek dla {symbol}. Notatki są przechowywane wyłącznie lokalnie na Twoim urządzeniu.
        </div>
      )}
    </section>
  );
}
