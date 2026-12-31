# NoteMaster — Manual Test Cases (Backend + Frontend)

A complete, reusable manual QA & regression test suite covering every API endpoint, UI screen, keyboard shortcut, modal, theme mode, mobile viewport, and previously fixed bug.

> **Safety Rule:** Always create an isolated test space (e.g., `[QA TEST] Space`) and test notes (e.g., `[QA TEST] Note`) when running destructive tests (Edit, Delete, Trash, Restore, Purge, Share/Revoke). **Never modify or delete real user notes.** Clean up only `[QA TEST]` items at the end.

**Environments**
- Frontend (Local): `http://localhost:5173`
- Backend API (Local): `http://localhost:5000/api`
- Deployed: `https://study-notes-website.vercel.app` (API: `/api`)

**Test Run Metadata**
| Field | Value |
|-------|-------|
| Date | `____-__-__` |
| Branch / Commit | `________________` |
| Tester | `________________` |
| Browser & Viewport | `________________` |

---

## Quick 10-Minute Smoke Checklist (Run After Small Changes)

- [ ] `GET /api/health` returns `200` with `success: true`
- [ ] Login succeeds and redirects to `/app`
- [ ] Theme toggle switches cleanly between **Light** (`#FFFFFF` / `#0C66E4`) and **Dark** (`#1D2125` / `#579DFF`) with zero console errors
- [ ] Create `[QA TEST]` space + `[QA TEST]` markdown note (with heading, inline code, fenced code block, checkbox, table)
- [ ] Open note: centered `820px` reading column, inline code has **no literal backticks**, `Copy` flips to `Copied`, width toggle works
- [ ] Edit note via `Ctrl+S`, verify changes persist on refresh
- [ ] Star / unstar note, verify `Starred Notes` count updates
- [ ] Delete note -> confirm tab closes -> restore from Trash -> permanently purge `[QA TEST]` note & space
- [ ] Resize to `390×844` mobile: no horizontal overflow on Dashboard or Note Viewer; `Esc` closes sidebar drawer
- [ ] `npm run build` succeeds cleanly

---

## Part 1: Backend API Test Cases (`server/`)

> Tip: Use Postman, Thunder Client, Insomnia, or `curl`. Set `BASE_URL=http://localhost:5000/api` and store `TOKEN` from Login (`Authorization: Bearer <TOKEN>`).

### 1.1 Health, CORS & Error Handling

| ID | Method & Endpoint | Steps / Payload | Expected Result | Status |
|----|-------------------|-----------------|-----------------|--------|
| BE-SYS-01 | `GET /api/health` | Send request with no auth header | `200 OK`, `{ success: true, message: "Server is running!", timestamp }` | [ ] |
| BE-SYS-02 | `GET /api/unknown-route` | Send unauthenticated request | `404` or SPA fallback (non-`/api` serves `index.html`) | [ ] |
| BE-SYS-03 | CORS preflight `OPTIONS /api/notes` | Send `Origin: http://localhost:5173` | Allowed; includes `Access-Control-Allow-Origin` & `Authorization` header | [ ] |
| BE-SYS-04 | CORS blocked origin | Send `Origin: https://evil.example.com` | Blocked with CORS error (`Not allowed by CORS`) | [ ] |
| BE-SYS-05 | Large JSON payload | `POST /api/notes` with ~1 MB markdown body | Accepted (`50mb` JSON limit configured) | [ ] |

### 1.2 Authentication & Tabs Persistence (`/api/auth`)

