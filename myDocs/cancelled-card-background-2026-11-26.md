# Appointments: cancelled cards get their own background (2026-11-26)

## Request
Show Cancelled status cards with a different background.

## Change (`src/app/admin/(panel)/appointments/page.tsx`)
Cancelled cards now have a light-red background (`#FBEFF1`) with a soft red border (`#EFD2D7`). This matches the red Cancelled badge. Refund pending and Refunded cards use the same look, because they follow a cancellation (`CANCELLED_LOOK`).

Card backgrounds now:

| Card | Background |
|---|---|
| Completed | light green |
| Confirmed, fully paid | light blue |
| Cancelled / refund pending / refunded | light red |
| Everything else | white |

No-show cards stay white.

## Checks
- `tsc` is clean.
- Live check as Admin: the 27 Nov Cancelled card has the red background, and no other card does.
