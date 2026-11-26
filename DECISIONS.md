# DECISIONS.md

A log of decisions made while building TaskFlow where the spec left room for judgement.

## Tooling

- **Single root ESLint flat config** (`eslint.config.mjs`) lints both workspaces; `npm run lint` fails on any warning (`--max-warnings 0`). Prettier handles formatting (`eslint-config-prettier` disables conflicting rules).
- **Server runs as CommonJS** (compiled by `tsc` to `server/dist`). This avoids `.js` extension juggling that NodeNext ESM requires; `tsx` is used for `dev` and the seed script.
- **`dotenv`** (extra dependency) loads `server/.env`. Node's `--env-file` fails hard when the file is missing, which hurts CI/tests.
- **Server Vitest config is `vitest.config.mts`** so Vitest loads it as ESM (avoids the deprecated Vite CJS API warning).
- **Server tests run files sequentially** (`fileParallelism: false`); each file starts its own `mongodb-memory-server` instance and collections are wiped after each test.

## Development database fallback

- If `MONGO_URI` is unreachable **and `NODE_ENV=development`**, the server starts an embedded MongoDB through `mongodb-memory-server` (already a dev dependency for tests) on port 27018, persisting to `server/.mongo-data/` (git-ignored). This makes `npm run dev` work on a machine without MongoDB installed. In production/test it never falls back; a real `MONGO_URI` (local or Atlas) is required in production.

## Auth (M2)

