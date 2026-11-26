# TaskFlow

A clean, fast full-stack task manager. Sign up, create tasks, and manage them in a filterable **list** or a drag-and-drop **Kanban board**, with a dashboard showing your progress.

![Dashboard screenshot](docs/screenshots/dashboard.png)
![Board screenshot](docs/screenshots/board.png)

> _Screenshots are placeholders. Add your own images to `docs/screenshots/`._

---

## Features

- **Accounts**: register, log in and log out. Sessions use a JWT stored in an **httpOnly cookie** (no tokens in `localStorage`). Auth endpoints are rate-limited.
- **Tasks**: title, description, status (To do / In progress / Done), priority (low / medium / high), due date, and up to 5 tags. `completedAt` is tracked automatically.
- **Dashboard**: stat cards (total, to do, in progress, done, overdue), a progress bar, "Due soon" and "Recently completed" lists.
- **Board**: three Kanban columns. Drag cards within and between columns (mouse, touch or keyboard). Changes save via a bulk reorder endpoint and show up instantly (optimistic UI).
- **List**: filter by status, priority, tag and due window (overdue / today / this week), debounced search, sorting, pagination, and a checkbox to mark tasks done. Filters live in the URL, so they're shareable.
- **Task modal**: create and edit tasks with validation; delete asks for confirmation first.
- **Settings**: change your name and theme preference (light / dark / system), and log out.
- **Polish**: dark mode, responsive down to 375px (bottom tab bar on mobile), loading skeletons, empty and error states, toasts for every action, keyboard shortcut **`N`** for a new task, accessible dialogs (focus trap, Escape, focus restore), skip link and a 404 page.
- **Privacy**: users can only ever see or change their own tasks. Every query is scoped by `userId`, and another user's task returns 404.

## Tech stack

| Area     | Tools                                                                                                                                  |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo | npm workspaces (`client`, `server`), `concurrently`                                                                                    |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, @dnd-kit, lucide-react, react-hot-toast |
| Backend  | Node 20, Express, TypeScript, Mongoose (MongoDB), Zod, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit, morgan |
| Testing  | Vitest, Supertest, mongodb-memory-server (server); Vitest + React Testing Library (client)                                             |
| Tooling  | ESLint (flat config, typescript-eslint), Prettier                                                                                      |

## Getting started

### Prerequisites

