# Payment popup: wider, Cash or UPI only, UPI transaction no. (2026-11-26)

## Request
"Make the payment popup width little more, and remove Card option, only Cash or UPI (if UPI add the UPI transaction no)"

## Changes
- **Wider popup:** "Take payment at the centre" is now **36rem (576px)** wide, up from 28rem. On a phone it still fits the screen. The Add appointment popup keeps 28rem.
- **Cash or UPI only:**
  - `PAY_MODES` in `src/core/domain.ts` is now `['CASH', 'UPI']`, so the popup shows two buttons.
  - The server refuses `CARD` with "Choose Cash or UPI".
  - `PAY_MODE_LABELS` still knows "Card", so any older card payment is labelled correctly.
- **UPI transaction no.:**
  - When **UPI** is chosen, a **UPI transaction no.** field appears ("UTR / reference no. from the UPI app"). It is required.
  - The server (`recordCentrePayment` in `src/core/admin/service.ts`):
    - removes spaces and makes letters capitals;
    - accepts **6–35 letters or digits** (UTR numbers are 12 digits, and some apps show letters too);
    - refuses the same number twice on one booking (409 `DUPLICATE_UPI`);
    - saves it on the payment as the new optional field **`transactionNo`** (`PaymentRecord`).
  - Cash needs no number.
- **Visit page Payment card:** a UPI payment at the centre shows **"UPI txn 412345678901"**, followed by "At centre · UPI · date". Cash payments show the internal `CENTRE-…` ID as before.

## Checked
- `tsc` is clean and **37/37 tests pass**. The front desk test now covers:
  - Card refused;
  - UPI with no number refused;
  - "12-3" refused;
  - " 4123 4567 8901 " saved as `412345678901`;
  - the same number again refused as DUPLICATE_UPI;
  - full payment by UPI.
- In the browser as frontdesk@ at 1280×800:
  - the popup is 576px wide with only Cash and UPI;
  - choosing UPI shows the field;
  - empty showed "Enter the UPI transaction number", and "12-3" showed "Use 6–35 letters or digits…";
  - the test booking **"Upi Check"** (27 Nov 11:20, demo data only) was paid ₹610 by UPI. Its card went from Offline to **Confirmed | Paid | Print slip**, and its visit page shows "UPI txn 412345678901".

## Not done
- The same UPI number is checked only within one booking, not across all bookings.
- The Prisma store does not save `transactionNo` (nor `providerPaymentId` / `paidAt`, as before). The app runs on Mongo or memory, where it is saved.
- The CSV export and Payments page don't show the UPI number yet.
