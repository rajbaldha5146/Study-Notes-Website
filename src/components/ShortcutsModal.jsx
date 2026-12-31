import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Keyboard, X } from "lucide-react";

export default function ShortcutsModal({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcutGroups = [
    {
      category: "Navigation & Search",
      shortcuts: [
        { label: "Quick Switcher / Search", description: "Search notes, spaces, and commands", keys: ["Ctrl", "K"] },
        { label: "Toggle Sidebar", description: "Show or hide the spaces sidebar", keys: ["Ctrl", "B"] },
        { label: "Save / Publish Note", description: "Save changes in Create or Edit studio", keys: ["Ctrl", "S"] },
        { label: "Close Overlays", description: "Dismiss dialogs, drawers, and search", keys: ["Esc"] },
        { label: "Keyboard Shortcuts", description: "Open this cheat-sheet anytime", keys: ["?"] },
      ],
    },
    {
      category: "Open Note Tabs",
      shortcuts: [
        { label: "Close Active Tab", description: "Close note and focus neighboring tab", keys: ["Alt", "W"] },
        { label: "Close Active Tab (Alt)", description: "Quick alternate buffer close", keys: ["Alt", "Q"] },
        { label: "Next Open Tab", description: "Cycle forward through open tabs", keys: ["Alt", "→"] },
        { label: "Previous Open Tab", description: "Cycle backward through open tabs", keys: ["Alt", "←"] },
        { label: "Scroll Tab Strip", description: "Pan horizontally across open tabs", keys: ["Mouse Wheel"] },
        { label: "Tab Context Menu", description: "Close, close others, or close all", keys: ["Right Click"] },
      ],
    },
  ];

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
        aria-labelledby="shortcuts-modal-title"
        className="w-full max-w-xl rounded-lg flex flex-col overflow-hidden animate-scale-up"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-modal)",
          maxHeight: "85vh",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5"
          style={{
            borderBottom: "1px solid var(--border-subtle)",
            background: "var(--bg-card)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="p-1.5 rounded-md"
              style={{
                background: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 id="shortcuts-modal-title" className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                Keyboard Shortcuts
              </h2>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Fast navigation across NoteMaster
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-muted)" }}
            aria-label="Close shortcuts dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {shortcutGroups.map((group) => (
            <div key={group.category}>
              <div
                className="text-[11px] font-bold uppercase tracking-wider mb-2"
                style={{ color: "var(--accent)" }}
              >
                {group.category}
              </div>
              <div
                className="rounded-md divide-y overflow-hidden border"
                style={{
                  background: "var(--bg-card)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {group.shortcuts.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-3.5 py-2.5 gap-4"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                        {item.label}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {item.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {item.keys.map((k, i) => (
                        <React.Fragment key={k}>
                          <kbd
                            className="inline-flex items-center justify-center min-w-[22px] px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border"
                            style={{
                              background: "var(--bg-sunken)",
                              borderColor: "var(--border-default)",
                              color: "var(--text-primary)",
                            }}
                          >
                            {k}
                          </kbd>
                          {i < item.keys.length - 1 && (
                            <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                              +
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          className="flex items-center justify-between px-5 py-3 border-t text-xs"
          style={{
            borderColor: "var(--border-subtle)",
            background: "var(--bg-sunken)",
            color: "var(--text-secondary)",
          }}
        >
          <span>
            Press <kbd className="px-1.5 py-0.5 rounded font-mono text-[10px] border" style={{ borderColor: "var(--border-default)", background: "var(--bg-card)", color: "var(--text-primary)" }}>?</kbd> anytime outside text fields
          </span>
          <button type="button" onClick={onClose} className="btn-secondary text-xs px-3 py-1.5">
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
