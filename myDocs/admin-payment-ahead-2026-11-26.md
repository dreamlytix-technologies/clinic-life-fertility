# Admin: buttons on future Online / Offline cards (2026-11-26)

## Request
"In Admin, Online and Offline status cards: buttons not showing. Fix it."

## Cause
Today's bookings were all Completed or No-show. Every Online / Offline card was on a **future date** (27 Nov). An earlier rule ("No one can do anything for future date except Add appointment") hid all buttons on future dates, for Admin as well.

## Change: Admin-only exception to the future-date lock
- `src/core/admin/roles.ts`: new `paysAhead(role)`, true only for Admin. `canPrintSlip` lets Admin print a future booking's slip once it is fully paid.
- `src/core/admin/service.ts`: `recordCentrePayment(..., { allowFuture })` skips the FUTURE_DATE check when this is set.
- `src/core/api/index.ts`: the payment route passes `allowFuture: paysAhead(who.role)`.
- `src/app/admin/(panel)/appointments/page.tsx`: on a future date, Admin's Online / Offline cards show **Payment**, and fully paid Confirmed cards show **Print slip**.

Still locked on future dates for everyone, Admin too: Add Rx, vitals, status changes and editing details. Front desk, Doctor and Jr. Doctor keep the full future-date lock.

## Checks
- `tsc` is clean.
- `npm test`: 38/38 pass. The payment test now also covers Admin paying ahead, printing the slip ahead, and Front desk still being blocked.
- Live check as Admin on 27 Nov: Online cards show Payment, the Offline card shows Payment, Pending and Cancelled cards show none.
