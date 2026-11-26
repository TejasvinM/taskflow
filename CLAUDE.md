# CLAUDE.md — TaskFlow (Task Manager)

You are building **TaskFlow**, a full-stack task manager, end to end and autonomously.
The full feature spec is in `SPEC.md`. Read it before writing code. Follow the milestones in order.

## How to work

- Work autonomously. Do not stop to ask questions unless you are truly blocked (for example, a missing secret). Make a sensible decision, note it in `DECISIONS.md`, and keep going.
- Follow the milestones in `SPEC.md` in order. After each milestone:
  1. Run lint and tests, and fix every failure.
  2. Tick off the milestone checklist in `SPEC.md`.
  3. Make a git commit: `feat(m<N>): <short summary>`.
- Never leave the app broken between milestones. Both `client` and `server` must start without errors.
- Keep it simple: no over-engineering, no extra libraries beyond the stack below unless one is clearly needed (log it in `DECISIONS.md`).
- When everything is done, write `README.md` (setup, env vars, scripts, features, screenshots placeholder, tech stack) and do a final full test run.

## Tech stack (fixed)

- **Monorepo** with npm workspaces: `/client` and `/server`, with root `package.json` scripts.
- **Frontend:** React 18 + Vite + TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, @dnd-kit (Kanban), lucide-react icons, react-hot-toast.
- **Backend:** Node 20 + Express + TypeScript, Mongoose (MongoDB), Zod validation, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit, morgan.
- **Auth:** JWT in an **httpOnly cookie** (no tokens in localStorage).
- **Testing:** Vitest + Supertest + mongodb-memory-server (server); Vitest + React Testing Library (client, key components only).
- **Lint/format:** ESLint + Prettier.

## Commands (create these in root package.json)

- `npm install`: installs all workspaces
- `npm run dev`: runs client (port 5173) and server (port 5000) together with `concurrently`
- `npm run build`: builds both
- `npm test`: runs all tests
- `npm run lint`: lints both

## Project structure

```
/server/src
  config/        env loading (validated with Zod), db connection
  models/        User, Task
  routes/        auth.routes.ts, task.routes.ts
  controllers/
  middleware/    auth, validate, errorHandler, notFound
  validators/    zod schemas
  utils/
  app.ts         express app (exported for tests)
  index.ts       starts server
/server/tests
/client/src
  api/           axios instance (withCredentials) + query hooks
  components/    ui/ (Button, Input, Modal, Badge...), tasks/, layout/
  pages/         Login, Register, Dashboard, Board, List, Settings, NotFound
  hooks/  context/  lib/  types/
```

## Coding rules

- TypeScript strict mode everywhere. No `any` unless unavoidable.
- All request bodies and params are validated with Zod. Use one central error handler and consistent JSON errors: `{ "error": { "message", "details?" } }`.
- Users can only ever see or modify **their own** tasks (always filter by `userId`).
- Secrets only come from `.env`. Commit `.env.example` files and never commit `.env`.
- Components are small and reusable. Use Tailwind only, no separate CSS files except `index.css`.
- UI must be responsive (mobile first), accessible (labels, focus states, aria where needed), and support dark mode.
- Show loading, empty, and error states on every data view. Use optimistic updates for status changes and drag-and-drop.

## Environment

- `server/.env.example`: `PORT=5000`, `MONGO_URI=mongodb://127.0.0.1:27017/taskflow`, `JWT_SECRET=change-me`, `CLIENT_URL=http://localhost:5173`, `NODE_ENV=development`
- `client/.env.example`: `VITE_API_URL=http://localhost:5000/api`
- If MongoDB isn't reachable locally, tests must still pass (they use mongodb-memory-server). Note in the README how to use MongoDB Atlas instead.

## Definition of done

- Every milestone checklist in `SPEC.md` is ticked.
- `npm run lint`, `npm test` and `npm run build` all pass with zero errors.
- The app runs with `npm run dev`, and a new user can register, log in, and fully manage tasks.
- `README.md` and `DECISIONS.md` are written.
