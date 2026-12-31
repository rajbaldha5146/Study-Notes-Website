import React, { useMemo } from "react";
import { Clock } from "lucide-react";
import { calculateReadingTime } from "../utils/markdownHelpers";

export default function ReadingStatsBadge({ content = "", className = "" }) {
  const stats = useMemo(() => calculateReadingTime(content), [content]);

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md font-mono text-[11px] tabular-nums ${className}`}
      style={{
        background: "var(--bg-sunken)",
        border: "1px solid var(--border-subtle)",
        color: "var(--text-secondary)",
      }}
      title={`${stats.words.toLocaleString()} words · ${stats.chars.toLocaleString()} characters · ${stats.text}`}
    >
      <Clock className="w-3 h-3 flex-shrink-0" style={{ color: "var(--accent)" }} />
      <span>
        <strong className="font-semibold" style={{ color: "var(--text-primary)" }}>
          {stats.words.toLocaleString()}
        </strong>{" "}
        words
      </span>
      <span className="opacity-40">·</span>
      <span className="font-semibold" style={{ color: "var(--accent)" }}>
        {stats.text}
      </span>
    </div>
  );
}
