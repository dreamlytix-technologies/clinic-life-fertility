# Booking form: smaller fields and buttons — 2026-11-26

The patient booking page (`/appointment`) felt oversized on step 3, "Your details", so the fields and buttons were made more compact. All changes are in `src/components/booking/BookingFlow.tsx`.

## Changes
- Inputs and the Gender select: height 56 → 44 px; text 16 → 14.7 px on tablet and desktop.
  - On phones the text stays 16 px, because iPhones zoom into any smaller field when you tap it.
- The select's arrow is re-centred for the shorter box.
- "Anything the centre should know?": 3 → 2 rows (124 → 72 px), same text size as the inputs.
- Buttons use the existing small size (`btn-sm`): 56 → 44 px tall, text 15.2 → 14.1 px.
  - Step 3: **Pay ₹200 & confirm**, **Back**, and the "reopen payment" button.
  - Step 2: **Continue** and **Back**, plus the small buttons there, so the steps match.
- Gaps between rows went from 20 to 16 px.

## Not changed
The global `.field` and `.btn` styles in `globals.css`, so other pages (contact, admin) look the same as before.

## Checked
- In the browser pane on step 3, measured: input 44 px, note box 72 px, Pay button 44 px, text 14.7 / 14.1 px. The select arrow sits centred.
- `tsc` is clean.
