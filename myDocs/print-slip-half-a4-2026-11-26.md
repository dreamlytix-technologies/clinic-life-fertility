# Print slip: prints directly, half-A4 size (2026-11-26)

## Request
"onclick of Print Slip do not enter the inside, directly show the print option, and print should be like on an A4 page, 2 patients' prints will come"

## What changed
### Print slip prints in place
- New **`PrintSlipButton`** (`src/components/admin/PrintSlipButton.tsx`). Clicking it loads the slip in a hidden frame and opens the browser's **print dialog straight away**. You stay on the list, the visit page is not opened, and the button reads "Preparing…" for a moment.
- It is used on the Appointments cards and on the visit page header.
- If the slip can't be printed (for example it is not paid yet, or the session has ended), it shows a message and prints nothing.
- The old route (visit page `?print=1` + full-page `Acknowledgement`) is no longer used by staff. The patient's own "Download Confirmation" on the public site still uses the full A4 acknowledgement.

### Half-A4 slip, so 2 patients fit on one A4 sheet
- New **`HalfSlip`** (`src/components/admin/HalfSlip.tsx`), served by **`/admin/slip/:id`** (`src/app/admin/slip/[id]/page.tsx`).
- **Size:** exactly **210 × 148.5 mm**, half an A4 sheet. The page is set to `@page { size: A4 portrait; margin: 0 }`, so a slip prints on the **top half**. The bottom half is left for the next patient's slip, or can be cut off.
- **Contents:**
  - **Header:** clinic name, doctor and Booking ID.
  - **Title row:** "Appointment Slip" and the status ("Confirmed · Fully paid" once paid).
  - **Visit tiles:** date, day, time and visit.
  - **Patient:** name, age / gender, mobile.
  - **Payment:**
    - fee;
    - paid online, with the transaction ID;
    - paid at the centre, with Cash or "UPI <txn no.>";
    - balance.
  - **Clinic and notes:** clinic address and phone; 3 short notes (fee not refundable, bring the slip, arrive on time / emergency delay up to 1 hour).
  - **Footer:** "Computer-generated slip, no signature needed · Printed <date, time>".
- Colours print as shown (`.half-slip` in `globals.css` uses `print-color-adjust: exact`).

### One rule for who may print (`canPrintSlip` in `src/core/admin/roles.ts`)
A slip can be printed only if all of these hold:
- the role has `slip.print`;
- the booking is **not on a future date**;
- it is **not Confirmed with money due**;
- it is **not Completed or prescribed**.

The visit page and the slip page both use this rule, so a slip can't be printed by opening the address directly.

### Security header change (`next.config.ts`)
- The app forbids being shown inside a frame. Only the slip page may now be framed, and **only by our own pages**: `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN` on `/admin/slip/*`.
- `'self'` was added to `frame-src` so the panel can load that frame.
- **Every other page is still `DENY` / `frame-ancestors 'none'`.**

## Checked
- `tsc` is clean and **37/37 tests pass**.
- Over HTTP as frontdesk@ on 26 Nov (today):
  - 20 cards: 2 No-show cards show Print slip, and 18 Completed cards show only Prescribed;
  - the slip page returns the slip for exactly those **2**, and refuses the other 18 (404);
  - Doctor is sent to `/admin?denied=1`;
  - headers on `/admin/slip/*`: `SAMEORIGIN` and `frame-ancestors 'self'`; other pages are still `DENY`;
  - the slip has the 148.5 mm height and the A4 `@page` rule. Its text was checked: Booking ID, Appointment Slip, date / day / time, patient, payment with transaction ID, balance, clinic.
- **Not yet checked in the browser:** the click → print dialog and the look on paper.
  - The `next.config.ts` change restarted the dev server, which signed the browser pane out and reset the demo data. Bookings made in the browser earlier (such as "dcva") are gone.
  - Signing back in needs the demo password, which I don't put in the chat or tool output.
  - Earlier, in the browser, the hidden frame **was** created on click and the page stayed on the list. It was blocked only by the frame header, which is fixed now.

## Notes
- Each click prints one patient's slip, on the top half of the sheet. **Two different patients on the same sheet** would need one of these:
  - feed the sheet through again;
  - a "print 2 slips" option (select two cards, print both on one A4 page). This can be added.

## Later: black and white, rounded payment, no status
Requests:
- "Print slip should be black and white only, and show the full payment only, like either 600 or 700; ignore the 10 rupees."
- "Print slip: no need to show status."

### Black and white
- The slip (`HalfSlip.tsx`) was redrawn with black text, black borders and a white background. There are no colour bands, tints or gold, and the logo is greyscaled (`grayscale`).
- `print-color-adjust: exact` was removed from `.half-slip`, so nothing forces colour printing.

### Payment: one amount, without the ₹10
- The fee is stored as one amount (₹610, or ₹710 on Thursdays); it is not split into ₹600 + ₹10.
- The slip shows **`slipAmount(fee)`**, the fee rounded down to whole hundreds: **₹610 → ₹600, ₹710 → ₹700**. The function is in `src/core/domain.ts`.
- **Shown:** one large "Payment ₹600 / ₹700" box, plus "Paid in full" when the booking is fully paid.
- **No longer shown:** the online / at-centre split, transaction IDs and balance.

### No status
- The status pill (Confirmed / No-show …) next to "Appointment Slip" was removed.

### Checked
- `tsc` is clean and **37/37 tests pass**. The new test checks `slipAmount(61000) = 60000` and `slipAmount(71000) = 70000`.
- Over HTTP as frontdesk@, both printable slips on 26 Nov:
  - no colour classes inside the slip;
  - "Payment ₹700" for the Thursday fee of ₹710;
  - no ₹610 / ₹710 amounts, no transaction IDs, and no status words.
- **Still not checked in the browser:** the pane is signed out since the server restart.
