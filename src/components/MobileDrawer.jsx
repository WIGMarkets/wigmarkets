import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import Icon from "./edukacja/Icon.jsx";
import WIGMarketsLogo from "./WIGMarketsLogo.jsx";

const MENU = [
  {
    icon: "trending-up", label: "Rynki",
    children: [
      { icon: "building", label: "Akcje GPW", href: "/" },
      { icon: "flame", label: "Popularne", tab: "popularne" },
      { icon: "list", label: "Indeksy", href: "/indeksy" },
      { icon: "grid", label: "Sektory GPW", href: "/sektory" },
      { icon: "dollar-sign", label: "Waluty i kursy NBP", href: "/waluty" },
      { icon: "diamond", label: "Surowce", href: "/surowce" },
      { icon: "globe", label: "Fundusze ETF", href: "/etf" },
      { icon: "trending-up", label: "Akcje USA i EU", href: "/akcje-usa" },
      { icon: "coins", label: "Obligacje skarbowe", href: "/obligacje" },
      { icon: "wallet", label: "Finanse osobiste", href: "/finanse-osobiste" },
    ],
  },
  {
    icon: "sliders", label: "Narzędzia",
    children: [
      { icon: "search", label: "Screener GPW", href: "/screener" },
      { icon: "sliders", label: "Porównywarka spółek", href: "/porownaj" },
      { icon: "grid", label: "Heatmapa rynku", href: "/heatmapa" },
      { icon: "calculator", label: "Wszystkie kalkulatory", href: "/kalkulatory" },
      { icon: "calculator", label: "Kalkulator IKE / IKZE / OKI", href: "/kalkulator-ike-ikze-oki" },
      { icon: "calculator", label: "Kalkulator obligacji", href: "/kalkulatory/obligacje-skarbowe" },
      { icon: "calculator", label: "Kalkulator hipoteczny", href: "/kalkulatory/kredyt-hipoteczny" },
      { icon: "share-2", label: "Widgety na stronę", href: "/widgety" },
    ],
  },
  {
    icon: "newspaper", label: "Informacje i Kalendarze",
    children: [
      { icon: "file-text", label: "Podsumowanie sesji", href: "/podsumowanie-sesji" },
      { icon: "file-text", label: "Komunikaty ESPI / EBI", href: "/espi" },
      { icon: "newspaper", label: "Wiadomości", href: "/wiadomosci" },
      { icon: "calendar", label: "Kalendarz dywidend", href: "/dywidendy" },
      { icon: "calendar", label: "Kalendarz wyników", href: "/kalendarz-wynikow" },
      { icon: "calendar", label: "Kalendarz makro", href: "/kalendarz-makro" },
      { icon: "rocket", label: "Kalendarz IPO", href: "/ipo" },
      { icon: "activity", label: "Indeks Nastrojów Rynku", href: "/fear-greed" },
      { icon: "trophy", label: "Rankingi GPW", href: "/rankingi" },
      { icon: "clipboard-list", label: "Raporty rynkowe", href: "/raporty" },
    ],
  },
  {
    icon: "book-open", label: "Edukacja",
    children: [
      { icon: "book", label: "Podstawy", href: "/edukacja/podstawy" },
      { icon: "chart-bar", label: "Analiza", href: "/edukacja/analiza" },
      { icon: "target", label: "Strategia", href: "/edukacja/strategia" },
      { icon: "book-open", label: "Słowniczek pojęć", href: "/edukacja/slowniczek" },
      { icon: "file-text", label: "Wszystkie artykuły", href: "/edukacja" },
    ],
  },
  {
    icon: "user", label: "Moje i O portalu",
    children: [
      { icon: "briefcase", label: "Portfolio", href: "/portfolio" },
      { icon: "star", label: "Obserwowane", tab: "watchlist" },
      { icon: "info-circle", label: "O nas / Redakcja", href: "/o-nas" },
      { icon: "clipboard-list", label: "Metodologia", href: "/metodologia" },
    ],
  },
];

