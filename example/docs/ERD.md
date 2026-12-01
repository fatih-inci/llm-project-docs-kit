Refers to: [PRD](PRD.md), [ARCHITECTURE](ARCHITECTURE.md), [API](API.md).

# Data model

Both tables are created at server start by `CREATE TABLE IF NOT EXISTS` in `server.mjs`.
There are no migrations and no foreign keys.

```mermaid
erDiagram
    IDEMPOTENCY_KEYS {
        text key PK
        text request_hash
        jsonb response
    }
    PAYMENTS {
        text id PK
        text order_id
        int amount
    }
    IDEMPOTENCY_KEYS |o--o| PAYMENTS : "response.id holds"
```

## idempotency_keys

| Column | Type | Null | Meaning |
|--------|------|------|---------|
| key | text | no (PK) | Value of the `Idempotency-Key` header, as sent. |
| request_hash | text | no | SHA-256 hex of `JSON.stringify(body)` from the first request. |
| response | jsonb | yes | The payment object returned to the first request: `{ id, orderId, amount }`. |

## payments

| Column | Type | Null | Meaning |
|--------|------|------|---------|
| id | text | no (PK) | UUID v4 from `crypto.randomUUID()`. |
| order_id | text | no | `orderId` from the request body. |
| amount | int | no | Amount in cents. |

## Rules the diagram can't show

- `idempotency_keys.key` is unique (primary key); that uniqueness is what blocks duplicates.
- The link between the tables is logical only: `response->>'id'` equals `payments.id`. No foreign key enforces it.
- A key row and its payment row are written in the same transaction, so a committed key always has a payment.
- `response` is NULL only inside the open transaction; other sessions never see a committed key with a NULL response.
- `request_hash` depends on JSON key order, so `{"amount":1,"orderId":"1"}` and `{"orderId":"1","amount":1}` hash differently.
- `order_id` is not unique: one order can have several payments if they use different keys.
- `amount` has no check constraint; zero and negative values are accepted by the database.
- Rows are never updated after commit and never deleted.
