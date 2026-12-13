# Prescription in two parts: nurse and doctor (2026-11-26)

The prescription is now filled in two parts, each with its own card and its own Save.

| Part | Card | Who | Fields |
|---|---|---|---|
| 1 | **Vitals & notes** | Nurse (Junior doctor / Nurse), Doctor, Admin | Weight, BP, LMP, Complaints, Diagnosis |
| 2 | **Prescription** (℞) | Doctor, Admin | Medicines, Tests / scans, Advice, Follow-up |

Appointment page, left column: Appointment → Patient details → Vitals & notes → Prescription.

## Rules

- **Permissions** (`core/admin/roles.ts`): new `rx.vitals` for part 1. `rx.write` is now only part 2.
  - Doctor: `rx.vitals` + `rx.write`. Junior doctor / Nurse: `rx.vitals` only (no longer writes medicines). Front desk: read only.
  - Staff page permission table has a new "Vitals" column.
- **API** `PUT /api/admin/appointments/:id/prescription` takes `{ part: 'vitals' | 'doctor', ...fields }`.
  The server checks `rx.vitals` or `rx.write` for that part (a nurse sending the doctor part gets 403).
  Schemas: `rxVitalsSchema`, `rxDoctorSchema` (`core/admin/service.ts`).
- **Saving a part** (`applyPrescription` in `core/store/shared.ts`) replaces only that part's fields and keeps the other part.
  Who saved it is stored: `recordedBy` (part 1), `signedBy` (part 2).
- **Completed**: only the doctor's part moves a Confirmed / Rescheduled booking to Completed. Vitals alone do not.
- **History** notes: "Vitals recorded / updated", "Prescription written / updated".
- **"Prescribed"** on appointment cards = doctor's part written (`isPrescribed`). A nurse sees "Add vitals" / "Vitals done".
- **Printed Rx** shows both parts; when a nurse recorded the vitals it adds "Vitals recorded by … (Junior doctor / Nurse)".

## Checks

- `tsc` clean; `npm test` 30/30 (prescription test rewritten for the two parts; role test covers `rx.vitals`).
- End to end on the dev server with a throwaway nurse account:
  nurse saves vitals → 200, booking stays Confirmed; nurse tries the doctor part → 403;
  nurse's page shows the Prescription card read-only; doctor/admin saves the doctor part → 200, booking Completed, vitals kept.
- Dev server restarted (memory store caches store code), so demo data was rebuilt.