| ID | Method & Endpoint | Steps / Payload | Expected Result | Status |
|----|-------------------|-----------------|-----------------|--------|
| BE-AUTH-01 | `POST /api/auth/register` | Valid `{ name, email, password: "password123" }` (fresh test email) | `201 Created`, `success: true`, returns `data.token` & `data.user` (auto-verified, no password leaked) | [ ] |
| BE-AUTH-02 | `POST /api/auth/register` | Missing `name` / `email` / `password` | `400 Bad Request`, `"All fields are required"` | [ ] |
| BE-AUTH-03 | `POST /api/auth/register` | Short password (`"123"`) | `400 Bad Request`, `"Password must be at least 6 characters long"` | [ ] |
| BE-AUTH-04 | `POST /api/auth/register` | Duplicate email | `400 Bad Request`, `"User with this email already exists"` | [ ] |
| BE-AUTH-05 | `POST /api/auth/login` | Valid credentials | `200 OK`, returns `data.token` (7d JWT) & `data.user` incl. `openTabs` | [ ] |
| BE-AUTH-06 | `POST /api/auth/login` | Wrong password | `401 Unauthorized`, `"Invalid email or password"` | [ ] |
| BE-AUTH-07 | `POST /api/auth/login` | Unknown email | `401 Unauthorized`, `"Invalid email or password"` | [ ] |
| BE-AUTH-08 | `POST /api/auth/login` | Missing email or password | `400 Bad Request`, `"Email and password are required"` | [ ] |
| BE-AUTH-09 | `GET /api/auth/me` | Valid Bearer token | `200 OK`, returns current user profile & `openTabs` | [ ] |
| BE-AUTH-10 | `GET /api/auth/me` | No token / malformed token | `401 Unauthorized` / `403 Forbidden` | [ ] |
| BE-AUTH-11 | `POST /api/auth/forgot-password` | Unknown email | `200 OK`, generic message (does NOT leak account existence) | [ ] |
| BE-AUTH-12 | `POST /api/auth/forgot-password` | Empty body | `400 Bad Request`, `"Email is required"` | [ ] |
| BE-AUTH-13 | `POST /api/auth/reset-password` | Invalid/expired token | `400 Bad Request`, `"Invalid or expired reset token"` | [ ] |
| BE-AUTH-14 | `POST /api/auth/reset-password` | Short password (`< 6`) | `400 Bad Request`, length validation message | [ ] |
| BE-AUTH-15 | `GET /api/auth/tabs` | Valid token | `200 OK`, `{ success: true, tabs: [...] }` | [ ] |
| BE-AUTH-16 | `PUT /api/auth/tabs` | Valid `{ tabs: [{ id, title, path, isPinned }] }` | `200 OK`, persists & returns sanitized tabs | [ ] |
| BE-AUTH-17 | `PUT /api/auth/tabs` | Pass 35 tabs | `200 OK`, capped at **30 tabs** max | [ ] |
| BE-AUTH-18 | `PUT /api/auth/tabs` | `{ tabs: "not-an-array" }` | `400 Bad Request`, `"Tabs must be an array"` | [ ] |
| BE-AUTH-19 | `POST /api/auth/logout` | Valid token | `200 OK`, `{ success: true, message: "Logged out successfully" }` | [ ] |

### 1.3 Spaces / Folders (`/api/folders`)

| ID | Method & Endpoint | Steps / Payload | Expected Result | Status |
|----|-------------------|-----------------|-----------------|--------|
| BE-FOLD-01 | `GET /api/folders` | Authenticated | `200 OK`, returns only user's non-trashed folders (`isTrash !== true`) with accurate `noteCount` | [ ] |
| BE-FOLD-02 | `GET /api/folders/tree` | Authenticated | `200 OK`, nested `children[]` tree with `noteCount`, excluding trashed folders & trashed notes | [ ] |
| BE-FOLD-03 | `POST /api/folders` | `{ name: "[QA TEST] Space", icon: "📁", color: "#0C66E4" }` | `201 Created`, returns saved folder with `user` set | [ ] |
| BE-FOLD-04 | `POST /api/folders` | Subfolder with `parentFolder: <parentId>` | `201 Created`, appears under parent's `children[]` in `/tree` | [ ] |
| BE-FOLD-05 | `POST /api/folders` | Missing required `name` | `400 Bad Request` validation error | [ ] |
| BE-FOLD-06 | `GET /api/folders/:id` | Valid active folder ID | `200 OK`, `{ folder, notes, subfolders }` — **only non-trashed subfolders** (`isTrash !== true`) | [ ] |
| BE-FOLD-07 | `GET /api/folders/:id` | Parent containing 1 active + 1 trashed subfolder | `subfolders` length equals active count in `/tree` (regression for Angular 1 vs 2 bug) | [ ] |
| BE-FOLD-08 | `GET /api/folders/:id` | Another user's folder ID | `404 Not Found` (strict user isolation) | [ ] |
| BE-FOLD-09 | `GET /api/folders/:id/search?q=term` | Query matching title or content | `200 OK`, returns only active matching notes inside that folder | [ ] |
| BE-FOLD-10 | `PUT /api/folders/:id` | Rename / change color / icon | `200 OK`, updated folder returned | [ ] |
| BE-FOLD-11 | `PATCH /api/folders/reorder` | `{ folderOrders: [{ id, order: 0 }, { id, order: 1 }] }` | `200 OK`, `{ success: true }`, new order reflected on next `GET /tree` | [ ] |
| BE-FOLD-12 | `PATCH /api/folders/reorder` | Non-array `folderOrders` | `400 Bad Request`, `"folderOrders must be an array"` | [ ] |
| BE-FOLD-13 | `DELETE /api/folders/:id` | Delete `[QA TEST]` parent folder with subfolder + note | `200 OK`; recursively sets `isTrash: true` on parent, subfolders, and contained notes | [ ] |
| BE-FOLD-14 | `DELETE /api/folders/:invalidId` | Non-ObjectId (`"abc"`) | `400 Bad Request` from `validateObjectId` | [ ] |

