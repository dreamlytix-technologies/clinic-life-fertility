# Previous visits (follow-up patients) — 2026-11-26

## What it does
When a patient comes back, the booking page (`/admin/appointments/[id]`) shows a **Previous visits** card in the left column, **right below the Prescription card**, so the doctor can compare while writing. Earlier bookings are listed newest first, each as an accordion:

- Closed row: date and "N days ago", visit reason, diagnosis, a "℞ N meds" chip and the status badge. The latest visit starts open.
- Open, it reads like a prescription:
  - vitals chips (Weight, BP, LMP)
  - Complaints | Diagnosis side by side
  - medicines table (#, Medicine, Dose, When, Duration; stacked on narrow screens)
  - Tests | Advice side by side
  - follow-up date
  - "Written by Dr …", plus **Open visit** and **Print Rx**
- A line at the top compares this visit with the last follow-up date, e.g. "Follow-up was due 12 Nov · came on time" (or "N days late" / "N days early"; within ±3 days counts as on time).
- A new patient sees "First visit. No earlier bookings for this patient".
- (The "Copy from last visit" button was removed on request. The doctor reads the earlier prescription in the card below and types it.)

## How a patient is matched
There's no separate patient record yet. A booking counts as the same patient when (`src/core/admin/visits.ts`):
1. the last 10 digits of the mobile number are the same, **and**
2. the names agree: equal after removing titles and punctuation ("Mrs. Rita Sen" = "rita sen"), one name contains the other ("Rita" / "Rita Sen"), or the first names match.

Families often share one phone, so "Mita Sen" on Rita's number is treated as a different patient.

Only bookings scheduled **before** this one are counted, with up to 600 scanned and the latest 20 shown.

## Permissions
- Staff without `rx.view` (e.g. front desk) see only dates, reasons and statuses. The server strips clinical details before sending the page.

## Demo data
`demo-data.ts` now makes returning patients: a booking sometimes reuses an earlier completed patient (same name and mobile) with visit reason **Follow-up**. Today (25 bookings), 12 show earlier visits.

## Files
- `src/core/admin/visits.ts`: `mobileKey`, `nameKey`, `samePatient`, `previousVisits`
- `src/components/admin/PreviousVisits.tsx`: the card
- `src/components/admin/AppointmentEditor.tsx`: renders the card
- `src/app/admin/(panel)/appointments/[id]/page.tsx`: loads the visits
- `src/core/booking/time.ts`: `daysBetween`
- Test: "previous visits: same mobile and same person by name" in `admin.test.ts`

## Checked
- Layout update: the card moved under Prescription as prescription-style accordions. Checked live on LFC-261126-8BECX: 3 accordions, the first open, the medicine tables render, no date errors.
- `tsc` is clean and 31/31 tests pass.
- Live check over HTTP of the 25 bookings today: 12 have history, 13 are first visits (the Copy button checked then has since been removed).

## Later
- A proper patient record (patient ID / MRN) would replace matching by mobile and name. That needs a patients collection in MongoDB Atlas.
