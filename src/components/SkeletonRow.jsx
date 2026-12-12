/** Pulse skeleton row matching exact table columns while prices are loading */
export default function SkeletonRow({ theme, isMobile, tab, showPE = false, showDiv = false }) {
  const pulse = {
    background: `linear-gradient(90deg, ${theme.bgCardAlt} 25%, ${theme.border} 50%, ${theme.bgCardAlt} 75%)`,
    backgroundSize: "200% 100%",
    animation: "skeleton-pulse 1.4s ease infinite",
    borderRadius: 4,
    display: "inline-block",
  };
  const PAD = isMobile ? "11px" : "15px";
  if (isMobile) {
    return (
      <tr style={{ borderBottom: `1px solid ${theme.border}` }}>
        <td style={{ padding: `${PAD} 4px ${PAD} 8px`, textAlign: "center", width: 32 }}>
          <span style={{ ...pulse, width: 14, height: 14 }} />
        </td>
        <td style={{ padding: `${PAD} 6px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span style={{ ...pulse, width: 28, height: 28, borderRadius: 4 }} />
            <div>
              <span style={{ ...pulse, width: 44, height: 13, display: "block", marginBottom: 4 }} />
              <span style={{ ...pulse, width: 110, height: 10, display: "block" }} />
            </div>
          </div>
        </td>
        <td style={{ padding: `${PAD} 10px ${PAD} 6px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 64, height: 13, display: "block", marginLeft: "auto", marginBottom: 4 }} />
          <span style={{ ...pulse, width: 46, height: 11, display: "block", marginLeft: "auto" }} />
        </td>
      </tr>
    );
  }
  return (
    <tr style={{ borderBottom: `1px solid ${theme.border}` }}>
      <td style={{ padding: `${PAD} 10px`, textAlign: "center", width: 56 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <span style={{ ...pulse, width: 14, height: 14 }} />
          <span style={{ ...pulse, width: 16, height: 11 }} />
        </div>
      </td>
      <td style={{ padding: `${PAD} 16px` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ ...pulse, width: 32, height: 32, borderRadius: 4 }} />
          <div>
            <span style={{ ...pulse, width: 44, height: 13, display: "block", marginBottom: 5 }} />
            <span style={{ ...pulse, width: 110, height: 10, display: "block" }} />
          </div>
        </div>
      </td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 64, height: 13 }} />
      </td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 56, height: 13 }} />
      </td>
      <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 52, height: 12 }} />
      </td>
      {(tab === "akcje" || tab === "screener") && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 54, height: 12 }} />
        </td>
      )}
      {tab !== "screener" && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 48, height: 12 }} />
        </td>
      )}
      {tab === "akcje" && showPE && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 34, height: 12 }} />
        </td>
      )}
      {tab === "akcje" && showDiv && (
        <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
          <span style={{ ...pulse, width: 38, height: 12 }} />
        </td>
      )}
      <td style={{ padding: `${PAD} 16px`, textAlign: "right" }}>
        <span style={{ ...pulse, width: 60, height: 24, borderRadius: 3 }} />
      </td>
    </tr>
  );
}
