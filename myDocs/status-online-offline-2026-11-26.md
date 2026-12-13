# Status: Online / Offline / Confirmed (2026-11-26)

## Request
1. When a patient pays the ₹210 online, the status should be **Online**.
2. A front desk "Add appointment" fills a **Free** slot. Once booked, the status should show **Offline**.
3. Once the payment is done, the status should change to **Confirmed**.

## How it works
This is a **status shown to staff**, worked out from the payments. The stored status stays `CONFIRMED`, so every rule that checks Confirmed is unchanged:
- Payment button
- adding vitals and Rx
- what Doctor and Jr. Doctor can see
- Completed being set by the prescription
- the patient's own confirmation page

| Stored status | Money | Shown as |
|---|---|---|
| (no booking) | — | **Free** (dashed free-slot card, unchanged) |
| CONFIRMED | ₹210 paid online, balance still due | **Online** (blue) |
| CONFIRMED | nothing paid online (booked at the desk), balance still due, even after a part payment | **Offline** (amber) |
| CONFIRMED | fully paid (balance ₹0) | **Confirmed** (green) |
| anything else | — | as before (Pending, Completed, Cancelled…) |

- `src/core/domain.ts`: `displayStatus(a)` and the `DisplayStatus` type (`BookingStatus | 'ONLINE' | 'OFFLINE'`).
- `src/components/admin/ui.tsx`: `StatusBadge` accepts a `DisplayStatus` and has labels and colours for Online and Offline.

## Where it shows
- Appointments cards, dashboard timeline, visit page header, Payments page.
- The **status filter** on Appointments now has:
  - **Online (paid online, balance due)**
  - **Offline (booked at desk, unpaid)**
  - **Confirmed (fully paid)**

  All three read stored CONFIRMED bookings and split them by payment.
- Doctor and Jr. Doctor also get the three options, because they can see Confirmed bookings.
- **Not changed:**
  - Previous visits on the visit page still show the plain status.
  - The status drop-down in the visit editor still offers the stored statuses.

## Checked
- `tsc` is clean and **37/37 tests pass**. The front desk test now checks:
  - Offline after Add appointment;
  - still Offline after a part payment;
  - Confirmed once fully paid;
  - an online booking shows Online, then Confirmed after the centre payment;
  - the stored status stays CONFIRMED.
- In the browser as frontdesk@ on 27 Nov:
  - **dcva** (desk booking, unpaid) shows **Offline**.
  - **Arpita Majumder** (₹210 online) shows **Online**.
  - **Koyel Ghosh** and **Payment Check** (fully paid) show **Confirmed**.
  - Each filter option returns only its own bookings: Online returned 6 and Offline returned 1.
