import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function collectFiles(dir, exts = [".js", ".jsx", ".css", ".html"]) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

describe("Regression guards — UI, theme & code invariants", () => {
  it("REG-01: floating AppDownloadToast component is removed and unused", () => {
    assert.equal(fs.existsSync(path.join(ROOT, "src/components/AppDownloadToast.jsx")), false);
    assert.ok(!readRel("src/App.jsx").includes("AppDownloadToast"));
  });

  it("REG-02: NoteViewer & SharedContentView use standalone CodeBlock (no useState in pre renderer)", () => {
    for (const file of ["src/pages/NoteViewer.jsx", "src/pages/SharedContentView.jsx"]) {
      const src = readRel(file);
      assert.ok(src.includes("CodeBlock"), `${file} must use CodeBlock`);
      assert.ok(!src.includes("React.useState(false)"), `${file} must not call React.useState inside markdown renderer`);
    }
  });

  it("REG-03: prose containers disable Tailwind 65ch cap", () => {
    assert.ok(readRel("src/styles/markdown.css").includes("max-width: none !important"));
    for (const file of [
      "src/pages/NoteViewer.jsx",
      "src/pages/CreateNote.jsx",
      "src/pages/EditNote.jsx",
      "src/pages/SharedContentView.jsx",
    ]) {
      assert.ok(readRel(file).includes("max-w-none"), `${file} must set max-w-none on .prose`);
    }
  });

  it("REG-04: inline code literal backtick pseudo-elements are disabled", () => {
    const mdCss = readRel("src/styles/markdown.css");
    assert.ok(mdCss.includes("code::before"));
    assert.ok(mdCss.includes("content: none !important"));
  });

  it("REG-05: task-list checkboxes adapt via CSS tokens (no hardcoded #272220)", () => {
    const mdCss = readRel("src/styles/markdown.css");
    assert.ok(!mdCss.includes("#272220"));
    assert.ok(mdCss.includes("background-color: var(--bg-base)"));
  });

  it("REG-06: zero leftover orange/gold Ember Studio theme hexes anywhere in src/", () => {
    const banned = /#e09050|#f0a86a|#b8862e|#1a1614|224,\s*144,\s*80|Source Serif/i;
    const files = collectFiles(path.join(ROOT, "src"));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      assert.ok(!banned.test(content), `Found banned legacy theme string in ${path.relative(ROOT, file)}`);
    }
  });

  it("REG-07: GET /api/folders/:id filters trashed subfolders", () => {
    const foldersRoute = readRel("server/routes/folders.js");
    assert.ok(
      foldersRoute.includes("parentFolder: req.params.id, user: req.user._id, isTrash: { $ne: true }"),
      "GET /api/folders/:id must exclude trashed subfolders"
    );
  });

  it("REG-08: delete flows prune Recently viewed & open tabs", () => {
    for (const file of ["src/pages/FolderView.jsx", "src/pages/TrashView.jsx"]) {
      const src = readRel(file);
      assert.ok(src.includes("removeTabsByIds"), `${file} must remove closed/deleted tabs`);
      assert.ok(src.includes("removeRecentNotes"), `${file} must prune Recently viewed`);
    }
  });

  it("REG-09: index.css defines --border-focus and .btn-primary:disabled", () => {
    const css = readRel("src/index.css");
    assert.ok(css.includes("--border-focus:"));
    assert.ok(css.includes(".btn-primary:disabled"));
    assert.ok(css.includes("#1D2125"));
    assert.ok(css.includes("#579DFF"));
    assert.ok(css.includes("#0C66E4"));
  });

  it("REG-10: NoteViewer supports slide-over Outline drawer & centered 820px default column", () => {
    const nv = readRel("src/pages/NoteViewer.jsx");
    assert.ok(nv.includes("max-w-[820px]"));
    assert.ok(nv.includes("justify-center"));
    assert.ok(nv.includes("isDrawerTOC"));
  });

  it("REG-11: Home.jsx does not use brittle document.querySelector click hack", () => {
    const home = readRel("src/pages/Home.jsx");
    assert.ok(!home.includes("document.querySelector('[title=\"Create folder\"]')"));
    assert.ok(home.includes("openCreateFolderModal"));
  });

  it("REG-12: mobile horizontal overflow guards exist for code blocks", () => {
    const css = readRel("src/index.css");
    const nv = readRel("src/pages/NoteViewer.jsx");
    assert.ok(css.includes("overflow-x: clip"));
    assert.ok(css.includes("max-width: 100%"));
    assert.ok(nv.includes("overflow-x-clip"));
  });

  it("BrandLogo SVG component and adaptive SVG favicon are wired", () => {
    assert.ok(fs.existsSync(path.join(ROOT, "src/components/BrandLogo.jsx")));
    assert.ok(fs.existsSync(path.join(ROOT, "public/favicon.svg")));
    assert.ok(readRel("index.html").includes("/favicon.svg"));
    assert.ok(readRel("src/components/Navbar.jsx").includes("BrandLogo"));
  });
});
