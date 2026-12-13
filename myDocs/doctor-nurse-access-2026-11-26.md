# Doctor & nurse access: confirmed / completed only, view-only — 2026-11-26

## Request
Doctor and Nurse (the "Junior doctor / Nurse" role) should:
- see only **Confirmed** and **Completed** bookings,
- see **patient details as view only**,
- still be able to **print the slip**.

## What changed

### Permissions (`src/core/admin/roles.ts`)
- `bookings.edit` was removed from **DOCTOR** and **JUNIOR_DOCTOR**. They can no longer edit patient details, change status or move bookings. The API rejects those calls with 403.
- New helpers:
  - `visibleStatuses(role)`: for Doctor and Nurse this is `CONFIRMED` and `COMPLETED`. For Admin and Front desk it is `null`, meaning all statuses.
  - `canSeeStatus(role, status)`: whether that role may see a booking in that status.
  - `limitStatuses(role, wanted)`: narrows a status filter to what the role may see.
- The role summaries on the Staff page now say "Confirmed and completed visits (view only)…".

**Rescheduled is hidden** too (user decision): doctors and nurses see only Confirmed and Completed.

### Where it applies

| Place | Behaviour for Doctor / Nurse |
|---|---|
| Appointments list (`appointments/page.tsx`) | Only confirmed and completed bookings. The Status dropdown offers only Completed and Confirmed. |
| Visit page (`appointments/[id]/page.tsx`) | Opening any other booking gives "not found". Patient details show read-only, because `canEdit` follows `bookings.edit`. |
| Prescription print (`admin/rx/[id]`) | Same check. |
| API: list, single booking, save prescription (`core/api/index.ts`) | Same filter. Hidden bookings return 404. |
| Dashboard timeline | Today's patients lists only their statuses. |

### Unchanged
- **Print slip** still works on the visit page. It needs only `bookings.view`.
- Doctor and Nurse can still record vitals. The doctor can still write the prescription, which moves the booking to Completed automatically.
- Admin and Front desk see everything as before.
- The dashboard number strips still count all of today's and this month's bookings.
- The Doctor role still has Payments & Reports (`payments.view`). That list shows every booking that has a payment.

## Checked
- `tsc` is clean and **34/34 tests pass**. A new test covers the doctor and nurse rules and confirms admin and front desk are unchanged.
- Signed in as admin: every admin page returned 200, and the Status dropdown still shows all 6 options.
- **Not tested end to end as a doctor or nurse.** The demo data has no doctor or nurse login, and creating a test account from here was blocked earlier. To try it, create a Doctor or Nurse account under Staff accounts and sign in with it.
