# Appointment cards and prescriptions — 2026-11-25

## Appointments page (`/admin/appointments`)
- **Compact toolbar:** the old title, five stat boxes and filter card (about 330px tall) became one card about 108px tall.
  - First row: ← date → (plus "Today" when you're on another day), and status counters on the right (All, Waiting, Seen, Unpaid, Cancelled / no-show). Each counter is a link that filters the list.
  - Second row: date, status, search across all dates, Show and Clear.
- **Cards instead of a table.** Each card shows:
  - time, booking ID and status
  - name, age, gender and partner
  - mobile and visit type
  - the patient's note
  - payment status
  - an "Rx written" badge, or "No Rx yet" for patients already seen
  - footer buttons: **Add Rx / Prescription** and **Print slip**
- **Cards per row:** 1 on phones, 2 from 640px, 3 from 1024px, 4 from 1280px and **5 from 1536px** wide. Checked at 1920px: 5 per row.

## Prescriptions
- **Data:**
  - `AppointmentRecord.prescription` stores complaints, vitals (weight, BP, LMP), diagnosis, medicines (name, dose, when, duration), tests, advice and follow-up date. It also records created and updated times and who last updated it.
  - Types are in `src/core/domain.ts`.
- **Saving:**
  - Store method `savePrescription(id, rx, actor)` exists for the demo store and MongoDB (an optimistic check stops two people overwriting each other). PostgreSQL is not supported.
  - Each save adds a history entry: "Prescription written" or "Prescription updated".
- **API:** `PUT /api/admin/appointments/[id]/prescription`, checked by `prescriptionSchema` in `src/core/admin/service.ts`.
  - Empty medicine rows and empty vitals are dropped.
  - A completely empty prescription is refused.
- **Editor:** `src/components/admin/PrescriptionEditor.tsx`, on the booking page below "Appointment". Card links jump to it with `#prescription`.
  - Medicine names suggest common gynae and fertility medicines. These are suggestions only; any name can be typed.
  - Dose suggestions: 1-0-0, 0-0-1, 1-0-1, 1-1-1, 0-1-0. "When" is a list (after food, before food and so on).
  - Follow-up has 7 / 15 / 30-day shortcuts.
  - Complaints start with the patient's booking note.
  - After saving, the card shows a summary with **Edit** and **Print Rx**.
  - The form lays itself out by the card's own width (container queries), not the window's width.
- **Print:** `/admin/rx/[id]` prints an A4 prescription on the clinic letterhead.
  - Letterhead: logo, clinic name, address, phone and hours, plus the doctor's name and qualifications.
  - Patient line: age, gender, partner, mobile, vitals, date and booking ID.
  - Left column: complaints, diagnosis and investigations. Right column: ℞ medicines, advice and the follow-up box.
  - A signature line at the bottom.
  - `?print=1` opens the print dialog straight away.
- **Demo data:** about 65% of "Seen" visits come with a sample prescription for their visit type.

## Also fixed
- The booking page's two-column layout now starts at 1280px instead of 1024px. With the sidebar, the right column was overlapping the left one at 1024px.

## Tested
- `npm test`: 27/27 pass. The new test covers validation, dropping blank rows and empty vitals, who and when, the created time being kept on edit, and the history notes.
- Type check is clean.
- In the browser:
  - the card grid (5 per row at 1920px, 3 at 1024px)
  - writing and saving a prescription through the form
  - the summary view
  - the printable page
  - no overlapping cards on the booking page
- Not run this time: `npm run build`, because the dev server was running.
