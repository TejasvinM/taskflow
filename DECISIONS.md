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
