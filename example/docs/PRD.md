Refers to: [ERD](ERD.md), [ARCHITECTURE](ARCHITECTURE.md), [API](API.md), [RUNBOOK](RUNBOOK.md), [DESIGN](DESIGN.md).

# Product requirements: idempotency-lab

## Goal

Show that a payment request can be sent many times (double clicks, retries, concurrent
duplicates) and still create exactly one payment. The client sends an `Idempotency-Key`
header; the server stores the first result under that key and replays it for every repeat.

## Who it's for

- Developers learning or testing the idempotency-key pattern on PostgreSQL.
- Shoppers on the checkout page (`public/`), who must never be charged twice for one click.

## Requirements

### Payments (PAY)

| ID | Requirement | Where in code |
|----|-------------|---------------|
| PAY-01 | `POST /payments` with a JSON body `{ orderId, amount }` creates one payment row and returns it with status 201. | `server.mjs` `pay()` |
| PAY-02 | Each payment gets a server-generated UUID `id`. | `randomUUID()` in `pay()` |
| PAY-03 | `amount` is an integer in cents. | `payments.amount int`; label in `index.html` |

### Idempotency (IDEM)

| ID | Requirement | Where in code |
|----|-------------|---------------|
| IDEM-01 | `POST /payments` requires an `Idempotency-Key` header; without it the server answers 400. | request handler |
| IDEM-02 | The first request with a key claims it; the payment and the saved response commit in one transaction, or neither does. | `BEGIN` … `COMMIT` in `pay()` |
| IDEM-03 | A repeat with the same key and the same body returns the saved response with status 200 and creates no new payment. | `claimed.rowCount === 0` branch |
| IDEM-04 | Concurrent requests with the same key wait for the first to commit, then get its saved response. | `INSERT … ON CONFLICT DO NOTHING` row lock |
| IDEM-05 | A repeat with the same key but a different body is refused with 422 and `{ "error": "key reused with a different body" }`. | SHA-256 `request_hash` compare |
| IDEM-06 | If the first request fails and rolls back, the key is free again and a retry can succeed. | `ROLLBACK` in `catch` |

### Checkout page (UI)

| ID | Requirement | Where in code |
|----|-------------|---------------|
| UI-01 | `GET /` serves a checkout card showing the order number, an amount field and a Pay button. | `public/index.html` |
| UI-02 | The page makes one idempotency key per page load, so double clicks and resubmits pay once. | `public/app.js` |
| UI-03 | The Pay button is disabled while a request is in flight. | `button.disabled` in `app.js` |
| UI-04 | The page shows "Paid. Payment <id>" on success and "Payment failed: <reason>" on error, in a `role="status"` region. | `app.js`, `#status` |

### Verification (TEST)

| ID | Requirement | Where in code |
|----|-------------|---------------|
| TEST-01 | A script sends the same payment five times at once with one key and expects one 201, four 200s and one payment id. | `test.sh` |
| TEST-02 | The same script reuses the key with another amount and expects 422. | `test.sh` |

## Out of scope

| Item | Reason |
|------|--------|
| Real card charging or a payment provider | The lab is about the idempotency pattern; a "payment" is a database row. |
| Authentication and per-user key scoping | Not implemented; keys are global. Needed before any real use. |
| Key expiry or cleanup | Keys are kept forever; fine for a lab, not for production volume. |
| Currencies other than an implied single one | No currency column or field exists. |
| Input validation beyond the database constraints | Not implemented; see Gaps in [ARCHITECTURE](ARCHITECTURE.md). |
| Refunds, payment listing or lookup endpoints | Only creation is part of the experiment. |
| Multiple orders on the page | The order number is fixed at `123` in `index.html`. |

## Success measure

`sh test.sh` prints one `201` and four `200` lines with the same payment id, then a `422`.
