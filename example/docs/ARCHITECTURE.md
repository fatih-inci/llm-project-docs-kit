Refers to: [PRD](PRD.md), [ERD](ERD.md), [API](API.md), [RUNBOOK](RUNBOOK.md), [DESIGN](DESIGN.md).

# Architecture

## Main decisions

| Decision | Reason |
|----------|--------|
| Idempotency key claimed with `INSERT … ON CONFLICT DO NOTHING` inside the payment transaction | The primary-key lock makes concurrent duplicates wait for the first commit, with no app-level locks. |
| Payment row and saved response commit in one transaction | A crash can never leave a payment without its saved response, or the reverse. |
| Request body fingerprinted with SHA-256 | Detects a key reused with a different body (422) without storing the whole body. |
| Replays return 200, first success 201 | Lets clients and `test.sh` tell the original from a replay. |
| Plain `node:http`, no framework | Keeps the lab small; one file shows the whole flow. |
| Schema created at startup with `CREATE TABLE IF NOT EXISTS` | No migration tool needed for two tables. |
| One key per page load in the browser | A double click or resubmit on the same page reuses the key and pays once. |
| Static files served from a fixed allow-list | Only three known files can be read; no path traversal. |

## Parts of the system

1. **HTTP server** (`server.mjs`): listens on port 3000, serves the checkout page and handles `POST /payments`.
2. **Payment logic** (`pay()` in `server.mjs`): hashes the body, claims the key, inserts the payment, saves the response, commits.
3. **PostgreSQL**: holds `idempotency_keys` and `payments` (see [ERD](ERD.md)); reached through a `pg.Pool` from `DATABASE_URL`.
4. **Checkout page** (`public/`): HTML form, CSS and a script that posts to `/payments` with an idempotency key.
5. **Concurrency test** (`test.sh`): fires five identical requests at once, then one with a changed body.

## Request flow

```
browser/app.js --POST /payments + Idempotency-Key--> server.mjs
  BEGIN
  INSERT key ON CONFLICT DO NOTHING   (waits if another tx holds the key)
  ├─ claimed:  INSERT payment, UPDATE key.response, COMMIT → 201
  └─ not claimed: ROLLBACK, SELECT key → same hash → 200 saved response
                                       → other hash → 422
```

## Libraries

| Library | Version | Use |
|---------|---------|-----|
| `pg` | 8.16.3 | PostgreSQL client and connection pool. |
| `node:http`, `node:crypto`, `node:fs/promises` | built in | Server, SHA-256 and UUIDs, static files. |

Runtime: Node.js with ES modules (`"type": "module"`) and top-level `await`. No lockfile is committed.

## Folders

| Path | Contents |
|------|----------|
| `server.mjs` | All server code: schema setup, `pay()`, routing, static files. |
| `public/` | Browser code: `index.html`, `styles.css`, `app.js`. Add new static files here and to the `pages` map. |
| `test.sh` | Shell test against a running server at `http://idem-api:3000`. |
| `docs/` | Planning docs (this folder). |
| `docs/wiki/` | Wiki kept up to date by the `wiki` skill. |
| `.claude/` | Claude Code skill, hook and settings. |

## Configuration

| Variable | Default | Use |
|----------|---------|-----|
| `DATABASE_URL` | unset (pg falls back to `PG*` variables and local defaults) | PostgreSQL connection string. |

The port (3000) is hard-coded.

## Gaps

- Invalid JSON, a missing field or a database error throws inside the async request handler; nothing catches it, so Node exits on the unhandled rejection.
- Unknown paths and wrong methods get 400 with an empty body, not 404/405.
- No health endpoint, logging beyond the startup line, body size limit or input validation.
- No start script in `package.json`, no lockfile, no Dockerfile or compose file, although `test.sh` expects a host named `idem-api`.
- The body hash depends on JSON key order.