- **`PATCH /api/auth/me`** was added (not in the spec's API list) so the Settings page can update the user's name and theme preference. The User model therefore has an extra `theme` field (`light | dark | system`, default `system`).
- **JWT cookie** is named `taskflow_token`, `httpOnly`, 7-day expiry, `SameSite=Lax` in development (client and API are both on `localhost`, i.e. same-site) and `SameSite=None; Secure` in production so a client and API on different domains still work.
- **`requireAuth` checks the user still exists**, so a token for a deleted user is rejected with 401.
- **Login errors are generic** ("Invalid email or password") for both unknown emails and wrong passwords so accounts can't be enumerated. Register does return 409 for a taken email, since the form has to tell the user.
- **Passwords**: 8–128 chars, bcrypt with 10 rounds. Emails are trimmed and lower-cased by Zod before hitting the DB.
- **Rate limit**: auth `register`/`login` are limited to 50 requests per 15 minutes per IP (skipped when `NODE_ENV=test`).
- **Validation middleware** stores the parsed (coerced) data on `res.locals[source]` and replaces `req.body`. Express 4's `req.query` is a getter, so query parsing is read from `res.locals.query`.

## Tasks API (M3)

- **Due dates are calendar dates** stored as UTC midnight (the client sends `YYYY-MM-DD`). Date-based filters (`due=overdue|today|week`) and stats take an optional `tz` query param (the browser's `getTimezoneOffset()`), so "today" is the user's local day, not the server's. The client always sends it and renders due dates in UTC so the date never shifts.
- **`due=overdue` excludes done tasks** (a finished task isn't overdue). `today`/`week` include them; the client filters by status where needed. `week` = today plus the next 6 days.
- **`completedThisWeek`** counts tasks completed since Monday 00:00 in the user's local time.
- **`status` and `priority` filters accept comma-separated values** (e.g. `status=todo,in_progress`), which the Dashboard's "Due soon" list uses.
- **Extra sort key `completedAt`** (for "Recently completed") beyond the spec's list. Default sort directions: `dueDate` asc (no due date always last), `priority` high→low, `createdAt` newest first, `order` asc.
- **Listing uses an aggregation** so priority sorts by rank (not alphabetically) and total count comes back in one round trip via `$facet`. Response: `{ tasks, pagination: { page, limit, total, totalPages } }`. `limit` max is 500 (the Board loads all of a user's tasks in one request).
- **Search** is a case-insensitive, regex-escaped substring match on title/description. A text index would only match whole words, which feels wrong for a search box.
- **Tags** are trimmed, lower-cased and de-duplicated. Extra endpoint **`GET /api/tasks/tags`** returns the user's distinct tags for the List filter dropdown.
- **Ordering**: `order` values use gaps of 1000. New tasks (and tasks moved to another column via PATCH without an explicit order) go to the end of their column. `PATCH /tasks/reorder` validates that _every_ id belongs to the user before writing anything (404 otherwise, nothing changes), then applies a `bulkWrite` filtered by `userId` and returns the updated tasks.
- **Ownership**: every query filters by `userId`; another user's task returns **404** (not 403) so its existence isn't revealed. Update bodies are `.strict()`, so trying to set `userId` is a 400; on create, unknown fields like `userId` are stripped.
- **`completedAt`** is maintained by a `pre('save')` hook (create/update) and explicitly in the reorder bulk write.
- **Invalid ObjectIds** in `:id` return 400 with `details.id`. `DELETE` returns 204.

## Frontend foundation (M4)

- **Auth state lives in TanStack Query** (`['me']` query) and is exposed through `AuthContext`/`useAuth`. A 401 from `/auth/me` resolves to `null` (logged out) rather than an error. A global Query/Mutation cache `onError` clears the user on any 401, so an expired session sends the user back to `/login`.
- **Theme**: `ThemeProvider` keeps a `light | dark | system` preference, toggles Tailwind's `dark` class on `<html>` and follows the OS setting when on `system`. The preference is cached in `localStorage` (a UI preference, not a token), and an inline script in `index.html` applies it before first paint to avoid a flash. It is also saved on the account (`PATCH /auth/me`) and re-applied after login.
- **Context objects, hooks and components live in separate files** (`auth-context.ts`, `AuthProvider.tsx`, `hooks/useAuth.ts`) to satisfy `react-refresh/only-export-components` with zero lint warnings.
- **Path alias `@/` → `client/src`**.
- **Modal** is home-grown (portal, focus trap, Escape, scroll lock, focus restore) rather than adding a headless UI library. A small modal stack makes sure only the top-most dialog reacts to Escape, so the delete confirm can sit on top of the task modal.
- **Top-bar search** submits to `/list?search=…`; the List page owns the debounced search and filtering.
- **Mobile navigation** is a bottom tab bar (below `md`); the sidebar appears from `md` up.
- **Login page shows the demo credentials** created by `npm run seed`.

## Frontend tasks (M5)

- **One app-wide task modal** (`TaskModalProvider` inside the protected layout) so the top bar, every page, the Board's per-column "+" buttons and (in M6) the `N` shortcut all open the same create/edit dialog. It remounts with a fresh key each time it opens, so the form always resets.
- **Optimistic updates** (`api/tasks.ts`): status toggles, deletes and drag-and-drop reorders patch every cached task list straight away, roll back from a snapshot on error, and always re-sync (`invalidateQueries(['tasks'])`) when settled. Create/edit are not optimistic; they show a loading button and close on success.
- **List page state lives in the URL** (`?status=&priority=&tag=&due=&search=&sort=field:order&page=`), so filters are shareable and survive reloads. Search is debounced by 300 ms with a timer in the change handler, and URL updates use functional `setSearchParams` so a late debounce never overwrites a newer filter change. Page size is 10.
- **Sort UI** offers paired options (e.g. "Due date (soonest)") instead of separate field and direction selects.
- **Board** loads all tasks once (`sort=order&limit=500`) and groups them by status on the client. During a drag it works on a local column copy for live cross-column movement. On drop, only columns whose arrangement changed are renumbered (1000, 2000, …), and only tasks whose status or order actually changed are sent to `/tasks/reorder`. Pure helpers live in `lib/board.ts` and are unit-tested.
- **Board accessibility**: Pointer (6 px threshold), touch (200 ms press) and keyboard sensors. On a focused card, Space picks up/drops and Enter opens it. Custom screen-reader announcements use task titles and column names instead of ids.
- **Toasts for drag-and-drop** use a fixed toast id, so rapid moves update one toast instead of stacking.
- **Dashboard** "Due soon" = unfinished tasks due in the next 7 days (soonest first, max 5); "Recently completed" = last 5 by `completedAt`. The progress bar is `done / total`.
- **Checkbox "mark done"** toggles between `done` and `todo` (un-checking a done task reopens it as To do).

## Polish (M6)

- **`N` shortcut** is ignored while typing in an input/textarea/select/contenteditable, when a modifier key is held, on key repeat, and while any dialog is open. The New task button advertises it via `aria-keyshortcuts` and a tooltip, and the sidebar shows a hint.
- **Modal focus**: if a field inside the dialog `autoFocus`es (the task title), the Modal keeps that focus instead of moving it to the first focusable element (the Close button). The element to restore focus to is captured at render time, before children can steal focus.
- **Settings**: name is editable; email is shown read-only (changing it isn't in scope). Theme is a radio group (Light / Dark / System) that applies instantly, saves to the account, and rolls back with an error toast if saving fails. Logout is also available here.
- **ErrorBoundary** wraps the whole app so a render error shows a "Something went wrong / Reload" screen instead of a blank page.
- **Per-page `document.title`** (e.g. "Board · TaskFlow") via `useDocumentTitle`.
- **Reduced motion**: `index.css` shortens animations/transitions under `prefers-reduced-motion: reduce`.
- **Responsive**: bottom tab bar below `md`; filter selects in a 2-column grid on phones; Board columns scroll horizontally with snap (85vw wide on phones) and share the width from `lg` up; dialogs become bottom sheets on small screens; toasts sit above the mobile tab bar. Layout was checked against a 375px width by reviewing the breakpoints. No visual/browser test tooling was added.

## Finish (M7)

- **Seed** (`npm run seed`) is idempotent: it deletes and recreates `demo@taskflow.dev` / `demo1234` with 15 tasks spread across columns, priorities, tags and due dates relative to today (including 2 overdue, some due this week, and done tasks completed at various times). The data logic is in `scripts/seedData.ts` and is covered by a test. Reseeding recreates the demo user, so an existing demo session is logged out (401 → login screen).
- **`connectWithFallback()`** is shared by the server and the seed script: `MONGO_URI` first, then (development only) an embedded instance already running on `:27018`, then a newly started one. So `npm run seed` writes to the same database `npm run dev` uses, whether or not the server is running.
- **Screenshots** in the README are placeholders (`docs/screenshots/`), as the spec asks.

## Atlas connectivity (post-M7)

- **`DNS_SERVERS`** (optional, default `8.8.8.8,1.1.1.1`): only for `mongodb+srv://` URIs, `dns.setServers()` is called before connecting so SRV lookups work where Node's default resolver fails on Windows (`querySrv ECONNREFUSED`). Plain `mongodb://` URIs, including the local and embedded fallbacks, are untouched. Invalid addresses fail with a clear `Invalid DNS_SERVERS` error.
- SRV (remote) connections get a 10 s server-selection timeout instead of 3 s, which allows for DNS and TLS to a cloud cluster.
- **Connection strings are never logged in full**: `maskMongoUri()` replaces credentials with `***:***` in the URI and in driver error messages (server startup and the seed script).
