# Admin: Appointments card buttons follow the status (2026-11-26)

## Request
On the Appointments tab, Admin should see all the buttons that fit each booking's status.

## Problem
Admin's buttons did not depend on the status:
- "Add Rx" and "Print slip" showed on **every** card, including cancelled, no-show, pending and refunded ones.
- A fully paid Confirmed card showed only Print slip, with no Add Rx.
- Front desk also got Print slip on cancelled and pending cards.

## Rule now (`src/app/admin/(panel)/appointments/page.tsx`)
The buttons depend on the status first. Each role then gets only the ones its permissions allow, and Admin has every permission.

| Status | Admin | Front desk | Doctor | Jr. Doctor |
|---|---|---|---|---|
| Confirmed, money due (Online / Offline) | Payment + Add Rx | Payment | Add Rx | Add vitals |
| Confirmed, fully paid | Add Rx + Print slip | Print slip | Add Rx | Add vitals |
| Completed | Prescribed | Prescribed | Prescribed | Prescribed |
| Pending, cancelled, no-show, refunded, expired | none | none | (not shown) | (not shown) |
| Any future date | none | none | (not shown) | (not shown) |

The Front desk never gets "Open" or Rx buttons, and a card never has more than two buttons.

## Server side (`src/core/admin/roles.ts`)
`canPrintSlip` now also requires an active booking (Confirmed, or an old Rescheduled one) that is fully paid. New helper: `isActiveBooking`. The slip page and the visit page already use `canPrintSlip`, so they follow the same rule.

## Checks
- `tsc` is clean.
- `npm test`: 38/38 pass.
- New test: "print slip follows the status: only a fully paid Confirmed booking, never cancelled".
- Not checked in the browser: the browser pane is signed out.
