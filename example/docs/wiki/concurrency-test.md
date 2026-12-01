---
sources: [test.sh, docs/RUNBOOK.md]
updated: 2026-12-01
---

# Concurrency test

`test.sh` checks the [idempotency flow](idempotency-flow.md) against a running server at
`http://idem-api:3000/payments`.

1. Sends `{"orderId":"123","amount":1000}` five times in parallel with the fixed key
   `3d9e4d7a-84e0-4bc8-aea1-264377393dda`.
2. Prints each status code and payment `id`. Expected on a fresh database: one `201`, four
   `200`, one shared id.
3. Sends the same key with `"amount":2000`. Expected: `422`.

Notes:

- The host name `idem-api` implies a Docker network; the repo has no compose file. The
  RUNBOOK lists the `docker run` commands.
- The key is fixed, so later runs against the same database return five `200`s.
- Results are written to `/tmp/r1`…`/tmp/r5` and `/tmp/s1`…`/tmp/s5`.