### 1.4 Notes, Favorites, Search & Trash (`/api/notes`)

| ID | Method & Endpoint | Steps / Payload | Expected Result | Status |
|----|-------------------|-----------------|-----------------|--------|
| BE-NOTE-01 | `GET /api/notes?page=1&limit=20` | Authenticated | `200 OK`, `{ notes, pagination: { page, limit, total, pages } }`, excludes trashed notes | [ ] |
| BE-NOTE-02 | `GET /api/notes?search=keyword` | Case-insensitive search | `200 OK`, matches title or content, excludes trashed notes | [ ] |
| BE-NOTE-03 | `GET /api/notes/search/global?q=heading` | Match markdown heading (`## Heading`) or title | `200 OK`, returns `results[]` with `matchedHeadings` & `titleMatch` | [ ] |
| BE-NOTE-04 | `GET /api/notes/search/global?q=` | Empty query | `200 OK`, `{ results: [] }` | [ ] |
| BE-NOTE-05 | `POST /api/notes` | `{ title, content, folder }` | `201 Created`, returns saved note | [ ] |
| BE-NOTE-06 | `POST /api/notes` | Missing `title` or `content` | `400 Bad Request` validation error | [ ] |
| BE-NOTE-07 | `GET /api/notes/:id` | Valid note ID | `200 OK`, note with populated `folder { name, icon, color }` | [ ] |
| BE-NOTE-08 | `GET /api/notes/:id` | Invalid ObjectId / missing / other user's note | `400` (invalid ID) or `404` (not found / isolated) | [ ] |
| BE-NOTE-09 | `PUT /api/notes/:id` | Update `title`, `content`, and/or move `folder` | `200 OK`, updated note persisted | [ ] |
| BE-NOTE-10 | `PATCH /api/notes/:id/favorite` | Call twice on test note | First: `isFavorite: true`; second: `isFavorite: false` | [ ] |
| BE-NOTE-11 | `GET /api/notes/favorites` | Authenticated | `200 OK`, returns only non-trashed starred notes with populated `folder` | [ ] |
| BE-NOTE-12 | `DELETE /api/notes/:id` | Soft-delete test note | `200 OK`, `"Note moved to trash"`; sets `isTrash: true`, `deletedAt` | [ ] |
| BE-NOTE-13 | `GET /api/notes/trash` | After soft-delete | `200 OK`, trashed note appears with populated `folder`, sorted by `deletedAt` desc | [ ] |
| BE-NOTE-14 | `PATCH /api/notes/:id/restore` | Restore test note whose folder was trashed | `200 OK`; note restored AND original parent folder auto-restored (`isTrash: false`) | [ ] |
| BE-NOTE-15 | `POST /api/notes/trash/restore-bulk` | `{ ids: [id1, id2] }` | `200 OK`, restores all listed notes & ensures valid active folders | [ ] |
| BE-NOTE-16 | `POST /api/notes/trash/restore-bulk` | `{ ids: [] }` | `400 Bad Request`, `"ids array is required"` | [ ] |
| BE-NOTE-17 | `POST /api/notes/trash/delete-bulk` | `{ ids: [testId] }` | `200 OK`, permanently removes documents from DB | [ ] |
| BE-NOTE-18 | `DELETE /api/notes/:id/permanent` | Valid test note ID | `200 OK`, note deleted permanently; subsequent `GET` returns `404` | [ ] |
| BE-NOTE-19 | `DELETE /api/notes/trash/empty` | *(Run only on dedicated test account!)* | `200 OK`, permanently deletes all trashed notes for user | [ ] |