- **Node.js 20+** and npm
- **MongoDB** is _optional_ for local development (see [Database](#database)).

### Setup

```bash
npm install                                   # installs both workspaces
cp server/.env.example server/.env            # then edit JWT_SECRET
cp client/.env.example client/.env
npm run seed                                  # optional: demo user + 15 sample tasks
npm run dev                                   # client on :5173, API on :5000
```

Open <http://localhost:5173> and register, or sign in with the demo account:

- **Email:** `demo@taskflow.dev`
- **Password:** `demo1234`

### Database

The API connects to `MONGO_URI` (default `mongodb://127.0.0.1:27017/taskflow`).

- **Local MongoDB**: install and start MongoDB Community Server, or run it in Docker: `docker run -d -p 27017:27017 --name taskflow-mongo mongo:7`.
- **No MongoDB installed?** In development (`NODE_ENV=development`), if `MONGO_URI` can't be reached, the server automatically starts an **embedded MongoDB** (via `mongodb-memory-server`) that keeps its data in `server/.mongo-data/`. The first start downloads a MongoDB binary (~600 MB, cached afterwards). `npm run seed` uses the same embedded database, whether or not the dev server is running.
- **MongoDB Atlas**:
  1. Create a free cluster at <https://www.mongodb.com/atlas>.
  2. Under _Database Access_, create a database user. Under _Network Access_, allow your IP (or `0.0.0.0/0` for testing).
  3. Click _Connect → Drivers_ and copy the connection string.
  4. Set it in `server/.env`, including a database name:
     ```
     MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/taskflow?retryWrites=true&w=majority
     ```
  5. **`querySrv ECONNREFUSED _mongodb._tcp.cluster0…`?** Node couldn't resolve Atlas's SRV DNS record (common on Windows). For `mongodb+srv://` URIs the server resolves SRV records with the servers in `DNS_SERVERS` (default `8.8.8.8,1.1.1.1`). If your network blocks public DNS, set `DNS_SERVERS` to a resolver you can reach (e.g. your router's IP).

The server never logs the full connection string: usernames and passwords are masked (`mongodb+srv://***:***@…`).

Tests never need a database: they use `mongodb-memory-server`.

## Environment variables

**`server/.env`**

| Variable         | Default                              | Description                                                                            |
| ---------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| `PORT`           | `5000`                               | API port                                                                               |
| `MONGO_URI`      | `mongodb://127.0.0.1:27017/taskflow` | MongoDB connection string (local or Atlas)                                             |
| `JWT_SECRET`     | `change-me`                          | Secret used to sign auth tokens. **Must be changed in production.**                    |
| `CLIENT_URL`     | `http://localhost:5173`              | Allowed CORS origin (the frontend URL)                                                 |
| `NODE_ENV`       | `development`                        | `development`, `test` or `production`                                                  |
| `JWT_EXPIRES_IN` | `7d`                                 | _(optional)_ token lifetime                                                            |
| `DNS_SERVERS`    | `8.8.8.8,1.1.1.1`                    | _(optional)_ comma-separated DNS servers used to resolve `mongodb+srv://` (Atlas) URIs |

All variables are validated with Zod at startup. In production the server refuses to start with the default `JWT_SECRET`.

**`client/.env`**

| Variable       | Default                     | Description         |
| -------------- | --------------------------- | ------------------- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL of the API |

## Scripts

Run from the repository root:

| Command          | What it does                                                               |
| ---------------- | -------------------------------------------------------------------------- |
| `npm install`    | Install all workspaces                                                     |
| `npm run dev`    | Start the API (`:5000`, auto-reload) and the client (`:5173`)              |
| `npm run build`  | Type-check and build the server (`server/dist`) and client (`client/dist`) |
| `npm test`       | Run all server and client tests                                            |
| `npm run lint`   | Lint both workspaces (fails on any warning)                                |
| `npm run format` | Format everything with Prettier                                            |
| `npm run seed`   | Create/reset the demo user and ~15 sample tasks                            |
| `npm start`      | Run the built API (`node server/dist/index.js`)                            |

Per-workspace scripts also exist, e.g. `npm run test:watch -w client`.

## API

All routes are prefixed with `/api`. Errors always look like `{ "error": { "message": "...", "details": { ... } } }`.

| Method   | Route            | Description                                                                                                                                                                                                                           |
| -------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/health`        | `{ ok: true }`                                                                                                                                                                                                                        |
| `POST`   | `/auth/register` | Create an account, set the cookie, return the user                                                                                                                                                                                    |
| `POST`   | `/auth/login`    | Log in, set the cookie, return the user                                                                                                                                                                                               |
| `POST`   | `/auth/logout`   | Clear the cookie                                                                                                                                                                                                                      |
| `GET`    | `/auth/me`       | Current user (401 if not logged in)                                                                                                                                                                                                   |
| `PATCH`  | `/auth/me`       | Update `name` and/or `theme`                                                                                                                                                                                                          |
| `GET`    | `/tasks`         | List. Query: `status`, `priority` (comma-separated allowed), `tag`, `search`, `due` (`overdue`\|`today`\|`week`), `sort` (`dueDate`\|`priority`\|`createdAt`\|`order`\|`completedAt`), `order` (`asc`\|`desc`), `page`, `limit`, `tz` |
| `POST`   | `/tasks`         | Create a task                                                                                                                                                                                                                         |
| `GET`    | `/tasks/:id`     | Get one task                                                                                                                                                                                                                          |
| `PATCH`  | `/tasks/:id`     | Partial update                                                                                                                                                                                                                        |
| `DELETE` | `/tasks/:id`     | Delete (204)                                                                                                                                                                                                                          |
| `PATCH`  | `/tasks/reorder` | Body `[{ id, status, order }]`: bulk update after drag-and-drop                                                                                                                                                                       |
| `GET`    | `/tasks/stats`   | Counts by status and priority, overdue, completed this week                                                                                                                                                                           |
| `GET`    | `/tasks/tags`    | The user's distinct tags                                                                                                                                                                                                              |

`tz` is the browser's `Date#getTimezoneOffset()`, so "today", "overdue" and "this week" follow the user's local calendar.

## Project structure

```
client/src
  api/          axios instance (withCredentials), query client, auth & task query hooks
  components/   ui/ (Button, Input, Modal, Badge…), tasks/ (TaskModal, BoardColumn…), layout/
  context/      Auth, Theme and TaskModal providers
  hooks/        useAuth, useTheme, useTaskModal, useNewTaskShortcut…
  lib/          date, board and filter helpers
  pages/        Login, Register, Dashboard, Board, List, Settings, NotFound
server/src
  config/       env (Zod-validated), db connection
  models/       User, Task
  routes/       auth.routes.ts, task.routes.ts
  controllers/  auth & task handlers
  middleware/   auth, validate, errorHandler, notFound
  validators/   Zod schemas
  scripts/      seed
server/tests    Supertest + mongodb-memory-server suites
```

Design decisions and trade-offs are logged in [`DECISIONS.md`](DECISIONS.md).

## Deploying (notes)

- Build with `npm run build`. Serve `client/dist` from any static host and run the API with `npm start` (`NODE_ENV=production`).
- Set `CLIENT_URL` to the deployed frontend origin and `VITE_API_URL` (at client build time) to the deployed API URL.
- In production the auth cookie is `Secure; SameSite=None`, so the API must be served over **HTTPS**.
