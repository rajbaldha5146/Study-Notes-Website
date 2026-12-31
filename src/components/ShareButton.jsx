import React, { useState, useEffect } from "react";
import { Share2, Link as LinkIcon } from "lucide-react";
import { checkResourceShared } from "../services/api";
import ShareModal from "./ShareModal";

export default function ShareButton({
  type,
  resourceId,
  resourceName,
  className = "",
  showLabel = true,
  size = "default",
}) {
  const [isShared, setIsShared] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const checkSharedStatus = async () => {
      if (!resourceId) {
        if (active) setChecking(false);
        return;
      }
      try {
        const result = await checkResourceShared(type, resourceId);
        if (active) setIsShared(!!result.isShared);
      } catch (error) {
        console.error("Failed to check share status:", error);
      } finally {
        if (active) setChecking(false);
      }
    };
    checkSharedStatus();
    return () => {
      active = false;
    };
  }, [type, resourceId]);

  const handleModalClose = () => {
    setShowModal(false);
    checkResourceShared(type, resourceId)
      .then((result) => setIsShared(!!result.isShared))
      .catch(() => {});
  };

  const sizeClasses = {
    small: "px-2 py-1 text-xs",
    default: "px-2.5 py-1.5 text-xs font-medium",
    large: "px-3.5 py-2 text-sm font-medium",
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        disabled={!resourceId}
        className={`inline-flex items-center gap-1.5 rounded-md transition-colors cursor-pointer ${sizeClasses[size]} ${className}`}
        style={
          isShared
            ? {
                background: "var(--accent-soft)",
                color: "var(--accent)",
                border: "1px solid var(--accent-muted)",
              }
            : {
                background: "var(--bg-card)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-default)",
              }
        }
        onMouseEnter={(e) => {
          if (!isShared) e.currentTarget.style.background = "var(--bg-hover)";
        }}
        onMouseLeave={(e) => {
          if (!isShared) e.currentTarget.style.background = "var(--bg-card)";
        }}
        title={isShared ? "Manage share link" : `Share ${type}`}
        aria-label={isShared ? "Manage share link" : `Share ${type}`}
        aria-busy={checking}
      >
        {isShared ? <LinkIcon className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
        {showLabel && (
          <span className="hidden sm:inline">
            {isShared ? "Shared" : "Share"}
          </span>
        )}
      </button>

      {showModal && (
        <ShareModal
          type={type}
          resourceId={resourceId}
          resourceName={resourceName}
          onClose={handleModalClose}
        />
      )}
    </>
  );
}
