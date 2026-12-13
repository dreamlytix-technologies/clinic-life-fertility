# Paid card look, and who can change patient details (2026-11-26)

## Requests
1. When payment is done and the status is Confirmed, change the card background, remove the Paid and Open options, and show Print slip.
2. Doctor and Jr. Doctor cannot change patient details; only Admin and Front desk can.

## 1. Fully paid Confirmed card (`src/app/admin/(panel)/appointments/page.tsx`)
- A Confirmed booking with **nothing left to pay** gets a soft blue card: background `#EEF2FA`, ring `#D3DCEE`. Completed cards keep their soft green (`#EEF6F0`), and other cards stay white.
- **Admin and Front desk:** the footer shows **only Print slip**, full width. The "✓ Paid" and "Open" buttons are gone. The visit page still opens by clicking the card itself.
- **Doctor and Jr. Doctor:** they get the same blue card but keep their usual footer (Add Rx / Add vitals / Prescribed). They have no Print slip, and they need that button to reach the Rx.
- Footer on each card:

  | Card | Footer |
  |---|---|
  | Online or Offline | Payment |
  | Confirmed (fully paid) | Print slip |
  | Other statuses | as before (Open / Rx… \| Print slip) |

## 2. Patient details: Admin and Front desk only
- This was already the rule. Saving patient details needs `bookings.edit`, which only Admin and Front desk have:
  - in the visit page form (`perms.edit`);
  - in the API (`PATCH /api/admin/appointments/:id`);
  - in the Payment popup.
- Doctor and Jr. Doctor see the details read-only. The prescription editor has no patient fields.
- A test now pins this down. It checks that Doctor and Jr. Doctor do not have `bookings.edit`, and that Admin and Front desk do.

## Checked
- `tsc` is clean and **37/37 tests pass**.
- **Over HTTP**, logged in as each demo role, a `PATCH` of patient details with a bad age gave:
  - Admin and Front desk: **422** (allowed; the bad age was refused, so nothing was saved);
  - Doctor and Jr. Doctor: **403**.
- **Visit page:** the patient form shows for Admin. The Front desk sees it on an open booking (Arpita Majumder), but not on a Completed visit, which stays locked for everyone except Admin. Doctor and Jr. Doctor get no form.
- **Browser as frontdesk@ on 27 Nov:** Koyel Ghosh, Upi Check and Payment Check (fully paid) have the blue card with only Print slip. dcva (Offline) and Arpita (Online) are white with Payment. Pending and Cancelled cards are unchanged.
