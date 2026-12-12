import WIGMarketsLogo from "../WIGMarketsLogo.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";

export default function Footer({ theme }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: isMobile ? "32px 16px calc(76px + env(safe-area-inset-bottom, 0px))" : "48px 24px 20px", borderTop: `1px solid ${theme.border}` }}>
      <WIGMarketsLogo size="large" theme={theme} />
      <div style={{ fontSize: 10, color: theme.textSecondary, textAlign: "center" }}>
        &copy; 2026 &middot; Dane z GPW &middot; Nie stanowi&#261; rekomendacji inwestycyjnej
      </div>
    </div>
  );
}
