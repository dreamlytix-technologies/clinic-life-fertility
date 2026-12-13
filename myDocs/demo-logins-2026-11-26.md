# Demo logins for every staff role — 2026-11-26

## Request
Create one user for each role, with dummy data, so every part of the app can be checked before connecting the real database.

## What was added
- **`src/core/store/demo-staff.ts`** (new): one test login per role. The shared test password is the `DEMO_STAFF_PASSWORD` constant in that file.
- **`src/core/store/index.ts`**: when the demo store is filled (`DEMO_DATA=1`, no `MONGODB_URI`), it also creates these logins.
  - The owner login from `.env.local` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) is created first, so it keeps working. The usual first-login setup would otherwise skip once any account exists.

| Role | Email | What they can open |
|---|---|---|
| Admin | `admin@demo.test` | Everything, including Staff accounts |
| Doctor | `doctor@demo.test` | Dashboard, Appointments (Confirmed / Completed only), Schedule, Payments, Reports. Writes prescriptions; patient details are view-only. |
| Junior doctor / Nurse | `nurse@demo.test` | Dashboard, Appointments (Confirmed / Completed only). Records vitals; patient details are view-only. |
| Front desk | `frontdesk@demo.test` | Dashboard, Appointments (all statuses), Schedule, Payments, Reports |

**Password:** open `src/core/store/demo-staff.ts` and use `DEMO_STAFF_PASSWORD`. The same one works for all four logins.

The dummy data is the existing demo set:
- about 300 bookings across Oct–Nov, today included, in every status
- offline bookings
- prescriptions, follow-ups and messages

## Safety
- These logins exist **only in the in-memory demo store**. They vanish on every restart and are rebuilt.
- They are **never created in MongoDB Atlas**: the seeding only runs when `MONGODB_URI` is not set and `DEMO_DATA=1`.
- Before going live, leave `DEMO_DATA` empty on Railway, as `.env.example` already says.

## Checked (after restarting the dev server)
`tsc` is clean and 34/34 tests pass. The owner login from `.env.local` returned 200. Each demo login signed in (200):

| Login | Dashboard | Appointments | Schedule | Payments | Reports | Staff | Status filter | Cancelled booking |
|---|---|---|---|---|---|---|---|---|
| admin@ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | All 6 | opens |
| doctor@ | ✓ | ✓ | ✓ | ✓ | ✓ | denied | Completed, Confirmed | 404 |
| nurse@ | ✓ | ✓ | denied | denied | denied | denied | Completed, Confirmed | 404 |
| frontdesk@ | ✓ | ✓ | ✓ | ✓ | ✓ | denied | All 6 | opens |

## Later the same day
Payments & Reports became Admin only, Print slip became Admin and Front desk only, and the nurse role was renamed **Jr. Doctor**. The current access is in `role-access-update-2026-11-26.md`. In the tables above, the Doctor and Front desk Payments / Reports ticks no longer apply.
