import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Search,
  FileText,
  Folder,
  Plus,
  Home,
  Sun,
  Moon,
  Trash2,
  CornerDownLeft,
  X,
  Loader2,
} from "lucide-react";
import { getNotes, getFolders } from "../services/api";
import { useTheme } from "../contexts/ThemeContext";
import { stripMarkdown } from "../utils/markdownHelpers";

export default function SpotlightModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    setQuery("");
    setSelectedIndex(0);
    setSearching(false);

    const loadData = async () => {
      setLoading(true);
      try {
        const [notesData, foldersData] = await Promise.all([
          getNotes({ limit: 50 }),
          getFolders(),
        ]);
        setNotes(Array.isArray(notesData) ? notesData : []);
        setFolders(Array.isArray(foldersData) ? foldersData : []);
      } catch (err) {
        console.error("Failed to load spotlight data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    document.body.style.overflow = "hidden";

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Debounced API search with proper searching flag (no premature empty state!)
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await getNotes({ search: trimmed });
        if (!cancelled && Array.isArray(results)) {
          setNotes((prevNotes) => {
            const existingIds = new Set(prevNotes.map((n) => n._id));
            const newNotes = results.filter((n) => !existingIds.has(n._id));
            return [...newNotes, ...prevNotes];
          });
        }
      } catch (err) {
        if (!cancelled) console.error("Spotlight search error:", err);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const quickActions = useMemo(
    () => [
      {
        id: "action-new-note",
        title: "Create New Note",
        subtitle: "Open the markdown wiki editor",
        icon: Plus,
        keywords: ["new", "create", "write", "note", "add"],
        perform: () => navigate("/app/create"),
      },
      {
        id: "action-dashboard",
        title: "Go to Overview",
        subtitle: "Browse spaces and recently viewed notes",
        icon: Home,
        keywords: ["home", "overview", "dashboard", "spaces"],
        perform: () => navigate("/app"),
      },
      {
        id: "action-theme",
        title: `Switch to ${isDark ? "Light" : "Dark"} Mode`,
        subtitle: `Currently in ${isDark ? "Confluence Dark" : "Confluence Light"} theme`,
        icon: isDark ? Sun : Moon,
        keywords: ["theme", "light", "dark", "color", "mode", "toggle"],
        perform: () => toggleTheme(),
      },
      {
        id: "action-trash",
        title: "Open Trash",
        subtitle: "View and restore deleted notes",
        icon: Trash2,
        keywords: ["trash", "bin", "deleted", "restore"],
        perform: () => navigate("/app/trash"),
      },
    ],
    [isDark, toggleTheme, navigate]
  );

  const getSnippet = useCallback((content, q) => {
    const clean = stripMarkdown(content || "");
    if (!clean) return "";
    if (!q) return clean.slice(0, 95);
    const lower = clean.toLowerCase();
    const idx = lower.indexOf(q.toLowerCase());
    if (idx === -1) return clean.slice(0, 95);
    const start = Math.max(0, idx - 25);
    const end = Math.min(clean.length, idx + q.length + 60);
    let snippet = clean.slice(start, end);
    if (start > 0) snippet = "…" + snippet;
    if (end < clean.length) snippet += "…";
    return snippet;
  }, []);

  const { filteredActions, filteredFolders, filteredNotes, allItems } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedActions = quickActions.filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.includes(q))
    );

    const matchedFolders = q
      ? folders
          .filter((f) => (f.name || "").toLowerCase().includes(q))
          .map((f) => ({
            id: `folder-${f._id}`,
            title: f.name,
            subtitle: "Space",
            iconChar: f.icon || "📁",
            perform: () => navigate(`/app/folder/${f._id}`),
          }))
      : [];

    const matchedNotes = notes
      .filter((n) => {
        if (!q) return true;
        return (
          (n.title || "").toLowerCase().includes(q) ||
          (n.content || "").toLowerCase().includes(q)
        );
      })
      .slice(0, q ? 15 : 6)
      .map((n) => {
        const folderObj = folders.find((f) => f._id === (n.folder?._id || n.folder));
        const folderTag = folderObj?.name
          ? `${folderObj.icon || "📁"} ${folderObj.name}`
          : null;
        return {
          id: `note-${n._id}`,
          title: n.title || "Untitled Note",
          subtitle: getSnippet(n.content, q),
          tag: folderTag,
          perform: () => navigate(`/app/note/${n._id}`),
        };
      });

    return {
      filteredActions: matchedActions,
      filteredFolders: matchedFolders,
      filteredNotes: matchedNotes,
      allItems: [...matchedActions, ...matchedFolders, ...matchedNotes],
    };
  }, [query, quickActions, folders, notes, getSnippet, navigate]);

  useEffect(() => {
    setSelectedIndex((prev) =>
      allItems.length === 0 ? 0 : Math.min(prev, allItems.length - 1)
    );
  }, [allItems.length]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (allItems.length ? (prev + 1) % allItems.length : 0));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        allItems.length ? (prev - 1 + allItems.length) % allItems.length : 0
      );
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const current = allItems[selectedIndex];
      if (current) {
        current.perform();
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  let globalCounter = 0;
  const showLoadingState = (loading || searching) && allItems.length === 0;

  return createPortal(
    <div
      className="fixed inset-0 flex items-start justify-center pt-[10vh] sm:pt-[12vh] px-4 backdrop-blur-[2px] animate-fade-in"
      style={{
        zIndex: "var(--z-spotlight)",
        background: "var(--backdrop-bg)",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search notes and commands"
        className="w-full max-w-2xl rounded-lg overflow-hidden flex flex-col animate-scale-up"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-modal)",
          maxHeight: "76vh",
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Header (clean — zero square focus outline!) */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-card)",
          }}
        >
          {loading || searching ? (
            <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" style={{ color: "var(--accent)" }} />
          ) : (
            <Search className="w-4 h-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search notes, spaces, or type a command..."
            className="w-full bg-transparent border-none outline-none focus:outline-none focus-visible:outline-none text-sm font-medium"
            style={{ color: "var(--text-primary)" }}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd
              className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono"
              style={{
                background: "var(--bg-hover)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-muted)",
              }}
            >
              ESC
            </kbd>
          )}
        </div>

        {/* Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-2" style={{ maxHeight: "420px" }}>
          {showLoadingState ? (
            <div className="py-12 flex flex-col items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--accent)" }} />
              <span>Searching your workspace...</span>
            </div>
          ) : allItems.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <Search className="w-6 h-6 mx-auto mb-2.5 opacity-40" style={{ color: "var(--text-muted)" }} />
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                No results for "{query}"
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                Try different keywords or create a new note.
              </p>
              <button
                type="button"
                onClick={() => {
                  navigate("/app/create");
                  onClose();
                }}
                className="btn-primary mt-4 inline-flex items-center gap-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Note</span>
              </button>
            </div>
          ) : (
            <>
              {filteredActions.length > 0 && (
                <div>
                  <div
                    className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Commands
                  </div>
                  {filteredActions.map((action) => {
                    const idx = globalCounter++;
                    const isSelected = selectedIndex === idx;
                    const Icon = action.icon;
                    return (
                      <div
                        key={action.id}
                        data-index={idx}
                        onClick={() => {
                          action.perform();
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className="flex items-center justify-between px-2.5 py-2 rounded-md cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--bg-selected)" : "transparent",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className="w-4 h-4 flex-shrink-0"
                            style={{ color: isSelected ? "var(--accent)" : "var(--text-muted)" }}
                          />
                          <div className="min-w-0">
                            <p
                              className="text-xs font-semibold truncate"
                              style={{ color: isSelected ? "var(--accent)" : "var(--text-primary)" }}
                            >
                              {action.title}
                            </p>
                            <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                              {action.subtitle}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {filteredFolders.length > 0 && (
                <div>
                  <div
                    className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Spaces
                  </div>
                  {filteredFolders.map((folderItem) => {
                    const idx = globalCounter++;
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={folderItem.id}
                        data-index={idx}
                        onClick={() => {
                          folderItem.perform();
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className="flex items-center justify-between px-2.5 py-2 rounded-md cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--bg-selected)" : "transparent",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-sm flex-shrink-0">{folderItem.iconChar}</span>
                          <div className="min-w-0">
                            <p
                              className="text-xs font-semibold truncate"
                              style={{ color: isSelected ? "var(--accent)" : "var(--text-primary)" }}
                            >
                              {folderItem.title}
                            </p>
                            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              {folderItem.subtitle}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {filteredNotes.length > 0 && (
                <div>
                  <div
                    className="flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>{query ? "Matching Notes" : "Recent Notes"}</span>
                    <span>{searching ? "Searching..." : `${filteredNotes.length} shown`}</span>
                  </div>
                  {filteredNotes.map((noteItem) => {
                    const idx = globalCounter++;
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={noteItem.id}
                        data-index={idx}
                        onClick={() => {
                          noteItem.perform();
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className="flex items-center justify-between px-2.5 py-2 rounded-md cursor-pointer transition-colors"
                        style={{
                          background: isSelected ? "var(--bg-selected)" : "transparent",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                          <FileText
                            className="w-4 h-4 flex-shrink-0"
                            style={{ color: isSelected ? "var(--accent)" : "var(--text-muted)" }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <p
                                className="text-xs font-semibold truncate"
                                style={{ color: isSelected ? "var(--accent)" : "var(--text-primary)" }}
                              >
                                {noteItem.title}
                              </p>
                              {noteItem.tag && (
                                <span className="badge badge-neutral flex-shrink-0 hidden sm:inline-flex">
                                  {noteItem.tag}
                                </span>
                              )}
                            </div>
                            {noteItem.subtitle && (
                              <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                                {noteItem.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hints */}
        <div
          className="flex items-center justify-between px-4 py-2 text-[11px]"
          style={{
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-sunken)",
            color: "var(--text-muted)",
          }}
        >
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <span className="hidden sm:inline font-medium">Quick Switcher</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
