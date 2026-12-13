# Offline bookings show "Offline" — 2026-11-26

## Request
Not every appointment is booked online. Some are made offline (at the centre or by phone) and have no transaction ID. For those, show **Offline**.

## How an offline booking is recognised
`isOfflineBooking(a)` in `src/core/domain.ts` is true when the booking has **no online payment record at all**.
- Such a booking never started an online payment, so it has no transaction ID, and the whole fee is paid at the centre.
- A booking whose online payment failed or is still pending is **not** offline. It keeps its payment status.

## Where it shows

| Place | Before | Now |
|---|---|---|
| **Payments** page (`payments/page.tsx`) | Only bookings with an online payment | Offline bookings are listed too. **Transaction** shows an `OFFLINE` tag and **Payment** shows "At centre". The header reads "N online · N offline · ₹X collected". The intro text was updated. |
| **Visit page › Payment card** (`AppointmentEditor.tsx`) | "No online payment." | Transaction `OFFLINE` tag, with "Booked at the centre. No online payment, so no transaction ID; the full fee is paid at the centre." |
| **Printed slip** (`Acknowledgement.tsx`) | Status "No payment", Transaction ID "—" | Status "Pay at centre", Transaction ID "Offline" |
| **Patient confirmation page** | "No payment" / "—" | "Pay at centre" / "Offline" |
| **CSV export** (`core/admin/reports.ts`) | Empty Transaction ID | "Offline" |

Reports and the dashboard need no change. Offline bookings already count with ₹0 online and the full fee at the centre.

## Demo data
The demo store had no offline bookings, so about 1 in 7 paid bookings is now offline (`src/core/store/demo-data.ts`). Each has no payment, ₹0 advance, and the history note "Booked at the centre (offline), confirmed".
- They are chosen from the slot time and day, not the random stream, so every other demo booking keeps the same values.
- The dev server was restarted to rebuild the data. A restart signs the browser out.

## Not included
There is still **no way for staff to create an offline booking** in the panel. Every booking today starts on the website. Offline bookings exist only in the demo data or if added straight to the database. A staff "New booking (offline)" form would be a separate piece of work.

## Checked
- `tsc` is clean and 34/34 tests pass.
- After the restart, signed in as admin:
  - Payments for the last 7 days: 200, "79 online · 10 offline · ₹15,960 collected". An offline row reads "Farzana Yasmin … OFFLINE · At centre · ₹0 · ₹610 · Completed".
  - Visit page for that booking: 200. The slip shows "Transaction ID Offline" and "Status Pay at centre", and the Payment card shows the offline note.
  - The CSV for 20–26 Nov has 89 rows, 10 of them with "Offline" as the Transaction ID.
- Not checked by eye.
