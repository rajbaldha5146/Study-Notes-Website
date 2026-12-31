import { Link } from "react-router-dom";
import {
  ArrowRight,
  Folder,
  Upload,
  Share2,
  Search,
  Lock,
  Code,
  GripVertical,
  CheckCircle2,
  BookOpen,
  Smartphone,
  Sun,
  Moon,
  FileText,
  Star,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";

export default function LandingPage() {
  const { isDark, toggleTheme } = useTheme();

  const problems = [
    {
      problem: "Notes scattered everywhere?",
      solution: "One structured wiki for all your markdown docs",
    },
    {
      problem: "Clunky tools slowing you down?",
      solution: "Instant keyboard-first writing and search flow",
    },
    {
      problem: "Hard to find snippets & concepts?",
      solution: "Full-text quick switcher across every space",
    },
  ];

  const features = [
    {
      icon: Folder,
      title: "Structured Spaces",
      description: "Organize nested folders and topics with drag-and-drop reordering and quick filters.",
    },
    {
      icon: Code,
      title: "Full-Height Editor Studio",
      description: "Side-by-side split markdown editor with instant preview, templates, and Ctrl+S publish.",
    },
    {
      icon: BookOpen,
      title: "Clean Wiki Reading",
      description: "Confluence-inspired typography, reading progress bar, and responsive page outline.",
    },
    {
      icon: Upload,
      title: "Bulk Markdown Import",
      description: "Import entire sets of .md files at once or export any space as a ZIP archive.",
    },
    {
      icon: Share2,
      title: "Public Share Links",
      description: "Generate read-only links for individual notes or full nested folder spaces.",
    },
    {
      icon: Search,
      title: "Quick Switcher (Ctrl+K)",
      description: "Jump to any note, space, or workspace command in milliseconds.",
    },
    {
      icon: GripVertical,
      title: "Open Page Tabs",
      description: "Work across multiple notes with synced tabs and a searchable overflow menu.",
    },
    {
      icon: Lock,
      title: "Private & Secure",
      description: "JWT-authenticated account isolation with soft-delete Trash recovery.",
    },
  ];

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      {/* Theme-Aware Top Navigation */}
      <nav
        className="fixed top-0 w-full backdrop-blur-md transition-colors"
        style={{
          zIndex: "var(--z-topbar)",
          background: "var(--topbar-bg)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-14 gap-3">
            <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
              <img
                src="/logo.png"
                alt="NoteMaster"
                className="w-7 h-7 rounded-md object-cover"
              />
              <span className="font-bold text-sm tracking-tight" style={{ color: "var(--text-primary)" }}>
                NoteMaster
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                to="/download"
                className="btn-ghost text-xs sm:text-sm inline-flex items-center gap-1.5"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Android App</span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-md hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <Link to="/login" className="btn-ghost text-xs sm:text-sm px-3 py-1.5">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary text-xs sm:text-sm px-3.5 py-1.5">
                Get started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-28 pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-6"
            style={{
              background: "var(--accent-soft)",
              border: "1px solid var(--accent-muted)",
              color: "var(--accent)",
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--accent)" }} />
            <span>Personal Wiki & Markdown Knowledge Base</span>
          </div>

          <h1
            className="font-bold leading-[1.12] mb-5 tracking-tight"
            style={{
              fontSize: "clamp(2rem, 5vw, 3.4rem)",
              color: "var(--text-primary)",
            }}
          >
            All your technical notes,{" "}
            <span style={{ color: "var(--accent)" }}>organized like a wiki.</span>
          </h1>

          <p
            className="text-base sm:text-lg mb-8 max-w-2xl mx-auto leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            A calm, Confluence-inspired markdown workspace built for developers and learners — structured spaces, clean code reading, instant search, and zero clutter.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-14">
            <Link
              to="/register"
              className="btn-primary inline-flex items-center justify-center gap-2 text-sm px-6 py-2.5"
            >
              <span>Create your workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="btn-secondary inline-flex items-center justify-center gap-2 text-sm px-6 py-2.5"
            >
              <span>Sign in</span>
            </Link>
          </div>

          {/* Pure HTML/CSS Workspace Preview Mockup */}
          <div
            className="rounded-xl overflow-hidden text-left max-w-4xl mx-auto"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-default)",
              boxShadow: "var(--shadow-modal)",
            }}
          >
            {/* Mock Topbar */}
            <div
              className="h-10 px-4 flex items-center justify-between"
              style={{
                background: "var(--bg-sunken)",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#F87168", opacity: 0.7 }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#F5CD47", opacity: 0.7 }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: "#4BCE97", opacity: 0.7 }} />
                <span className="text-[11px] font-mono ml-2" style={{ color: "var(--text-muted)" }}>
                  notemaster / architecture / state-management
                </span>
              </div>
              <span className="badge badge-primary">Ctrl K</span>
            </div>

            {/* Mock Body */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[260px]">
              {/* Mock Sidebar */}
              <div
                className="hidden md:block md:col-span-3 p-3.5 space-y-1 text-xs"
                style={{
                  background: "var(--bg-sunken)",
                  borderRight: "1px solid var(--border-subtle)",
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider px-2 mb-2" style={{ color: "var(--text-muted)" }}>
                  Spaces
                </div>
                {[
                  { label: "Overview", icon: Folder, active: false },
                  { label: "Angular", icon: FileText, active: true },
                  { label: "React", icon: FileText, active: false },
                  { label: "SQL & Postgres", icon: FileText, active: false },
                  { label: "Starred Notes", icon: Star, active: false },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 px-2 py-1.5 rounded"
                    style={{
                      background: item.active ? "var(--bg-selected)" : "transparent",
                      color: item.active ? "var(--accent)" : "var(--text-secondary)",
                      fontWeight: item.active ? 600 : 400,
                    }}
                  >
                    <item.icon className="w-3.5 h-3.5" />
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>

              {/* Mock Wiki Article */}
              <div className="md:col-span-9 p-5 sm:p-6" style={{ background: "var(--bg-base)" }}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="badge badge-primary">Episode 17</span>
                  <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    5 min read
                  </span>
                </div>
                <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                  State Management Patterns
                </h2>
                <p className="text-xs leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>
                  Keep predictable unidirectional data flow with clean store selectors, typed actions, and side-effect isolation.
                </p>
                <div
                  className="rounded-md overflow-hidden border text-[11px] font-mono"
                  style={{
                    background: "var(--code-bg)",
                    borderColor: "var(--border-default)",
                  }}
                >
                  <div
                    className="px-3 py-1.5 flex items-center justify-between text-[10px]"
                    style={{
                      background: "var(--code-header-bg)",
                      borderBottom: "1px solid var(--border-subtle)",
                      color: "var(--text-muted)",
                    }}
                  >
                    <span>TYPESCRIPT</span>
                    <span>Copy</span>
                  </div>
                  <pre className="p-3 m-0 overflow-x-auto" style={{ color: "var(--code-ink)" }}>
{`export const selectActiveNotes = createSelector(
  selectNotesState,
  (state) => state.items.filter((n) => !n.isTrash)
);`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Equal-Height Problem -> Solution Strip */}
      <section className="py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {problems.map((item, i) => (
            <div
              key={i}
              className="card p-4 flex flex-col justify-between gap-2.5 h-full"
            >
              <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {item.problem}
              </p>
              <p className="text-sm font-semibold flex items-start gap-2" style={{ color: "var(--text-primary)" }}>
                <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" style={{ color: "var(--success)" }} />
                <span>{item.solution}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section
        className="py-20 px-4 sm:px-6"
        style={{
          borderTop: "1px solid var(--border-subtle)",
          background: "var(--bg-sunken)",
        }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2
              className="font-bold tracking-tight mb-2.5"
              style={{ fontSize: "clamp(1.5rem, 3.5vw, 2.2rem)", color: "var(--text-primary)" }}
            >
              Built for focus & technical depth
            </h2>
            <p className="text-sm sm:text-base max-w-xl mx-auto" style={{ color: "var(--text-secondary)" }}>
              Everything you expect from a modern knowledge base, with zero bloat.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {features.map((feature, i) => (
              <div key={i} className="card p-5 flex flex-col gap-3">
                <div
                  className="w-9 h-9 rounded-md flex items-center justify-center"
                  style={{
                    background: "var(--accent-soft)",
                    border: "1px solid var(--accent-muted)",
                    color: "var(--accent)",
                  }}
                >
                  <feature.icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                    {feature.title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section
        className="py-20 px-4 sm:px-6 text-center"
        style={{ borderTop: "1px solid var(--border-subtle)" }}
      >
        <div className="max-w-xl mx-auto">
          <h2
            className="font-bold tracking-tight mb-2.5"
            style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", color: "var(--text-primary)" }}
          >
            Ready to organize your knowledge base?
          </h2>
          <p className="text-sm mb-7" style={{ color: "var(--text-secondary)" }}>
            Free to use, fast, and synced across your devices.
          </p>
          <Link to="/register" className="btn-primary inline-flex items-center gap-2 text-sm px-6 py-2.5">
            <span>Get started free</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="py-7 px-4 sm:px-6"
        style={{
          borderTop: "1px solid var(--border-subtle)",
          background: "var(--bg-sunken)",
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="NoteMaster" className="w-5 h-5 rounded object-cover" />
            <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              NoteMaster © {new Date().getFullYear()}
            </span>
          </div>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            A clean markdown wiki for developers, students, and writers.
          </p>
        </div>
      </footer>
    </div>
  );
}