### 1.5 Public Sharing (`/api/shares`)

| ID | Method & Endpoint | Steps / Payload | Expected Result | Status |
|----|-------------------|-----------------|-----------------|--------|
| BE-SHAR-01 | `POST /api/shares` | `{ type: "note", resourceId: <testNoteId> }` | `201 Created`, returns `{ shareId, shareUrl, type, createdAt }` | [ ] |
| BE-SHAR-02 | `POST /api/shares` | Call again for same resource | `201`, returns existing active share (idempotent) | [ ] |
| BE-SHAR-03 | `POST /api/shares` | `{ type: "folder", resourceId: <testFolderId> }` | `201 Created`, folder share created | [ ] |
| BE-SHAR-04 | `POST /api/shares` | Invalid `type` (`"file"`) or invalid `resourceId` | `400 Bad Request` | [ ] |
| BE-SHAR-05 | `POST /api/shares` | Another user's `resourceId` | `404 Not Found` | [ ] |
| BE-SHAR-06 | `GET /api/shares/resource/note/:id` | Shared vs unshared note | `200 OK`, `isShared: true` (with `share`) or `isShared: false` | [ ] |
| BE-SHAR-07 | `GET /api/shares/:shareId` | **No auth header** (public read) | `200 OK`, returns owner name & read-only note/folder content | [ ] |
| BE-SHAR-08 | `POST /api/shares/:shareId/save` | Authenticated, note share, valid `destinationFolderId` | `200 OK`, creates independent copy in user's folder | [ ] |
| BE-SHAR-09 | `POST /api/shares/:shareId/save` | Note share, missing/invalid `destinationFolderId` | `400 Bad Request` | [ ] |
| BE-SHAR-10 | `POST /api/shares/:shareId/save` | Folder share, `destinationFolderId: null` | `200 OK`, copies folder structure & notes at root level | [ ] |
| BE-SHAR-11 | `DELETE /api/shares/:shareId` | Non-owner authenticated user | `403 Forbidden`, `"You can only manage your own shares"` | [ ] |
| BE-SHAR-12 | `DELETE /api/shares/:shareId` | Owner revokes share | `200 OK`; subsequent `GET /:shareId` returns `404` | [ ] |
| BE-SHAR-13 | `DELETE /api/shares/:shareId` | Owner revokes already-revoked share | `410 Gone`, `"This share link is no longer active"` | [ ] |

### 1.6 Security & Isolation

| ID | Check | Expected Result | Status |
|----|-------|-----------------|--------|
| BE-SEC-01 | Access any `/api/notes`, `/api/folders`, `/api/auth/me`, `/api/auth/tabs` without token | Rejected (`401`/`403`) | [ ] |
| BE-SEC-02 | User A tries to `GET`/`PUT`/`DELETE` User B's note/folder | Rejected (`404` — no cross-account leakage) | [ ] |
| BE-SEC-03 | Invalid/tampered JWT signature | Rejected (`401`/`403`) | [ ] |
| BE-SEC-04 | MongoDB regex injection in `/api/notes/search/global?q=(.*)+` | Escaped safely, no crash or 500 | [ ] |

---

## Part 2: Frontend Manual Test Cases (`src/`)

### 2.1 Public Pages & Authentication (`/`, `/login`, `/register`, `/download`)

