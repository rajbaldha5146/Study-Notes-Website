import { useState, useEffect, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Plus,
  FileText,
  Folder,
  Calendar,
  Edit,
  Trash2,
  Search,
  ArrowLeft,
  Presentation,
  Upload,
  ChevronDown,
  X,
  Check,
  Download,
  LayoutGrid,
  List,
  Clock,
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import {
  getFolder,
  deleteNote,
  deleteFolder,
  createNote,
  searchFolderNotes,
} from "../services/api";
import Loader from "../components/Loader";
import ShareButton from "../components/ShareButton";
import ConfirmModal from "../components/ConfirmModal";
import toast from "react-hot-toast";
import { useFolders } from "../contexts/FolderContext";
import { useTabs } from "../contexts/TabContext";
import {
  stripMarkdown,
  calculateReadingTime,
  removeRecentNotes,
  removeRecentNotesByFolder,
} from "../utils/markdownHelpers";

export default function FolderView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshFolders } = useFolders();
  const { removeTabsByIds } = useTabs();

  const [folderData, setFolderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem("notemaster_notes_view") || "grid";
    } catch {
      return "grid";
    }
  });

  const handleSetViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem("notemaster_notes_view", mode);
    } catch {
      // ignore
    }
  };

  const fetchFolderData = async () => {
    try {
      setLoading(true);
      const data = await getFolder(id);
      setFolderData(data);
    } catch (error) {
      console.error("Failed to fetch folder:", error);
      setFolderData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolderData();
    setSearchTerm("");
    setDebouncedSearchTerm("");
    setSearchResults(null);
  }, [id]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    if (!debouncedSearchTerm.trim()) {
      setSearchResults(null);
      return;
    }
    let cancelled = false;
    const doSearch = async () => {
      try {
        const data = await searchFolderNotes(id, debouncedSearchTerm);
        if (!cancelled) setSearchResults(data.notes);
      } catch (err) {
        console.error("Search failed:", err);
        if (!cancelled) setSearchResults([]);
      }
    };
    doSearch();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearchTerm, id]);

  const handleBulkUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const markdownFiles = files.filter(
      (file) =>
        file.name.toLowerCase().endsWith(".md") ||
        file.name.toLowerCase().endsWith(".markdown")
    );

    if (!markdownFiles.length) {
      toast.error("Please select markdown files (.md)");
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    setUploadProgress(
      markdownFiles.map((file) => ({
        name: file.name,
        status: "pending",
      }))
    );

    for (let i = 0; i < markdownFiles.length; i++) {
      const file = markdownFiles[i];
      try {
        setUploadProgress((prev) =>
          prev.map((item, index) =>
            index === i ? { ...item, status: "uploading" } : item
          )
        );
        const content = await file.text();
        const title = file.name.replace(/\.(md|markdown)$/i, "");
        await createNote({ title, content, folder: id });
        setUploadProgress((prev) =>
          prev.map((item, index) =>
            index === i ? { ...item, status: "success" } : item
          )
        );
      } catch (error) {
        console.error(`Failed to upload ${file.name}:`, error);
        setUploadProgress((prev) =>
          prev.map((item, index) =>
            index === i ? { ...item, status: "error" } : item
          )
        );
      }
    }

    await fetchFolderData();
    refreshFolders();
    toast.success("Upload finished!");
    setTimeout(() => {
      setIsUploading(false);
      setUploadProgress([]);
    }, 1800);
    event.target.value = "";
  };

  const handleDownloadZip = async () => {
    if (!folderData?.notes?.length) {
      toast.error("No notes to download");
      return;
    }
    try {
      setIsDownloading(true);
      toast.loading("Generating ZIP archive...", { id: "zip-toast" });
      const zip = new JSZip();
      const folderName = folderData.folder?.name || "notes";
      const sanitizedFolderName = folderName.replace(/[^a-zA-Z0-9_-]/g, "_");

      folderData.notes.forEach((note) => {
        const sanitizedTitle = (note.title || "untitled").replace(/[^a-zA-Z0-9_-]/g, "_");
        let content = `# ${note.title || "Untitled"}\n\n`;
        if (note.createdAt) {
          content += `*Created: ${new Date(note.createdAt).toLocaleDateString()}*\n\n`;
        }
        content += note.content || "";
        zip.file(`${sanitizedTitle}.md`, content);
      });

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      saveAs(zipBlob, `${sanitizedFolderName}.zip`);
      toast.success("ZIP downloaded!", { id: "zip-toast" });
    } catch (error) {
      console.error("Failed to generate ZIP:", error);
      toast.error("Failed to generate ZIP", { id: "zip-toast" });
    } finally {
      setIsDownloading(false);
    }
  };

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    onConfirm: () => {},
  });

  const handleDeleteFolder = () => {
    setConfirmModal({
      isOpen: true,
      title: "Move space to Trash?",
      message: `Are you sure you want to delete "${folderData.folder.name}"? All notes inside will be moved to Trash.`,
      confirmText: "Move to Trash",
      onConfirm: async () => {
        try {
          const noteIds = (folderData.notes || []).map((n) => n._id);
          await deleteFolder(id);
          if (noteIds.length) {
            removeTabsByIds(noteIds);
            removeRecentNotes(noteIds);
          }
          removeRecentNotesByFolder(id);
          toast.success("Space moved to Trash");
          refreshFolders();
          navigate("/app");
        } catch (error) {
          console.error("Failed to delete space:", error);
          toast.error("Failed to delete space");
        }
      },
    });
  };

  const handleDeleteNote = (noteId, noteTitle) => {
    setConfirmModal({
      isOpen: true,
      title: "Move note to Trash?",
      message: `Are you sure you want to move "${noteTitle}" to Trash?`,
      confirmText: "Move to Trash",
      onConfirm: async () => {
        try {
          await deleteNote(noteId);
          removeTabsByIds(noteId);
          removeRecentNotes(noteId);
          toast.success("Note moved to Trash");
          await fetchFolderData();
          refreshFolders();
        } catch (error) {
          console.error("Failed to delete note:", error);
          toast.error("Failed to move note to trash");
        }
      },
    });
  };

  const filteredNotes = useMemo(() => {
    const sourceNotes = searchResults !== null ? searchResults : folderData?.notes;
    if (!sourceNotes) return [];

    const notes = [...sourceNotes];
    notes.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "title":
          aVal = (a.title || "").toLowerCase();
          bVal = (b.title || "").toLowerCase();
          break;
        case "updatedAt":
          aVal = new Date(a.updatedAt || a.createdAt);
          bVal = new Date(b.updatedAt || b.createdAt);
          break;
        default:
          aVal = new Date(a.createdAt);
          bVal = new Date(b.createdAt);
      }
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return notes;
  }, [folderData?.notes, searchResults, sortBy, sortOrder]);

  const sortedSubfolders = useMemo(() => {
    if (!folderData?.subfolders) return [];
    return [...folderData.subfolders].sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [folderData?.subfolders]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader message="Loading space..." />
      </div>
    );
  }

  if (!folderData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
        <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
          Space not found
        </h2>
        <p className="text-xs mb-5" style={{ color: "var(--text-secondary)" }}>
          This folder may have been moved to Trash or removed.
        </p>
        <Link to="/app" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Overview</span>
        </Link>
      </div>
    );
  }

  const folder = folderData.folder;
  const badgeBg = folder.color ? `${folder.color}1F` : "var(--bg-hover)";
  const badgeBorder = folder.color ? `${folder.color}40` : "var(--border-subtle)";

  return (
    <div className="page-container py-6 pb-16 animate-fade-in">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs mb-4" style={{ color: "var(--text-muted)" }}>
        <Link to="/app" className="hover:text-[var(--accent)] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium truncate" style={{ color: "var(--text-primary)" }}>
          {folder.name}
        </span>
      </nav>

      {/* Space Header */}
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 mb-6"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
            style={{
              background: badgeBg,
              border: `1px solid ${badgeBorder}`,
            }}
          >
            {folder.icon || "📁"}
          </div>
          <div className="min-w-0">
            <h1
              className="text-xl sm:text-2xl font-bold truncate tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              {folder.name}
            </h1>
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-secondary)" }}>
              {folder.description ? `${folder.description} · ` : ""}
              {folderData.notes?.length || 0}{" "}
              {(folderData.notes?.length || 0) === 1 ? "note" : "notes"}
              {sortedSubfolders.length > 0 &&
                ` · ${sortedSubfolders.length} ${
                  sortedSubfolders.length === 1 ? "subspace" : "subspaces"
                }`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
          <ShareButton
            type="folder"
            resourceId={id}
            resourceName={folder.name}
            size="default"
          />
          <button
            type="button"
            onClick={handleDeleteFolder}
            className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            title="Move space to Trash"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Action Ribbon + Search/Sort/View Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to={`/app/create/${id}`}
            className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Note</span>
          </Link>

          <label className="btn-secondary inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer relative">
            <Upload className="h-3.5 w-3.5" />
            <span>{isUploading ? "Uploading..." : "Upload .md"}</span>
            <input
              type="file"
              multiple
              accept=".md,.markdown"
              onChange={handleBulkUpload}
              className="hidden"
              disabled={isUploading}
            />
          </label>

          {filteredNotes.length > 0 && (
            <Link
              to={`/app/note/${filteredNotes[0]._id}?folder=${id}`}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Read All</span>
            </Link>
          )}

          {folderData?.notes?.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isDownloading}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isDownloading ? "Zipping..." : "Export ZIP"}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              placeholder="Filter notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-search w-full h-8"
            />
          </div>

          {/* Single-caret custom Sort select */}
          <div className="relative flex-shrink-0">
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split("-");
                setSortBy(by);
                setSortOrder(order);
              }}
              aria-label="Sort notes"
              className="h-8 pl-2.5 pr-7 rounded-md text-xs font-medium cursor-pointer focus:outline-none"
              style={{
                appearance: "none",
                WebkitAppearance: "none",
                MozAppearance: "none",
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-default)",
                color: "var(--text-primary)",
              }}
            >
              <option value="createdAt-desc">Newest</option>
              <option value="createdAt-asc">Oldest</option>
              <option value="title-asc">Title A–Z</option>
              <option value="title-desc">Title Z–A</option>
              <option value="updatedAt-desc">Updated</option>
            </select>
            <ChevronDown
              className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none"
              style={{ color: "var(--text-muted)" }}
            />
          </div>

          {/* Grid / List Toggle */}
          <div
            className="flex items-center p-0.5 rounded-md flex-shrink-0"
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
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Subspaces Shelf */}
      {sortedSubfolders.length > 0 && (
        <section className="mb-8">
          <div className="section-header">
            <div className="flex items-center gap-2">
              <Folder className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
              <h2 className="section-title">Subspaces</h2>
              <span className="badge badge-neutral">{sortedSubfolders.length}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {sortedSubfolders.map((subfolder) => (
              <Link
                key={subfolder._id}
                to={`/app/folder/${subfolder._id}`}
                className="card card-hover px-3.5 py-2 inline-flex items-center gap-2 group"
              >
                <span className="text-sm leading-none">{subfolder.icon || "📁"}</span>
                <span
                  className="text-xs font-semibold group-hover:text-[var(--accent)] transition-colors"
                  style={{ color: "var(--text-primary)" }}
                >
                  {subfolder.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Notes Section */}
      <section>
        <div className="section-header">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
            <h2 className="section-title">Notes</h2>
            <span className="badge badge-neutral">{filteredNotes.length}</span>
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="empty-state">
            <FileText className="h-8 w-8 mx-auto mb-3" style={{ color: "var(--text-muted)" }} />
            <h3 className="empty-state-title">
              {searchTerm ? "No matching notes" : "This space is empty"}
            </h3>
            <p className="empty-state-description">
              {searchTerm
                ? "Try adjusting your search keywords"
                : "Create a new note or upload markdown files to get started"}
            </p>
            {!searchTerm && (
              <Link
                to={`/app/create/${id}`}
                className="btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Note</span>
              </Link>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredNotes.map((note) => {
              const excerpt = stripMarkdown(note.content || "").substring(0, 145);
              return (
                <Link
                  key={note._id}
                  to={`/app/note/${note._id}?folder=${id}`}
                  className="card card-hover p-4 group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3
                        className="font-semibold text-sm line-clamp-2 group-hover:text-[var(--accent)] transition-colors"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {note.title}
                      </h3>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate(`/app/edit/${note._id}`);
                          }}
                          className="p-1 rounded hover:bg-[var(--bg-hover)] transition-colors"
                          title="Edit note"
                          aria-label={`Edit ${note.title}`}
                        >
                          <Edit className="h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteNote(note._id, note.title);
                          }}
                          className="p-1 rounded hover:bg-[var(--danger-soft)] transition-colors"
                          style={{ color: "var(--text-secondary)" }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
                          title="Move to Trash"
                          aria-label={`Delete ${note.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p
                      className="text-xs line-clamp-3 mb-3.5 leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {excerpt ? `${excerpt}${excerpt.length >= 145 ? "…" : ""}` : "No content"}
                    </p>
                  </div>

                  <div
                    className="flex items-center justify-between text-[11px] pt-2.5 tabular-nums"
                    style={{
                      borderTop: "1px solid var(--border-subtle)",
                      color: "var(--text-muted)",
                    }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(note.createdAt).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {calculateReadingTime(note.content).text}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          /* Confluence Page Index List View */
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
                    <th className="py-2.5 px-4">Title</th>
                    <th className="py-2.5 px-4 hidden md:table-cell">Read time</th>
                    <th className="py-2.5 px-4 hidden sm:table-cell">Created</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotes.map((note) => (
                    <tr
                      key={note._id}
                      className="group transition-colors hover:bg-[var(--bg-hover)]"
                      style={{ borderBottom: "1px solid var(--border-subtle)" }}
                    >
                      <td className="py-2.5 px-4">
                        <Link
                          to={`/app/note/${note._id}?folder=${id}`}
                          className="flex items-center gap-2.5 min-w-0"
                        >
                          <FileText
                            className="h-3.5 w-3.5 flex-shrink-0"
                            style={{ color: "var(--accent)" }}
                          />
                          <span
                            className="text-sm font-medium truncate group-hover:text-[var(--accent)] transition-colors"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {note.title}
                          </span>
                        </Link>
                      </td>
                      <td
                        className="py-2.5 px-4 text-xs hidden md:table-cell whitespace-nowrap tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {calculateReadingTime(note.content).text}
                      </td>
                      <td
                        className="py-2.5 px-4 text-xs hidden sm:table-cell whitespace-nowrap tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {new Date(note.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/app/edit/${note._id}`)}
                            className="p-1.5 rounded hover:bg-[var(--bg-active)] transition-colors cursor-pointer"
                            style={{ color: "var(--text-secondary)" }}
                            title="Edit note"
                            aria-label={`Edit ${note.title}`}
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note._id, note.title)}
                            className="p-1.5 rounded hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                            style={{ color: "var(--text-secondary)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")}
                            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
                            title="Move to Trash"
                            aria-label={`Delete ${note.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Upload Progress Modal */}
      {isUploading && uploadProgress.length > 0 && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 backdrop-blur-[2px] animate-fade-in"
          style={{ zIndex: "var(--z-modal)", background: "var(--backdrop-bg)" }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-lg p-5"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-default)",
              boxShadow: "var(--shadow-modal)",
            }}
          >
            <h3 className="text-sm font-bold mb-3" style={{ color: "var(--text-primary)" }}>
              Importing Markdown Notes
            </h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {uploadProgress.map((file, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-1.5 text-xs"
                  style={{ borderBottom: "1px solid var(--border-subtle)" }}
                >
                  <span className="truncate max-w-[210px]" style={{ color: "var(--text-secondary)" }}>
                    {file.name}
                  </span>
                  {file.status === "uploading" && (
                    <Loader variant="spinner" className="h-3.5 w-3.5" />
                  )}
                  {file.status === "success" && (
                    <Check className="h-4 w-4" style={{ color: "var(--success)" }} />
                  )}
                  {file.status === "error" && (
                    <X className="h-4 w-4" style={{ color: "var(--danger)" }} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
