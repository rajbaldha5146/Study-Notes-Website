import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import {
  Folder,
  FolderPlus,
  FileText,
  ArrowRight,
  Plus,
  GripVertical,
  Search,
  X,
  Clock,
  Star,
  LayoutGrid,
  List,
} from "lucide-react";
import {
  getFolderTree,
  reorderFolders,
  getFavoriteNotes,
} from "../services/api";
import Loader from "../components/Loader";
import { useFolders } from "../contexts/FolderContext";
import { useAuth } from "../contexts/AuthContext";
import {
  getRecentNotes,
  stripMarkdown,
  formatRelativeTime,
} from "../utils/markdownHelpers";
import toast from "react-hot-toast";

export default function Home() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [folders, setFolders] = useState([]);
  const [favoriteNotes, setFavoriteNotes] = useState([]);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [favSearchQuery, setFavSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem("notemaster_spaces_view") || "grid";
    } catch {
      return "grid";
    }
  });
  const { refreshTrigger, refreshFolders, openCreateFolderModal } = useFolders();

  const recentNotes = useMemo(() => {
    const raw = getRecentNotes() || [];
    return raw.slice(0, 5);
  }, [refreshTrigger]);

  // Support /app?view=starred deep link from sidebar
  useEffect(() => {
    if (searchParams.get("view") === "starred") {
      setShowFavoritesModal(true);
      searchParams.delete("view");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleSetViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem("notemaster_spaces_view", mode);
    } catch {
      // ignore
    }
  };

  const countFolderNotes = (folder) => {
    let count = folder.noteCount || 0;
    if (folder.children && folder.children.length > 0) {
      folder.children.forEach((child) => {
        count += countFolderNotes(child);
      });
    }
    return count;
  };

  const totalNotesCount = useMemo(
    () => folders.reduce((sum, f) => sum + countFolderNotes(f), 0),
    [folders]
  );

  useEffect(() => {
    let isMounted = true;
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const [data, favs] = await Promise.all([
          getFolderTree(),
          getFavoriteNotes().catch(() => []),
        ]);
        const sortedData = Array.isArray(data)
          ? [...data].sort((a, b) => (a.order || 0) - (b.order || 0))
          : [];
        if (isMounted) {
          setFolders(sortedData);
          setFavoriteNotes(Array.isArray(favs) ? favs : []);
        }
      } catch (error) {
        console.error("Failed to fetch home data:", error);
        if (isMounted) {
          setFolders([]);
          toast.error("Failed to load workspace data");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchHomeData();
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]);

  // Close Favorites modal on Escape
  useEffect(() => {
    if (!showFavoritesModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowFavoritesModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFavoritesModal]);

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    const next = [...folders];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(index, 0, moved);
    setFolders(next);
    setDraggedIndex(index);
  };

  const handleDragEnd = async () => {
    if (draggedIndex === null) return;
    try {
      const folderOrders = folders.map((folder, index) => ({
        id: folder._id,
        order: index,
      }));
      await reorderFolders(folderOrders);
      toast.success("Space order saved");
      refreshFolders();
    } catch {
      toast.error("Failed to update space order");
    } finally {
      setDraggedIndex(null);
    }
  };

  const filteredFavs = useMemo(() => {
    if (!favSearchQuery.trim()) return favoriteNotes;
    const q = favSearchQuery.toLowerCase();
    return favoriteNotes.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.content || "").toLowerCase().includes(q)
    );
  }, [favoriteNotes, favSearchQuery]);

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : "";

  if (loading) {
    return (
      <div className="page-container py-12">
        <Loader message="Loading your workspace..." />
      </div>
    );
  }

  return (
    <div className="page-container py-7 pb-16 animate-fade-in">
      {/* Confluence Overview Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-7"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <div>
          <h1
            className="text-xl sm:text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            {firstName ? `Welcome back, ${firstName}` : "Workspace Overview"}
          </h1>
          <p className="text-xs sm:text-sm mt-1 tabular-nums" style={{ color: "var(--text-secondary)" }}>
            {folders.length} {folders.length === 1 ? "space" : "spaces"} ·{" "}
            {totalNotesCount} {totalNotesCount === 1 ? "note" : "notes"} ·{" "}
            {favoriteNotes.length} starred
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => openCreateFolderModal(null)}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs font-medium"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>New Space</span>
          </button>
          <Link
            to="/app/create"
            className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Note</span>
          </Link>
        </div>
      </div>

      <div className="space-y-9">
        {/* Recently Read Strip */}
        {recentNotes.length > 0 && (
          <section>
            <div className="section-header">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
                <h2 className="section-title">Recently viewed</h2>
                <span className="badge badge-neutral">{recentNotes.length}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {recentNotes.map((note) => {
                const cleanExcerpt = stripMarkdown(note.excerpt || "");
                return (
                  <Link
                    key={note._id}
                    to={`/app/note/${note._id}${
                      note.folderId ? `?folder=${note.folderId}` : ""
                    }`}
                    className="card card-hover p-3.5 flex flex-col justify-between group min-w-0"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 min-w-0">
                        <FileText
                          className="h-3.5 w-3.5 flex-shrink-0"
                          style={{ color: "var(--accent)" }}
                        />
                        <h3
                          className="font-semibold text-xs truncate group-hover:text-[var(--accent)] transition-colors"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {note.title || "Untitled"}
                        </h3>
                      </div>
                      <p
                        className="text-xs line-clamp-2 leading-relaxed mb-2.5"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {cleanExcerpt || note.folderName || "Open note"}
                      </p>
                    </div>
                    <div
                      className="flex items-center justify-between gap-2 text-[11px] pt-2"
                      style={{
                        borderTop: "1px solid var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      <span className="truncate">{note.folderName || "General"}</span>
                      {note.viewedAt && (
                        <span className="flex-shrink-0 tabular-nums">
                          {formatRelativeTime(note.viewedAt)}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Spaces / Notebooks Section */}
        <section>
          <div className="section-header">
            <div className="flex items-center gap-2">
              <Folder className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
              <h2 className="section-title">Spaces</h2>
              <span className="badge badge-neutral">
                {folders.length + (favoriteNotes.length > 0 ? 1 : 0)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {viewMode === "grid" && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  <GripVertical className="h-3.5 w-3.5" />
                  <span>Drag to reorder</span>
                </span>
              )}

              {/* Grid / List View Switcher */}
              <div
                className="flex items-center p-0.5 rounded-md"
                style={{
                  background: "var(--bg-sunken)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSetViewMode("grid")}
                  className="p-1.5 rounded transition-colors cursor-pointer"
                  style={{
                    background: viewMode === "grid" ? "var(--bg-card)" : "transparent",
                    color: viewMode === "grid" ? "var(--accent)" : "var(--text-muted)",
                  }}
                  title="Grid view"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSetViewMode("list")}
                  className="p-1.5 rounded transition-colors cursor-pointer"
                  style={{
                    background: viewMode === "list" ? "var(--bg-card)" : "transparent",
                    color: viewMode === "list" ? "var(--accent)" : "var(--text-muted)",
                  }}
                  title="List view"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {/* Starred / Favorites Vault Card */}
              {favoriteNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowFavoritesModal(true)}
                  className="card card-hover p-4 text-left flex flex-col justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{
                        background: "var(--warning-soft)",
                        border: "1px solid var(--warning-border)",
                      }}
                    >
                      <Star
                        className="h-4 w-4"
                        style={{ color: "var(--warning)", fill: "var(--warning)" }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3
                        className="font-semibold text-sm truncate group-hover:text-[var(--accent)] transition-colors"
                        style={{ color: "var(--text-primary)" }}
                      >
                        Starred Notes
                      </h3>
                      <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                        Bookmarked for quick access
                      </p>
                    </div>
                  </div>
                  <div
                    className="flex items-center justify-between pt-2.5 text-xs"
                    style={{
                      borderTop: "1px solid var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <span className="font-medium tabular-nums">
                      {favoriteNotes.length}{" "}
                      {favoriteNotes.length === 1 ? "note" : "notes"}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                      style={{ color: "var(--accent)" }}
                    />
                  </div>
                </button>
              )}

              {/* Space / Folder Cards (Clean Atlassian style — no loud top stripes) */}
              {folders.map((folder, index) => {
                const noteCount = countFolderNotes(folder);
                const subCount = folder.children?.length || 0;
                const badgeBg = folder.color ? `${folder.color}1F` : "var(--bg-hover)";
                const badgeBorder = folder.color ? `${folder.color}40` : "var(--border-subtle)";

                return (
                  <div
                    key={folder._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className="group relative"
                    style={{
                      opacity: draggedIndex === index ? 0.45 : 1,
                      transform: draggedIndex === index ? "scale(0.98)" : "none",
                    }}
                  >
                    <Link
                      to={`/app/folder/${folder._id}`}
                      className="card card-hover p-4 flex flex-col justify-between h-full"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-9 h-9 rounded-md flex items-center justify-center text-base flex-shrink-0"
                          style={{
                            background: badgeBg,
                            border: `1px solid ${badgeBorder}`,
                          }}
                        >
                          {folder.icon || "📁"}
                        </div>
                        <div className="min-w-0 flex-1 pr-4">
                          <h3
                            className="font-semibold text-sm truncate group-hover:text-[var(--accent)] transition-colors"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {folder.name}
                          </h3>
                          <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                            {folder.description || "Space"}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-between pt-2.5 text-xs tabular-nums"
                        style={{
                          borderTop: "1px solid var(--border-subtle)",
                          color: "var(--text-muted)",
                        }}
                      >
                        <div className="flex items-center gap-3">
                          {subCount > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Folder className="h-3 w-3" />
                              {subCount}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {noteCount} {noteCount === 1 ? "note" : "notes"}
                          </span>
                        </div>
                        <ArrowRight
                          className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                          style={{ color: "var(--accent)" }}
                        />
                      </div>
                    </Link>

                    {/* Subtle Hover Drag Handle */}
                    <div
                      className="absolute top-3 right-2.5 p-1 rounded opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-grab active:cursor-grabbing transition-opacity"
                      style={{ color: "var(--text-muted)" }}
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </div>
                  </div>
                );
              })}

              {/* Add Space Dashed Card */}
              <button
                type="button"
                onClick={() => openCreateFolderModal(null)}
                className="flex items-center justify-center gap-2 min-h-[112px] rounded-lg border border-dashed transition-colors cursor-pointer p-4 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                style={{
                  borderColor: "var(--border-default)",
                  color: "var(--text-secondary)",
                  background: "transparent",
                }}
              >
                <FolderPlus className="h-4 w-4" />
                <span className="text-xs font-semibold">Create Space</span>
              </button>
            </div>
          ) : (
            /* Confluence Table / List View */
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{
                        background: "var(--bg-sunken)",
                        borderBottom: "1px solid var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      <th className="py-2.5 px-4">Space</th>
                      <th className="py-2.5 px-4 hidden sm:table-cell">Description</th>
                      <th className="py-2.5 px-4 text-right">Subspaces</th>
                      <th className="py-2.5 px-4 text-right">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {favoriteNotes.length > 0 && (
                      <tr
                        onClick={() => setShowFavoritesModal(true)}
                        className="cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                        style={{ borderBottom: "1px solid var(--border-subtle)" }}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <Star
                              className="h-4 w-4 flex-shrink-0"
                              style={{ color: "var(--warning)", fill: "var(--warning)" }}
                            />
                            <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                              Starred Notes
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-xs hidden sm:table-cell" style={{ color: "var(--text-muted)" }}>
                          Bookmarked study notes
                        </td>
                        <td className="py-2.5 px-4 text-xs text-right tabular-nums" style={{ color: "var(--text-muted)" }}>
                          —
                        </td>
                        <td className="py-2.5 px-4 text-xs text-right font-mono tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {favoriteNotes.length}
                        </td>
                      </tr>
                    )}

                    {folders.map((folder) => {
                      const noteCount = countFolderNotes(folder);
                      const subCount = folder.children?.length || 0;
                      return (
                        <tr
                          key={folder._id}
                          className="transition-colors hover:bg-[var(--bg-hover)]"
                          style={{ borderBottom: "1px solid var(--border-subtle)" }}
                        >
                          <td className="py-2.5 px-4">
                            <Link
                              to={`/app/folder/${folder._id}`}
                              className="flex items-center gap-2.5 group"
                            >
                              <span className="text-base leading-none">{folder.icon || "📁"}</span>
                              <span
                                className="text-sm font-medium group-hover:text-[var(--accent)] transition-colors"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {folder.name}
                              </span>
                            </Link>
                          </td>
                          <td
                            className="py-2.5 px-4 text-xs hidden sm:table-cell max-w-xs truncate"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {folder.description || "—"}
                          </td>
                          <td
                            className="py-2.5 px-4 text-xs text-right font-mono tabular-nums"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {subCount > 0 ? subCount : "—"}
                          </td>
                          <td
                            className="py-2.5 px-4 text-xs text-right font-mono tabular-nums"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {noteCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Starred Notes Modal */}
      {showFavoritesModal &&
        createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 backdrop-blur-[2px] animate-fade-in"
            style={{
              zIndex: "var(--z-modal)",
              background: "var(--backdrop-bg)",
            }}
            onClick={() => setShowFavoritesModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="starred-modal-title"
              className="w-full max-w-2xl rounded-lg overflow-hidden max-h-[85vh] flex flex-col animate-scale-up"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-default)",
                boxShadow: "var(--shadow-modal)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: "1px solid var(--border-subtle)" }}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-md flex items-center justify-center"
                    style={{
                      background: "var(--warning-soft)",
                      border: "1px solid var(--warning-border)",
                    }}
                  >
                    <Star
                      className="h-4 w-4"
                      style={{ color: "var(--warning)", fill: "var(--warning)" }}
                    />
                  </div>
                  <div>
                    <h2
                      id="starred-modal-title"
                      className="text-sm font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      Starred Notes
                    </h2>
                    <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {favoriteNotes.length}{" "}
                      {favoriteNotes.length === 1 ? "note" : "notes"} bookmarked
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowFavoritesModal(false)}
                  className="p-1.5 rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                  aria-label="Close starred notes dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="relative">
                  <Search
                    className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="text"
                    placeholder="Filter starred notes..."
                    value={favSearchQuery}
                    onChange={(e) => setFavSearchQuery(e.target.value)}
                    className="input-search w-full"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {filteredFavs.length === 0 ? (
                  <div className="text-center py-10">
                    <Star className="h-7 w-7 mx-auto mb-2 opacity-30" style={{ color: "var(--text-muted)" }} />
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {favSearchQuery
                        ? "No matching starred notes"
                        : "No starred notes yet"}
                    </p>
                  </div>
                ) : (
                  filteredFavs.map((note) => (
                    <Link
                      key={note._id}
                      to={`/app/note/${note._id}${
                        note.folder?._id ? `?folder=${note.folder._id}` : ""
                      }`}
                      onClick={() => setShowFavoritesModal(false)}
                      className="card card-hover p-3.5 block"
                    >
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText
                            className="h-3.5 w-3.5 flex-shrink-0"
                            style={{ color: "var(--accent)" }}
                          />
                          <h3
                            className="font-semibold text-xs truncate"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {note.title}
                          </h3>
                        </div>
                        <Star
                          className="h-3.5 w-3.5 flex-shrink-0"
                          style={{ color: "var(--warning)", fill: "var(--warning)" }}
                        />
                      </div>
                      <p
                        className="text-xs line-clamp-2 mb-2 leading-relaxed"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {stripMarkdown(note.content || "").substring(0, 140) || "No content"}
                      </p>
                      <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {note.folder ? (
                          <span className="badge badge-neutral">
                            {note.folder.icon || "📁"} {note.folder.name}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="tabular-nums">
                          {new Date(note.updatedAt || note.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
