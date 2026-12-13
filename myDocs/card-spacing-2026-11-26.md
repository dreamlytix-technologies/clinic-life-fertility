# Tighter card spacing in the staff panel — 2026-11-26

The space between cards was reduced across the staff panel, as the user asked: gaps of 1.5rem and 1.25rem (`gap-6`, `gap-5`) are now 1rem (`gap-4`). The appointments list already used `gap-4`, so every page now matches.

| Where | File |
|---|---|
| Dashboard: page stack, main two-column grid, right column | `src/app/admin/(panel)/page.tsx` |
| Visit page: page stack, two-column grid, left and right columns | `src/components/admin/AppointmentEditor.tsx` |
| Schedule: page stack, main grid, inner column | `src/app/admin/(panel)/schedule/page.tsx`, `src/components/admin/ScheduleManager.tsx` |
| Payments, Reports | `payments/page.tsx`, `reports/page.tsx` |
| Staff accounts | `users/page.tsx`, `src/components/admin/UsersManager.tsx` |

The dashboard number strips keep their smaller 0.75rem gap (`gap-3`).

## Checked
- `tsc` is clean.
- Signed in, each of these pages returned 200 with no errors: `/admin`, `/admin/appointments`, one visit page, `/admin/schedule`, `/admin/payments`, `/admin/reports`, `/admin/users`.
- Not checked by eye.
