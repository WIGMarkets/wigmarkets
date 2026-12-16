export default function RecommendationBadge({ label = "Profil fundamentalny", size = "md" }) {
  const isLg = size === "lg";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: isLg ? "5px 12px" : "3px 9px",
      borderRadius: 4,
      background: "rgba(30,58,95,0.10)",
      border: "1px solid rgba(139,170,208,0.3)",
      color: "#8BAAD0",
      fontSize: isLg ? 13 : 11.5,
      fontWeight: 600,
      fontFamily: "var(--font-ui)",
      letterSpacing: "0.02em",
      whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}
