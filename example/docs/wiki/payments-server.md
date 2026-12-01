---
sources: [server.mjs, package.json]
updated: 2026-12-01
---

# Payments server

`server.mjs` is the whole backend: a `node:http` server on port 3000 using `pg` 8.16.3.

## Startup

- Opens a `pg.Pool` from `DATABASE_URL`.
- Runs `CREATE TABLE IF NOT EXISTS` for `idempotency_keys` and `payments` with top-level `await`
  (see [data model](data-model.md)). If the database is unreachable, startup fails.
- Logs `listening on 3000`.

## Routing

| Request | Result |
|---------|--------|
| `GET /`, `/styles.css`, `/app.js` | File from `public/` via the `pages` allow-list (see [checkout page](checkout-page.md)). |
| `POST /payments` with `Idempotency-Key` | Body parsed with `JSON.parse`, passed to `pay()` (see [idempotency flow](idempotency-flow.md)). |
| Anything else, or no key | `400`, empty body. |

## Error handling

Errors thrown by `JSON.parse` or `pay()` are not caught in the request handler. They become
an unhandled promise rejection, which ends the Node process; the client gets no response.

## Not present

No health endpoint, no body size limit, no input validation, no configurable port, no
start script in `package.json`.
