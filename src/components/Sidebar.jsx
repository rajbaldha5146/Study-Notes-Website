import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FolderPlus,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  Search,
  Home,
  Star,
  Keyboard,
  X,
} from "lucide-react";
import { getFolderTree, deleteFolder, getFavoriteNotes } from "../services/api";
import ConfirmModal from "./ConfirmModal";
import Loader from "./Loader";
import { useFolders } from "../contexts/FolderContext";
import { removeRecentNotesByFolder } from "../utils/markdownHelpers";
import toast from "react-hot-toast";

export default function Sidebar({
  isOpen,
  isDesktop,
  width = 256,
  onClose,
  onOpenShortcuts,
}) {
  const [folders, setFolders] = useState([]);
  const [favCount, setFavCount] = useState(0);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState("");
  const location = useLocation();
  const {
    refreshTrigger,
    refreshFolders: triggerGlobalRefresh,
    openCreateFolderModal,
  } = useFolders();

  const fetchSidebarData = useCallback(async () => {
    try {
      setLoading(true);
      const [data, favs] = await Promise.all([
        getFolderTree(),
        getFavoriteNotes().catch(() => []),
      ]);
      const sortedData = Array.isArray(data)
        ? [...data].sort((a, b) => (a.order || 0) - (b.order || 0))
        : [];
      setFolders(sortedData);
      setFavCount(Array.isArray(favs) ? favs.length : 0);
    } catch (error) {
      console.error("Failed to fetch folders:", error);
      toast.error("Failed to load folders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSidebarData();
  }, [refreshTrigger, fetchSidebarData]);

  // Auto-expand ancestor folders of the active route
  useEffect(() => {
    if (!location.pathname.includes("/folder/")) return;
    const segments = location.pathname.split("/").filter(Boolean);
    const folderId = segments[segments.length - 1];
    const findAncestors = (items, parents = []) => {
      for (const folder of items) {
        const currentPath = [...parents, folder._id];
        if (folder._id === folderId) {
          setExpandedFolders((prev) => new Set([...prev, ...currentPath]));
          return true;
        }
        if (folder.children?.length > 0 && findAncestors(folder.children, currentPath)) {
          return true;
        }
      }
      return false;
    };
    findAncestors(folders);
  }, [location.pathname, folders]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-width",
      isOpen && isDesktop ? `${width}px` : "0px"
    );
  }, [isOpen, isDesktop, width]);

  const toggleFolder = useCallback((folderId, e) => {
    e?.preventDefault();
    e?.stopPropagation();
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }, []);

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    onConfirm: () => {},
  });

  const handleDeleteFolder = useCallback(
    (folderId, folderName, e) => {
      e?.preventDefault();
      e?.stopPropagation();
      setConfirmModal({
        isOpen: true,
        title: "Move folder to Trash?",
        message: `Are you sure you want to delete "${folderName}"? All notes inside will be moved to Trash.`,
        confirmText: "Move to Trash",
        onConfirm: async () => {
          try {
            await deleteFolder(folderId);
            removeRecentNotesByFolder(folderId);
            toast.success("Folder moved to Trash");
            triggerGlobalRefresh();
          } catch (error) {
            toast.error(error.response?.data?.message || "Failed to delete folder");
          }
        },
      });
    },
    [triggerGlobalRefresh]
  );

  const countNotes = useCallback((folder) => {
    let count = folder.noteCount || 0;
    if (folder.children) {
      folder.children.forEach((child) => {
        count += countNotes(child);
      });
    }
    return count;
  }, []);

  const totalFolderCount = useMemo(() => {
    const walk = (nodes) =>
      nodes.reduce((sum, node) => sum + 1 + (node.children ? walk(node.children) : 0), 0);
    return walk(folders);
  }, [folders]);

  const filteredFolders = useMemo(() => {
    if (!filterQuery.trim()) return folders;
    const q = filterQuery.toLowerCase();
    const walk = (items) =>
      items
        .map((item) => {
          const matches = item.name.toLowerCase().includes(q);
          const filteredChildren = item.children ? walk(item.children) : [];
          if (matches || filteredChildren.length > 0) {
            return { ...item, children: filteredChildren };
          }
          return null;
        })
        .filter(Boolean);
    return walk(folders);
  }, [folders, filterQuery]);

  const handleNavClick = () => {
    if (!isDesktop) onClose();
  };

  const renderFolder = (folder, level = 0) => {
    const isExpanded = expandedFolders.has(folder._id) || !!filterQuery.trim();
    const hasChildren = folder.children?.length > 0;
    const isActive = location.pathname === `/app/folder/${folder._id}`;
    const noteCount = countNotes(folder);
    const sortedChildren = folder.children
      ? [...folder.children].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    return (
      <div key={folder._id}>
        <div
          className="group relative flex items-center gap-1 rounded-[5px] transition-colors h-[30px]"
          style={{
            paddingLeft: `${6 + level * 14}px`,
            paddingRight: "6px",
            background: isActive ? "var(--bg-selected)" : "transparent",
          }}
        >
          {/* Active 3px Atlassian Blue Left Bar */}
          {isActive && (
            <div
              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r"
              style={{ background: "var(--accent)" }}
            />
          )}

          {/* Fixed-width Chevron Slot (keeps leaf & parent folders aligned) */}
          <button
            type="button"
            onClick={(e) => hasChildren && toggleFolder(folder._id, e)}
            className={`w-4 h-4 flex items-center justify-center rounded flex-shrink-0 transition-colors ${
              hasChildren
                ? "hover:bg-[var(--bg-active)] cursor-pointer"
                : "opacity-0 pointer-events-none"
            }`}
            aria-label={isExpanded ? `Collapse ${folder.name}` : `Expand ${folder.name}`}
            tabIndex={hasChildren ? 0 : -1}
          >
            {hasChildren &&
              (isExpanded ? (
                <ChevronDown className="h-3 w-3" style={{ color: "var(--text-secondary)" }} />
              ) : (
                <ChevronRight className="h-3 w-3" style={{ color: "var(--text-muted)" }} />
              ))}
          </button>

          {/* Folder Link */}
          <Link
            to={`/app/folder/${folder._id}`}
            onClick={handleNavClick}
            className="flex-1 flex items-center gap-2 min-w-0 h-full hover:text-[var(--text-primary)]"
            title={folder.name}
          >
            <span className="flex-shrink-0 text-[13px] leading-none">
              {folder.icon || "📁"}
            </span>
            <span
              className="truncate text-[13px] leading-none"
              style={{
                color: isActive ? "var(--accent)" : "var(--text-secondary)",
                fontWeight: isActive ? 600 : 450,
              }}
            >
              {folder.name}
            </span>
          </Link>

          {/* Note Count Badge (hides cleanly on hover to make room for actions) */}
          {noteCount > 0 && (
            <span
              className="text-[11px] font-mono tabular-nums px-1 group-hover:hidden flex-shrink-0"
              style={{ color: isActive ? "var(--accent)" : "var(--text-muted)" }}
            >
              {noteCount}
            </span>
          )}

          {/* Hover Quick Actions */}
          <div className="hidden group-hover:flex items-center gap-0.5 flex-shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openCreateFolderModal(folder._id);
              }}
              className="p-0.5 rounded hover:bg-[var(--bg-active)] transition-colors cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              title="Add subfolder"
              aria-label={`Add subfolder inside ${folder.name}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleDeleteFolder(folder._id, folder.name, e)}
              className="p-0.5 rounded hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
              title="Move folder to Trash"
              aria-label={`Delete folder ${folder.name}`}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Hover effect for non-active rows via CSS */}
        {hasChildren && isExpanded && (
          <div className="mt-0.5 space-y-0.5">
            {sortedChildren.map((child) => renderFolder(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const isHomeActive = location.pathname === "/app";
  const isTrashActive = location.pathname === "/app/trash";

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && !isDesktop && (
        <div
          className="fixed inset-0 backdrop-blur-[2px]"
          style={{
            zIndex: "calc(var(--z-sidebar) - 1)",
            background: "var(--backdrop-bg)",
          }}
          onClick={onClose}
        />
      )}

      {/* Confluence Sunken Sidebar Chrome */}
      <aside
        data-sidebar
        className={`fixed left-0 top-[52px] bottom-0 flex flex-col transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          width: `${width}px`,
          zIndex: "var(--z-sidebar)",
          background: "var(--bg-sunken)",
          borderRight: "1px solid var(--border-subtle)",
        }}
        aria-label="Workspace navigation"
      >
        {/* Pinned Top Section: Filter & Quick Views */}
        <div className="px-3 pt-3 pb-2 flex-shrink-0">
          {/* Quick Search Filter */}
          <div className="relative mb-2.5">
            <Search
              className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              placeholder="Filter spaces..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full h-8 text-xs rounded-md pl-8 pr-7 focus:outline-none transition-colors"
              style={{
                background: "var(--bg-card)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-default)",
              }}
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-muted)" }}
                aria-label="Clear filter"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Primary Quick Navigation */}
          <div className="space-y-0.5">
            <Link
              to="/app"
              onClick={handleNavClick}
              className="relative flex items-center gap-2.5 px-2.5 h-8 rounded-[5px] text-[13px] transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                background: isHomeActive ? "var(--bg-selected)" : undefined,
                color: isHomeActive ? "var(--accent)" : "var(--text-secondary)",
                fontWeight: isHomeActive ? 600 : 500,
              }}
            >
              {isHomeActive && (
                <div
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r"
                  style={{ background: "var(--accent)" }}
                />
              )}
              <Home className="h-3.5 w-3.5 flex-shrink-0" />
              <span>Overview</span>
            </Link>

            <Link
              to="/app?view=starred"
              onClick={handleNavClick}
              className="flex items-center justify-between px-2.5 h-8 rounded-[5px] text-[13px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: "var(--text-secondary)" }}
            >
              <span className="flex items-center gap-2.5">
                <Star className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "var(--warning)" }} />
                <span>Starred</span>
              </span>
              {favCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {favCount}
                </span>
              )}
            </Link>

            <Link
              to="/app/trash"
              onClick={handleNavClick}
              className="relative flex items-center gap-2.5 px-2.5 h-8 rounded-[5px] text-[13px] transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                background: isTrashActive ? "var(--bg-selected)" : undefined,
                color: isTrashActive ? "var(--accent)" : "var(--text-secondary)",
                fontWeight: isTrashActive ? 600 : 500,
              }}
            >
              {isTrashActive && (
                <div
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r"
                  style={{ background: "var(--accent)" }}
                />
              )}
              <Trash2 className="h-3.5 w-3.5 flex-shrink-0" />
              <span>Trash</span>
            </Link>
          </div>

          {/* Spaces Section Header */}
          <div
            className="flex items-center justify-between mt-4 pt-3 px-1.5"
            style={{ borderTop: "1px solid var(--border-subtle)" }}
          >
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: "var(--text-muted)" }}
            >
              Spaces
            </span>
            <button
              type="button"
              onClick={() => openCreateFolderModal(null)}
              className="p-1 rounded hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              title="Create new space"
              aria-label="Create new space"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Middle: Folder Tree */}
        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
          {loading ? (
            <div className="py-6 flex justify-center">
              <Loader variant="spinner" className="h-4 w-4" />
            </div>
          ) : filteredFolders.length === 0 ? (
            <div className="text-center py-8 px-3">
              <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>
                {filterQuery ? "No matching spaces" : "No spaces yet"}
              </p>
              {!filterQuery && (
                <button
                  type="button"
                  onClick={() => openCreateFolderModal(null)}
                  className="btn-primary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>New Space</span>
                </button>
              )}
            </div>
          ) : (
            filteredFolders.map((folder) => renderFolder(folder))
          )}
        </div>

        {/* Pinned Footer */}
        <div
          className="px-3 py-2.5 flex items-center justify-between flex-shrink-0 text-xs"
          style={{
            borderTop: "1px solid var(--border-subtle)",
            color: "var(--text-muted)",
          }}
        >
          <span className="tabular-nums font-medium whitespace-nowrap">
            {totalFolderCount} {totalFolderCount === 1 ? "space" : "spaces"}
          </span>
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
            style={{ color: "var(--text-secondary)" }}
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Shortcuts</span>
          </button>
        </div>
      </aside>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
}
