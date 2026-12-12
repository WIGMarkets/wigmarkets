/** Pulse skeleton row matching exact table columns while prices are loading */
export default function SkeletonRow({ theme, isMobile, tab, showPE = false, showDiv = false }) {
  const pulse = {
    background: `linear-gradient(90deg, ${theme.bgCardAlt} 25%, ${theme.border} 50%, ${theme.bgCardAlt} 75%)`,
    backgroundSize: "200% 100%",
    animation: "skeleton-pulse 1.4s ease infinite",
    borderRadius: 4,
    display: "inline-block",
  };
  const PAD = isMobile ? "14px" : "15px";
  return (
    <tr style={{ borderBottom: `1px solid ${theme.border}` }}>
      <td style={{ padding: `${PAD} 10px`, textAlign: "center", width: 56 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <span style={{ ...pulse, width: 14, height: 14 }} />
          {!isMobile && <span style={{ ...pulse, width: 16, height: 11 }} />}
        </div>
      </td>
      <td style={{ padding: `${PAD} ${isMobile ? "10px" : "16px"}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ ...pulse, width: isMobile ? 28 : 32, height: isMobile ? 28 : 32, borderRadius: 4 }} />
          <div>
            <span style={{ ...pulse, width: 44, height: 13, display: "block", marginBottom: 5 }} />
            <span style={{ ...pulse, width: isMobile ? 76 : 110, height: 10, display: "block" }} />
          </div>
        </div>
      </td>
      <td style={{ padding: `${PAD} ${isMobile ? "8px" : "16px"}`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 64, height: 13 }} />
      </td>
      <td style={{ padding: `${PAD} ${isMobile ? "8px" : "16px"}`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 56, height: 13 }} />
      </td>
      {!isMobile && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 52, height: 12 }} />
        </td>
      )}
      {!isMobile && (tab === "akcje" || tab === "screener") && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 54, height: 12 }} />
        </td>
      )}
      {!isMobile && tab !== "screener" && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 48, height: 12 }} />
        </td>
      )}
      {!isMobile && tab === "akcje" && showPE && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 34, height: 12 }} />
        </td>
      )}
      {!isMobile && tab === "akcje" && showDiv && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 38, height: 12 }} />
        </td>
      )}
      {!isMobile && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 60, height: 24, borderRadius: 3 }} />
        </td>
      )}
    </tr>
  );
}
