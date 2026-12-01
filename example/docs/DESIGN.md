---
version: alpha
name: idempotency-lab checkout
description: A single centered checkout card with a form and a status line.
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  background: "#f6f7f9"
  surface: "#ffffff"
  on-surface: "#111827"
  on-primary: "#ffffff"
  muted: "#6b7280"
  line: "#e5e7eb"
  success: "#15803d"
  danger: "#b91c1c"
typography:
  headline:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: 600
  body:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
  body-sm:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
  label:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 500
  button:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1
rounded:
  md: 10px
spacing:
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 10px 12px
  border:
    backgroundColor: "{colors.line}"
    height: 1px
  status-ok:
    textColor: "{colors.success}"
    typography: "{typography.body-sm}"
  status-error:
    textColor: "{colors.danger}"
    typography: "{typography.body-sm}"
  order-meta:
    textColor: "{colors.muted}"
    typography: "{typography.body-sm}"
---

Refers to: [PRD](PRD.md), [ARCHITECTURE](ARCHITECTURE.md), [API](API.md).

# Design

## Overview

One screen: a white card centered on a light gray page, holding the title "Pay for your
order", the order number, an amount field, a full-width Pay button and a status line.
The look is plain and calm so the result of the payment is the only thing that changes.
Tokens come from `public/styles.css`.

## Colors

- **Primary `#2563eb`** for the Pay button; **`#1d4ed8`** on hover.
- **Background `#f6f7f9`** behind the card; **surface `#ffffff`** for the card and input.
- **Ink `#111827`** for text; **muted `#6b7280`** for the order line.
- **Line `#e5e7eb`** for the card and input borders (1px).
- **Success `#15803d`** and **danger `#b91c1c`** only for the status line.

## Typography

Inter, falling back to `system-ui, sans-serif`. The page does not load Inter, so most
visitors see the system font.

| Role | Size | Weight |
|------|------|--------|
| Headline (h1) | 1.25rem | 600 |
| Body | 1rem | 400 |
| Muted text, status | 0.875rem | 400 |
| Label | 0.875rem | 500 |
| Button | 1rem, line-height 1 | 600 |

## Layout

- The body is a full-height grid that centers the card.
- Card width is `min(360px, 100% - 32px)`, so it keeps 16px margins on small screens.
- Spacing is a base of 8px (`--space`) used in multiples: 8 under the title and label,
  24 under the order line, 16 above the button and status, 32 card padding.
- Inputs and the button span the full card width.

## Components

- **Card** (`main.card`): surface background, 1px line border, 10px radius, 32px padding.
- **Amount input**: number field, min 1, 10px/12px padding, 1px line border, 10px radius.
- **Pay button**: primary fill, white 600-weight text, 12px padding, 10px radius, no border.
  While a request runs it is disabled at 60% opacity with a wait cursor.
- **Border**: the 1px `line` stroke around the card and the input (the format has no border token, so it is a component).
- **Status line** (`#status`, `role="status"`): 0.875rem, keeps 1.5em height so the card
  doesn't jump; green with "Paid. Payment <id>", red with "Payment failed: <reason>".

## Do's and Don'ts

- Do use the CSS variables in `:root`; add a new variable before adding a new color.
- Do keep spacing in multiples of 8px.
- Do disable the Pay button while a request is in flight.
- Do keep status messages in the `role="status"` element so screen readers announce them.
- Don't use the success or danger colors outside the status line.
- Don't add a second primary button to the card.
- Don't hard-code colors in components (the button's `#fff` text is the one exception today).
