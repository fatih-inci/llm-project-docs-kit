Refers to: [PRD](PRD.md), [ERD](ERD.md), [ARCHITECTURE](ARCHITECTURE.md).

# HTTP API

Base URL locally: `http://localhost:3000`. No authentication.

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/` | Checkout page (`public/index.html`, `text/html`). |
| GET | `/styles.css` | Stylesheet (`text/css`). |
| GET | `/app.js` | Checkout script (`text/javascript`). |
| POST | `/payments` | Create a payment once per idempotency key. |

Any other method or path returns `400` with an empty body. Query strings are not stripped,
so `GET /?x=1` also returns 400.

### POST /payments

Request headers:

| Header | Required | Value |
|--------|----------|-------|
| `Idempotency-Key` | yes | Any non-empty string; the page and `test.sh` use a UUID. |
| `Content-Type` | not checked | `application/json` |

Request body:

```json
{ "orderId": "123", "amount": 1000 }
```

| Field | Type | Meaning |
|-------|------|---------|
| `orderId` | string | Order being paid. |
| `amount` | integer | Amount in cents. |

Responses:

| Status | When | Body |
|--------|------|------|
| 201 | First request with this key; the payment was created. | Payment object |
| 200 | Repeat with the same key and identical body (including key order). | The saved payment object from the first request |
| 400 | `Idempotency-Key` missing, or wrong method/path. | empty |
| 422 | Same key, different body. | Error object |

Payment object:

```json
{ "id": "0b6f0c5e-6a51-4c1c-9a59-0d7f3c2b8f11", "orderId": "123", "amount": 1000 }
```

Example:

```sh
curl -i -X POST http://localhost:3000/payments \
  -H "Idempotency-Key: $(node -e 'console.log(crypto.randomUUID())')" \
  -H "content-type: application/json" \
  -d '{"orderId":"123","amount":1000}'
```

Concurrent requests with the same key block until the first commits, then get 200 with
its saved response.

## Error format

Every error with a body uses one shape:

```json
{ "error": "<human-readable message>" }
```

The checkout page reads `error` and shows it after "Payment failed:".

## Error codes

| Status | `error` message | Cause |
|--------|-----------------|-------|
| 400 | (no body) | Missing `Idempotency-Key`, or any route other than those above. |
| 422 | `key reused with a different body` | The key exists with a different `request_hash`. |

Not handled today (see Gaps in [ARCHITECTURE](ARCHITECTURE.md)): malformed JSON, a missing
`orderId`/`amount`, a non-integer amount and database errors throw an uncaught error. No
response is sent and the Node process exits, so the client sees a dropped connection.
