---
sources: [server.mjs, docs/ERD.md]
updated: 2026-12-01
---

# Data model

Two PostgreSQL tables, created at startup by [the server](payments-server.md). No migrations,
no foreign keys.

| Table | Columns |
|-------|---------|
| `idempotency_keys` | `key text PK`, `request_hash text NOT NULL`, `response jsonb` |
| `payments` | `id text PK`, `order_id text NOT NULL`, `amount int NOT NULL` |

- `response` holds the payment JSON `{ id, orderId, amount }`; `response->>'id'` matches `payments.id`.
- Both rows are written in one transaction (see [idempotency flow](idempotency-flow.md)).
- `order_id` is not unique; `amount` has no check constraint.
- Rows are never deleted; keys have no expiry.
