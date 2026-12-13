# Schedule, Payments and Reports: Admin only (2026-11-26)

## Request
"Schedule, Payment and Report should only visible for admin not anyone else"

## Change
- **Payments** and **Reports** (including the CSV export and money on the dashboard) were already Admin only. They need `payments.view`, which only Admin has.
- **Schedule** was also open to the Front desk. `schedule.edit` has been removed from the Front desk (`STAFF`) role in `src/core/admin/roles.ts`, so only **Admin** has it now. Doctor and Jr. Doctor already had no access.
- The Front desk role description on the Users page now reads "Bookings, payments at the centre and printing (slips and prescriptions)". The Users page permission table shows Schedule as Admin only.
- **Not affected:** the Front desk still sees **free-slot cards** with **Add appointment** on the Appointments list. Those use the slot availability, not the Schedule permission.

## Access now
| Page | Admin | Front desk | Doctor | Jr. Doctor |
|---|---|---|---|---|
| Schedule | ✓ | — | — | — |
| Payments | ✓ | — | — | — |
| Reports / CSV | ✓ | — | — | — |

## Checked
- `tsc` is clean and **37/37 tests pass**. The new assertion checks that Front desk, Doctor and Jr. Doctor have neither `schedule.edit` nor `payments.view`, and that Admin has `schedule.edit`.
- In the browser as **frontdesk@**:
  - the sidebar shows only Dashboard and Appointments;
  - `/admin/schedule`, `/admin/payments` and `/admin/reports` redirect to `/admin?denied=1`;
  - `POST /api/admin/schedule` and the CSV export return **403**.
