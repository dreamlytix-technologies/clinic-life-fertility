# Fee change: ₹210 online, ₹610 total, ₹710 Thursday — 2026-11-26

| | Before | Now |
|---|---|---|
| Online advance (paid when booking) | ₹200 | **₹210** |
| Visit fee, Mon–Wed, Fri, Sat | ₹600 (₹200 + ₹400) | **₹610** (₹210 online + ₹400 at the centre) |
| Visit fee, Thursday | ₹750 (₹200 + ₹550) | **₹710** (₹210 online + ₹500 at the centre) |

## Where
All amounts come from one place: `CLINIC` in `src/content/facts.ts` (`advanceRupees`, `consultationFeeRupees`, `thursdayFeeRupees`). The booking rules in `src/content/seed.ts` read from it, and the server always recalculates the price (`core/booking/pricing.ts`).

Three pages wrote "₹200" directly. They now use `CLINIC.advanceRupees`:
- the booking page description (`/appointment`)
- the cancellation & refund page description
- the "Book" box on each treatment page

The terms, FAQ and home CTA already used `CLINIC`, so they update on their own. Code comments were updated too.

## Note for the live database
The fees are stored in the clinic settings when the database is first filled. The demo memory store picks up the new values on restart. When MongoDB Atlas is connected, a database that was already filled keeps its saved fees until the settings are updated there.

## Checked
- `tsc` is clean and 33/33 tests pass. The site-settings test now checks ₹610 / ₹210 / ₹710 and ₹400 at the centre.
- After restarting the dev server:
  - `/api/config` gives fee 61000 and advance 21000 (paise).
  - The booking page for today (a Thursday) shows ₹710, ₹210 online, ₹500 at the centre.
  - The terms say "₹610 (₹710 on Thursdays)… advance of ₹210".
  - The refund page description says ₹210.
