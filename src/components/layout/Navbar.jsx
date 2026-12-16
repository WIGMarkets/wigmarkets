import { useState, useCallback, lazy, Suspense, memo } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import WIGMarketsLogo from "../WIGMarketsLogo.jsx";
import DesktopNavMenu from "../DesktopNavMenu.jsx";
import Icon from "../edukacja/Icon.jsx";

const LazyMobileDrawer = lazy(() => import("../MobileDrawer.jsx"));
const LazyAlertsModal = lazy(() => import("../AlertsModal.jsx"));

const Navbar = memo(function Navbar({
  theme, darkMode, setDarkMode, watchlist, alerts, setAlerts,
  tab, setTab, setViewMode, prices, allInstruments,
  drawerOpen: drawerOpenProp, setDrawerOpen: setDrawerOpenProp, onOpenMobileSearch, onOpenGlobalSearch,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [localDrawerOpen, setLocalDrawerOpen] = useState(false);
  const drawerOpen = drawerOpenProp !== undefined ? drawerOpenProp : localDrawerOpen;
  const setDrawerOpen = setDrawerOpenProp || setLocalDrawerOpen;
  const [showAlerts, setShowAlerts] = useState(false);

  const isHome = location.pathname === "/";

  // When on a subpage, clicking a tab item navigates home and sets tab
  const handleSetTab = useCallback((t) => {
    if (setTab) setTab(t);
    if (!isHome) navigate("/");
  }, [setTab, isHome, navigate]);

  const handleSetViewMode = useCallback((m) => {
    if (setViewMode) setViewMode(m);
    if (!isHome) navigate("/");
  }, [setViewMode, isHome, navigate]);

  const mobileIconBtn = {
    position: "relative",
    background: theme.bgCardAlt,
    border: `1px solid ${theme.border}`,
    borderRadius: 4,
    color: theme.textSecondary,
    width: 36,
    height: 36,
    padding: 0,
    cursor: "pointer",
    fontFamily: "inherit",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <>
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: theme.bgCard,
        borderBottom: `1px solid ${theme.border}`,
        padding: isMobile ? "0 12px" : "0 16px",
      }}>
        <div style={{ display: "flex", alignItems: "center", minHeight: isMobile ? 52 : 56, maxWidth: 1400, margin: "0 auto" }}>
          {/* Mobile: hamburger */}
          {isMobile && (
            <button onClick={() => setDrawerOpen(true)} aria-label="Menu" style={{ background: "transparent", border: "none", color: theme.textBright, cursor: "pointer", minWidth: 36, minHeight: 36, padding: "6px 8px 6px 0", lineHeight: 1, fontFamily: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "flex-start" }}>
              <Icon name="menu" size={20} />
            </button>
          )}
          <Link
            to="/"
            onClick={() => { if (setTab) setTab("akcje"); if (setViewMode) setViewMode("table"); }}
            style={{ display: "flex", alignItems: "center", cursor: "pointer", textDecoration: "none" }}
          >
            <WIGMarketsLogo size={isMobile ? "small" : "default"} theme={theme} />
          </Link>

          {/* Desktop: mega menu nav */}
          {!isMobile && (
            <DesktopNavMenu
              theme={theme} darkMode={darkMode} setDarkMode={setDarkMode}
              tab={isHome ? tab : null} setTab={handleSetTab}
              navigate={navigate} watchlistSize={watchlist?.size ?? 0}
              showAlerts={showAlerts} setShowAlerts={setShowAlerts} alerts={alerts || []}
              setViewMode={handleSetViewMode}
              onOpenSearch={onOpenGlobalSearch}
            />
          )}

          {/* Mobile: right-side controls */}
          {isMobile && (
            <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexShrink: 0, alignItems: "center" }}>
              {onOpenMobileSearch && (
                <button onClick={onOpenMobileSearch} aria-label="Szukaj" title="Szukaj" style={mobileIconBtn}>
                  <Icon name="search" size={16} />
                </button>
              )}
              <button
                onClick={() => setDarkMode(d => !d)}
                aria-label={darkMode ? "Tryb jasny" : "Tryb ciemny"}
                title={darkMode ? "Tryb jasny" : "Tryb ciemny"}
                style={mobileIconBtn}
              >
                <Icon name={darkMode ? "sun" : "moon"} size={16} />
              </button>
              <button onClick={() => setShowAlerts(s => !s)} aria-label="Alerty cenowe" title="Alerty cenowe" style={mobileIconBtn}>
                <Icon name="bell" size={16} />{(alerts || []).some(a => a.triggered) && <span style={{ position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: "50%", background: theme.red, display: "block" }} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile drawer (lazy-loaded only when opened) */}
      {isMobile && drawerOpen && (
        <Suspense fallback={null}>
          <LazyMobileDrawer
            open={drawerOpen} onClose={() => setDrawerOpen(false)}
            theme={theme} darkMode={darkMode} setDarkMode={setDarkMode}
            tab={isHome ? tab : null} setTab={handleSetTab}
            navigate={navigate} watchlistSize={watchlist?.size ?? 0}
            setViewMode={handleSetViewMode}
          />
        </Suspense>
      )}

      {/* Alerts modal (lazy-loaded only when opened) */}
      {showAlerts && (
        <Suspense fallback={null}>
          <LazyAlertsModal
            onClose={() => setShowAlerts(false)}
            theme={theme} prices={prices || {}}
            allInstruments={allInstruments || []}
            alerts={alerts || []} setAlerts={setAlerts}
          />
        </Suspense>
      )}
    </>
  );
});

export default Navbar;
