# Admin dashboard layout — 2026-11-26

File: `src/app/admin/(panel)/page.tsx`

## Removed
- **The "Next 7 days" card** (a bar for each of the next seven days). The dashboard now loads only today's bookings for its queue and figures, not the whole week.
- **"My account" and "View website"** are out of the sidebar. My account opens when you click your name at the bottom of the sidebar (`src/components/admin/AdminNav.tsx`).

## New layout (from 1024px wide)
- **Top:** the stats row, unchanged.
- **Left:** "Next patients today".
- **Right:** "This month so far", with "Coming changes to hours" stacked below it.
- **Below 1024px:** the cards stack in a single column.
- **"This month so far" figures:** 2 per row in the right column, 3 per row on very wide screens (1536px and up).

## Fits one screen (desktop, 1024px and wider)
- On a desktop the dashboard fills exactly one screen and the page itself never scrolls.
- **Next patients today:** fills the left side. It now lists all of today's waiting patients, not just the first 8, and the list scrolls inside the card.
- **Coming changes to hours:** fills the rest of the right side below "This month so far", and its list scrolls inside the card if it is long.
- **How it works:** the dashboard's top element carries `data-fit-screen`. The panel frame in `AdminNav.tsx` uses `has-[[data-fit-screen]]` to lock itself to the screen height only on pages that have that marker. Every other admin page scrolls as before.
- **Phones and tablets:** the dashboard stacks and scrolls normally; a full dashboard can't fit on one phone screen.
- **Checked:**
  - 1366×768: page height 768, patient list scrolls inside its card.
  - 1920×1080: page height 1080.
  - Appointments page still scrolls normally.
  - Phone: cards stack, no sideways scroll.

## Checked
- The type check is clean.
- At 1440px wide, the queue sits on the left (631px wide). The two other cards sit one under the other on the right (450px wide).

