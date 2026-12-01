---
sources: [public/index.html, public/app.js, public/styles.css, docs/DESIGN.md]
updated: 2026-12-01
---

# Checkout page

Served by [the server](payments-server.md) at `/`.

## Markup (`public/index.html`)

A `main.card` with the heading "Pay for your order", the order number (`#order`, fixed at
`123`), an amount input in cents (`min="1"`, default `1000`), a Pay button and a
`#status` paragraph with `role="status"`.

## Behavior (`public/app.js`)

- `crypto.randomUUID()` once per page load becomes the idempotency key.
- On submit: disable the button, show "Paying…", `POST /payments` with the key and
  `{ orderId, amount }`.
- Success: "Paid. Payment <id>" in green. Error: "Payment failed: <error or HTTP status>" in red.
- The button is re-enabled when the request finishes.
- Changing the amount after a payment on the same page load sends the same key with a new
  body, which the server refuses with 422 (see [idempotency flow](idempotency-flow.md)).

## Styles (`public/styles.css`)

CSS variables in `:root`: primary `#2563eb` (hover `#1d4ed8`), background `#f6f7f9`, card
`#ffffff`, ink `#111827`, muted `#6b7280`, line `#e5e7eb`, success `#15803d`, danger
`#b91c1c`, radius `10px`, spacing base `8px`. Font stack `Inter, system-ui, sans-serif`;
Inter is not loaded by the page.
