/**
 * Markdown helper functions for UI/UX enhancements
 */

/**
 * Strip Markdown & inline HTML tags to produce clean plain text preview
 */
export function stripMarkdown(md) {
  if (!md) return "";
  return md
    // Remove YAML frontmatter
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
    // Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, " ")
    // Remove HTML tags (e.g. <mark>, <details>, <summary>, <kbd>)
    .replace(/<[^>]+>/g, "")
    // Remove inline code backticks
    .replace(/`([^`]+)`/g, "$1")
    // Remove headings (# Heading, including mid-line if text was pre-collapsed)
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s#{1,6}\s+/g, " ")
    // Remove images ![alt](url)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    // Remove links [text](url)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Remove strikethrough ~~text~~
    .replace(/~~(.*?)~~/g, "$1")
    // Remove bold and italic
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    // Remove blockquotes (> text)
    .replace(/^\s*>\s?/gm, "")
    // Remove horizontal rules
    .replace(/^[-*_]{3,}\s*$/gm, "")
    // Remove task checkboxes & list markers
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    // Normalize whitespace
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Calculate estimated reading time and word count
 */
export function calculateReadingTime(content) {
  if (!content) return { words: 0, chars: 0, minutes: 0, text: "0 min read" };
  const plainText = stripMarkdown(content);
  const words = plainText.split(/\s+/).filter(Boolean).length;
  const chars = content.length;
  const WPM = 200;
  const minutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / WPM));
  return {
    words,
    chars,
    minutes,
    text: `${minutes} min read`,
  };
}

/**
 * Extract Table of Contents headings from markdown content
 */
export function extractHeadings(content) {
  if (!content) return [];
  // Strip fenced code blocks before scanning for headings
  const withoutCode = content.replace(/```[\s\S]*?```/g, "");
  const headingRegex = /^(#{1,4})\s+(.+)$/gm;
  const headings = [];
  let match;

  const slugify = (text) =>
    String(text)
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");

  while ((match = headingRegex.exec(withoutCode)) !== null) {
    const level = match[1].length;
    const rawText = match[2].replace(/[*_~`]/g, "").replace(/<[^>]+>/g, "").trim();
    const id = slugify(rawText);
    if (rawText) {
      headings.push({ id, text: rawText, level });
    }
  }

  return headings;
}

/**
 * Recently Viewed Notes tracker using localStorage
 */
const RECENT_NOTES_KEY = "notemaster_recent_notes";

export function getRecentNotes() {
  try {
    const data = localStorage.getItem(RECENT_NOTES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addRecentNote(note) {
  if (!note || !note._id) return;
  try {
    const existing = getRecentNotes().filter((n) => n._id !== note._id);
    const updated = [
      {
        _id: note._id,
        title: note.title,
        folderName: note.folder?.name || note.folderName || "General",
        folderId: note.folder?._id || note.folderId,
        viewedAt: new Date().toISOString(),
        excerpt: stripMarkdown(note.content || "").substring(0, 110),
      },
      ...existing,
    ].slice(0, 8);
    localStorage.setItem(RECENT_NOTES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to update recent notes:", err);
  }
}

export function removeRecentNotes(noteIds) {
  if (!noteIds) return;
  const ids = new Set(Array.isArray(noteIds) ? noteIds : [noteIds]);
  try {
    const filtered = getRecentNotes().filter((n) => !ids.has(n._id));
    localStorage.setItem(RECENT_NOTES_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error("Failed to prune recent notes:", err);
  }
}

export function removeRecentNotesByFolder(folderId) {
  if (!folderId) return;
  try {
    const filtered = getRecentNotes().filter((n) => n.folderId !== folderId);
    localStorage.setItem(RECENT_NOTES_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error("Failed to prune recent notes by folder:", err);
  }
}

/**
 * Favorites / Pinned Notes tracker using localStorage (legacy helper)
 */
const FAVORITES_KEY = "notemaster_favorite_notes";

export function getFavoriteNoteIds() {
  try {
    const data = localStorage.getItem(FAVORITES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteNoteId(noteId) {
  try {
    const favorites = getFavoriteNoteIds();
    const isFav = favorites.includes(noteId);
    const updated = isFav
      ? favorites.filter((id) => id !== noteId)
      : [...favorites, noteId];
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
    return !isFav;
  } catch {
    return false;
  }
}

/**
 * Format relative time (e.g. "Just now", "2h ago", "3d ago")
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
