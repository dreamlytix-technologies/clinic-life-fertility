# Reports: smaller summary cards (2026-11-26)

## Request
Change the design of the four summary cards on Reports (Collected online, Due at the centre, Total, Booked) and make them smaller.

## Change
- `src/components/admin/ui.tsx` `Stat`: compact tile.
  - Coloured 3px bar on the left (new `accent` prop).
  - Small uppercase label.
  - Value at 1.15rem (was 1.6rem), with the hint on the same line, cut short if long; the full hint shows on hover.
  - Padding `py-2` (was `py-3.5`).
  - The card is about half as tall as before.
- `src/app/admin/(panel)/reports/page.tsx`: the accents are green for online, gold for due at the centre, plum for total and grey for booked. The gap between cards is now 2 (was 3).

`Stat` from `ui.tsx` is used only on Reports. The dashboard has its own separate `Stat`, which was not changed.

## Checks
- `tsc` is clean.
- Not seen in the browser: the browser pane is signed out of the staff panel.