| ID | Route / Flow | Steps | Expected Result | Status |
|----|--------------|-------|-----------------|--------|
| FE-PUB-01 | Landing Page `/` (Dark) | Open `/` unauthenticated in Dark Mode | Cool slate surfaces (`#1D2125` / `#161A1D`), Atlassian Blue (`#579DFF`), Open Wiki Book SVG logo, **zero orange/gold**, **no floating APK toast**, equal-height 3 comparison cards, HTML/CSS workspace preview renders | [ ] |
| FE-PUB-02 | Landing Page `/` (Light) | Click Sun/Moon toggle in navbar & scroll down | Crisp `#FFFFFF` canvas, `#F1F2F4` sunken sections, `#0C66E4` blue, **frosted light navbar** (no dark leak) | [ ] |
| FE-PUB-03 | Favicon check | Inspect browser tab | Crisp adaptive Open Wiki Book SVG favicon (`/favicon.svg`) | [ ] |
| FE-PUB-04 | Login `/login` | Verify UI + click password eye toggle | High-contrast labels, `← Back to home` link, password visibility toggles `password` ↔ `text` with dynamic `aria-label` | [ ] |
| FE-PUB-05 | Login error handling | Submit wrong password | Error toast appears, no reload, user stays on `/login` | [ ] |
| FE-PUB-06 | Login success | Submit valid credentials | Redirects to `/app` (or pending `/share/:id` if redirected from share link) | [ ] |
| FE-PUB-07 | Register `/register` | Type continuously in each field + submit invalid/mismatched passwords | **No focus loss on typing** (regression for `FieldInput` remount bug); inline validation messages show clearly | [ ] |
| FE-PUB-08 | Mobile App page `/download` | Test Light & Dark Mode + `Copy link` button | QR card clean, `Download APK` & `Copy link` work, numbered step badges (`1`–`3`) have sharp contrast in both themes | [ ] |
| FE-PUB-09 | Route guards | Visit `/app` logged out; visit `/login` logged in | `/app` redirects to `/login`; `/login` redirects to `/app` | [ ] |

### 2.2 Global App Shell (Navbar, Sidebar, TabBar, Theme)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-NAV-01 | Topbar single-row layout | View at `1280×800`, `1440×900`, `1024×768` | All items stay on **one crisp `52px` row** (`+ Create` never wraps onto 2 lines) | [ ] |
| FE-NAV-02 | Topbar theme toggle | Click Sun/Moon icon | Switches Dark ↔ Light immediately, updates `meta[name="theme-color"]` & persists after page refresh | [ ] |
| FE-NAV-03 | User dropdown menu | Open avatar menu -> toggle theme | Menu closes cleanly after toggling theme; contains `Light/Dark mode`, `Keyboard Shortcuts ?`, `Android App (APK) v1.0`, `Sign Out` | [ ] |
| FE-NAV-04 | Sidebar toggle (`Ctrl+B`) | Press `Ctrl+B` outside inputs & inside editor textarea | Toggles sidebar outside inputs; **does not hijack `Ctrl+B` inside editor textarea** | [ ] |
| FE-NAV-05 | Sticky Sidebar chrome | Scroll down a list of 20+ spaces | `Filter spaces...`, `Overview`, `Starred`, `Trash`, and `SPACES` header stay pinned at top; `31 spaces` & `Shortcuts` stay pinned at bottom | [ ] |
| FE-NAV-06 | Sidebar tree alignment & filter | Expand parent folder; type filter query; clear with `×` | Leaf and parent folder icons align cleanly; active folder shows `3px` blue left bar; filter auto-expands matches | [ ] |
| FE-NAV-07 | TabBar auto-scroll & overflow | Open a note when 20+ tabs exist | Active tab scrolls into view automatically; overflow badge (`24 ▾`) opens searchable dropdown | [ ] |
| FE-NAV-08 | TabBar keyboard & context menu | Press `Esc` inside overflow filter; right-click a tab; try `Alt+W`, `Alt+→`, `Alt+←` | `Esc` closes dropdown; context menu offers `Close Tab`, `Close Other Tabs`, `Close All Tabs`; shortcuts cycle/close tabs | [ ] |
| FE-NAV-09 | Tab sync & persistence | Open/close tabs, wait 2s, hard refresh | Open tabs persist across reloads from MongoDB | [ ] |

