import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Trash2,
  RotateCcw,
  CheckSquare,
  Square,
  AlertTriangle,
  ArrowLeft,
  Calendar,
} from "lucide-react";
import {
  getTrashNotes,
  restoreNote,
  restoreBulkNotes,
  deleteBulkNotes,
  emptyTrash,
  permanentDeleteNote,
} from "../services/api";
import Loader from "../components/Loader";
import ConfirmModal from "../components/ConfirmModal";
import { useTabs } from "../contexts/TabContext";
import { useFolders } from "../contexts/FolderContext";
import { stripMarkdown, removeRecentNotes } from "../utils/markdownHelpers";
import toast from "react-hot-toast";

export default function TrashView() {
  const { removeTabsByIds } = useTabs();
  const { refreshFolders } = useFolders();

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    onConfirm: () => {},
  });

  const fetchTrash = async () => {
    try {
      setLoading(true);
      const data = await getTrashNotes();
      setNotes(Array.isArray(data) ? data : []);
      setSelectedIds([]);
    } catch (error) {
      console.error("Failed to load trash:", error);
      toast.error("Failed to load trash items");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, []);

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === notes.length) setSelectedIds([]);
    else setSelectedIds(notes.map((n) => n._id));
  };

  const handleSingleRestore = async (id, title) => {
    try {
      await restoreNote(id);
      toast.success(`Restored "${title}"`);
      refreshFolders();
      await fetchTrash();
    } catch {
      toast.error("Failed to restore note");
    }
  };

  const handleSingleDelete = (id, title) => {
    setConfirmModal({
      isOpen: true,
      title: "Permanently delete note?",
      message: `Are you sure you want to permanently delete "${title}"? This action cannot be undone.`,
      confirmText: "Delete Permanently",
      onConfirm: async () => {
        try {
          await permanentDeleteNote(id);
          removeTabsByIds(id);
          removeRecentNotes(id);
          toast.success("Note permanently deleted");
          await fetchTrash();
        } catch {
          toast.error("Failed to delete note");
        }
      },
    });
  };

  const handleBulkRestore = async () => {
    if (selectedIds.length === 0) return;
    try {
      await restoreBulkNotes(selectedIds);
      toast.success(`Restored ${selectedIds.length} ${selectedIds.length === 1 ? "note" : "notes"}`);
      refreshFolders();
      await fetchTrash();
    } catch {
      toast.error("Failed to restore selected notes");
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: "Permanently delete selected notes?",
      message: `Are you sure you want to permanently delete ${selectedIds.length} selected ${
        selectedIds.length === 1 ? "note" : "notes"
      }? This action cannot be undone.`,
      confirmText: "Delete Permanently",
      onConfirm: async () => {
        try {
          await deleteBulkNotes(selectedIds);
          removeTabsByIds(selectedIds);
          removeRecentNotes(selectedIds);
          toast.success(`Permanently deleted ${selectedIds.length} note(s)`);
          await fetchTrash();
        } catch {
          toast.error("Failed to delete selected notes");
        }
      },
    });
  };

  const handleEmptyTrash = () => {
    if (notes.length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: "Empty Trash?",
      message: "Are you sure you want to permanently delete all notes in Trash? This action cannot be undone.",
      confirmText: "Empty Trash",
      onConfirm: async () => {
        try {
          const allIds = notes.map((n) => n._id);
          await emptyTrash();
          removeTabsByIds(allIds);
          removeRecentNotes(allIds);
          toast.success("Trash emptied");
          await fetchTrash();
        } catch {
          toast.error("Failed to empty trash");
        }
      },
    });
  };

  if (loading) {
    return (
      <div className="page-container py-12 flex justify-center items-center min-h-[60vh]">
        <Loader message="Loading Trash..." />
      </div>
    );
  }

  const allSelected = notes.length > 0 && selectedIds.length === notes.length;

  return (
    <div className="page-container py-7 pb-16 animate-fade-in">
      <nav className="flex items-center gap-1.5 text-xs mb-4" style={{ color: "var(--text-muted)" }}>
        <Link to="/app" className="hover:text-[var(--accent)] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium" style={{ color: "var(--text-primary)" }}>
          Trash
        </span>
      </nav>

      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Trash
            </h1>
            <span className="badge badge-neutral">{notes.length}</span>
          </div>
          <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
            Restore deleted notes back to their original spaces, or purge them permanently.
          </p>
        </div>

        {notes.length > 0 && (
          <button
            type="button"
            onClick={handleEmptyTrash}
            className="btn-danger inline-flex items-center gap-1.5 text-xs font-semibold self-start sm:self-auto"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Empty Trash</span>
          </button>
        )}
      </div>

      {notes.length > 0 && (
        <div
          className="px-3.5 py-2.5 rounded-lg mb-5 flex flex-wrap items-center justify-between gap-3"
          style={{
            background: "var(--bg-sunken)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={handleSelectAll}
            className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
            style={{ color: "var(--text-primary)" }}
          >
            {allSelected ? (
              <CheckSquare className="h-4 w-4" style={{ color: "var(--accent)" }} />
            ) : (
              <Square className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
            )}
            <span>
              {allSelected ? "Deselect All" : "Select All"} ({notes.length})
            </span>
          </button>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                onClick={handleBulkRestore}
                className="btn-primary inline-flex items-center gap-1.5 text-xs px-3 py-1.5 font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="btn-danger inline-flex items-center gap-1.5 text-xs px-3 py-1.5 font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Permanently</span>
              </button>
            </div>
          )}
        </div>
      )}

      {notes.length === 0 ? (
        <div className="empty-state">
          <Trash2 className="h-8 w-8 mx-auto mb-3" style={{ color: "var(--text-muted)" }} />
          <h3 className="empty-state-title">Trash is empty</h3>
          <p className="empty-state-description">
            Deleted notes will appear here so you can restore them anytime.
          </p>
          <Link to="/app" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Overview</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {notes.map((note) => {
            const isSelected = selectedIds.includes(note._id);
            const excerpt = stripMarkdown(note.content || "").substring(0, 130);
            return (
              <div
                key={note._id}
                className="card p-4 flex flex-col justify-between group transition-colors"
                style={{
                  background: isSelected ? "var(--bg-selected)" : "var(--bg-card)",
                  borderColor: isSelected ? "var(--accent)" : "var(--border-subtle)",
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleSelect(note._id)}
                        className="cursor-pointer flex-shrink-0"
                        style={{ color: isSelected ? "var(--accent)" : "var(--text-muted)" }}
                        aria-label={isSelected ? `Deselect ${note.title}` : `Select ${note.title}`}
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                      <h3 className="font-semibold text-sm truncate" style={{ color: "var(--text-primary)" }}>
                        {note.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSingleRestore(note._id, note.title)}
                        className="p-1 rounded hover:bg-[var(--success-soft)] transition-colors cursor-pointer"
                        style={{ color: "var(--success)" }}
                        title="Restore note"
                        aria-label={`Restore ${note.title}`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSingleDelete(note._id, note.title)}
                        className="p-1 rounded hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                        style={{ color: "var(--danger)" }}
                        title="Delete permanently"
                        aria-label={`Permanently delete ${note.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p
                    className="text-xs line-clamp-2 mb-3.5 leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {excerpt ? `${excerpt}${excerpt.length >= 130 ? "…" : ""}` : "No content"}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between text-[11px] pt-2.5"
                  style={{
                    borderTop: "1px solid var(--border-subtle)",
                    color: "var(--text-muted)",
                  }}
                >
                  {note.folder ? (
                    <span className="badge badge-neutral">
                      {note.folder.icon || "📁"} {note.folder.name}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3 w-3" />
                    {new Date(note.deletedAt || note.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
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
