# Doctor / Jr. Doctor rules, Completed only by Rx, completed card tint — 2026-11-26

## Requests
1. Doctor and Jr. Doctor **cannot see future-date bookings**.
2. Doctor and Jr. Doctor see **only Confirmed and Completed** patients. This undoes the "also show Rescheduled" change from earlier today.
3. The status becomes **Completed only when the doctor writes the prescription**, never otherwise. Completed cards get a slightly different background.

## What changed
### 1. No future dates for Doctor / Jr. Doctor
- `roles.ts`: added `seesFutureDates(role)` and `canSeeBooking(role, booking, today)`. The latter checks the status and that the date is today or earlier.
- **Appointments list:**
  - Opening a future date (`?date=…`) shows **today** instead.
  - The "next day" arrow is greyed out from today onward.
  - The date picker cannot go past today.
  - Search only finds bookings up to today.
- **Visit page:** a future booking returns *not found*.
- **API:**
  - The list is capped at today.
  - Opening one booking or saving vitals / Rx on a future booking returns 404.
- Admin and Front desk are unchanged; they still see every date.

### 2. Confirmed and Completed only
- Doctor and Jr. Doctor are back to **Confirmed + Completed**. Rescheduled is hidden again, and their status filter shows only Completed and Confirmed.
- Vitals and Rx can be added only on **Confirmed** visits. After Completed, only Admin can correct them.

### 3. Completed only through the prescription
- `PATCH /api/admin/appointments` with status COMPLETED is now refused for **every role, including Admin**. It returns 409 `COMPLETED_BY_RX` with "A visit becomes Completed only when the doctor writes the prescription."
- The only way to Completed is the existing one: when the doctor saves a full prescription, the visit becomes Completed automatically (`store/shared.ts`).
- **Demo data:** previously about 35% of demo Completed visits had no prescription. Now every Completed demo visit has one, to match the rule.

### Completed cards look different
- **Appointments list:** Completed cards have a soft green background (`#EEF6F0`) with a matching outline.
- **Dashboard timeline:** Completed rows in "Today's patients" get the same soft green.

## Checked
- `tsc` is clean, and **36/36 tests pass**. One new test covers no future dates for Doctor and Jr. Doctor, and every date for Admin and Front desk. The roles tests are back to Confirmed + Completed.
- The dev server was restarted so the demo data rebuilt: **278 / 278** Completed bookings have a prescription.
- Over HTTP as each demo login:

| Login | `?date=27 Nov` shows | Future visit page | API for 27 Nov | Rescheduled today | Filter |
|---|---|---|---|---|---|
| admin@ | Tomorrow, 27 Nov | 200 | 10 items | shown | all 6 |
| frontdesk@ | Tomorrow, 27 Nov | 200 | 10 items | shown | all 6 |
| doctor@ | **Today, 26 Nov** | **404** | **0** | hidden | Completed, Confirmed |
| nurse@ | **Today, 26 Nov** | **404** | **0** | hidden | Completed, Confirmed |

- Setting a Confirmed booking to Completed by hand: admin@ and frontdesk@ both get **409 COMPLETED_BY_RX**.
- Seen in the browser (as Admin): Completed cards on the Appointments list have the green tint.

## Open point
A **Rescheduled** booking can never reach Completed:
- Doctors don't see it.
- Vitals and Rx are only allowed on Confirmed.
- There is no Rescheduled → Confirmed status change.

This needs a decision, for example having a reschedule put the booking back to Confirmed on its new date.
