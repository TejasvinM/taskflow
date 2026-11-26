# SPEC.md — TaskFlow

A clean, fast task manager where users sign up, create tasks, and manage them in a list view or a drag-and-drop Kanban board.

## Data model

**User**

- name (string, required), email (unique, lowercase, required), password (bcrypt hash, never returned), createdAt, updatedAt

**Task**

- userId (ref User, indexed, required)
- title (string, 1–120 chars, required)
- description (string, max 2000, optional)
- status: `todo` | `in_progress` | `done` (default `todo`)
- priority: `low` | `medium` | `high` (default `medium`)
- dueDate (Date, optional)
- tags (string[], max 5, each max 20 chars)
- order (number, for ordering within a Kanban column)
- completedAt (Date, set when status becomes `done`, cleared otherwise)
- createdAt, updatedAt

## API (prefix `/api`)

**Auth**

- `POST /auth/register` → creates user, sets cookie, returns user
- `POST /auth/login` → sets cookie, returns user
- `POST /auth/logout` → clears cookie
- `GET /auth/me` → current user (401 if not logged in)

**Tasks** (all require auth)

- `GET /tasks`: query params `status`, `priority`, `tag`, `search` (title/description), `due` (`overdue` | `today` | `week`), `sort` (`dueDate` | `priority` | `createdAt` | `order`), `order` (`asc` | `desc`), `page`, `limit`
- `POST /tasks`: create
- `GET /tasks/:id`: get one
- `PATCH /tasks/:id`: partial update
- `DELETE /tasks/:id`: delete
- `PATCH /tasks/reorder`: body `[{ id, status, order }]`, bulk update after drag-and-drop
- `GET /tasks/stats`: counts by status, by priority, overdue count, completed this week

**Other:** `GET /api/health` → `{ ok: true }`. Rate-limit the auth routes.

## Frontend pages

- **Register / Login:** forms with validation, error toasts, redirect to Dashboard on success.
- **Protected layout:** sidebar (Dashboard, Board, List, Settings) that collapses to a bottom/hamburger nav on mobile; top bar with search, "New task" button, user menu with logout, dark mode toggle.
- **Dashboard:** stat cards (total, to do, in progress, done, overdue), "Due soon" list, "Recently completed" list, a simple progress bar (% done).
- **Board (Kanban):** 3 columns (To do, In progress, Done). Drag tasks within and between columns (@dnd-kit) and persist via `/tasks/reorder` with optimistic UI. Each card shows title, priority badge, due date (red if overdue), tags.
- **List:** table/list with filters (status, priority, tag, due), search (debounced), sorting, pagination; checkbox to mark done; row click opens the task.
- **Task modal** (create/edit): title, description, status, priority, due date, tags input; delete with a confirm dialog.
- **Settings:** update name, theme preference, logout.
- **404 page.**
- Keyboard shortcut: `N` opens the new-task modal.

## UX quality bar

- Looks modern and polished: consistent spacing, rounded cards, subtle shadows, clear priority colours (low = slate, medium = amber, high = red).
- Every async action shows loading feedback and a success/error toast.
- Empty states with a short message and a "Create task" button.
- Works well at 375px wide and on desktop.

## Milestones (do in order; tick when done)

- [x] **M1 – Scaffold:** monorepo, workspaces, TS configs, ESLint/Prettier, Tailwind, concurrently `dev` script, `.env.example` files, health route, git init + `.gitignore`.
- [x] **M2 – Backend auth:** User model, register/login/logout/me, JWT cookie, auth middleware, validation, error handler, tests.
- [x] **M3 – Backend tasks:** Task model, CRUD, filters/search/sort/pagination, reorder, stats, ownership checks, tests (including "user A cannot access user B's task").
- [x] **M4 – Frontend foundation:** router, layout, auth context, protected routes, axios + TanStack Query setup, UI component kit, dark mode, login/register pages.
- [x] **M5 – Frontend tasks:** task modal, List page with filters/search/sort/pagination, Board page with drag-and-drop, Dashboard with stats.
- [x] **M6 – Polish:** empty/loading/error states, toasts, responsive check, accessibility pass, `N` shortcut, Settings page, 404.
- [ ] **M7 – Finish:** seed script (`npm run seed`: demo user `demo@taskflow.dev` / `demo1234` + ~15 sample tasks), README, DECISIONS.md, final lint + test + build all green.

## Out of scope (do not build)

Teams/sharing, real-time sockets, file attachments, email notifications, OAuth.
