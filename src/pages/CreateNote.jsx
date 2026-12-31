import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Eye,
  FileText,
  RotateCcw,
  Layout,
  Columns,
  LayoutTemplate,
  Upload,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import { createNote, getFolders, createFolder } from "../services/api";
import toast from "react-hot-toast";
import { useFolders } from "../contexts/FolderContext";
import { useTabs } from "../contexts/TabContext";
import { sanitizeMarkdown, sanitizeName } from "../utils/sanitize";
import { calculateReadingTime } from "../utils/markdownHelpers";
import { NOTE_TEMPLATES } from "../utils/noteTemplates";
import MarkdownToolbar from "../components/MarkdownToolbar";
import ReadingStatsBadge from "../components/ReadingStatsBadge";
import CodeBlock from "../components/CodeBlock";

const previewComponents = { pre: CodeBlock };

export default function CreateNote() {
  const navigate = useNavigate();
  const { folderId } = useParams();
  const { refreshFolders } = useFolders();
  const { tabs } = useTabs();

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    folder: "",
  });
  const [viewMode, setViewMode] = useState("split");
  const [loading, setLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [folders, setFolders] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const textareaRef = useRef(null);

  useEffect(() => {
    loadFolders();
  }, [folderId]);

  const loadFolders = async () => {
    try {
      setLoadingFolders(true);
      const foldersData = await getFolders();
      if (foldersData.length === 0) {
        const defaultFolder = await createFolder({
          name: "My Notes",
          description: "Default space",
          color: "#0C66E4",
          icon: "📝",
        });
        setFolders([defaultFolder]);
        setFormData((prev) => ({ ...prev, folder: defaultFolder._id }));
        refreshFolders();
      } else {
        setFolders(foldersData);
        const defaultFolderId = folderId || foldersData[0]._id;
        setFormData((prev) => ({ ...prev, folder: defaultFolderId }));
      }
    } catch (error) {
      console.error("Error loading folders:", error);
      toast.error("Failed to load spaces");
    } finally {
      setLoadingFolders(false);
    }
  };

  const handleSave = useCallback(async () => {
    const sanitizedTitle = sanitizeName(formData.title);
    const sanitizedContent = sanitizeMarkdown(formData.content);

    if (!sanitizedTitle.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!sanitizedContent.trim()) {
      toast.error("Content is required");
      return;
    }
    if (!formData.folder) {
      toast.error("Please select a space");
      return;
    }

    setLoading(true);
    try {
      const newNote = await createNote({
        title: sanitizedTitle,
        content: sanitizedContent,
        folder: formData.folder,
      });
      refreshFolders();
      toast.success("Note created!");
      navigate(`/app/note/${newNote._id}?folder=${formData.folder}`);
    } catch (error) {
      console.error("Error creating note:", error);
      toast.error(error.response?.data?.message || "Failed to create note");
    } finally {
      setLoading(false);
    }
  }, [formData, navigate, refreshFolders]);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSave();
  };

  // Ctrl+S / Cmd+S to save
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!loading) handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, loading]);

  const handleApplyTemplate = (template) => {
    setFormData((prev) => ({
      ...prev,
      content: template.content,
      title: prev.title || template.name,
    }));
    toast.success(`Applied template: ${template.name}`);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".md") && !file.name.endsWith(".markdown")) {
      toast.error("Please select a markdown file (.md)");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const fileName = file.name.replace(/\.(md|markdown)$/, "");
      setFormData((prev) => ({
        ...prev,
        title: prev.title || fileName,
        content,
      }));
      setUploadedFile(file);
      toast.success(`Loaded "${file.name}"`);
    };
    reader.readAsText(file);
  };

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
            onClick={() => navigate(-1)}
            className="btn-ghost inline-flex items-center gap-1 px-2 py-1.5 text-xs flex-shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Untitled note..."
            aria-label="Note title"
            required
            className="flex-1 min-w-[160px] bg-transparent border-none focus:outline-none text-sm sm:text-base font-bold px-2 py-1 rounded hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-sunken)] transition-colors"
            style={{ color: "var(--text-primary)" }}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Space Selector */}
          <select
            name="folder"
            value={formData.folder}
            onChange={(e) => setFormData((prev) => ({ ...prev, folder: e.target.value }))}
            disabled={loadingFolders}
            aria-label="Destination space"
            required
            className="h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer focus:outline-none max-w-[160px]"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-default)",
              color: "var(--text-primary)",
            }}
          >
            {loadingFolders ? (
              <option>Loading...</option>
            ) : (
              folders.map((folder) => (
                <option key={folder._id} value={folder._id}>
                  {folder.icon} {folder.name}
                </option>
              ))
            )}
          </select>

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
            ].map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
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

          {/* Sticky Primary Publish / Save Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary h-8 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold"
            title="Save note (Ctrl+S)"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{loading ? "Saving..." : "Publish"}</span>
          </button>
        </div>
      </div>

      {/* Sub-bar: Formatting Toolbar + Utilities */}
      <div
        className="flex items-center justify-between gap-2 flex-wrap px-2 flex-shrink-0"
        style={{
          background: "var(--bg-sunken)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex-1 min-w-0">
          <MarkdownToolbar
            textareaRef={textareaRef}
            content={formData.content}
            onChange={(newContent) =>
              setFormData((prev) => ({ ...prev, content: newContent }))
            }
          />
        </div>

        <div className="flex items-center gap-1.5 pr-2 py-1 flex-shrink-0">
          {uploadedFile && (
            <span className="badge badge-success max-w-[140px] truncate" title={uploadedFile.name}>
              <FileText className="h-3 w-3 flex-shrink-0" />
              <span className="truncate">{uploadedFile.name}</span>
            </span>
          )}

          <label
            className="btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs cursor-pointer"
            title="Import markdown file"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Import .md</span>
            <input
              type="file"
              className="hidden"
              accept=".md,.markdown"
              onChange={handleFileUpload}
            />
          </label>

          <div className="inline-flex items-center gap-1">
            <LayoutTemplate className="h-3.5 w-3.5 hidden sm:block" style={{ color: "var(--text-muted)" }} />
            <select
              onChange={(e) => {
                const tmpl = NOTE_TEMPLATES.find((t) => t.id === e.target.value);
                if (tmpl) handleApplyTemplate(tmpl);
              }}
              defaultValue="blank"
              aria-label="Apply template"
              className="h-7 px-2 rounded text-xs cursor-pointer focus:outline-none"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-default)",
                color: "var(--text-primary)",
              }}
            >
              {NOTE_TEMPLATES.map((tmpl) => (
                <option key={tmpl.id} value={tmpl.id}>
                  {tmpl.icon} {tmpl.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setUploadedFile(null);
              setFormData({
                title: "",
                content: "",
                folder: folderId || (folders.length > 0 ? folders[0]._id : ""),
              });
            }}
            className="btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs"
            title="Clear draft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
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
            placeholder={`# Page Title

Write your wiki documentation in Markdown...

## Overview

- Key concept or takeaway
- Code snippets with syntax highlighting

\`\`\`javascript
console.log("Hello, NoteMaster!");
\`\`\``}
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

      {/* Slim Bottom Status Bar */}
      <div
        className="px-4 py-1.5 flex items-center justify-between text-[11px] font-mono flex-shrink-0"
        style={{
          background: "var(--bg-sunken)",
          borderTop: "1px solid var(--border-subtle)",
          color: "var(--text-muted)",
        }}
      >
        <span>Markdown · Ctrl+S to publish</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>{readingTimeStats.words} words</span>
          <span>{charCount} chars</span>
          <ReadingStatsBadge content={formData.content} className="hidden sm:inline-flex" />
        </div>
      </div>
    </form>
  );
}
