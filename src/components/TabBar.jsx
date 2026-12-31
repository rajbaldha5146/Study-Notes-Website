import React, { useRef, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FileText,
  X,
  ChevronDown,
  Search,
  FolderX,
} from "lucide-react";
import { useTabs } from "../contexts/TabContext";

export default function TabBar() {
  const { tabs, activeTabId, closeTab, closeAllTabs, closeOtherTabs } = useTabs();
  const navigate = useNavigate();
  const location = useLocation();
  const scrollRef = useRef(null);
  const activeTabRef = useRef(null);
  const overflowBtnRef = useRef(null);

  const [contextMenu, setContextMenu] = useState(null);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [tabQuery, setTabQuery] = useState("");

  // Auto-scroll active tab into view whenever it changes
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeTabId, location.pathname, tabs.length]);

  useEffect(() => {
    if (!overflowOpen) setTabQuery("");
  }, [overflowOpen]);

  if (tabs.length === 0) {
    return null;
  }

  const handleTabClick = (tab) => {
    navigate(tab.path);
  };

  const handleContextMenu = (e, tab) => {
    e.preventDefault();
    setContextMenu({
      tabId: tab.id,
      x: Math.min(e.clientX, window.innerWidth - 170),
      y: Math.min(e.clientY, window.innerHeight - 130),
    });
  };

  const handleWheel = (e) => {
    if (scrollRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const filteredOverflowTabs = tabQuery.trim()
    ? tabs.filter((t) => (t.title || "").toLowerCase().includes(tabQuery.toLowerCase()))
    : tabs;

  return (
    <>
      <div
        id="workspace-tab-bar"
        className="sticky top-[52px] flex items-center justify-between border-b select-none"
        style={{
          zIndex: "var(--z-sticky)",
          background: "var(--bg-sunken)",
          borderColor: "var(--border-subtle)",
          height: "36px",
        }}
      >
        {/* Scrollable Tabs Strip */}
        <div
          ref={scrollRef}
          onWheel={handleWheel}
          className="flex-1 flex items-center overflow-x-auto h-full scrollbar-none"
        >
          {tabs.map((tab) => {
            const isActive =
              tab.id === activeTabId || location.pathname === tab.path;

            return (
              <div
                key={tab.id}
                ref={isActive ? activeTabRef : null}
                onClick={() => handleTabClick(tab)}
                onContextMenu={(e) => handleContextMenu(e, tab)}
                className="group relative flex items-center gap-1.5 h-full px-3 border-r cursor-pointer text-xs transition-colors flex-shrink-0 max-w-[200px]"
                style={{
                  background: isActive ? "var(--bg-base)" : "transparent",
                  borderColor: "var(--border-subtle)",
                  color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: isActive ? 600 : 450,
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = "var(--bg-hover)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
                title={tab.title}
              >
                {isActive && (
                  <div
                    className="absolute bottom-0 left-0 right-0 h-[2px]"
                    style={{ background: "var(--accent)" }}
                  />
                )}

                <FileText
                  className="w-3.5 h-3.5 flex-shrink-0"
                  style={{ color: isActive ? "var(--accent)" : "var(--text-muted)" }}
                />

                <span className="truncate flex-1 min-w-0">
                  {tab.title || "Untitled"}
                </span>

                <button
                  type="button"
                  onClick={(e) => closeTab(tab.id, e)}
                  className={`p-0.5 rounded transition-opacity flex-shrink-0 hover:bg-[var(--bg-active)] ${
                    isActive
                      ? "opacity-75 hover:opacity-100"
                      : "opacity-0 group-hover:opacity-75 hover:!opacity-100"
                  }`}
                  style={{ color: "var(--text-muted)" }}
                  title="Close tab (Alt+W)"
                  aria-label={`Close tab ${tab.title || "Untitled"}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Right Overflow Dropdown & Close All */}
        {tabs.length > 1 && (
          <div
            className="flex items-center gap-1 px-2 h-full border-l flex-shrink-0 relative"
            style={{
              borderColor: "var(--border-subtle)",
              background: "var(--bg-sunken)",
            }}
          >
            <button
              ref={overflowBtnRef}
              type="button"
              onClick={() => setOverflowOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 px-1.5 py-1 rounded text-[11px] font-mono tabular-nums transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              title="Browse all open tabs"
              aria-label="Browse all open tabs"
              aria-expanded={overflowOpen}
            >
              <span>{tabs.length}</span>
              <ChevronDown className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={closeAllTabs}
              className="p-1 rounded transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              title="Close all tabs"
              aria-label="Close all tabs"
            >
              <FolderX className="w-3.5 h-3.5" />
            </button>

            {overflowOpen && (
              <>
                <div
                  className="fixed inset-0"
                  style={{ zIndex: "calc(var(--z-modal) - 1)" }}
                  onClick={() => setOverflowOpen(false)}
                />
                <div
                  className="absolute right-0 top-[36px] w-72 rounded-lg overflow-hidden animate-scale-up"
                  style={{
                    zIndex: "var(--z-modal)",
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border-default)",
                    boxShadow: "var(--shadow-modal)",
                  }}
                >
                  <div
                    className="p-2 border-b"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="relative">
                      <Search
                        className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--text-muted)" }}
                      />
                      <input
                        type="text"
                        value={tabQuery}
                        onChange={(e) => setTabQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.preventDefault();
                            setOverflowOpen(false);
                          }
                        }}
                        placeholder="Filter open tabs..."
                        autoFocus
                        className="w-full h-7 pl-8 pr-2 text-xs rounded focus:outline-none"
                        style={{
                          background: "var(--bg-sunken)",
                          border: "1px solid var(--border-default)",
                          color: "var(--text-primary)",
                        }}
                      />
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                    {filteredOverflowTabs.length === 0 ? (
                      <div className="py-4 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                        No matching tabs
                      </div>
                    ) : (
                      filteredOverflowTabs.map((tab) => {
                        const isActive =
                          tab.id === activeTabId || location.pathname === tab.path;
                        return (
                          <div
                            key={tab.id}
                            className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs hover:bg-[var(--bg-hover)]"
                            style={{
                              background: isActive ? "var(--bg-selected)" : undefined,
                              color: isActive ? "var(--accent)" : "var(--text-primary)",
                            }}
                            onClick={() => {
                              handleTabClick(tab);
                              setOverflowOpen(false);
                            }}
                          >
                            <FileText className="w-3.5 h-3.5 flex-shrink-0 opacity-75" />
                            <span className="truncate flex-1">{tab.title || "Untitled"}</span>
                            <button
                              type="button"
                              onClick={(e) => closeTab(tab.id, e)}
                              className="p-0.5 rounded hover:bg-[var(--bg-active)]"
                              style={{ color: "var(--text-muted)" }}
                              aria-label={`Close ${tab.title || "tab"}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div
                    className="p-1.5 border-t flex items-center justify-between text-[11px]"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <span className="px-1.5" style={{ color: "var(--text-muted)" }}>
                      {tabs.length} open
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        closeAllTabs();
                        setOverflowOpen(false);
                      }}
                      className="px-2 py-1 rounded hover:bg-[var(--danger-soft)] font-medium cursor-pointer"
                      style={{ color: "var(--danger)" }}
                    >
                      Close all
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tab Context Menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0"
            style={{ zIndex: "calc(var(--z-modal) - 1)" }}
            onClick={() => setContextMenu(null)}
          />
          <div
            className="fixed rounded-lg p-1 text-xs animate-scale-up"
            style={{
              zIndex: "var(--z-modal)",
              top: `${contextMenu.y}px`,
              left: `${contextMenu.x}px`,
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-default)",
              boxShadow: "var(--shadow-modal)",
              minWidth: "160px",
            }}
          >
            <button
              type="button"
              onClick={() => {
                closeTab(contextMenu.tabId);
                setContextMenu(null);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-primary)" }}
            >
              <span>Close Tab</span>
              <span className="text-[10px] font-mono" style={{ color: "var(--text-muted)" }}>
                Alt+W
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeOtherTabs(contextMenu.tabId);
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-primary)" }}
            >
              Close Other Tabs
            </button>
            <button
              type="button"
              onClick={() => {
                closeAllTabs();
                setContextMenu(null);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[var(--danger-soft)] cursor-pointer"
              style={{ color: "var(--danger)" }}
            >
              Close All Tabs
            </button>
          </div>
        </>
      )}
    </>
  );
}