- Dashboard "Next patients today": rows are shorter (py-1.5 instead of py-3) and the name / visit-type lines are tighter (leading-tight, name 0.92rem).
- Next patients today: time shows as a range (start – end, e.g. 10:00 AM – 10:05 AM); status badge uses the new small size (StatusBadge small).
- Next patients today: time range is normal weight (was bold).
- Appointments cards: time shows as a range like the dashboard (start – end, normal weight, 0.84rem); mobile number moved onto the age / gender line, phone icon removed. Appointment detail: Confirm / Reschedule / Cancel buttons use smaller text (0.8rem, min-h-9).
- Appointment detail: Print slip, Save changes and Move booking buttons now match the smaller status buttons (0.8rem, min-h-9).
- Appointment detail, Status card: action buttons (Mark confirmed / Mark as seen / Cancel booking / Did not come / Refund started / Refund done) are now small pills in one row, styled like the status badges and coloured by the status they set (STATUS_TONE exported from ui.tsx).
- Appointments page: pagination, 20 cards per page via ?page=N (keeps date / status / search). Pager at the bottom right: prev, numbered pages with … gaps, next; 'Showing 21–40 of 377 bookings' on the left. Fetches follow the store cursor (200 per call) up to 1000 bookings. Out-of-range pages clamp to the last page.
- Appointments cards: visit type line moved into the name / age block (0.78rem), so the three lines have the same spacing.
- Appointments cards: status badge uses the small size (0.68rem), same as the dashboard.
- Demo data: today now has 25 bookings (was 14) so Appointments shows 2 pages (20 + 5) for testing pagination. Demo mode only (core/store/demo-data.ts); dev server restarted to rebuild the memory store.
- Appointments toolbar: counter pills (All / Waiting / Seen / Unpaid / Cancelled) removed. The toolbar is now one row: day navigation on the left; date, status, search (17rem), Show and Clear on the right (lg:ml-auto). Wraps on narrow screens.
- Appointments status dropdown: Awaiting payment, No-show and Refund in progress removed (FILTER_STATUSES). The statuses still exist; 'Cancelled' still also returns no-shows.
- Appointments cards: bottom row with the payment status (Paid / Refunded) and the Rx pill (Rx written / No Rx yet) removed. The Add Rx / Prescription and Print slip footer stays.
- Appointments cards footer: shows 'Prescribed' (green, tick) once a prescription exists, otherwise 'Add Rx' (staff who can't write see 'Open').
- Prescribed = Completed: saving a prescription (core/store/shared.ts applyPrescription) now also moves a Confirmed / Rescheduled booking to Completed, with a history entry 'CONFIRMED → COMPLETED · Prescription written'. Cancelled / no-show / refunded bookings keep their status. Test added in admin.test.ts. Dev server restarted (memory store caches store code), so demo data was rebuilt.
- Status label: PAYMENT_PENDING now reads 'Pending' (was 'Awaiting payment') in admin badges, the patient confirmation page and the booking acknowledgement.
- Appointment detail: Status card removed (StatusActions, ACTIONS and its ConfirmDialog gone). Right column is now Payment, History, then 'Change date or time' (Reschedule; times grid 4 per row at xl). Status still shows as a badge in the header. Bookings become Completed by writing a prescription; there is no button for Cancel / No-show any more.
- Appointment detail, left column order: Appointment, Patient details, Prescription.
- Change date or time: New date and Reason now split 50/50 (grid-cols-2), smaller inputs (min-h-9, 0.82rem), shorter placeholder.
- Appointment detail, compact: Appointment facts in one row of 6 on very wide screens (3 per row otherwise), smaller labels/values, less padding. Patient details: name, age, gender, mobile and email in one row on wide screens; notes are 2-line textareas side by side with Save changes on the same row; inputs min-h-9 / 0.86rem, labels 0.74rem muted.
- Appointment detail: History card removed. Payment card (right) now shows Consultation fee, Paid online and Pay at the centre, then each online payment record. Appointment card keeps Date, Time, Visit.
- Patient details redesigned on one aligned 2-column grid: left half Name / Age / Gender, right half Mobile / Email; notes row splits on the same line (Note from the patient | Staff note). Save changes moved to the card header (form="patient-form").
- Prescription card redesigned to match Patient details: same compact labels / fields; aligned 2-column rows (Complaints | Diagnosis, Weight / BP / LMP | Follow-up date with 7d / 15d / 30d chips that highlight when picked, Tests | Advice). Medicines are a bordered table with a column header (# · Medicine and strength · Dose · When · Duration), divider rows, and an 'Add medicine' row at the bottom. Save prescription / Save changes and Cancel moved to the card header (form=rx-form); Edit and Print Rx stay in the header when viewing. Diagnosis is now a 2-line textarea.
- Patient details: Staff note field removed (no longer shown or sent); Note from the patient now spans the full width. Existing staff notes stay in the data (CSV export still has the column).
- Patient details: "Note from the patient" field removed. The card now has only Name, Age, Gender, Mobile and Email. The note the patient typed when booking is still saved, and it still pre-fills the nurse's Complaints box.
- Appointment and Patient details merged into one card, "Appointment & patient". A cream strip at the top shows Date, Time and Visit; the patient fields sit below, and Save changes is in the header. Staff without bookings.edit see the same card read-only (name, age/gender, mobile, email). Left column is now: Appointment & patient → Vitals & notes → Prescription → Previous visits.
- Prescription medicines: the "Copy from last visit" button was removed. Each medicine row now ends with **+** (adds a row right below) and **×** (removes the row) on the same line; the separate "Add medicine" bar under the table is gone.
- Previous visits: each visit is now its own rounded box with a gap between them. A round **V1 / V2 / V3** badge numbers the visits from the first ever (V1), the most recent earlier visit carries a gold **LAST** tag, and the open visit gets a plum left stripe, a plum badge and a tinted header row. The chevron moved to the right end of the row.
- Previous visits medicine table: rows stay on one line (no wrapping). Duration column widened to 11rem; long text is cut with "…" and shown in full on hover.
- Prescription form: Tests / scans advised, Advice and Follow-up now sit in one row (two equal text columns plus an 11rem Follow-up column with the date and the 7d / 15d / 30d chips under it). On narrow screens they stack.
- Booking page: the "Change date or time" card was removed from the booking page. The reschedule API (`/api/admin/appointments/[id]/reschedule`) is still there but has no button on this page.
- Booking page layout changed again:
  - **Left:** Vitals & notes, then Prescription, then Previous visits.
  - **Right:** Appointment (date, time, visit), then Patient details, then Payment.
  - Appointment and Patient details are two cards again. The patient form is stacked to fit the narrow column: Full name, then Age | Gender, Mobile, Email, with Save in the header.
  - On screens narrower than xl, the right column shows first so the appointment and patient sit at the top.
- Follow-up: 7d / 15d / 30d chips removed, only the calendar is left. All admin date boxes now use the new shared picker (see date-picker-2026-11-26.md).
- Follow-up: a line under the date now says how far away it is ("In 4 weeks · Thursday", green) or "Optional, if review needed" when empty (one line). It also evens out the height next to Tests and Advice. The placeholder now reads "Pick a date".