### 2.3 Overview / Dashboard (`/app`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-DASH-01 | Centered Overview layout | Open `/app` at `1280×800` & `1600×900` | Centered `max-width: 1200px` container, greeting + live stats (`X spaces · Y notes · Z starred`) | [ ] |
| FE-DASH-02 | `Recently viewed` cards | Open a note containing `#`, `**`, `~~`, `<mark>`, then return to `/app` | Excerpt is clean plain text (**no raw markdown, `###`, or HTML tags**); shows relative time (`Just now` / `2h ago`) | [ ] |
| FE-DASH-03 | `Starred Notes` card & modal | Check singular/plural label & click card | Displays `"1 note"` / `"N notes"` cleanly; subtitle not truncated at `1280px`; modal filters live & closes on `Esc` | [ ] |
| FE-DASH-04 | Sidebar `Starred` link | Click `Starred` in sidebar | Navigates to `/app?view=starred` and opens Starred Notes modal cleanly | [ ] |
| FE-DASH-05 | Spaces Grid ↔ List toggle | Switch view mode & refresh | Toggles between compact cards (no loud rainbow top stripes!) and Confluence table; preference persists in `localStorage` | [ ] |
| FE-DASH-06 | Drag-and-drop reorder | Drag a `[QA TEST]` space card to another slot & refresh | Reorders smoothly, shows `"Space order saved"` toast, persists after refresh | [ ] |
| FE-DASH-07 | Create Space modal | Click `New Space` (both header & dashed card) | Opens modal via React Context (no DOM hack!); `Create Space` button looks visibly **disabled** when name is empty; closes on `Esc` | [ ] |

### 2.4 Space / Folder View (`/app/folder/:id`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-FOLD-01 | Header & Breadcrumb | Open a space with subspaces | `Home / Space` breadcrumb, accurate `X notes · Y subspaces` matching sidebar count | [ ] |
| FE-FOLD-02 | Sort dropdown & Search | Inspect sort select & search a term | **Single caret** only, vertically aligned with `Filter notes...`; sorting (`Newest`, `Oldest`, `A–Z`, `Z–A`, `Updated`) & search work | [ ] |
| FE-FOLD-03 | Grid ↔ List view | Toggle between Grid cards and Index table | Both views display clean excerpts/read-times and working `Edit` / `Delete` actions | [ ] |
| FE-FOLD-04 | Bulk `.md` upload | Upload 2 small `.md` files into `[QA TEST]` space | Progress modal shows spinner → checkmarks, notes appear in space, sidebar count updates | [ ] |
| FE-FOLD-05 | Export ZIP | Click `Export ZIP` inside `[QA TEST]` space | Downloads `.zip` containing `.md` files with title & content | [ ] |
| FE-FOLD-06 | Share button hydration | Hard-refresh a Folder or Note page and watch `Share` button | Button stays **clearly visible** immediately (never invisible dark-on-dark) and reflects `Shared` when active | [ ] |
| FE-FOLD-07 | Delete note / space | Soft-delete `[QA TEST]` note from Space view | `ConfirmModal` opens (`role="dialog"`, `Esc` closes); note moves to Trash, its **tab closes**, and it is pruned from **`Recently viewed`** | [ ] |

### 2.5 Wiki Note Viewer (`/app/note/:id`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-VIEW-01 | Centered column & alignment | Open a long note at `1280×800`+ | Reading column centered at `max-w-[820px]`; title header, `.prose` body, divider lines, AND code blocks share the **exact same `820px` width** | [ ] |
| FE-VIEW-02 | Page Width toggle | Click Expand/Compact icon in toolbar | Smoothly toggles between `820px` centered and Full Width; persists after refresh | [ ] |
| FE-VIEW-03 | Single-row page toolbar | Check on desktop with sidebar open & closed | `← Back / Breadcrumb` left, `Prev/Next`, `Outline`, `Listen`, Width, `Star`, `Share`, `Edit` right on one row | [ ] |
| FE-VIEW-04 | Reading progress bar | Scroll through a long note with tabs open | `2px` Atlassian Blue bar progresses cleanly **below the TabBar** (`top: 88px`), zero collision | [ ] |
| FE-VIEW-05 | Markdown rendering (Dark + Light) | Open `[QA TEST]` note containing H1–H4, bold, italic, `~~strike~~`, `<mark>`, inline `` `code` ``, blockquote, nested blockquote, table, task list `- [x]`/`- [ ]`, `<details><summary>` | **No literal backticks** in inline code; **Light Mode unchecked checkboxes** are crisp outlined boxes (NOT solid black squares!); `<mark>`, tables (scrollable), and `<details>` render cleanly | [ ] |
| FE-VIEW-06 | Code blocks & Copy | View JS/TS/C#/Bash code blocks & click `Copy` | Language label header shows (`JAVASCRIPT`, `C#`, `BASH`), syntax colors differentiate in both Dark & Light Mode, `Copy` is always visible and flips to `Copied` | [ ] |
| FE-VIEW-07 | Responsive `Outline` (`TOC`) | Toggle `Outline` on `>=1200px` AND `<1200px` (on a note with `#`–`####` headings) | Docks as right vertical rail on `>=1200px` with active ScrollSpy; opens as **slide-over drawer** on `<1200px` and closes on `Esc` or link click | [ ] |
| FE-VIEW-08 | Audio Reader Bar (`Listen`) | Click `Listen`, test Pause/Resume, speed (`0.85x`/`1x`/`1.2x`), Stop, Close | Clean floating bottom bar (never occluded by anything!), high-contrast buttons in both themes, cleanly cancels speech on close/unmount | [ ] |
| FE-VIEW-09 | Star & Prev/Next stepper | Star/unstar note; click `Previous` / `Next` & chapter dots | Star icon updates to warning-gold + persists; sequential navigation scrolls to top cleanly | [ ] |

