import React, { useState, useEffect, useRef } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Edit,
  Calendar,
  Folder,
  ChevronLeft,
  ChevronRight,
  Star,
  List,
  Volume2,
  X,
  Maximize2,
  Minimize2,
} from "lucide-react";
import Loader from "../components/Loader";
import ShareButton from "../components/ShareButton";
import ReadingStatsBadge from "../components/ReadingStatsBadge";
import AudioReaderBar from "../components/AudioReaderBar";
import CodeBlock from "../components/CodeBlock";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import { getNote, getFolder, toggleNoteFavorite } from "../services/api";
import {
  extractHeadings,
  addRecentNote,
} from "../utils/markdownHelpers";
import toast from "react-hot-toast";
import { useTabs } from "../contexts/TabContext";

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");

const createHeading = (Tag) => ({ children, ...props }) => {
  const text = React.Children.toArray(children)
    .map((child) => (typeof child === "string" ? child : ""))
    .join("");
  const headingId = slugify(text || "");

  return (
    <Tag id={headingId} {...props}>
      <a href={`#${headingId}`} className="anchor" aria-hidden="true">
        #
      </a>
      {children}
    </Tag>
  );
};

const markdownComponents = {
  pre: CodeBlock,
  h1: createHeading("h1"),
  h2: createHeading("h2"),
  h3: createHeading("h3"),
  h4: createHeading("h4"),
  h5: createHeading("h5"),
  h6: createHeading("h6"),
};

