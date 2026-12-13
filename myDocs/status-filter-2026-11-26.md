# Appointments status filter: 8 statuses — 2026-11-26

## Request
The user asked to change the Status dropdown to the 8 statuses, with **Cancelled and No-show as one**, because the ₹210 token is never refunded in either case.

## What changed
File: `src/app/admin/(panel)/appointments/page.tsx`

The Status dropdown on the Appointments page now lists "All statuses" followed by these 8:

| # | Option | Matches |
|---|---|---|
| 1 | Pending | `PENDING` |
| 2 | Payment pending | `PAYMENT_PENDING` |
| 3 | Confirmed | `CONFIRMED` |
| 4 | Rescheduled | `RESCHEDULED` |
| 5 | Completed | `COMPLETED` |
| 6 | Cancelled / No-show | `CANCELLED` + `NO_SHOW` |
| 7 | Refund in progress | `REFUND_PENDING` |
| 8 | Refunded | `REFUNDED` |

Other details:
- The old "Waiting (upcoming)" option was removed from the list. The `?status=active` link still works if it is used anywhere.
- Before this change the dropdown hid Payment pending and Refund in progress, and both pending states showed as "Pending".

## Update: Pending merged
The user said "Pending" and "Payment pending" are the same, so they are now one **Pending** option. It matches both `PENDING` and `PAYMENT_PENDING`. The dropdown has 7 statuses after "All statuses":

1. Pending
2. Confirmed
3. Rescheduled
4. Completed
5. Cancelled / No-show
6. Refund in progress
7. Refunded

Checked: today's demo bookings filtered by Pending returned the 2 payment-pending rows.

## Update: Refund in progress removed
At the user's request, **Refund in progress** is no longer offered. The dropdown now has 6 statuses after "All statuses":

1. Pending
2. Confirmed
3. Rescheduled
4. Completed
5. Cancelled / No-show
6. Refunded

The `REFUND_PENDING` status itself still exists in the app. A `?status=REFUND_PENDING` link still filters to it.

## Update: A–Z order
After "All statuses", which stays first, the options are now in alphabetical order. The list is also sorted by label in code, so future additions stay in order.

1. Cancelled / No-show
2. Completed
3. Confirmed
4. Pending
5. Refunded
6. Rescheduled

## Not changed (waiting for the user to confirm)
- Status badges on rows still say "Cancelled" or "No-show" separately.
- The status codes, the allowed changes between statuses, and the refund steps are as before.
- The patient-facing pages are unchanged.

## Checked
- `tsc` is clean and 33/33 tests pass.
- Signed in, the dropdown renders the 9 options above.
- Filtering a past day by Cancelled / No-show, Refunded and Completed returns only matching rows.