### 2.6 Full-Height Editor Studio (`/app/create`, `/app/edit/:id`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-EDIT-01 | Full-height layout | Open `/app/create` and `/app/edit/:id` | Editor fills viewport height cleanly (`calc(100vh - header)`) with independent scrollbars for editor & preview | [ ] |
| FE-EDIT-02 | Mode switcher (`Edit`/`Split`/`Preview`) | Toggle modes in **Light & Dark Mode** | Active button text uses accessible `--btn-primary-text` (white on `#0C66E4` light, dark `#1D2125` on `#579DFF` dark) | [ ] |
| FE-EDIT-03 | Markdown Toolbar & Templates | Insert bold, heading, code block, table; select a template | Inserts markdown around cursor/selection cleanly; template populates content | [ ] |
| FE-EDIT-04 | Import `.md` & Clear | Import a `.md` file; click `Clear` (rotate icon, NOT `+`!) | Loads filename & content with success badge; `Clear` resets draft cleanly | [ ] |
| FE-EDIT-05 | Move Space on Edit | Open `/app/edit/:id`, change Space dropdown, press `Ctrl+S` | Saves content + moves note to new space, updates TabBar title, redirects to updated note | [ ] |
| FE-EDIT-06 | `Ctrl+S` shortcut | Press `Ctrl+S` / `Cmd+S` in Create or Edit | Saves without triggering browser Save Page dialog | [ ] |

### 2.7 Trash (`/app/trash`) & Quick Switcher (`Ctrl+K`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-TRSH-01 | Trash naming & empty state | Visit `/app/trash` when empty | Heading says `Trash` (not `Recycle Bin`); clean centered empty state card | [ ] |
| FE-TRSH-02 | Bulk select / Restore / Purge | With 2+ `[QA TEST]` notes in Trash: test `Select All`, single `Restore`, bulk `Delete Permanently` | Restored note reappears in original space; permanently deleted note disappears, tab & `Recently viewed` stay pruned | [ ] |
| FE-SPOT-01 | Quick Switcher open & loading | Press `Ctrl+K`, type a new query rapidly | Shows spinner while fetching (**never flashes `"No matches found"` prematurely**); input has no harsh square inner outline | [ ] |
| FE-SPOT-02 | Quick Switcher snippets & keys | Navigate with `↑`/`↓`, clear query with `×`, press `Enter`, press `Esc` | Clean plain-text snippets, selection index resets on clear, `Enter` navigates, `Esc` closes | [ ] |

### 2.8 Sharing View (`/share/:shareId`)

| ID | Feature | Steps | Expected Result | Status |
|----|---------|-------|-----------------|--------|
| FE-SHAR-01 | Share modal create/copy/revoke | Click `Share` on `[QA TEST]` note/folder | Generates URL, copies to clipboard, revoking disables link cleanly | [ ] |
| FE-SHAR-02 | Public view (incognito window) | Open `/share/:shareId` logged out | Renders cleanly (default Light Mode), working theme toggle, `<CodeBlock />` copy works with **zero hook errors** | [ ] |
| FE-SHAR-03 | Shared folder explorer | Open shared folder link | Left notes list + filter + Prev/Next + mobile drawer toggle work | [ ] |
| FE-SHAR-04 | Save to My Account | Click `Save Note` / `Save Folder` logged in | Opens `SaveToAccountModal` (Atlassian Blue selection, no orange!), creates copy in chosen folder | [ ] |
| FE-SHAR-05 | Revoked / invalid share URL | Open revoked or fake `/share/bad-id` | Shows clean `"Content Unavailable"` card | [ ] |

