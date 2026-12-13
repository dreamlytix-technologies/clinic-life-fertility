# Completed visits are locked; vitals / Rx only while Confirmed — 2026-11-26

## Requests
1. After a visit is **Completed**, no one except **Admin** can change any of its data.
2. Vitals and Rx can be added only while the status is **Confirmed**. Completed means the visit is done, so they cannot be edited again.

## Rules (`src/core/admin/roles.ts`)
- `isLockedFor(role, status)`: true when the status is COMPLETED and the role is not ADMIN.
- `canEditClinical(role, status)`: vitals and Rx can be saved when the status is **CONFIRMED**. On **COMPLETED**, only Admin can save them, to correct a mistake. No one can save them on any other status (Pending, Rescheduled, Cancelled / No-show, Refunded).
- Messages:
  - "This visit is completed. Only an admin can change it."
  - "Vitals and prescriptions can be added only while the visit is Confirmed."

## What is enforced
On the server (`src/core/api/index.ts`), even if someone calls the API directly:

| Action | Completed, non-Admin | Not Confirmed |
|---|---|---|
| Change status (`PATCH /api/admin/appointments`) | 403 `LOCKED` | (normal status rules) |
| Edit patient details / notes (`PATCH /api/admin/appointments/:id`) | 403 `LOCKED` | — |
| Reschedule (`POST /api/admin/appointments/:id/reschedule`) | 403 `LOCKED` | — |
| Save vitals or Rx (`PUT /api/admin/appointments/:id/prescription`) | 403 `LOCKED` | 409 `NOT_CONFIRMED` (Admin included, except on Completed) |

On the visit page (`appointments/[id]/page.tsx` and `AppointmentEditor.tsx`):
- For a completed visit, non-Admins see a gold note with a lock icon: "This visit is completed. Only an admin can change it."
- Patient details, vitals and the prescription all show read-only.
- Vitals and Rx forms are editable only while the visit is Confirmed, or for Admin on a Completed one.
- Printing (slip and Rx) still works as before. Printing doesn't change any data.

This works with the existing flow: when the doctor saves a complete prescription, the visit becomes Completed automatically (`store/shared.ts`). From then on, the doctor and nurse can no longer change it.

## Checked
- `tsc` is clean and **35/35 tests pass**. The new test covers both rules for every role and status.
- Over HTTP as each demo login, on a completed visit:

| Login | Lock note | Edit details | Change status | Save vitals |
|---|---|---|---|---|
| admin@ | no (can edit) | 200 | 409 (Completed has no next status) | not tried |
| doctor@ | yes | 403 | 403 | 403 LOCKED |
| nurse@ | yes | 403 | 403 | 403 LOCKED |
| frontdesk@ | yes | 403 LOCKED | 403 LOCKED | 403 (no vitals permission) |

- Admin saving vitals on Cancelled, No-show and Refunded visits returned **409**, as intended. There were no Pending bookings in the demo data, so that case is covered only by the unit test.
- **Not checked by eye** in the browser.
