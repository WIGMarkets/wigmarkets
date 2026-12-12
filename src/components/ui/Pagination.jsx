import { useIsMobile } from "../../hooks/useIsMobile.js";

/**
 * Pagination with ellipsis — shows first, last, and ~5 pages around current.
 * On mobile renders compact thumb-friendly prev/next controls.
 */
function getPageNumbers(current, total, siblings = 2) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set([1, total]);
  for (let i = Math.max(1, current - siblings); i <= Math.min(total, current + siblings); i++) {
    pages.add(i);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) result.push("...");
    result.push(p);
    prev = p;
  }
  return result;
}

export default function Pagination({ page, totalPages, onPageChange, theme }) {
  const isMobile = useIsMobile();
  if (totalPages <= 1) return null;

  if (isMobile) {
    const btnStyle = (disabled) => ({
      height: 36,
      padding: "0 12px",
      borderRadius: 4,
      border: `1px solid ${theme.borderInput}`,
      background: theme.bgCardAlt,
      color: disabled ? theme.textMuted : theme.textBright,
      opacity: disabled ? 0.45 : 1,
      fontSize: 12,
      fontWeight: 600,
      cursor: disabled ? "default" : "pointer",
      fontFamily: "var(--font-ui)",
    });
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} style={btnStyle(page <= 1)}>
          ← Poprz.
        </button>
        <span style={{ fontSize: 12, fontWeight: 600, color: theme.textSecondary, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "center" }}>
          {page} / {totalPages}
        </span>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} style={btnStyle(page >= totalPages)}>
          Nast. →
        </button>
      </div>
    );
  }

  const items = getPageNumbers(page, totalPages);

  return (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
      {items.map((item, idx) =>
        item === "..." ? (
          <span key={`dots-${idx}`} style={{ width: 28, height: 28, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: theme.textMuted, fontFamily: "var(--font-mono)", userSelect: "none" }}>...</span>
        ) : (
          <button key={item} onClick={() => onPageChange(item)} style={{ width: 28, height: 28, borderRadius: 4, border: "1px solid", borderColor: item === page ? theme.accentSolid : theme.borderInput, background: item === page ? theme.accentSolid : "transparent", color: item === page ? theme.accentText : theme.textMuted, fontSize: 11, fontWeight: item === page ? 700 : 500, cursor: "pointer", fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", transition: "all 0.15s" }}>{item}</button>
        )
      )}
    </div>
  );
}
