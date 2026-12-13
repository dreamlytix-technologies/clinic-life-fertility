# Schedule page tidy-up (2026-11-26)

## Requests
1. "Block single times": remove the Free / Blocked / Booked legend, and move the other controls (date, Block all free times, Open all blocked) to the top right, beside the title.
2. "Weekly hours" box: remove "Fee ₹710".
3. Remove "Weekly hours and fees are part of the website settings. Ask your developer to change them."

## Changes
- `src/components/admin/ScheduleManager.tsx`:
  - The legend row and the `Legend` helper are removed.
  - The date picker and the two bulk buttons are now the `aside` of the card's title bar, on the right of "Block single times". They wrap on narrow screens.
  - The card body now starts straight with the message and the time grid.
- `src/app/admin/(panel)/schedule/page.tsx`:
  - The Weekly hours list shows only the day and its hours (no Thursday fee line).
  - The "Ask your developer" footnote under "Fees & booking rules" is removed.
  - The fee rows inside "Fees & booking rules" are unchanged.

## Checks
- `tsc` is clean, including the unused-code check.
- Signed in as Admin, `/admin/schedule` returns 200:
  - the date field comes right after the title;
  - no legend;
  - no "Fee" in the Weekly hours box;
  - no developer note.
- Not seen in the browser: the browser pane is signed out.