### 2.9 Responsive Mobile (`390×844`) & Accessibility

| ID | Check | Steps | Expected Result | Status |
|----|-------|-------|-----------------|--------|
| FE-RESP-01 | Auto-close sidebar on resize | Shrink browser from `1280px` → `390px` | Mobile sidebar closes automatically instead of covering screen | [ ] |
| FE-RESP-02 | Mobile sidebar drawer | Tap toggle -> press `Esc` or tap backdrop | Opens smoothly over locked background scroll; closes cleanly on `Esc`, backdrop tap, or nav click | [ ] |
| FE-RESP-03 | Mobile Dashboard & Space view | Scroll `/app` and `/app/folder/:id` at `390×844` | Zero horizontal scrollbar; cards stack cleanly | [ ] |
| FE-RESP-04 | Mobile Note Viewer overflow | Open note with wide code block & wide table at `390×844` | **No page-level horizontal scrollbar**; code block and table scroll horizontally *inside* their own containers | [ ] |
| FE-A11Y-01 | Modal semantics & keyboard | Open `CreateSpace`, `Confirm`, `Share`, `Shortcuts`, `Starred`, `Spotlight` | Each uses `role="dialog"` + `aria-modal="true"`, close buttons have `aria-label`, `Esc` closes every dialog | [ ] |
| FE-A11Y-02 | Contrast check | Inspect text/labels/badges/footer in both Dark & Light Mode | All interactive text, counts, labels, and active buttons are clearly legible | [ ] |

---

## Part 3: Regression Guards (Past Bugs — Never Let These Return)

| ID | Bug Fixed | Quick Verification | Status |
|----|-----------|--------------------|--------|
| REG-01 | Floating `z-[9999]` APK toast overlapping modals & Audio Reader | Toast component removed; `"Android App"` lives only inside User Menu & Landing/Download | [ ] |
| REG-02 | React Rules of Hooks crash (`useState` inside `pre` renderer) | Uses standalone `<CodeBlock />` component in `NoteViewer`, `CreateNote`, `EditNote`, `SharedContentView` | [ ] |
| REG-03 | Tailwind `.prose` capping note body at `65ch` | `.prose` has `max-w-none w-full` so title, body, dividers, and code blocks match identically | [ ] |
| REG-04 | Literal backticks inside inline `` `code` `` pills | `code::before` / `code::after` set to `content: none !important` | [ ] |
| REG-05 | Solid black unchecked checkboxes in Light Mode | Checkboxes use `var(--bg-base)` + `var(--border-bright)` | [ ] |
| REG-06 | Hardcoded dark leaks in Light Mode (`LandingPage` navbar, editor toggles, `AudioReaderBar`, `MobileAppPage`) | All use CSS theme tokens (`var(--topbar-bg)`, `var(--btn-primary-text)`) | [ ] |
| REG-07 | `Angular` subfolder count mismatch (`1` vs `2`) | `GET /api/folders/:id` filters `subfolders` with `isTrash: { $ne: true }` | [ ] |
| REG-08 | Stale deleted note in `Recently viewed` & dead tab in `TabBar` | Soft/permanent deletes call `removeTabsByIds()` + `removeRecentNotes()` | [ ] |
| REG-09 | `CreateSpace` button looked active when disabled | `.btn-primary:disabled` sets `opacity: 0.45; cursor: not-allowed;` | [ ] |
| REG-10 | `TOC` (`Outline`) invisible below `xl` breakpoint | Switches to slide-over drawer below `1200px` | [ ] |
| REG-11 | Brittle `document.querySelector('[title="Create folder"]')` | Managed cleanly via `FolderContext.openCreateFolderModal()` | [ ] |
| REG-12 | Wide `<pre>` causing horizontal overflow on `390×844` mobile | `overflow-x: clip` + `min-w-0` / `max-w-full` keeps scrolling contained inside code blocks | [ ] |
