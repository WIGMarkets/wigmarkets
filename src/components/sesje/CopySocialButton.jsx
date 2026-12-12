import { useState, useRef, useEffect } from "react";
import Icon from "../edukacja/Icon.jsx";

export default function CopySocialButton({ text, theme }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!text) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }

    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`${text.length} znaków — kliknij, aby skopiować gotowy wpis na X`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "7px 12px",
        borderRadius: 8,
        border: `1px solid ${copied ? theme.green : theme.borderInput}`,
        background: copied ? theme.greenBg : theme.bgCardAlt,
        color: copied ? theme.green : theme.textBright,
        fontSize: 12,
        fontWeight: 600,
        fontFamily: "var(--font-ui)",
        cursor: "pointer",
        transition: "border-color 0.15s, background 0.15s, color 0.15s",
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={copied ? "check" : "copy"} size={14} />
      <span>{copied ? "Skopiowano!" : "Kopiuj skrót na X"}</span>
    </button>
  );
}
