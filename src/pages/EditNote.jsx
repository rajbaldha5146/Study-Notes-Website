import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Eye, Layout, Columns } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import { getNote, updateNote, getFolders } from "../services/api";
import toast from "react-hot-toast";
import { sanitizeMarkdown, sanitizeName } from "../utils/sanitize";
import { calculateReadingTime } from "../utils/markdownHelpers";
import MarkdownToolbar from "../components/MarkdownToolbar";
import ReadingStatsBadge from "../components/ReadingStatsBadge";
import CodeBlock from "../components/CodeBlock";
import Loader from "../components/Loader";
import { useTabs } from "../contexts/TabContext";
import { useFolders } from "../contexts/FolderContext";

const previewComponents = { pre: CodeBlock };

export default function EditNote() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openTab, tabs } = useTabs();
  const { refreshFolders } = useFolders();

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    folder: "",
  });
  const [folders, setFolders] = useState([]);
  const [viewMode, setViewMode] = useState("split");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const textareaRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        setInitialLoading(true);
        const [note, foldersData] = await Promise.all([
          getNote(id),
          getFolders().catch(() => []),
        ]);
        const folderId = note.folder?._id || note.folder || "";
        setFormData({
          title: note.title || "",
          content: note.content || "",
          folder: folderId,
        });
        setFolders(Array.isArray(foldersData) ? foldersData : []);
        openTab({
          id: note._id,
          title: note.title || "Untitled",
          path: `/app/note/${note._id}${folderId ? `?folder=${folderId}` : ""}`,
        });
      } catch {
        toast.error("Failed to fetch note");
        navigate("/app");
      } finally {
        setInitialLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSave = useCallback(async () => {
    const sanitizedTitle = sanitizeName(formData.title);
    const sanitizedContent = sanitizeMarkdown(formData.content);

    if (!sanitizedTitle.trim() || !sanitizedContent.trim()) {
      toast.error("Title and content are required");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: sanitizedTitle,
        content: sanitizedContent,
      };
      if (formData.folder) payload.folder = formData.folder;

      await updateNote(id, payload);
      openTab({
        id,
        title: sanitizedTitle,
        path: `/app/note/${id}${formData.folder ? `?folder=${formData.folder}` : ""}`,
      });
      refreshFolders();
      toast.success("Changes saved!");
      navigate(`/app/note/${id}${formData.folder ? `?folder=${formData.folder}` : ""}`);
    } catch (error) {
      console.error("Error updating note:", error);
      toast.error(error.response?.data?.message || "Failed to update note");
    } finally {
      setLoading(false);
    }
  }, [formData, id, navigate, openTab, refreshFolders]);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSave();
  };

  // Ctrl+S / Cmd+S to save
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!loading && !initialLoading) handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, loading, initialLoading]);

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader message="Loading editor..." />
      </div>
    );
  }

  const readingTimeStats = calculateReadingTime(formData.content);
  const charCount = formData.content.length;
  const headerOffset = tabs.length > 0 ? 88 : 52;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col animate-fade-in"
      style={{ height: `calc(100vh - ${headerOffset}px)`, minHeight: "520px" }}
    >
      {/* Top Confluence Studio Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 flex-shrink-0"
        style={{
          background: "var(--bg-base)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate(`/app/note/${id}`)}
            className="btn-ghost inline-flex items-center gap-1 px-2 py-1.5 text-xs flex-shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cancel</span>
          </button>

          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Note title..."
            aria-label="Note title"
            required
            className="flex-1 min-w-[160px] bg-transparent border-none focus:outline-none text-sm sm:text-base font-bold px-2 py-1 rounded hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-sunken)] transition-colors"
            style={{ color: "var(--text-primary)" }}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Move Note / Space Selector */}
          {folders.length > 0 && (
            <select
              name="folder"
              value={formData.folder}
              onChange={(e) => setFormData((prev) => ({ ...prev, folder: e.target.value }))}
              aria-label="Space"
              className="h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer focus:outline-none max-w-[160px]"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-default)",
                color: "var(--text-primary)",
              }}
            >
              {folders.map((folder) => (
                <option key={folder._id} value={folder._id}>
                  {folder.icon} {folder.name}
                </option>
              ))}
            </select>
          )}

          {/* Segmented Mode Control (accessible --btn-primary-text!) */}
          <div
            className="flex items-center p-0.5 rounded-md"
            style={{
              background: "var(--bg-sunken)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {[
              { id: "edit", label: "Edit", icon: Layout },
              { id: "split", label: "Split", icon: Columns },
              { id: "preview", label: "Preview", icon: Eye },
            ].map(({ id: modeId, label, icon: Icon }) => {
              const active = viewMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => setViewMode(modeId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded transition-colors cursor-pointer"
                  style={{
                    background: active ? "var(--accent)" : "transparent",
                    color: active ? "var(--btn-primary-text)" : "var(--text-secondary)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary h-8 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold"
            title="Save changes (Ctrl+S)"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{loading ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div
        className="flex-shrink-0"
        style={{
          background: "var(--bg-sunken)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <MarkdownToolbar
          textareaRef={textareaRef}
          content={formData.content}
          onChange={(newContent) =>
            setFormData((prev) => ({ ...prev, content: newContent }))
          }
        />
      </div>

      {/* Full-Height Split Editor & Live Preview */}
      <div
        className={`flex-1 min-h-0 grid ${
          viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {viewMode !== "preview" && (
          <textarea
            ref={textareaRef}
            name="content"
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full h-full p-5 sm:p-6 text-[13.5px] resize-none focus:outline-none font-mono leading-relaxed"
            style={{
              background: "var(--bg-sunken)",
              color: "var(--text-primary)",
              border: "none",
            }}
            placeholder="Write your note content here..."
            required
          />
        )}

        {viewMode !== "edit" && (
          <div
            className={`h-full overflow-y-auto p-5 sm:p-8 prose max-w-none w-full ${
              viewMode === "split" ? "border-t lg:border-t-0 lg:border-l" : ""
            }`}
            style={{
              background: "var(--bg-base)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight, rehypeRaw]}
              components={previewComponents}
            >
              {formData.content || "*Live preview appears here as you type...*"}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <div
        className="px-4 py-1.5 flex items-center justify-between text-[11px] font-mono flex-shrink-0"
        style={{
          background: "var(--bg-sunken)",
          borderTop: "1px solid var(--border-subtle)",
          color: "var(--text-muted)",
        }}
      >
        <span>Markdown · Ctrl+S to save</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>{readingTimeStats.words} words</span>
          <span>{charCount} chars</span>
          <ReadingStatsBadge content={formData.content} className="hidden sm:inline-flex" />
        </div>
      </div>
    </form>
  );
}
