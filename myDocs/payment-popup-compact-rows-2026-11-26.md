# Take Payment popup: compact rows (2026-11-26)

## Requests
1. Put "Amount received (₹)" and "Paid by" (Cash / UPI) in the same row.
2. Make the note "Check these with the patient…" fit on one line.

## Change (`src/components/admin/FrontDeskActions.tsx`, PaymentButton)
- **Amount and Paid by:** they now sit side by side in a two-column row. The Cash / UPI pills are 40px tall (`min-h-10`), the same height as the amount box. The UPI transaction number field still appears below the row when UPI is picked.
- **Patient-details note:** shortened to "Check with the patient and correct anything wrong before recording payment." It is set to one line (`truncate`); the full original sentence shows on hover.

## Checks
- `tsc` is clean.
- Not checked in the browser: the browser pane is signed out.
