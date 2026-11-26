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
