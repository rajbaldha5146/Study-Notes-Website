import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateNote,
  validateFolder,
  validateObjectId,
} from "../server/middleware/validation.js";
import { errorHandler, notFound } from "../server/middleware/errorHandler.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("backend middleware — validateNote", () => {
  it("passes valid POST note payload and trims title", () => {
    const req = {
      method: "POST",
      body: {
        title: "  My Note  ",
        content: "# Hello\nBody",
        folder: "6ac7ad5619ab3b0cf8b73635",
      },
    };
    const res = createMockRes();
    let calledNext = false;
    validateNote(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);
    assert.equal(req.body.title, "My Note");
  });

  it("rejects POST note missing title, content, and folder", () => {
    const req = { method: "POST", body: {} };
    const res = createMockRes();
    let calledNext = false;
    validateNote(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.errors.length, 3);
  });

  it("allows PUT note update without folder ID", () => {
    const req = {
      method: "PUT",
      body: { title: "Updated", content: "New content" },
    };
    const res = createMockRes();
    let calledNext = false;
    validateNote(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);
  });

  it("rejects note title longer than 200 characters", () => {
    const req = {
      method: "POST",
      body: { title: "x".repeat(201), content: "ok", folder: "6ac7ad5619ab3b0cf8b73635" },
    };
    const res = createMockRes();
    validateNote(req, res, () => {});
    assert.equal(res.statusCode, 400);
  });
});

describe("backend middleware — validateFolder", () => {
  it("passes valid folder payload and sanitizes scripts from name/description", () => {
    const req = {
      body: {
        name: '  Space <script>alert(1)</script> ',
        description: 'Desc onclick="evil()"',
        color: "#0C66E4",
        icon: "📁",
      },
    };
    const res = createMockRes();
    let calledNext = false;
    validateFolder(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);
    assert.ok(!req.body.name.includes("<script"));
    assert.ok(!req.body.description.includes("onclick"));
  });

  it("rejects invalid hex color code and missing folder name", () => {
    const req = { body: { name: "", color: "not-a-hex" } };
    const res = createMockRes();
    validateFolder(req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.errors.length, 2);
  });
});

describe("backend middleware — validateObjectId", () => {
  it("accepts valid 24-char hex MongoDB ObjectId", () => {
    const req = { params: { id: "6ac7ad5619ab3b0cf8b73635" } };
    const res = createMockRes();
    let calledNext = false;
    validateObjectId("id")(req, res, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);
  });

  it("rejects malformed ObjectId with 400", () => {
    const req = { params: { id: "invalid-id" } };
    const res = createMockRes();
    validateObjectId("id")(req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, "Invalid id format");
  });
});

describe("backend middleware — errorHandler & notFound", () => {
  it("notFound forwards 404 error to next", () => {
    const req = { originalUrl: "/api/nope" };
    let captured;
    notFound(req, {}, (err) => {
      captured = err;
    });
    assert.equal(captured.statusCode, 404);
    assert.ok(captured.message.includes("/api/nope"));
  });

  it("errorHandler maps CastError, duplicate key, and JWT errors properly", () => {
    const res1 = createMockRes();
    errorHandler({ name: "CastError" }, {}, res1, () => {});
    assert.equal(res1.statusCode, 400);

    const res2 = createMockRes();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, res2, () => {});
    assert.equal(res2.statusCode, 400);
    assert.equal(res2.body.message, "email already exists");

    const res3 = createMockRes();
    errorHandler({ name: "JsonWebTokenError" }, {}, res3, () => {});
    assert.equal(res3.statusCode, 401);

    const res4 = createMockRes();
    errorHandler({ name: "TokenExpiredError" }, {}, res4, () => {});
    assert.equal(res4.statusCode, 401);
  });
});
