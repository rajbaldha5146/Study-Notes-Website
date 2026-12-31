import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, X } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger",
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === "danger";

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
        aria-labelledby="confirm-modal-title"
        className="w-full max-w-md rounded-lg p-5 relative animate-scale-up"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-modal)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: "var(--text-muted)" }}
          aria-label="Close confirmation dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 mb-3.5 pr-6">
          <div
            className="w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0"
            style={{
              background: isDanger ? "var(--danger-soft)" : "var(--accent-soft)",
              border: `1px solid ${isDanger ? "var(--danger-border)" : "var(--accent-muted)"}`,
            }}
          >
            {isDanger ? (
              <Trash2 className="h-4 w-4" style={{ color: "var(--danger)" }} />
            ) : (
              <AlertTriangle className="h-4 w-4" style={{ color: "var(--accent)" }} />
            )}
          </div>
          <h3 id="confirm-modal-title" className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
            {title}
          </h3>
        </div>

        <p className="text-xs sm:text-sm mb-5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {message}
        </p>

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary text-xs px-3.5 py-1.5">
            {cancelText}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`${isDanger ? "btn-danger" : "btn-primary"} text-xs font-semibold px-3.5 py-1.5`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
