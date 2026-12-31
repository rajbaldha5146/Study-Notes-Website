import { describe, it } from "node:test";
import assert from "node:assert/strict";

const API_BASE = (
  process.env.TEST_API_URL || "https://study-notes-website.vercel.app/api"
).replace(/\/+$/, "");

async function req(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, headers: res.headers, body };
}

describe(`Backend API live non-destructive checks (${API_BASE})`, () => {
  it("BE-SYS-01: GET /health returns 200 and success: true", async () => {
    const { status, body } = await req("/health");
    assert.equal(status, 200);
    assert.equal(body?.success, true);
  });

  it("BE-AUTH-08: POST /auth/login rejects missing credentials with 400", async () => {
    const { status, body } = await req("/auth/login", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(status, 400);
    assert.equal(body?.success, false);
  });

  it("BE-AUTH-06: POST /auth/login rejects invalid credentials with 401", async () => {
    const { status, body } = await req("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "nonexistent-qa-check@example.invalid",
        password: "wrong-password",
      }),
    });
    assert.equal(status, 401);
    assert.equal(body?.success, false);
  });

  it("BE-AUTH-02: POST /auth/register rejects empty body with 400", async () => {
    const { status } = await req("/auth/register", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(status, 400);
  });

  it("BE-AUTH-12: POST /auth/forgot-password rejects empty body with 400", async () => {
    const { status } = await req("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(status, 400);
  });

  it("BE-AUTH-13: POST /auth/reset-password rejects invalid token with 400", async () => {
    const { status } = await req("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token: "invalid-token", password: "newpassword123" }),
    });
    assert.equal(status, 400);
  });

  it("BE-SEC-01: protected routes reject unauthenticated requests", async () => {
    const endpoints = [
      "/auth/me",
      "/auth/tabs",
      "/notes",
      "/notes/favorites",
      "/notes/trash",
      "/folders",
      "/folders/tree",
    ];
    for (const ep of endpoints) {
      const { status } = await req(ep);
      assert.ok(
        status === 401 || status === 403,
        `${ep} should return 401/403 without token, got ${status}`
      );
    }
  });

  it("BE-SEC-03: protected routes reject tampered JWT", async () => {
    const { status } = await req("/notes", {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.ok(status === 401 || status === 403, `Expected 401/403, got ${status}`);
  });

  it("BE-SHAR-07: GET /shares/:shareId returns 404 for unknown share", async () => {
    const { status } = await req("/shares/nonexistent-qa-share-id-000");
    assert.equal(status, 404);
  });
});

// Optional full CRUD lifecycle test — ONLY runs when dedicated QA credentials are supplied
const TEST_EMAIL = process.env.TEST_EMAIL;
const TEST_PASSWORD = process.env.TEST_PASSWORD;

describe(
  "Backend API authenticated CRUD lifecycle (opt-in via TEST_EMAIL & TEST_PASSWORD)",
  { skip: !(TEST_EMAIL && TEST_PASSWORD) ? "Set TEST_EMAIL and TEST_PASSWORD for a dedicated QA account to run CRUD tests" : false },
  () => {
    it("runs full folder -> note -> edit -> favorite -> share -> trash -> restore -> purge flow", async () => {
      const login = await req("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
      });
      assert.equal(login.status, 200);
      const token = login.body.data.token;
      const auth = { Authorization: `Bearer ${token}` };

      // 1. Create folder
      const folderRes = await req("/folders", {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ name: "[AUTO QA] Space", icon: "🧪", color: "#0C66E4" }),
      });
      assert.equal(folderRes.status, 201);
      const folderId = folderRes.body._id;

      // 2. Create note
      const noteRes = await req("/notes", {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          title: "[AUTO QA] Note",
          content: "# Hello\n\nTest content with `code`.",
          folder: folderId,
        }),
      });
      assert.equal(noteRes.status, 201);
      const noteId = noteRes.body._id;

      // 3. Edit note
      const editRes = await req(`/notes/${noteId}`, {
        method: "PUT",
        headers: auth,
        body: JSON.stringify({
          title: "[AUTO QA] Note v2",
          content: "# Updated\n\nUpdated body.",
        }),
      });
      assert.equal(editRes.status, 200);

      // 4. Toggle favorite on & off
      const favOn = await req(`/notes/${noteId}/favorite`, { method: "PATCH", headers: auth });
      assert.equal(favOn.status, 200);
      assert.equal(favOn.body.isFavorite, true);
      const favOff = await req(`/notes/${noteId}/favorite`, { method: "PATCH", headers: auth });
      assert.equal(favOff.body.isFavorite, false);

      // 5. Create share, read publicly, revoke
      const shareRes = await req("/shares", {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ type: "note", resourceId: noteId }),
      });
      assert.equal(shareRes.status, 201);
      const shareId = shareRes.body.share.shareId;
      const publicRead = await req(`/shares/${shareId}`);
      assert.equal(publicRead.status, 200);
      const revokeRes = await req(`/shares/${shareId}`, { method: "DELETE", headers: auth });
      assert.equal(revokeRes.status, 200);

      // 6. Soft-delete, verify in trash, restore, then permanently delete note & folder
      const delRes = await req(`/notes/${noteId}`, { method: "DELETE", headers: auth });
      assert.equal(delRes.status, 200);
      const restoreRes = await req(`/notes/${noteId}/restore`, { method: "PATCH", headers: auth });
      assert.equal(restoreRes.status, 200);
      const permRes = await req(`/notes/${noteId}/permanent`, { method: "DELETE", headers: auth });
      assert.equal(permRes.status, 200);
      const delFolderRes = await req(`/folders/${folderId}`, { method: "DELETE", headers: auth });
      assert.equal(delFolderRes.status, 200);
    });
  }
);
