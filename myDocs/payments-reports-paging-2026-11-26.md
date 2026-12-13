# Payments & Reports: pagination and one-screen layout — 2026-11-26

## Request
Add pagination to Payments and Reports, and make only those two pages fit the screen (no page scroll).

## What changed
- **New `src/components/admin/Pager.tsx`**
  - `paginate(list, ?page, size)` works out the current page (it clamps to the last page) and slices the list.
  - `Pager` shows "Showing 1–20 of 288 bookings" with ‹ 1 2 … 15 › links, at the bottom of the table card. It is hidden when there is nothing to show.
- **Payments** (`payments/page.tsx`)
  - 20 bookings per page. Links keep the chosen period, e.g. `?range=month&page=2`.
  - The header still shows the "N online · N offline · ₹X collected" totals for the whole period.
- **Reports** (`reports/page.tsx`)
  - 20 days per page.
  - The cards and the **Total row** still cover the whole period, not just the visible page.
- **One screen on desktop (1024px and wider)**
  - Both pages are marked `data-fit-screen`, which the panel layout already supports. The page itself no longer scrolls.
  - The header (and the cards on Reports) keep their size. The table card fills the rest of the screen.
  - The table scrolls inside the card, with the **column headings fixed at the top**. On Reports the **Total row is fixed at the bottom**.
  - The pager is always visible under the table.
  - Phones and tablets scroll the page as before.

## Checked
- `tsc` is clean.
- Signed in as admin (demo data):

| URL | Result |
|---|---|
| Payments, This month | 20 rows, "Showing 1–20 of 288 bookings", pages 1 2 … 15 |
| Payments, page 2 | rows 21–40 |
| Payments, page 99 | clamped to the last page, "281–288 of 288" |
| Reports, This year | 20 rows, "1–20 of 27 days", page 2 shows 21–27 |
| Reports, Today | 1 day, no page links |

- All returned 200 with `data-fit-screen` present.
- Not checked by eye. The browser pane isn't signed in.
