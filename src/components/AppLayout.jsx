import { useState, useEffect, useCallback } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import SpotlightModal from "./SpotlightModal";
import ShortcutsModal from "./ShortcutsModal";
import CreateFolderModal from "./CreateFolderModal";
import TabBar from "./TabBar";
import { ChevronUp } from "lucide-react";
import { useFolders } from "../contexts/FolderContext";

export default function AppLayout() {
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth >= 1024);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const {
    createModalState,
    closeCreateFolderModal,
    refreshFolders,
  } = useFolders();

  const toggleSidebar = useCallback(() => setSidebarOpen((prev) => !prev), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  // Global Keyboard Shortcuts: Ctrl+K, Ctrl+B, ?, Esc (mobile sidebar)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        // Don't hijack Ctrl+B inside textarea/editor where users expect bold
        const tag = document.activeElement?.tagName;
        if (tag === "TEXTAREA" || tag === "INPUT" || document.activeElement?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
        return;
      }

      if (
        e.key === "?" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) &&
        !document.activeElement?.isContentEditable
      ) {
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === "Escape" && sidebarOpen && !isDesktop) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen, isDesktop]);

  // Keep layout synced on viewport resize — auto-close sidebar when shrinking to mobile
  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop((prevDesktop) => {
        if (prevDesktop && !desktop) {
          setSidebarOpen(false);
        }
        return desktop;
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 160);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll on mobile sidebar overlay
  useEffect(() => {
    if (sidebarOpen && !isDesktop) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen, isDesktop]);

  const handleFolderCreated = useCallback(() => {
    closeCreateFolderModal();
    refreshFolders();
  }, [closeCreateFolderModal, refreshFolders]);

  const SIDEBAR_WIDTH = 256;
  const mainMargin = isDesktop && sidebarOpen ? `${SIDEBAR_WIDTH}px` : "0px";

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      {/* Fixed 52px Confluence Top Navigation Bar */}
      <Navbar
        onToggleSidebar={toggleSidebar}
        sidebarOpen={sidebarOpen}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Sunken Left Space Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isDesktop={isDesktop}
        width={SIDEBAR_WIDTH}
        onClose={closeSidebar}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Main Content Area */}
      <main
        className="min-h-[calc(100vh-52px)] transition-[margin-left] duration-200 ease-out"
        style={{
          marginLeft: mainMargin,
          paddingTop: "52px",
          position: "relative",
          zIndex: "var(--z-base)",
        }}
      >
        <TabBar />
        <Outlet />
      </main>

      {/* Scroll-To-Top Button */}
      {scrolled && (
        <button
          id="scroll-to-top-btn"
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 p-2 rounded-md transition-all duration-150 cursor-pointer"
          style={{
            zIndex: "var(--z-floating)",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-default)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-hover)",
          }}
          aria-label="Scroll to top"
          title="Back to top"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      )}

      {/* Global Modals (managed cleanly via state/context) */}
      <SpotlightModal
        isOpen={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
      />

      <ShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {createModalState.isOpen && (
        <CreateFolderModal
          parentId={createModalState.parentId}
          onClose={closeCreateFolderModal}
          onFolderCreated={handleFolderCreated}
        />
      )}
    </div>
  );
}
