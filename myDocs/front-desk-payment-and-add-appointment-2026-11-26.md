# Front desk: Payment and Add appointment popups — 2026-11-26

## Request
On the Appointments cards for the Front desk:
- a Confirmed booking shows **Payment**;
- an empty slot (nobody booked) shows **Add appointment**;
- both open a popup.

Choices made with the user:
- Payment **records money taken at the centre**.
- Free slots are **mixed into the list by time**.
- A new booking is **Confirmed, pay at centre**.

## Who sees it
Anyone with `bookings.edit`, which is **Front desk and Admin**. Doctor and Jr. Doctor never see these buttons, and the API refuses them (403).

## Appointments list (`src/app/admin/(panel)/appointments/page.tsx`)
- **Confirmed card:** the left footer button is **Payment** while money is still due, and changes to **✓ Paid** once fully paid. Print slip stays on the right. Other statuses keep the old Open / Rx button.
- **Free slots:**
  - On a day view with **All statuses** and no search, every slot that is still bookable and has **nobody booked** appears as a dashed card at its time among the bookings.
  - Each card is marked **Free**, says "No one has booked this slot.", and has **+ Add appointment**.
  - Slots in the past, blocked or full are not shown.
- Free cards count toward the 20-per-page paging. The footer reads "… of N: X bookings · Y free slots".

## Popups (`src/components/admin/FrontDeskActions.tsx`, new)
### Payment: "Take payment at the centre"
- Shows the consultation fee, paid online, already paid at the centre (if any) and the **balance due**.
- **Amount received (₹)** is pre-filled with the balance; a part payment is allowed.
- **Paid by:** Cash / UPI / Card.
- **Record payment** saves it. The list refreshes, and the card shows ✓ Paid when nothing is left.
- Refused:
  - more than the balance (422, "More than the balance due (₹…)");
  - an already fully paid booking (409);
  - any status other than Confirmed (409).

### Add appointment
- Shows the date, time and "Confirmed, pay at the centre (₹fee)".
- Fields: **patient name, age, gender, mobile, email (optional), reason for visit, note (optional)**.
- The server checks every field and shows errors under each one.
- Saved as **Confirmed**, **offline** (no online payment, advance ₹0), with the full fee due. The staff note reads "Booked at the front desk by …".
- Age is 1–120 here, while online booking stays 16–70.
- If someone else took the slot in the meantime, the popup shows "That slot was just booked…".

## Server
- `src/core/admin/service.ts`:
  - `createStaffBooking(store, body, actor)`: checks the slot with the staff availability, then books it atomically with `store.reserve` (capacity-safe).
  - `recordCentrePayment(store, id, body)`: saves a payment with provider **`CENTRE`**, status PAID, the mode (CASH / UPI / CARD) and an ID like `CENTRE-1A2B3C4D`.
- **API:**
  - `POST /api/admin/appointments` creates a booking.
  - `POST /api/admin/appointments/:id/payment` records a payment.
  - Both need `bookings.edit`.
- `src/core/domain.ts` has new helpers:
  - `CENTRE_PROVIDER`, `PAY_MODES`, `PAY_MODE_LABELS`
  - `isCentrePayment`, `onlinePayments`
  - `paidTotal`, `paidOnline`, `paidAtCentre`, `balanceDue`
  - `isOfflineBooking` now means "no **online** payment".

### Money taken at the centre is kept apart from online money
- **Payments page:** new **At centre** column. Transaction ID, payment status and the "Online" total use online payments only.
- **CSV export:** new **Paid at centre (₹)** column. "Due at centre" is now the real balance. "Paid online" excludes centre money.
- **Visit page Payment card:**
  - lines for Paid online, Paid at the centre, and **Balance due at the centre** (or **Fully paid**);
  - each centre payment is listed as "At centre · UPI · date".
- **Patient slip and confirmation page:** they still show only the online payment.

Amounts are kept in **paise** like the rest of the app. The popup takes rupees and converts them. The first browser test showed 40000 in the box for a ₹400 balance, and that was fixed.

## Checked
- `tsc` is clean, and **37/37 tests pass**. The new test covers:
  - booking a free slot (Confirmed, offline, whole fee due);
  - the same slot refused as SLOT_FULL;
  - a bad mobile number refused with a field error;
  - a ₹300 part payment, then over-payment refused, then the rest, then ALREADY_PAID;
  - an online booking's balance, where centre money is not counted as online;
  - INVALID_STATUS for a cancelled booking.
