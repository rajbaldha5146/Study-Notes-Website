import { Link, useLocation } from "react-router-dom";
import {
  Plus,
  Home,
  LogOut,
  PanelLeft,
  ChevronDown,
  Sun,
  Moon,
  Search,
  Keyboard,
  Smartphone,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useState, useEffect, useRef } from "react";

export default function Navbar({
  onToggleSidebar,
  sidebarOpen,
  onOpenSpotlight,
  onOpenShortcuts,
}) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  const location = useLocation();

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
  };

  const getUserInitials = () => {
    if (!user?.name) return "U";
    const names = user.name.trim().split(/\s+/);
    if (names.length >= 2) return `${names[0][0]}${names[1][0]}`.toUpperCase();
    return user.name.substring(0, 2).toUpperCase();
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showUserMenu &&
        menuRef.current &&
        buttonRef.current &&
        !menuRef.current.contains(event.target) &&
        !buttonRef.current.contains(event.target)
      ) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showUserMenu]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && showUserMenu) {
        setShowUserMenu(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showUserMenu]);

  useEffect(() => {
    setShowUserMenu(false);
  }, [location.pathname]);

  const isActive = (path) => location.pathname === path;

  return (
    <nav
      data-navbar
      className="fixed top-0 left-0 right-0 h-[52px] backdrop-blur-md transition-colors"
      style={{
        zIndex: "var(--z-topbar)",
        background: "var(--topbar-bg)",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <div className="h-full px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Sidebar Toggle, Logo & Home */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            id="sidebar-toggle-btn"
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-md transition-colors cursor-pointer"
            style={{
              color: sidebarOpen ? "var(--accent)" : "var(--text-secondary)",
              background: sidebarOpen ? "var(--accent-soft)" : "transparent",
            }}
            onMouseEnter={(e) => {
              if (!sidebarOpen) e.currentTarget.style.background = "var(--bg-hover)";
            }}
            onMouseLeave={(e) => {
              if (!sidebarOpen) e.currentTarget.style.background = "transparent";
            }}
            aria-label="Toggle sidebar (Ctrl+B)"
            aria-expanded={sidebarOpen}
            title="Toggle sidebar (Ctrl+B)"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <Link
            to="/app"
            className="flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors flex-shrink-0 whitespace-nowrap"
          >
            <img
              src="/logo.png"
              alt="NoteMaster"
              className="w-6 h-6 rounded object-cover flex-shrink-0"
            />
            <span
              className="text-sm font-bold hidden sm:inline tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              NoteMaster
            </span>
          </Link>

          <Link
            to="/app"
            id="nav-home-link"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0"
            style={{
              color: isActive("/app") ? "var(--accent)" : "var(--text-secondary)",
              background: isActive("/app") ? "var(--bg-selected)" : "transparent",
            }}
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center: Confluence-style Global Search Trigger */}
        <div className="flex-1 max-w-md hidden sm:flex items-center min-w-0">
          <button
            type="button"
            onClick={onOpenSpotlight}
            className="w-full h-8 flex items-center justify-between gap-2 px-2.5 rounded-md text-xs transition-colors cursor-pointer group min-w-0"
            style={{
              background: "var(--bg-sunken)",
              border: "1px solid var(--border-default)",
              color: "var(--text-muted)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--border-bright)";
              e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--border-default)";
              e.currentTarget.style.color = "var(--text-muted)";
            }}
            title="Search notes, folders, commands (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate min-w-0">
              <Search className="w-3.5 h-3.5 flex-shrink-0 group-hover:text-[var(--accent)] transition-colors" />
              <span className="truncate">Search notes, spaces, commands...</span>
            </span>
            <kbd
              className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium flex-shrink-0 whitespace-nowrap"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-muted)",
              }}
            >
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={onOpenSpotlight}
            className="sm:hidden p-1.5 rounded-md transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{ color: "var(--text-secondary)" }}
            aria-label="Search notes and commands"
            title="Search (Ctrl+K)"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Primary Create Button */}
          <Link
            to="/app/create"
            id="nav-new-note-btn"
            className="btn-primary h-8 inline-flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap flex-shrink-0"
          >
            <Plus className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="hidden sm:inline">Create</span>
          </Link>

          {/* 1-Click Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-md transition-colors cursor-pointer hover:bg-[var(--bg-hover)] flex-shrink-0"
            style={{ color: "var(--text-secondary)" }}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* User Avatar Menu */}
          <div className="relative flex-shrink-0">
            <button
              ref={buttonRef}
              id="user-menu-btn"
              type="button"
              onClick={() => setShowUserMenu((prev) => !prev)}
              className="flex items-center gap-1.5 p-1 pr-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: showUserMenu ? "var(--bg-hover)" : "transparent",
              }}
              onMouseEnter={(e) => {
                if (!showUserMenu) e.currentTarget.style.background = "var(--bg-hover)";
              }}
              onMouseLeave={(e) => {
                if (!showUserMenu) e.currentTarget.style.background = "transparent";
              }}
              aria-label="User profile menu"
              aria-expanded={showUserMenu}
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
                style={{
                  background: "var(--accent)",
                  color: "var(--btn-primary-text)",
                }}
              >
                {getUserInitials()}
              </div>
              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 transition-transform duration-150 ${
                  showUserMenu ? "rotate-180" : ""
                }`}
                style={{ color: "var(--text-muted)" }}
              />
            </button>

            {showUserMenu && (
              <div
                ref={menuRef}
                id="user-dropdown-menu"
                role="menu"
                className="absolute right-0 mt-1.5 w-60 rounded-lg overflow-hidden animate-scale-up"
                style={{
                  zIndex: "var(--z-modal)",
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border-default)",
                  boxShadow: "var(--shadow-modal)",
                }}
              >
                <div
                  className="px-3.5 py-3"
                  style={{ borderBottom: "1px solid var(--border-subtle)" }}
                >
                  <p className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                    {user?.name || "Account"}
                  </p>
                  <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {user?.email}
                  </p>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      toggleTheme();
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md transition-colors cursor-pointer font-medium hover:bg-[var(--bg-hover)]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span className="flex items-center gap-2">
                      {isDark ? (
                        <Sun className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      ) : (
                        <Moon className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      )}
                      <span>{isDark ? "Light mode" : "Dark mode"}</span>
                    </span>
                    <span className="badge badge-neutral uppercase text-[10px]">
                      {isDark ? "Dark" : "Light"}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenShortcuts?.();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md transition-colors cursor-pointer font-medium hover:bg-[var(--bg-hover)]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span className="flex items-center gap-2">
                      <Keyboard className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      <span>Keyboard Shortcuts</span>
                    </span>
                    <kbd
                      className="text-[10px] px-1.5 py-0.5 rounded font-mono"
                      style={{
                        background: "var(--bg-hover)",
                        border: "1px solid var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      ?
                    </kbd>
                  </button>

                  <Link
                    to="/download"
                    role="menuitem"
                    onClick={() => setShowUserMenu(false)}
                    className="w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md transition-colors cursor-pointer font-medium hover:bg-[var(--bg-hover)]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span className="flex items-center gap-2">
                      <Smartphone className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                      <span>Android App (APK)</span>
                    </span>
                    <span className="badge badge-success">v1.0</span>
                  </Link>

                  <div className="my-1 border-t" style={{ borderColor: "var(--border-subtle)" }} />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-md transition-colors cursor-pointer font-medium hover:bg-[var(--danger-soft)]"
                    style={{ color: "var(--danger)" }}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
