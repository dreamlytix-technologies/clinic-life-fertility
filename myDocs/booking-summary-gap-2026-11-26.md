# Booking page: smaller gap before "Your booking" (2026-11-26)

## Request
Reduce the empty space between the visit options and the "Your booking" summary card.

## Change
`src/components/booking/BookingFlow.tsx`: on desktop (`lg` and up), the gap between the booking steps and the summary card is now `lg:gap-6` (24px) instead of `lg:gap-12` (48px). Phones and tablets are unchanged.

## Checks
- At 1440px the gap measures 24px in the browser.
