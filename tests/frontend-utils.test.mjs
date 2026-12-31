import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Provide lightweight localStorage mock for Node environment
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, val) => store.set(key, String(val)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};

import {
  stripMarkdown,
  calculateReadingTime,
  extractHeadings,
  getRecentNotes,
  addRecentNote,
  removeRecentNotes,
  removeRecentNotesByFolder,
  getFavoriteNoteIds,
  toggleFavoriteNoteId,
  formatRelativeTime,
} from "../src/utils/markdownHelpers.js";
import { sanitizeMarkdown, sanitizeName } from "../src/utils/sanitize.js";
import {
  prepareMarkdownForSpeech,
  chunkTextForSpeech,
} from "../src/utils/speechUtils.js";
import { NOTE_TEMPLATES } from "../src/utils/noteTemplates.js";

describe("markdownHelpers — stripMarkdown", () => {
  it("returns empty string for falsy inputs", () => {
    assert.equal(stripMarkdown(""), "");
    assert.equal(stripMarkdown(null), "");
    assert.equal(stripMarkdown(undefined), "");
  });

  it("strips frontmatter, fenced code blocks, HTML tags, and markdown formatting", () => {
    const md = `---
title: Demo
tags: [a, b]
---
# Main Heading
This is **bold**, *italic*, ~~deleted~~, <mark>highlighted</mark>, and \`inline\`.
> quoted text
- [x] Done task
- [ ] Open task
[Click here](https://example.com)
![Diagram](https://example.com/a.png)
\`\`\`js
const secret = 42;
\`\`\`
`;
    const result = stripMarkdown(md);
    assert.ok(!result.includes("---"), "frontmatter should be removed");
    assert.ok(!result.includes("secret"), "code block body should be removed");
    assert.ok(!result.includes("<mark>"), "HTML tags should be removed");
    assert.ok(!result.includes("~~"), "strikethrough markers should be removed");
    assert.ok(!result.includes("`"), "inline code backticks should be removed");
    assert.ok(!result.includes("[x]"), "task checkbox syntax should be removed");
    assert.ok(!result.includes("https://"), "link URLs should be stripped");
    assert.ok(result.includes("Main Heading"));
    assert.ok(result.includes("bold"));
    assert.ok(result.includes("highlighted"));
    assert.ok(result.includes("Click here"));
  });

  it("strips mid-line ### headings from pre-collapsed snippets (regression)", () => {
    const result = stripMarkdown("Module 12 Real-World Practices ### 100 Interview Questions");
    assert.ok(!result.includes("###"));
    assert.equal(result, "Module 12 Real-World Practices 100 Interview Questions");
  });
});

describe("markdownHelpers — calculateReadingTime", () => {
  it("handles empty content safely", () => {
    assert.deepEqual(calculateReadingTime(""), {
      words: 0,
      chars: 0,
      minutes: 0,
      text: "0 min read",
    });
  });

  it("calculates words and rounds up reading time at 200 WPM", () => {
    const content = Array(450).fill("word").join(" ");
    const stats = calculateReadingTime(content);
    assert.equal(stats.words, 450);
    assert.equal(stats.minutes, 3);
    assert.equal(stats.text, "3 min read");
  });
});

describe("markdownHelpers — extractHeadings", () => {
  it("extracts H1-H4 headings and ignores headings inside fenced code blocks", () => {
    const md = `# Intro
## Key **Concepts**
\`\`\`bash
# comment inside bash block should be ignored
echo hi
\`\`\`
### Sub <mark>Topic</mark>
#### Detail
##### Level 5 ignored`;

    const headings = extractHeadings(md);
    assert.equal(headings.length, 4);
    assert.deepEqual(headings[0], { id: "intro", text: "Intro", level: 1 });
    assert.deepEqual(headings[1], { id: "key-concepts", text: "Key Concepts", level: 2 });
    assert.deepEqual(headings[2], { id: "sub-topic", text: "Sub Topic", level: 3 });
    assert.deepEqual(headings[3], { id: "detail", text: "Detail", level: 4 });
  });
});

