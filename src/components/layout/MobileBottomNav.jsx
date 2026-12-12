import Icon from "../edukacja/Icon.jsx";

export default function MobileBottomNav({
  theme,
  currentPath,
  currentTab,
  drawerOpen,
  onSelectTab,
  onNavigate,
  onOpenDrawer,
}) {
  const isHome = currentPath === "/";
  const activeKey = drawerOpen
    ? "wiecej"
    : isHome && currentTab === "screener"
      ? "screener"
      : isHome
        ? "rynek"
        : currentPath.startsWith("/indeksy")
          ? "indeksy"
          : currentPath.startsWith("/dywidendy")
            ? "dywidendy"
            : "";

  const items = [
    {
      key: "rynek",
      label: "Rynek",
      icon: "trending-up",
      onClick: () => {
        onSelectTab("akcje");
        if (!isHome) onNavigate("/");
      },
    },
    {
      key: "screener",
      label: "Screener",
      icon: "sliders",
      onClick: () => {
        onSelectTab("screener");
        if (!isHome) onNavigate("/");
      },
    },
    {
      key: "indeksy",
      label: "Indeksy",
      icon: "chart-bar",
      onClick: () => onNavigate("/indeksy"),
    },
    {
      key: "dywidendy",
      label: "Dywidendy",
      icon: "calendar",
      onClick: () => onNavigate("/dywidendy"),
    },
    {
      key: "wiecej",
      label: "Więcej",
      icon: "menu",
      onClick: () => onOpenDrawer(),
    },
  ];

  return (
    <nav
      aria-label="Nawigacja mobilna"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 45,
        background: theme.bgCard,
        borderTop: `1px solid ${theme.border}`,
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        display: "grid",
        gridTemplateColumns: "repeat(5, 1fr)",
      }}
    >
      {items.map((item) => {
        const active = activeKey === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              height: 56,
              border: "none",
              background: "transparent",
              color: active ? theme.textBright : theme.textSecondary,
              cursor: "pointer",
              padding: 0,
              fontFamily: "var(--font-ui)",
            }}
          >
            {active && (
              <span
                style={{
                  position: "absolute",
                  top: 0,
                  left: "22%",
                  right: "22%",
                  height: 2,
                  background: theme.accentLine || theme.accent,
                }}
              />
            )}
            <Icon
              name={item.icon}
              size={18}
              color={active ? (theme.accentLine || theme.accent) : theme.textSecondary}
            />
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, lineHeight: 1 }}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
