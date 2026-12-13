# Booking "Your details" form: compact (2026-11-26)

## Requests
1. Make the inputs and the textarea smaller, with smaller text.
2. Keep each error message on one line.
3. Remove "For example, a preferred language. Please don't include medical history."
4. Remove "(…for the confirmation)" from the Email label.
5. Remove the "0/300" counter.

## Change (`src/components/booking/BookingFlow.tsx`)
- **Fields:** each field is now 40px tall (`min-h-10`, `py-1.5`), down from 44px, and the text is 0.86rem on tablet and up (was 0.92rem). Phones keep 16px text so iOS doesn't zoom in. The textarea's minimum height is now 3.5rem (was 4.5rem). The select arrow was re-centred for the new height.
- **Errors:** each error is held to one line, in 0.78rem text with a 13px icon. A message that doesn't fit is cut short with "…", and the full text shows on hover.
  - The Age column is narrow, so it shows short wording: "Enter age", or "Ages 16–70 only" for the age limit. The full message is still on hover.
  - The Age column is now 8rem wide (was 7rem).
- **Removed:** the note hint sentence, the 0/300 counter (300 is still the maximum length), and "for the confirmation" in the Email label, which now reads "Email (optional)".

## Checks
- `tsc` is clean, including the unused-code check.
- In the browser at 1440px, an empty form was submitted (nothing was booked). All five errors (name, age, gender, mobile, terms) are one line, 21px high.
