# Booking: visit-reason subtitles on one line (2026-11-26)

## Request
On "What is the visit for?", make each option's subtitle fit on one line.

## Change
- `src/data.ts` `VISIT_REASON_HELP`: the two long subtitles were shortened.
  - Gynae: "Periods, PCOS, fibroids, ~~infections,~~ pelvic pain, menopause"
  - Fertility: "Trying to conceive, IVF / IUI~~ questions~~; couples welcome"
- `src/components/booking/BookingFlow.tsx`: from tablet width up (`sm:truncate`), each subtitle stays on one line; anything that does not fit is cut short with "…", and the full text shows on hover. On phones the text still wraps, so nothing is hidden there.

## Checks
- At 1440px wide, all five subtitles are on one line and none is cut short. Checked in the browser.
