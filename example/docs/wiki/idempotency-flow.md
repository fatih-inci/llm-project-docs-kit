---
sources: [server.mjs, docs/ARCHITECTURE.md, docs/API.md]
updated: 2026-12-01
---

# Idempotency flow

How `pay(key, body)` in `server.mjs` makes one payment per `Idempotency-Key`.

1. Hash the body: SHA-256 hex of `JSON.stringify(body)`. Key order in the JSON changes the hash.
2. `BEGIN` on a pooled client.
3. Claim the key: `INSERT INTO idempotency_keys (key, request_hash) … ON CONFLICT DO NOTHING RETURNING key`.
   If another open transaction already inserted the same key, this statement waits for it to
   commit or roll back.
4. Claimed (one row returned):
   - Build `{ id: randomUUID(), orderId, amount }`.
   - `INSERT INTO payments`, then `UPDATE idempotency_keys SET response = <payment>`.
   - `COMMIT`, return **201** with the payment.
5. Not claimed (zero rows): `ROLLBACK`, then read the key row outside the transaction.
   - Same `request_hash`: return **200** with the saved `response`.
   - Different hash: return **422** `{ "error": "key reused with a different body" }`.
6. Any error: `ROLLBACK` and rethrow; the key is released, so a retry can claim it.

## Why it holds under concurrency

The primary key on `idempotency_keys.key` serializes claims, and the payment and response
commit together, so a committed key always has a payment. See [data model](data-model.md)
and the [concurrency test](concurrency-test.md).

## Client side

The [checkout page](checkout-page.md) creates one key per page load, so repeated clicks replay.