- In the browser as **frontdesk@demo.test**, on 27 Nov:
  - free slots appeared as dashed cards between the bookings, and Confirmed cards had Payment;
  - the Payment popup showed fee ₹610, paid online ₹210, balance ₹400, with 400 pre-filled;
  - recording ₹400 by UPI for Debasree Halder turned the card into **✓ Paid**. Her visit page then showed Paid online ₹210, Paid at the centre ₹400 and Fully paid, with "At centre · UPI".
  - Add appointment: submitting empty showed errors on name, age, mobile and reason. Saving "Test Desk Patient", 31, at 11:30 AM created a Confirmed card with a Payment button in that slot.
- Over HTTP:
  - Admin also gets Payment and Add appointment, and the Payments page has the At centre column.
  - Doctor gets neither button, and the create API returns 403.
- **Demo data changed by the test** (in memory; a restart resets it): Debasree Halder (27 Nov 12:00) is paid ₹400 by UPI, and "Test Desk Patient" is booked at 27 Nov 11:30. Arpita Majumder was left untouched for your own test.

## Not done
- The Prisma store's `addPayment` does not save `providerPaymentId` / `paidAt`. The app runs on Mongo or memory, so this doesn't matter now.
- The dashboard has no Payment or Add appointment buttons; only the Appointments list does.

## Later the same day: same-size cards, Print slip only after payment
Requests:
1. Every card should be the same size.
2. Don't show Payment and Print slip together; show Print slip only after payment.

- **Same size:** the card grid uses `auto-rows-fr`, so every card on the page (booking or free slot) gets the same height, set by the tallest. Checked at 1280×800 on 27 Nov: all 20 cards are **176px** tall.
- **Print slip after payment:**
  - On a Confirmed card with money due, the footer shows **only Payment**, full width.
  - Once fully paid, it shows **✓ Paid | Print slip**.
  - Other statuses keep their usual footer.
  - The visit page follows the same rule: no Print slip button, no printable slip and no `?print=1` auto-print while a Confirmed booking still has money due. This applies to Admin and Front desk alike.
- **Checked in the browser** as frontdesk@:
  - Koyel Ghosh (27 Nov 10:00) showed only Payment. After recording the full payment in cash, the card showed Paid | Print slip, and her visit page had Print slip and the slip.
  - Arpita Majumder (unpaid) has neither.
  - `tsc` is clean and 37/37 tests pass.
- **Demo data changed by the test** (in memory; reset on restart): Koyel Ghosh is paid in cash.

## Later the same day: patient details in the Payment popup
Request: "in Take Payment show the patient details also so Front desk can confirm last time and change if we have any mistake".

- **Popup** (`PaymentButton` in `src/components/admin/FrontDeskActions.tsx`):
  - New **Patient details** box at the top, filled in from the booking: name, age, gender, mobile, email (optional).
  - Hint: "Check these with the patient. Correct anything that is wrong before you record the payment."
  - Uses the same phone clean-up as Add appointment.
  - If the booking has no gender, the select starts on "Choose…".
  - The popup scrolls on short screens.
- **Saved together:** **Record payment** sends `{ amount, mode, patient }`.
- **Server** (`recordCentrePayment` in `src/core/admin/service.ts`):
  - Checks the details first. Age must be 1–120, the mobile must be a 10-digit Indian number, and the email must be empty or valid.
  - Any error appears under its own field, and **nothing is saved**: no payment and no detail change.
  - If the details pass, corrections are saved with `store.updateDetails` (recorded in history under the front desk user's email). After that the payment is saved.
  - If nothing changed, the details are left untouched.
- **API:** `POST /api/admin/appointments/:id/payment` now also takes `patient`, and the field is optional. It passes the signed-in user's email as the actor.
- **Field errors:** nested fields (`patient.contactNumber`) are reported by their own name (`contactNumber`).

### Checked
- `tsc` is clean and **37/37 tests pass**. The front desk test now:
  - records a part payment with a corrected mobile number and checks that the number was saved;
  - checks that a bad mobile number is refused with a field error and saves no payment.
- In the browser as frontdesk@ on 27 Nov:
  - Arpita Majumder's popup showed her name, 24, Female, mobile and email filled in.
  - Changing the mobile to "12" showed "Enter a valid 10-digit Indian mobile number". After closing, her card was unchanged (still Payment, same number).
  - A test booking "Payment Chek" (11:25 AM) was paid by UPI after correcting the name to "Payment Check" and the mobile number. The card then showed the new name and number with **✓ Paid | Print slip**.
- **Demo data changed by the test** (in memory; reset on restart): the booking "Payment Check" at 27 Nov 11:25, fully paid by UPI.
