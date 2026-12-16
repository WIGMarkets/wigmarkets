const COLORS = {
  "Kupuj":    { bg: "rgba(5,150,105,0.10)", text: "#059669", border: "rgba(5,150,105,0.28)", label: "Pozytywna (eduk.)" },
  "Trzymaj":  { bg: "rgba(30,58,95,0.10)",  text: "#8BAAD0", border: "rgba(139,170,208,0.3)", label: "Neutralna (eduk.)" },
  "Sprzedaj": { bg: "rgba(220,38,38,0.10)", text: "#DC2626", border: "rgba(220,38,38,0.28)", label: "Ostrożna (eduk.)" },
};

export default function RecommendationBadge({ recommendation, size = "md" }) {
  const c = COLORS[recommendation] || COLORS["Trzymaj"];
  const isLg = size === "lg";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: isLg ? "5px 12px" : "3px 9px",
      borderRadius: 4,
      background: c.bg,
      border: `1px solid ${c.border}`,
      color: c.text,
      fontSize: isLg ? 13 : 11.5,
      fontWeight: 600,
      fontFamily: "var(--font-ui)",
      letterSpacing: "0.02em",
      whiteSpace: "nowrap",
    }}>
      {c.label}
    </span>
  );
}