export default function NoteViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const folderId = searchParams.get("folder");
  const { openTab, tabs } = useTabs();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [folderNotes, setFolderNotes] = useState([]);
  const [currentNoteIndex, setCurrentNoteIndex] = useState(-1);

  const [headings, setHeadings] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showTOC, setShowTOC] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState("");
  const [audioReaderOpen, setAudioReaderOpen] = useState(false);
  const [isWideForDockedTOC, setIsWideForDockedTOC] = useState(
    () => window.innerWidth >= 1200
  );
  // Confluence / ChatGPT-style centered reading column by default (toggleable to Full Width)
  const [isFullWidth, setIsFullWidth] = useState(() => {
    try {
      const saved = localStorage.getItem("notemaster_page_width_v2");
      return saved === "full";
    } catch {
      return false;
    }
  });

  const progressBarRef = useRef(null);

  const togglePageWidth = () => {
    setIsFullWidth((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("notemaster_page_width_v2", next ? "full" : "centered");
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onResize = () => setIsWideForDockedTOC(window.innerWidth >= 1200);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      await fetchNote();
      if (folderId) await fetchFolderNotes();
      else {
        setFolderNotes([]);
        setCurrentNoteIndex(-1);
      }
    };
    loadData();
  }, [id, folderId]);

  // Reading progress & ScrollSpy
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const doc = document.documentElement;
          const scrollTop = window.scrollY || doc.scrollTop;
          const max = doc.scrollHeight - window.innerHeight;
          const progress = max > 0 ? Math.min(Math.max(scrollTop / max, 0), 1) : 0;
          if (progressBarRef.current) {
            progressBarRef.current.style.width = `${progress * 100}%`;
          }

          if (headings.length > 0) {
            for (let i = headings.length - 1; i >= 0; i--) {
              const el = document.getElementById(headings[i].id);
              if (el && el.getBoundingClientRect().top <= 160) {
                setActiveHeadingId(headings[i].id);
                break;
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [headings]);

  // Close TOC drawer on Escape when in drawer mode
  useEffect(() => {
    if (!showTOC || isWideForDockedTOC) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowTOC(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showTOC, isWideForDockedTOC]);

  const cleanMarkdownContent = (content) => {
    let cleanContent = content;
    if (cleanContent.startsWith("---\n")) {
      const frontmatterEnd = cleanContent.indexOf("\n---\n", 4);
      if (frontmatterEnd !== -1) {
        const frontmatter = cleanContent.substring(4, frontmatterEnd);
        if (frontmatter.includes(":") && /^\w+\s*:/.test(frontmatter.trim())) {
          cleanContent = cleanContent.substring(frontmatterEnd + 5);
        }
      }
    }
    return cleanContent.replace(/^\n+/, "").trim();
  };

  const fetchNote = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getNote(id);
      if (data.content) {
        data.content = cleanMarkdownContent(data.content);
        setHeadings(extractHeadings(data.content));
      } else {
        setHeadings([]);
      }
      setNote(data);
      setIsFavorite(!!data.isFavorite);
      addRecentNote(data);
      openTab({
        id: data._id,
        title: data.title || "Untitled",
        path: `/app/note/${data._id}${folderId ? `?folder=${folderId}` : ""}`,
      });
    } catch (err) {
      console.error("Error fetching note:", err);
      setError("Failed to load note");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    try {
      const res = await toggleNoteFavorite(note._id);
      setIsFavorite(res.isFavorite);
      toast.success(res.isFavorite ? "Added to starred" : "Removed from starred");
    } catch {
      toast.error("Failed to update starred status");
    }
  };

  const fetchFolderNotes = async () => {
    try {
      const folderData = await getFolder(folderId);
      const sortedNotes = [...folderData.notes].sort((a, b) => {
        if (a.episode && b.episode) return a.episode - b.episode;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
      setFolderNotes(sortedNotes);
      setCurrentNoteIndex(sortedNotes.findIndex((n) => n._id === id));
    } catch (err) {
      console.error("Error fetching folder notes:", err);
    }
  };

  const scrollToHeading = (headingId) => {
    document.getElementById(headingId)?.scrollIntoView({ behavior: "smooth" });
    setActiveHeadingId(headingId);
    if (!isWideForDockedTOC) setShowTOC(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader message="Opening note..." />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
        <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
          {error || "Note not found"}
        </h2>
        <button
          type="button"
          onClick={() => navigate("/app")}
          className="btn-primary inline-flex items-center gap-1.5 text-xs mt-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Overview</span>
        </button>
      </div>
    );
  }

  const isDockedTOC = showTOC && headings.length > 0 && isWideForDockedTOC;
  const isDrawerTOC = showTOC && headings.length > 0 && !isWideForDockedTOC;
  const progressTop = tabs.length > 0 ? "88px" : "52px";

  return (
    <div className="min-h-[calc(100vh-88px)] animate-fade-in">
      {/* 2px Atlassian Blue Reading Progress Bar (below TabBar, zero collision!) */}
      <div
        className="fixed left-0 right-0 h-[2px] pointer-events-none"
        style={{ top: progressTop, zIndex: "var(--z-sticky)" }}
      >
        <div
          ref={progressBarRef}
          className="h-full transition-[width] duration-75"
          style={{ width: "0%", background: "var(--accent)" }}
        />
      </div>

      {/* Full-Width Single-Row Confluence Page Action Bar */}
      <div
        className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        {/* Left: Back + Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() =>
              note.folder?._id
                ? navigate(`/app/folder/${note.folder._id}`)
                : navigate(-1)
            }
            className="btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs flex-shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <nav
            className="flex items-center gap-1.5 text-xs min-w-0 truncate"
            style={{ color: "var(--text-muted)" }}
            aria-label="Breadcrumb"
          >
            <Link to="/app" className="hover:text-[var(--accent)] transition-colors flex-shrink-0">
              Home
            </Link>
            <span>/</span>
            {note.folder ? (
              <Link
                to={`/app/folder/${note.folder._id}`}
                className="hover:text-[var(--accent)] transition-colors truncate max-w-[160px]"
              >
                {note.folder.name || "Space"}
              </Link>
            ) : (
              <span>Unsorted</span>
            )}
            <span>/</span>
            <span
              className="truncate font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {note.title}
            </span>
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
          {folderId && folderNotes.length > 1 && (
            <div
              className="flex items-center rounded-md mr-1"
              style={{
                background: "var(--bg-sunken)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (currentNoteIndex > 0) {
                    navigate(
                      `/app/note/${folderNotes[currentNoteIndex - 1]._id}?folder=${folderId}`
                    );
                    window.scrollTo(0, 0);
                  }
                }}
                disabled={currentNoteIndex <= 0}
                className="p-1.5 rounded-l disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
                title="Previous note"
                aria-label="Previous note in space"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span
                className="text-[11px] font-mono tabular-nums px-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                {currentNoteIndex + 1}/{folderNotes.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (currentNoteIndex < folderNotes.length - 1) {
                    navigate(
                      `/app/note/${folderNotes[currentNoteIndex + 1]._id}?folder=${folderId}`
                    );
                    window.scrollTo(0, 0);
                  }
                }}
                disabled={currentNoteIndex >= folderNotes.length - 1}
                className="p-1.5 rounded-r disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
                title="Next note"
                aria-label="Next note in space"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {headings.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTOC((prev) => !prev)}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5"
              style={
                showTOC
                  ? {
                      background: "var(--bg-selected)",
                      borderColor: "var(--accent-muted)",
                      color: "var(--accent)",
                    }
                  : undefined
              }
              title={showTOC ? "Hide Table of Contents" : "Show Table of Contents"}
              aria-expanded={showTOC}
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Outline</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAudioReaderOpen((prev) => !prev)}
            className="btn-secondary inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5"
            style={
              audioReaderOpen
                ? {
                    background: "var(--bg-selected)",
                    borderColor: "var(--accent-muted)",
                    color: "var(--accent)",
                  }
                : undefined
            }
            title="Read note aloud"
            aria-pressed={audioReaderOpen}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {audioReaderOpen ? "Listening" : "Listen"}
            </span>
          </button>

          {/* Confluence Page Width Toggle (Full vs Compact) */}
          <button
            type="button"
            onClick={togglePageWidth}
            className="hidden md:inline-flex p-1.5 rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              color: isFullWidth ? "var(--accent)" : "var(--text-secondary)",
              border: "1px solid var(--border-default)",
              background: isFullWidth ? "var(--bg-selected)" : "var(--bg-card)",
            }}
            title={isFullWidth ? "Switch to compact reading width" : "Switch to full width"}
            aria-label={isFullWidth ? "Switch to compact reading width" : "Switch to full width"}
          >
            {isFullWidth ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleFavorite}
            className="p-1.5 rounded-md transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{
              background: isFavorite ? "var(--warning-soft)" : "var(--bg-card)",
              color: isFavorite ? "var(--warning)" : "var(--text-secondary)",
              border: `1px solid ${isFavorite ? "var(--warning-border)" : "var(--border-default)"}`,
            }}
            title={isFavorite ? "Remove from starred" : "Star this note"}
            aria-label={isFavorite ? "Remove from starred" : "Star this note"}
            aria-pressed={isFavorite}
          >
            <Star className="h-4 w-4" fill={isFavorite ? "currentColor" : "none"} />
          </button>

          <ShareButton
            type="note"
            resourceId={note._id}
            resourceName={note.title}
            size="default"
          />

          <Link
            to={`/app/edit/${note._id}`}
            className="btn-primary inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5"
          >
            <Edit className="h-3.5 w-3.5" />
            <span>Edit</span>
          </Link>
        </div>
      </div>

      {/* Main Centered Reading Area (ChatGPT / Gemini calm centered column) */}
      <div
        className={`w-full max-w-full min-w-0 px-4 sm:px-8 lg:px-10 pt-7 ${
          audioReaderOpen ? "pb-36" : "pb-20"
        } flex gap-10 items-start ${isFullWidth ? "" : "justify-center"}`}
      >
        <article
          className={`flex-1 min-w-0 w-full overflow-x-clip ${
            isFullWidth ? "max-w-none" : "max-w-[820px]"
          }`}
        >
          {/* Wiki Page Title */}
          <header className="mb-7 pb-5" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
            <h1
              className="font-bold tracking-tight leading-[1.2] mb-3.5"
              style={{
                fontSize: "clamp(1.65rem, 3.2vw, 2.25rem)",
                color: "var(--text-primary)",
              }}
            >
              {note.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: "var(--text-muted)" }}>
              {note.episode && (
                <span className="badge badge-primary font-mono">
                  Episode {note.episode}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(note.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
              {note.folder && (
                <Link
                  to={`/app/folder/${note.folder._id}`}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
                >
                  <Folder className="h-3.5 w-3.5" />
                  <span>{note.folder.name || "Space"}</span>
                </Link>
              )}
              <ReadingStatsBadge content={note.content} className="sm:ml-auto" />
            </div>
          </header>

          {/* Markdown Body */}
          <div className="prose max-w-none w-full">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight, rehypeRaw]}
              components={markdownComponents}
            >
              {note.content}
            </ReactMarkdown>
          </div>

          {/* Sequential Space Navigation */}
          {folderId && folderNotes.length > 1 && (
            <div
              className="mt-12 pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
              style={{ borderTop: "1px solid var(--border-subtle)" }}
            >
              <div className="flex-1">
                {currentNoteIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(
                        `/app/note/${folderNotes[currentNoteIndex - 1]._id}?folder=${folderId}`
                      );
                      window.scrollTo(0, 0);
                    }}
                    className="card card-hover flex items-center gap-2.5 p-3 text-left w-full cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
                    <div className="min-w-0">
                      <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Previous
                      </div>
                      <div
                        className="text-xs font-semibold truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {folderNotes[currentNoteIndex - 1].title}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="text-xs p-2" style={{ color: "var(--text-muted)" }}>
                    Beginning of space
                  </div>
                )}
              </div>

              <div className="text-center px-3 flex-shrink-0">
                <div className="text-[11px] font-mono tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {currentNoteIndex + 1} of {folderNotes.length}
                </div>
                <div className="flex gap-1 mt-1.5 justify-center flex-wrap max-w-[140px]">
                  {folderNotes.slice(0, 12).map((n, i) => (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => navigate(`/app/note/${n._id}?folder=${folderId}`)}
                      className="w-1.5 h-1.5 rounded-full transition-all cursor-pointer"
                      style={{
                        background:
                          i === currentNoteIndex
                            ? "var(--accent)"
                            : i < currentNoteIndex
                            ? "var(--success)"
                            : "var(--border-default)",
                        transform: i === currentNoteIndex ? "scale(1.35)" : "scale(1)",
                      }}
                      title={n.title}
                      aria-label={`Jump to ${n.title}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 flex justify-end">
                {currentNoteIndex < folderNotes.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(
                        `/app/note/${folderNotes[currentNoteIndex + 1]._id}?folder=${folderId}`
                      );
                      window.scrollTo(0, 0);
                    }}
                    className="card card-hover flex items-center justify-end gap-2.5 p-3 text-right w-full cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Next
                      </div>
                      <div
                        className="text-xs font-semibold truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {folderNotes[currentNoteIndex + 1].title}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
                  </button>
                ) : (
                  <div className="text-xs p-2" style={{ color: "var(--text-muted)" }}>
                    End of space
                  </div>
                )}
              </div>
            </div>
          )}
        </article>

        {/* Docked Right Rail TOC (Desktops >=1200px) */}
        {isDockedTOC && (
          <aside
            className="w-60 flex-shrink-0 sticky top-[104px] max-h-[calc(100vh-124px)] overflow-y-auto pl-4"
            style={{ borderLeft: "1px solid var(--border-subtle)" }}
            aria-label="On this page"
          >
            <div className="flex items-center justify-between mb-2.5">
              <h3
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                On this page
              </h3>
              <button
                type="button"
                onClick={() => setShowTOC(false)}
                className="p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-muted)" }}
                aria-label="Hide outline"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <ul className="space-y-0.5 text-xs">
              {headings.map((h, i) => {
                const active = activeHeadingId === h.id;
                return (
                  <li key={`${h.id}-${i}`} style={{ paddingLeft: `${(h.level - 1) * 0.65}rem` }}>
                    <button
                      type="button"
                      onClick={() => scrollToHeading(h.id)}
                      className="text-left py-1 px-2 rounded w-full truncate block transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{
                        color: active ? "var(--accent)" : "var(--text-secondary)",
                        background: active ? "var(--bg-selected)" : undefined,
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {h.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>

      {/* Slide-Over TOC Drawer (Tablets, Mobile & narrow windows) */}
      {isDrawerTOC && (
        <>
          <div
            className="fixed inset-0 backdrop-blur-[2px]"
            style={{
              zIndex: "calc(var(--z-modal) - 1)",
              background: "var(--backdrop-bg)",
            }}
            onClick={() => setShowTOC(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Page outline"
            className="fixed top-[52px] right-0 bottom-0 w-72 max-w-[85vw] flex flex-col animate-fade-in"
            style={{
              zIndex: "var(--z-modal)",
              background: "var(--bg-elevated)",
              borderLeft: "1px solid var(--border-default)",
              boxShadow: "var(--shadow-modal)",
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3.5"
              style={{ borderBottom: "1px solid var(--border-subtle)" }}
            >
              <div className="flex items-center gap-2">
                <List className="h-4 w-4" style={{ color: "var(--accent)" }} />
                <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
                  On this page
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTOC(false)}
                className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-muted)" }}
                aria-label="Close outline"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="flex-1 overflow-y-auto p-3 space-y-0.5 text-xs">
              {headings.map((h, i) => {
                const active = activeHeadingId === h.id;
                return (
                  <li key={`${h.id}-${i}`} style={{ paddingLeft: `${(h.level - 1) * 0.75}rem` }}>
                    <button
                      type="button"
                      onClick={() => scrollToHeading(h.id)}
                      className="text-left py-1.5 px-2.5 rounded w-full truncate block transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{
                        color: active ? "var(--accent)" : "var(--text-secondary)",
                        background: active ? "var(--bg-selected)" : undefined,
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {h.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </>
      )}

      {/* Floating Audio Reader Bar */}
      <AudioReaderBar
        title={note?.title}
        content={note?.content}
        isOpen={audioReaderOpen}
        onClose={() => setAudioReaderOpen(false)}
      />
    </div>
  );
}
