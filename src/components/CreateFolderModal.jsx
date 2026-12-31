import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { createFolder } from "../services/api";
import { useFolders } from "../contexts/FolderContext";
import { sanitizeName } from "../utils/sanitize";
import toast from "react-hot-toast";

const folderIcons = [
  "📁", "📚", "💻", "🎯", "🔬", "🎨", "📊", "🏗️",
  "🌟", "🚀", "💡", "🔥", "⚡", "🎪", "🎭", "📝",
];

const folderColors = [
  "#0C66E4", "#579DFF", "#22A06B", "#6E5DC6",
  "#206A83", "#AE4787", "#C9372C", "#626F86",
];

export default function CreateFolderModal({
  parentId,
  onClose,
  onFolderCreated,
}) {
  const { refreshFolders } = useFolders();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    icon: "📁",
    color: "#0C66E4",
    parentFolder: parentId,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sanitizedName = sanitizeName(formData.name);
    if (!sanitizedName.trim()) {
      toast.error("Space name is required");
      return;
    }

    setLoading(true);
    try {
      const newFolder = await createFolder({
        ...formData,
        name: sanitizedName,
        description: formData.description.trim(),
      });
      toast.success("Space created!");
      refreshFolders();
      onFolderCreated?.(newFolder);
    } catch (error) {
      console.error("Failed to create folder:", error);
      toast.error(error.response?.data?.message || "Failed to create space");
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4 backdrop-blur-[2px] animate-fade-in"
      style={{
        zIndex: "var(--z-modal)",
        background: "var(--backdrop-bg)",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-space-title"
        className="w-full max-w-md rounded-lg overflow-hidden animate-scale-up"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-modal)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <h3 id="create-space-title" className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
            {parentId ? "Create Subspace" : "Create New Space"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-muted)" }}
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Space Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input text-xs"
              placeholder="e.g. System Design, React Architecture"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Description <span className="font-normal" style={{ color: "var(--text-muted)" }}>(Optional)</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input text-xs resize-none"
              placeholder="Short summary of notes in this space"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Icon
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {folderIcons.map((icon) => {
                const active = formData.icon === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon })}
                    className="p-1.5 text-base rounded border transition-colors cursor-pointer flex items-center justify-center"
                    style={{
                      background: active ? "var(--bg-selected)" : "var(--bg-card)",
                      borderColor: active ? "var(--accent)" : "var(--border-subtle)",
                    }}
                    aria-label={`Select icon ${icon}`}
                    aria-pressed={active}
                  >
                    {icon}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Accent Color
            </label>
            <div className="flex flex-wrap gap-2">
              {folderColors.map((color) => {
                const active = formData.color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className="w-6 h-6 rounded-full cursor-pointer transition-transform"
                    style={{
                      backgroundColor: color,
                      boxShadow: active ? `0 0 0 2px var(--bg-elevated), 0 0 0 4px ${color}` : "none",
                      transform: active ? "scale(1.1)" : "none",
                    }}
                    aria-label={`Select color ${color}`}
                    aria-pressed={active}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary text-xs px-4 py-2">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.name.trim()}
              className="btn-primary text-xs px-4 py-2 font-semibold"
            >
              {loading ? "Creating..." : "Create Space"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
