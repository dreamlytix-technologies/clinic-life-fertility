# Appointment cards are not clickable (2026-11-26)

## Request
"restrict Card click for all the roles"

## Change (`src/app/admin/(panel)/appointments/page.tsx`)
- The body of each booking card (time, booking ID, status, patient, reason) used to be a link to the visit page. It is now a plain block, so **clicking a card does nothing, for every role**. The hover highlight that suggested a link is gone too.
- **Only the footer buttons act:**
  - Payment (opens the popup)
  - Print slip
  - Prescribed / Add Rx / Add vitals / Vitals done (these open the visit page at the Rx or vitals section)
  - Add appointment on free slots
- Cards with no buttons cannot be opened from the list at all. These are future-date bookings, and Front desk cards that would have shown Open.

## Not changed
- Rows in the **dashboard timeline** still link to the visit page.
- Search results use the same cards, so they are not clickable either.

## Checked
- `tsc` is clean.
- In the browser as frontdesk@ on 26 Nov:
  - none of the 20 cards has a link in its body;
  - clicking a card stayed on the list;
  - footers show only "Print slip" or "Prescribed + Print slip".
