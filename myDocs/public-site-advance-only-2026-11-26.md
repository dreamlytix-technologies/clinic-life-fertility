# Public website: only "Pay an advance of ₹210" (2026-11-26)

## Request
Do not mention ₹610 or ₹710 anywhere on the public website. Only say "Pay an advance of ₹210".

## Changed
| Where | Before | Now |
|---|---|---|
| "Book a consultation" banner (`ClosingCta`, on Home, FAQ, Fertility, Pregnancy, Treatments…) | Consultation fee ₹610 (₹710 on Thursdays). Pay ₹210 online… rest at the centre. | Pay an advance of ₹210 online to hold your time. |
| FAQ (`src/data.ts`) | "How much is the consultation fee?" → ₹610 / ₹710… | "How much do I pay to book?" → Pay an advance of ₹210 online to hold your time. Tests and procedures are charged separately. |
| Terms (`terms/page.tsx`) | The consultation fee is ₹610 (₹710 on Thursdays)… | Pay an advance of ₹210 online to hold your time. Tests, scans and procedures are charged separately. |
| Booking summary (`BookingFlow`) | Consultation fee ₹710 / Pay online now ₹210 / Pay at the centre ₹500 | Pay an advance ₹210 |
| Confirmation page | row "Pay at the centre ₹400" | removed |
| Confirmation email | row "Pay at clinic ₹400" | removed |

The full fee is no longer sent to the patient's browser at all:
- `BookingFlow` no longer takes `feePaise` / `feeByWeekday`.
- `PublicBooking` (the public booking API and confirmation data) no longer has `consultationFee` / `remainingAmount`.

## Not changed
- The fee is still ₹610, or ₹710 on Thursdays, in `src/data.ts` (`CLINIC.consultationFeeRupees`, `thursdayFeeRupees`). It is used only by the staff panel and the server: payments, reports, the half-A4 slip (₹600 / ₹700), and the Add appointment card.
- The patient slip (Acknowledgement) already said "Consultation charges: payable to the doctor at the centre", with no amount.

## Checks
- `tsc` is clean, including the unused-code check.
- `npm test`: 38/38 pass.
- 15 public pages were scanned for 610 / 710 / 500 / 400 / "Consultation fee" / "Pay at the centre": none found.
- Booking page checked in the browser: the summary shows "Pay an advance ₹210".