export default function MobileDrawer({ open, onClose, theme, darkMode, setDarkMode, tab, setTab, navigate, watchlistSize, setViewMode }) {
  const [submenu, setSubmenu] = useState(null);
  const drawerRef = useRef(null);
  const touchStartX = useRef(null);

  // Reset submenu when closed
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => setSubmenu(null), 300);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [open]);

  const handleTouchStart = useCallback(e => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(e => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (dx < -60) onClose();
    touchStartX.current = null;
  }, [onClose]);

  const openSubmenu = (idx) => {
    setSubmenu(idx);
  };

  const closeSubmenu = () => {
    setSubmenu(null);
  };

  const handleItemClick = (item) => {
    if (item.tab) {
      onClose();
      navigate("/");
      setTab(item.tab);
    }
    if (item.href) {
      navigate(item.href);
      onClose();
    }
    if (item.action === "heatmap") {
      setTab("akcje");
      setViewMode("heatmap");
      navigate("/");
      onClose();
    }
  };

  const menuItem = (iconName, label, onClick, hasChevron = false, active = false, href = null) => {
    const style = {
      display: "flex", alignItems: "center", gap: 12,
      padding: "16px 20px",
      fontSize: 16, fontWeight: 500,
      color: active ? theme.accent : theme.textBright,
      borderBottom: `1px solid ${theme.border}`,
      cursor: "pointer",
      transition: "background 0.15s",
      background: active ? theme.accentBg : "transparent",
      borderLeft: active ? `3px solid ${theme.accent}` : "3px solid transparent",
      textDecoration: "none",
    };
    const inner = (
      <>
        <Icon name={iconName} size={20} />
        <span style={{ flex: 1, fontFamily: "var(--font-ui)" }}>{label}</span>
        {hasChevron && <Icon name="chevron-right" size={16} style={{ color: theme.textMuted }} />}
      </>
    );
    if (href) {
      return (
        <Link to={href} onClick={onClose} style={style}>
          {inner}
        </Link>
      );
    }
    return (
      <div onClick={onClick} style={style}>
        {inner}
      </div>
    );
  };

  const activeCategory = submenu !== null ? MENU[submenu] : null;

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 4999,
          background: "rgba(0,0,0,0.6)",
          opacity: open ? 1 : 0,
          transition: "opacity 200ms ease",
          pointerEvents: open ? "auto" : "none",
        }}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: "fixed", top: 0, left: 0, bottom: 0,
          width: "85vw", maxWidth: 360,
          zIndex: 5000,
          background: theme.bgCard,
          borderRight: `1px solid ${theme.border}`,
          transform: open ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 300ms ease-out",
          display: "flex", flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 18px",
          borderBottom: `1px solid ${theme.border}`,
          flexShrink: 0,
        }}>
          <WIGMarketsLogo size="small" theme={theme} />
          <button
            onClick={onClose}
            aria-label="Zamknij menu"
            style={{
              background: "transparent", border: "none",
              color: theme.textSecondary, cursor: "pointer",
              padding: "4px 8px", lineHeight: 1,
              display: "inline-flex", alignItems: "center",
            }}
          ><Icon name="x" size={20} /></button>
        </div>

        {/* Content area with animation */}
        <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
          {/* Main menu */}
          <div style={{
            position: "absolute", inset: 0,
            overflowY: "auto", WebkitOverflowScrolling: "touch",
            transform: submenu !== null ? "translateX(-100%)" : "translateX(0)",
            transition: "transform 250ms ease-out",
          }}>
            {MENU.map((cat, i) => {
              const pathname = window.location.pathname;
              const isActive = cat.children.some(c =>
                (c.tab && c.tab === tab) ||
                (c.href && (pathname === c.href || pathname.startsWith(c.href + "/")))
              );
              return (
                <div key={cat.label}>
                  {menuItem(cat.icon, cat.label, () => openSubmenu(i), true, isActive)}
                </div>
              );
            })}
          </div>

          {/* Submenu */}
          <div style={{
            position: "absolute", inset: 0,
            overflowY: "auto", WebkitOverflowScrolling: "touch",
            transform: submenu !== null ? "translateX(0)" : "translateX(100%)",
            transition: "transform 250ms ease-out",
          }}>
            {activeCategory && (
              <>
                {/* Back button */}
                <div
                  onClick={closeSubmenu}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "16px 20px",
                    borderBottom: `1px solid ${theme.border}`,
                    cursor: "pointer",
                    fontSize: 14, fontWeight: 700,
                    color: theme.textBright,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  <Icon name="arrow-left" size={16} />
                  {activeCategory.label}
                </div>

                {/* Submenu items */}
                {activeCategory.children.map(item => {
                  const pathname = window.location.pathname;
                  const isActive =
                    (item.tab && item.tab === tab) ||
                    (item.href && (pathname === item.href || pathname.startsWith(item.href + "/")));
                  const label = item.tab === "watchlist" && watchlistSize > 0
                    ? `${item.label} (${watchlistSize})`
                    : item.label;
                  return (
                    <div key={item.label}>
                      {menuItem(item.icon, label, () => handleItemClick(item), false, isActive, item.href || null)}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Footer: theme toggle */}
        <div style={{
          borderTop: `1px solid ${theme.border}`,
          padding: "16px 20px calc(16px + env(safe-area-inset-bottom, 0px))",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 14, color: theme.textSecondary, fontFamily: "var(--font-ui)", display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name={darkMode ? "sun" : "moon"} size={16} />
            {darkMode ? "Tryb jasny" : "Tryb ciemny"}
          </span>
          <button
            onClick={() => setDarkMode(d => !d)}
            style={{
              width: 48, height: 26, borderRadius: 13,
              border: "none", cursor: "pointer",
              background: darkMode ? theme.accentSolid : theme.borderInput,
              position: "relative",
              transition: "background 0.2s",
            }}
          >
            <div style={{
              width: 20, height: 20, borderRadius: "50%",
              background: darkMode ? theme.accentText : "#fff",
              position: "absolute", top: 3,
              left: darkMode ? 25 : 3,
              transition: "left 0.2s",
              boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
            }} />
          </button>
        </div>
      </div>
    </>
  );
}
