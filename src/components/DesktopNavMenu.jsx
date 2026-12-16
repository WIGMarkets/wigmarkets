import { useState, useRef, useCallback, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "./edukacja/Icon.jsx";

const POPULAR_ARTICLES = [
  { title: "Jak zacząć inwestować na GPW?", slug: "jak-zaczac-inwestowac-na-gpw" },
  { title: "Najlepsze konto maklerskie", slug: "najlepsze-konto-maklerskie" },
  { title: "IKE vs IKZE — co wybrać?", slug: "ike-vs-ikze" },
];

export default function DesktopNavMenu({ theme, darkMode, setDarkMode, tab, setTab, navigate, watchlistSize, showAlerts, setShowAlerts, alerts, setViewMode, onOpenSearch }) {
  const location = useLocation();
  const [openDropdown, setOpenDropdown] = useState(null);
  const closeTimer = useRef(null);

  const handleMouseEnter = useCallback((key) => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenDropdown(key), 80);
  }, []);

  const handleMouseLeave = useCallback(() => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenDropdown(null), 200);
  }, []);

  const handleDropdownEnter = useCallback(() => {
    clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    return () => clearTimeout(closeTimer.current);
  }, []);

  const handleNavClick = useCallback((item) => {
    setOpenDropdown(null);
    if (item.tab) {
      setTab(item.tab);
      navigate("/");
    }
    if (item.href) {
      navigate(item.href);
    }
    if (item.action === "heatmap") {
      setTab("akcje");
      setViewMode("heatmap");
      navigate("/");
    }
  }, [setTab, navigate, setViewMode]);

  const sectionTitle = (text) => (
    <div style={{
      fontSize: 11, fontWeight: 700, letterSpacing: "0.1em",
      textTransform: "uppercase", color: theme.textMuted,
      marginBottom: 10, fontFamily: "var(--font-ui)",
    }}>{text}</div>
  );

  const dropdownLink = (iconName, label, onClick, isSoon = false, isActive = false, href = null) => {
    const style = {
      display: "flex", alignItems: "center", gap: 10,
      padding: "8px 12px", borderRadius: 4,
      fontSize: 13.5, color: isSoon ? theme.textMuted : (isActive ? theme.accent : theme.textBright),
      cursor: isSoon ? "default" : "pointer",
      fontFamily: "var(--font-ui)",
      opacity: isSoon ? 0.5 : 1,
      background: isActive ? theme.accentBg : undefined,
      textDecoration: "none",
    };
    const inner = (
      <>
        <Icon name={iconName} size={17} />
        <span>{label}</span>
        {isSoon && <span style={{ fontSize: 10, background: theme.bgCardAlt, borderRadius: 4, padding: "2px 6px", marginLeft: "auto", color: theme.textMuted }}>Wkrótce</span>}
      </>
    );
    if (href && !isSoon) {
      return (
        <Link
          to={href}
          onClick={() => setOpenDropdown(null)}
          className="wm-menu-link"
          style={style}
        >
          {inner}
        </Link>
      );
    }
    return (
      <button
        type="button"
        disabled={isSoon}
        onClick={isSoon ? undefined : onClick}
        className={isSoon ? undefined : "wm-menu-link"}
        style={{ ...style, width: "100%", border: "none", textAlign: "left", background: isActive ? theme.accentBg : "transparent" }}
      >
        {inner}
      </button>
    );
  };

  const dropdown = (key, content) => (
    <div
      onMouseEnter={handleDropdownEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        position: "absolute", top: "100%", left: 0,
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderTop: `2px solid ${theme.accent}`,
        borderRadius: "0 0 6px 6px",
        padding: "20px 24px",
        minWidth: 400,
        boxShadow: theme.isDark ? "0 12px 28px rgba(0,0,0,0.45)" : "0 8px 20px rgba(15,23,42,0.08)",
        opacity: openDropdown === key ? 1 : 0,
        transform: openDropdown === key ? "translateY(0)" : "translateY(-8px)",
        transition: "opacity 0.2s ease, transform 0.2s ease",
        pointerEvents: openDropdown === key ? "auto" : "none",
        zIndex: 100,
      }}
    >
      {content}
    </div>
  );

  const isActivePage = (key) => {
    const path = location.pathname;
    if (key === "rynki") return path.startsWith("/podsumowanie-sesji") || path.startsWith("/indeksy") || path.startsWith("/sektory") || path.startsWith("/waluty") || path.startsWith("/surowce") || path.startsWith("/etf") || path.startsWith("/akcje-usa") || path.startsWith("/obligacje") || path === "/finanse-osobiste" || path === "/heatmapa";
    if (key === "dywidendy") return path.startsWith("/dywidendy");
    if (key === "narzedzia") return path === "/kalkulator-ike-ikze-oki" || path.startsWith("/kalkulatory") || path === "/portfolio" || path === "/screener" || path.startsWith("/porownaj") || path === "/widgety" || path.startsWith("/kalendarz-") || path === "/ipo";
    if (key === "rankingi") return path.startsWith("/rankingi") || path.startsWith("/analizy") || path.startsWith("/raporty");
    if (key === "wiadomosci") return path.startsWith("/wiadomosci") || path.startsWith("/espi");
    if (key === "edukacja") return path.startsWith("/edukacja");
    return false;
  };

  const navButton = (label, key, hasDropdown = true, directHref = null) => {
    const active = isActivePage(key);
    const btnStyle = {
      background: "transparent",
      border: "none",
      borderBottom: active ? `2px solid ${theme.accentLine || theme.accent}` : "2px solid transparent",
      color: openDropdown === key || active ? theme.textBright : theme.textSecondary,
      fontSize: 14, fontWeight: active ? 600 : 500, cursor: "pointer",
      padding: "8px 12px", borderRadius: 0,
      fontFamily: "var(--font-ui)",
      display: "inline-flex", alignItems: "center", gap: 4,
      transition: "color 0.15s, border-color 0.15s",
      textDecoration: "none",
    };
    if (!hasDropdown && directHref) {
      return (
        <Link to={directHref} style={btnStyle}>
          {label}
        </Link>
      );
    }
    return (
      <button
        onClick={() => {
          if (hasDropdown) setOpenDropdown(o => o === key ? null : key);
          else if (key === "dywidendy") navigate("/dywidendy");
          else if (key === "wiadomosci") navigate("/wiadomosci");
        }}
        style={btnStyle}
        onMouseEnter={e => { if (!active) e.currentTarget.style.color = theme.textBright; }}
        onMouseLeave={e => { if (!active && openDropdown !== key) e.currentTarget.style.color = theme.textSecondary; }}
      >
        {label}
        {hasDropdown && <Icon name="chevron-down" size={12} style={{ opacity: 0.5 }} />}
      </button>
    );
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, flex: 1, marginLeft: 24 }}>
      {/* Rynki dropdown */}
      <div style={{ position: "relative" }}
        onMouseEnter={() => handleMouseEnter("rynki")}
        onMouseLeave={handleMouseLeave}
      >
        {navButton("Rynki", "rynki")}
        {dropdown("rynki", (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, minWidth: 560 }}>
            <div>
              {sectionTitle("GPW")}
              {dropdownLink("building", "Akcje GPW", () => handleNavClick({ tab: "akcje" }), false, location.pathname === "/" && tab === "akcje", "/")}
              {dropdownLink("list", "Spółki GPW A–Z", null, false, location.pathname === "/spolki", "/spolki")}
              {dropdownLink("flame", "Popularne", () => handleNavClick({ tab: "popularne" }), false, tab === "popularne")}
              {dropdownLink("list", "Indeksy", null, false, location.pathname.startsWith("/indeksy"), "/indeksy")}
              {dropdownLink("grid", "Sektory GPW", null, false, location.pathname.startsWith("/sektory"), "/sektory")}
              {dropdownLink("maximize-2", "Heatmapa pełny ekran", null, false, location.pathname === "/heatmapa", "/heatmapa")}
              {dropdownLink("file-text", "Podsumowanie sesji", null, false, location.pathname.startsWith("/podsumowanie-sesji"), "/podsumowanie-sesji")}
            </div>
            <div>
              {sectionTitle("Świat i Surowce")}
              {dropdownLink("dollar-sign", "Waluty i kursy NBP", null, false, location.pathname.startsWith("/waluty"), "/waluty")}
              {dropdownLink("diamond", "Surowce", null, false, location.pathname.startsWith("/surowce"), "/surowce")}
              {dropdownLink("globe", "Fundusze ETF", null, false, location.pathname.startsWith("/etf"), "/etf")}
              {dropdownLink("trending-up", "Akcje USA i EU", null, false, location.pathname.startsWith("/akcje-usa"), "/akcje-usa")}
            </div>
            <div>
              {sectionTitle("Obligacje i Stopy")}
              {dropdownLink("coins", "Obligacje skarbowe", null, false, location.pathname.startsWith("/obligacje"), "/obligacje")}
              {dropdownLink("wallet", "Finanse osobiste", null, false, location.pathname === "/finanse-osobiste", "/finanse-osobiste")}
              {dropdownLink("activity", "Indeks Nastrojów Rynku", null, false, location.pathname === "/fear-greed", "/fear-greed")}
            </div>
          </div>
        ))}
      </div>

      {/* Narzędzia dropdown */}
      <div style={{ position: "relative" }}
        onMouseEnter={() => handleMouseEnter("narzedzia")}
        onMouseLeave={handleMouseLeave}
      >
        {navButton("Narzędzia", "narzedzia")}
        {dropdown("narzedzia", (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, minWidth: 580 }}>
            <div>
              {sectionTitle("Analiza")}
              {dropdownLink("search", "Screener GPW", null, false, location.pathname === "/screener", "/screener")}
              {dropdownLink("sliders", "Porównywarka spółek", null, false, location.pathname.startsWith("/porownaj"), "/porownaj")}
              {dropdownLink("briefcase", "Portfolio", null, false, location.pathname === "/portfolio", "/portfolio")}
              {dropdownLink("star", `Obserwowane${watchlistSize > 0 ? ` (${watchlistSize})` : ""}`, () => handleNavClick({ tab: "watchlist" }), false, tab === "watchlist")}
              {dropdownLink("share-2", "Widgety na stronę", null, false, location.pathname === "/widgety", "/widgety")}
            </div>
            <div>
              {sectionTitle("Kalkulatory")}
              {dropdownLink("calculator", "Wszystkie kalkulatory", null, false, location.pathname === "/kalkulatory", "/kalkulatory")}
              {dropdownLink("calculator", "IKE / IKZE / OKI", null, false, location.pathname === "/kalkulator-ike-ikze-oki", "/kalkulator-ike-ikze-oki")}
              {dropdownLink("calculator", "Obligacje skarbowe", null, false, location.pathname === "/kalkulatory/obligacje-skarbowe", "/kalkulatory/obligacje-skarbowe")}
              {dropdownLink("calculator", "Kredyt hipoteczny", null, false, location.pathname === "/kalkulatory/kredyt-hipoteczny", "/kalkulatory/kredyt-hipoteczny")}
              {dropdownLink("calculator", "Podatek Belki PIT-38", null, false, location.pathname === "/kalkulatory/podatek-belki-pit-38", "/kalkulatory/podatek-belki-pit-38")}
            </div>
            <div>
              {sectionTitle("Kalendarze")}
              {dropdownLink("calendar", "Kalendarz dywidend", null, false, location.pathname.startsWith("/dywidendy"), "/dywidendy")}
              {dropdownLink("calendar", "Kalendarz wyników", null, false, location.pathname === "/kalendarz-wynikow", "/kalendarz-wynikow")}
              {dropdownLink("calendar", "Kalendarz makro", null, false, location.pathname === "/kalendarz-makro", "/kalendarz-makro")}
              {dropdownLink("rocket", "Kalendarz IPO", null, false, location.pathname === "/ipo", "/ipo")}
            </div>
          </div>
        ))}
      </div>

      {/* Direct links */}
      {navButton("Dywidendy", "dywidendy", false, "/dywidendy")}

      {/* Edukacja dropdown */}
      <div style={{ position: "relative" }}
        onMouseEnter={() => handleMouseEnter("edukacja")}
        onMouseLeave={handleMouseLeave}
      >
        {navButton("Edukacja", "edukacja")}
        {dropdown("edukacja", (
          <div style={{ minWidth: 360 }}>
            <div style={{ marginBottom: 16 }}>
              {dropdownLink("book", "Podstawy inwestowania", null, false, location.pathname === "/edukacja/podstawy", "/edukacja/podstawy")}
              {dropdownLink("chart-bar", "Analiza fundamentalna i techniczna", null, false, location.pathname === "/edukacja/analiza", "/edukacja/analiza")}
              {dropdownLink("target", "Strategie inwestycyjne", null, false, location.pathname === "/edukacja/strategia", "/edukacja/strategia")}
              {dropdownLink("book-open", "Słowniczek pojęć", null, false, location.pathname.startsWith("/edukacja/slowniczek"), "/edukacja/slowniczek")}
              {dropdownLink("file-text", "Wszystkie artykuły", null, false, location.pathname === "/edukacja", "/edukacja")}
            </div>
            <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: 14 }}>
              {sectionTitle("Popularne")}
              {POPULAR_ARTICLES.map(a => (
                <Link
                  key={a.slug}
                  className="wm-menu-link"
                  to={`/edukacja/${a.slug}`}
                  onClick={() => setOpenDropdown(null)}
                  style={{
                    padding: "8px 12px", borderRadius: 4,
                    fontSize: 13, color: theme.textSecondary,
                    cursor: "pointer",
                    fontFamily: "var(--font-ui)",
                    display: "flex", alignItems: "center", gap: 6,
                    textDecoration: "none",
                  }}
                >
                  <Icon name="arrow-right" size={14} style={{ color: theme.accent }} /> {a.title}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Rankingi dropdown */}
      <div style={{ position: "relative" }}
        onMouseEnter={() => handleMouseEnter("rankingi")}
        onMouseLeave={handleMouseLeave}
      >
        {navButton("Rankingi", "rankingi")}
        {dropdown("rankingi", (
          <div style={{ minWidth: 320 }}>
            <div style={{ marginBottom: 12 }}>
              {dropdownLink("trophy", "Wszystkie rankingi", null, false, location.pathname === "/rankingi", "/rankingi")}
              {dropdownLink("file-text", "Analizy fundamentalne", null, false, location.pathname === "/analizy", "/analizy")}
              {dropdownLink("clipboard-list", "Raporty rynkowe", null, false, location.pathname.startsWith("/raporty"), "/raporty")}
            </div>
            <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: 12 }}>
              {dropdownLink("trending-up", "Największe wzrosty dziś", null, false, false, "/rankingi/najwieksze-wzrosty-dzis")}
              {dropdownLink("trending-down", "Największe spadki dziś", null, false, false, "/rankingi/najwieksze-spadki-dzis")}
              {dropdownLink("coins", "Najwyższe dywidendy", null, false, false, "/rankingi/najwyzsze-dywidendy")}
              {dropdownLink("building-2", "Największe spółki", null, false, false, "/rankingi/najwieksze-spolki")}
              {dropdownLink("flame", "Najaktywniejsze spółki", null, false, false, "/rankingi/najaktywniejsze-spolki")}
              {dropdownLink("search", "Najtańsze P/E", null, false, false, "/rankingi/najtansze-spolki-pe")}
              {dropdownLink("trophy", "Spółki WIG20", null, false, false, "/rankingi/spolki-wig20")}
            </div>
          </div>
        ))}
      </div>

      {navButton("Wiadomości", "wiadomosci", false, "/wiadomosci")}

      {/* Right side controls */}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            title="Szukaj ( / lub Cmd+K )"
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "5px 10px", borderRadius: 4,
              border: `1px solid ${theme.borderInput}`,
              background: theme.bgCardAlt,
              color: theme.textSecondary,
              fontSize: 12.5, cursor: "pointer", fontFamily: "var(--font-ui)",
              minWidth: 165, justifyContent: "space-between",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon name="search" size={14} />
              <span>Szukaj…</span>
            </span>
            <kbd style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: theme.textMuted, background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: 3, padding: "1px 5px" }}>
              /
            </kbd>
          </button>
        )}
        <button
          className="wm-icon-btn"
          onClick={() => handleNavClick({ tab: "watchlist" })}
          title="Obserwowane"
          style={{
            position: "relative",
            background: tab === "watchlist" ? theme.accentBg : undefined,
            border: `1px solid ${tab === "watchlist" ? (theme.accentLine || theme.accent) : "transparent"}`,
            borderRadius: 4, color: tab === "watchlist" ? theme.textBright : theme.text,
            padding: "6px 9px", fontSize: 13, cursor: "pointer",
            fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 4,
          }}
        >
          <Icon name="star" size={15} />
          {watchlistSize > 0 && (
            <span style={{ fontSize: 11, fontWeight: 600, fontFamily: "var(--font-mono)" }}>{watchlistSize}</span>
          )}
        </button>
        <button
          className="wm-icon-btn"
          onClick={() => setShowAlerts(s => !s)}
          title="Alerty cenowe"
          style={{
            position: "relative",
            border: "1px solid transparent",
            borderRadius: 4, color: theme.text,
            padding: "6px 9px", fontSize: 13, cursor: "pointer",
            fontFamily: "inherit", display: "inline-flex", alignItems: "center",
          }}
        >
          <Icon name="bell" size={16} />
          {alerts.some(a => a.triggered) && (
            <span style={{ position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: "50%", background: theme.red }} />
          )}
        </button>
        <button
          className="wm-icon-btn"
          onClick={() => setDarkMode(d => !d)}
          title={darkMode ? "Tryb jasny" : "Tryb ciemny"}
          aria-label={darkMode ? "Przełącz na tryb jasny" : "Przełącz na tryb ciemny"}
          style={{
            border: "1px solid transparent",
            borderRadius: 4, color: theme.text,
            padding: "6px 9px", fontSize: 13, cursor: "pointer",
            fontFamily: "inherit", display: "inline-flex", alignItems: "center",
          }}
        >
          <Icon name={darkMode ? "sun" : "moon"} size={16} />
        </button>
      </div>
    </div>
  );
}
