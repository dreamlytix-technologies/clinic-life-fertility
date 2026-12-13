# Future dates locked, no "Open" for Front desk, past completed = Prescribed only (2026-11-26)

## Requests
1. Do not show the **Open** option to the Front desk role in any case.
2. No one can do anything on a **future date** except **Add appointment**.
3. On a **past date**, a **Completed** visit shows only **Prescribed**; remove Print slip.

## 1. No "Open" for the Front desk
- On the Appointments cards, the Front desk never gets an **Open** button. That is where Open used to show, on Pending, Cancelled and No-show cards. Those cards now show just **Print slip**, or no button at all.
- The visit page still opens by clicking the card.

## 2. Future dates are read-only for everyone, Admin too
- **Rule:** `isFutureBooking(a, today)` and `FUTURE_MESSAGE` in `src/core/admin/roles.ts`. "Today" is the clinic's date in its time zone.
- **Server:** these are refused with **409 `FUTURE_DATE`**:
  - status change (`PATCH /api/admin/appointments`)
  - patient details (`PATCH /api/admin/appointments/:id`)
  - vitals / Rx
  - reschedule
  - payment at the centre (in `recordCentrePayment`)
- **Cards:** a booking on a future date has **no buttons** at all: no Payment, Print slip, Add Rx or Open. Free slots on that day still show **Add appointment**, and creating a booking there still works.
- **Visit page:**
  - a lock note reads "This booking is on a future date. Nothing can be done on it until the day of the visit.";
  - patient details are read-only;
  - vitals and Rx can't be edited;
  - there is no Print slip and no printable slip.
- Doctor and Jr. Doctor already can't see future dates.

## 3. Past completed visit: only "Prescribed"
- A **Completed** visit dated **before today** shows only **Prescribed** on its card, full width. Its visit page has no Print slip.
- A visit completed **today** still shows Prescribed | Print slip. The request said "past date".
- **Printing the prescription** (Rx print) is unchanged.

## Card buttons now
| Card | Front desk | Admin |
|---|---|---|
| Future date (any status) | none | none |
| Online / Offline (money due) | Payment | Payment |
| Confirmed, fully paid | Print slip | Print slip |
| Completed, past date | Prescribed | Prescribed |
| Completed, today | Prescribed \| Print slip | Prescribed \| Print slip |
| Pending / Cancelled / No-show | Print slip (no Open) | Add Rx \| Print slip (as before) |

## Checked
- `tsc` is clean and **37/37 tests pass**. The front desk test now books a slot on the next day (allowed) and checks that a payment on it is refused with `FUTURE_DATE`.
- Over HTTP, with today = 26 Nov:
  - **Admin and Front desk on 25 Nov:** Completed cards show only Prescribed. The No-show card shows Print slip for the Front desk, and Add Rx | Print slip for Admin.
  - **26 Nov:** Completed cards show Prescribed | Print slip.
  - **27 Nov:** all 7 bookings have no buttons, and 13 free slots show Add appointment.
  - **Future visit page:** the note shows, with no patient form and no Print slip.
  - **Future-date API calls as Admin and Front desk:** details, payment and status each returned **409 FUTURE_DATE**.
  - **Doctor and Jr. Doctor:** not checked this round, because the login rate limit (429) was hit. Restarting the server would clear it but also wipe the demo bookings. They share the same card code and can't see future dates.
- Screenshot as frontdesk@ on 27 Nov: the booking cards have no buttons, and the free slots have Add appointment.

## Note
- **Cancelling a future booking** is now blocked too, because "no one can do anything".

## Correction: Prescribed never shows with Print slip (any date)
The user clarified: "when Prescribed shows, remove the Print slip option", whatever the date.

- **Cards:** a Completed or prescribed visit shows **only Prescribed**, today included. Print slip is hidden whenever the card would show Prescribed.
- **Visit page:** a Completed or prescribed visit has **no Print slip** and no printable slip.
- **Rx print:** printing the prescription is unchanged.
- The table above now reads: **Completed (any date) → Prescribed** for both Front desk and Admin.
- **Checked:**
  - `tsc` is clean.
  - In the browser as frontdesk@ on 26 Nov (today): 18 Completed cards show only "Prescribed", and 2 No-show cards show "Print slip".
  - A completed visit page has no Print slip button.
