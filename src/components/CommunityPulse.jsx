import { useState, useEffect } from "react";
import { getSentiment, castSentimentVote, getNotes, addNote } from "../lib/communityStore.js";

export default function CommunityPulse({ symbol, name, theme }) {
  const [sentiment, setSentiment] = useState(() => getSentiment(symbol));
  const [notes, setNotes] = useState(() => getNotes(symbol));
  const [author, setAuthor] = useState("");
  const [stance, setStance] = useState("Neutralny");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    setSentiment(getSentiment(symbol));
    setNotes(getNotes(symbol));
  }, [symbol]);

  const handleVote = (vote) => {
    setSentiment(castSentimentVote(symbol, vote));
  };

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

  const bearPct = 100 - sentiment.bullPct;

  return (
    <section style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 4, padding: 20, marginTop: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: theme.textBright, margin: 0 }}>
          Nastrój społeczności i notatki — {name || symbol}
        </h2>
        <span style={{ fontSize: 11.5, color: theme.textMuted }}>
          Głosy i notatki użytkowników (nie stanowią rekomendacji)
        </span>
      </div>

      {/* Sentiment bar */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
          <span style={{ color: theme.green, fontFamily: "var(--font-mono)" }}>Byki: {sentiment.bullPct}% ({sentiment.bulls})</span>
          <span style={{ color: theme.red, fontFamily: "var(--font-mono)" }}>Niedźwiedzie: {bearPct}% ({sentiment.bears})</span>
        </div>
        <div style={{ display: "flex", height: 8, borderRadius: 2, overflow: "hidden", marginBottom: 10 }}>
          <div style={{ width: `${sentiment.bullPct}%`, background: theme.green }} />
          <div style={{ width: `${bearPct}%`, background: theme.red }} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => handleVote("bull")}
            style={{
              padding: "6px 12px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${sentiment.userVote === "bull" ? theme.green : theme.border}`,
              background: sentiment.userVote === "bull" ? theme.greenBg : theme.bgCardAlt,
              color: theme.green,
            }}
          >
            Nastawienie pozytywne (Byk)
          </button>
          <button
            type="button"
            onClick={() => handleVote("bear")}
            style={{
              padding: "6px 12px", borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${sentiment.userVote === "bear" ? theme.red : theme.border}`,
              background: sentiment.userVote === "bear" ? theme.redBg : theme.bgCardAlt,
              color: theme.red,
            }}
          >
            Nastawienie ostrożne (Niedźwiedź)
          </button>
        </div>
      </div>

      {/* Notes form */}
      <form onSubmit={handleSubmit} style={{ borderTop: `1px solid ${theme.border}`, paddingTop: 14, marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input
            type="text"
            placeholder="Twój nick (opcjonalnie)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            style={{ flex: "1 1 160px", padding: "7px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
          />
          <select
            value={stance}
            onChange={(e) => setStance(e.target.value)}
            style={{ padding: "7px 10px", borderRadius: 4, border: `1px solid ${theme.borderInput}`, background: theme.bgInput, color: theme.textBright, fontSize: 13 }}
          >
            <option value="Pozytywny">Pozytywny</option>
            <option value="Neutralny">Neutralny</option>
            <option value="Negatywny">Negatywny</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder={`Dodaj krótką notatkę inwestorską o ${symbol}…`}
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
            Dodaj notatkę
          </button>
        </div>
        {err && <div style={{ fontSize: 12, color: theme.red, marginTop: 6 }}>{err}</div>}
      </form>

      {/* Notes list */}
      {notes.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {notes.map((n) => (
            <div key={n.id} style={{ padding: "10px 12px", background: theme.bgCardAlt, border: `1px solid ${theme.border}`, borderRadius: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: theme.textMuted, marginBottom: 4 }}>
                <span><strong style={{ color: theme.textBright }}>{n.author}</strong> · {n.stance}</span>
                <span>{n.createdAt}</span>
              </div>
              <div style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.5 }}>{n.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 12.5, color: theme.textMuted }}>
          Brak własnych notatek dla {symbol}. Dodaj pierwszą obserwację powyżej.
        </div>
      )}
    </section>
  );
}