describe("markdownHelpers — recent notes & pruning (regression REG-08)", () => {
  beforeEach(() => localStorage.clear());

  it("stores up to 8 deduplicated recent notes and strips markdown excerpts", () => {
    for (let i = 1; i <= 10; i++) {
      addRecentNote({
        _id: `note-${i}`,
        title: `Note ${i}`,
        content: `### Heading ${i} **body**`,
        folder: { _id: i <= 5 ? "folder-a" : "folder-b", name: "Space" },
      });
    }
    const recent = getRecentNotes();
    assert.equal(recent.length, 8);
    assert.equal(recent[0]._id, "note-10");
    assert.ok(!recent[0].excerpt.includes("###"));
    assert.ok(!recent[0].excerpt.includes("**"));
  });

  it("removes deleted note IDs and entire folders from Recently viewed", () => {
    addRecentNote({ _id: "n1", title: "A", content: "hi", folder: { _id: "f1", name: "F1" } });
    addRecentNote({ _id: "n2", title: "B", content: "hi", folder: { _id: "f1", name: "F1" } });
    addRecentNote({ _id: "n3", title: "C", content: "hi", folder: { _id: "f2", name: "F2" } });

    removeRecentNotes("n3");
    assert.equal(getRecentNotes().some((n) => n._id === "n3"), false);

    removeRecentNotesByFolder("f1");
    assert.equal(getRecentNotes().length, 0);
  });

  it("toggles legacy localStorage favorite IDs cleanly", () => {
    assert.deepEqual(getFavoriteNoteIds(), []);
    assert.equal(toggleFavoriteNoteId("n1"), true);
    assert.deepEqual(getFavoriteNoteIds(), ["n1"]);
    assert.equal(toggleFavoriteNoteId("n1"), false);
    assert.deepEqual(getFavoriteNoteIds(), []);
  });
});

describe("markdownHelpers — formatRelativeTime", () => {
  it("formats recent timestamps accurately", () => {
    const now = Date.now();
    assert.equal(formatRelativeTime(new Date(now - 10_000)), "Just now");
    assert.equal(formatRelativeTime(new Date(now - 5 * 60_000)), "5m ago");
    assert.equal(formatRelativeTime(new Date(now - 3 * 3600_000)), "3h ago");
    assert.equal(formatRelativeTime(new Date(now - 2 * 86400_000)), "2d ago");
    assert.equal(formatRelativeTime(""), "");
  });
});

describe("sanitize utilities", () => {
  it("sanitizeMarkdown removes <script> and javascript: protocols while preserving markdown", () => {
    const dirty = `# Safe Title\n<script>alert('xss')</script>\n[bad](javascript:alert(1))\n\`\`\`js\nconst a = 1;\n\`\`\``;
    const clean = sanitizeMarkdown(dirty);
    assert.ok(!clean.toLowerCase().includes("<script"));
    assert.ok(!clean.toLowerCase().includes("javascript:"));
    assert.ok(clean.includes("# Safe Title"));
    assert.ok(clean.includes("const a = 1;"));
  });

  it("sanitizeName trims, removes invalid filename chars, and caps at 200 chars", () => {
    assert.equal(sanitizeName('  React: <Hooks>? / "Guide"*  '), "React Hooks  Guide");
    assert.equal(sanitizeName("a".repeat(250)).length, 200);
    assert.equal(sanitizeName(""), "");
  });
});

describe("speechUtils", () => {
  it("strips markdown symbols, code blocks, and URLs for natural speech", () => {
    const output = prepareMarkdownForSpeech(
      "### React Hooks",
      `## Overview\nVisit https://react.dev for **docs**.\n\`\`\`js\nconst x = 1;\n\`\`\`\n- [x] Done`
    );
    assert.ok(!output.includes("###"));
    assert.ok(!output.includes("**"));
    assert.ok(!output.includes("https://"));
    assert.ok(!output.includes("const x = 1"));
    assert.ok(output.includes("React Hooks"));
    assert.ok(output.includes("Overview"));
    assert.ok(output.includes("docs"));
  });

  it("chunks long text into segments respecting maxChunkLength", () => {
    const longText = Array(15).fill("This is a clear test sentence for reading aloud.").join(" ");
    const chunks = chunkTextForSpeech(longText, 160);
    assert.ok(chunks.length >= 3);
    for (const chunk of chunks) {
      assert.ok(chunk.length <= 160, `Chunk exceeded max length: ${chunk.length}`);
    }
  });
});

describe("NOTE_TEMPLATES integrity", () => {
  it("contains unique IDs and valid required fields", () => {
    assert.ok(Array.isArray(NOTE_TEMPLATES) && NOTE_TEMPLATES.length >= 4);
    const ids = new Set();
    for (const tmpl of NOTE_TEMPLATES) {
      assert.ok(tmpl.id && !ids.has(tmpl.id));
      ids.add(tmpl.id);
      assert.equal(typeof tmpl.name, "string");
      assert.equal(typeof tmpl.icon, "string");
      assert.equal(typeof tmpl.content, "string");
    }
  });
});
