import { useState, useEffect, useCallback } from "react";
import Icon from "./edukacja/Icon.jsx";

let _addToast = null;

export function toast(msg, type = "info") {
  _addToast?.({ id: Date.now() + Math.random(), msg, type });
}

export default function ToastContainer({ theme }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((t) => {
    setToasts(prev => [...prev.slice(-4), t]); // max 5
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 4500);
  }, []);

  useEffect(() => { _addToast = add; return () => { _addToast = null; }; }, [add]);

  if (!toasts.length) return null;

  const colors = {
    info:    { bg: theme.accentBg || "rgba(30,58,95,0.08)", border: theme.accent || "#1E3A5F", text: theme.accent || "#1E3A5F" },
    success: { bg: theme.greenBg || "rgba(5,150,105,0.08)", border: theme.green || "#059669", text: theme.green || "#059669" },
    warning: { bg: theme.warningBg || "rgba(180,83,9,0.08)", border: theme.warning || "#B45309", text: theme.warning || "#B45309" },
    error:   { bg: theme.redBg || "rgba(220,38,38,0.08)", border: theme.red || "#DC2626", text: theme.red || "#DC2626" },
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9000, display: "flex", flexDirection: "column", gap: 10, maxWidth: 340 }}
    >
      {toasts.map(t => {
        const c = colors[t.type] || colors.info;
        return (
          <div key={t.id} style={{
            background: theme.bgCard,
            border: `1px solid ${c.border}`,
            borderLeft: `4px solid ${c.border}`,
            borderRadius: 6,
            padding: "12px 16px",
            fontSize: 13,
            color: theme.text,
            boxShadow: theme.isDark ? "0 4px 16px rgba(0,0,0,0.4)" : "0 4px 12px rgba(15,23,42,0.08)",
            animation: "toast-in 0.25s ease",
          }}>
            <span style={{ color: c.text, marginRight: 6, display: "inline-flex", alignItems: "center" }}>
              {t.type === "success" ? <Icon name="check" size={16} /> : t.type === "warning" ? <Icon name="alert-triangle" size={16} /> : t.type === "error" ? <Icon name="x" size={16} /> : <Icon name="info-circle" size={16} />}
            </span>
            {t.msg}
          </div>
        );
      })}
    </div>
  );
}
