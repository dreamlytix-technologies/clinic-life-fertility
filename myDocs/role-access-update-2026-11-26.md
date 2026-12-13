# Role access update: payments admin-only, print slip, "Jr. Doctor" — 2026-11-26

## Requests
1. Payments and Reports visible only to the **Admin** role.
2. **Print slip** not shown to Doctor and Nurse.
3. Rename "Junior doctor / Nurse" to **Jr. Doctor**, and don't show the role label in uppercase at the bottom of the sidebar.

## What changed

### 1. Payments & Reports: Admin only (`src/core/admin/roles.ts`)
- `payments.view` was removed from **Doctor** and **Front desk**. Only Admin has it now.
- For everyone else, the "Payments & reports" sidebar section disappears, both pages redirect to the dashboard with the "not available for your role" note, and the CSV export API refuses.
- The dashboard's money tooltip on the 7-day chart is also Admin only now.

### 2. Print slip: Admin and Front desk only
- New permission **`slip.print`**, given to Admin (which has every permission) and Front desk. Doctor and Jr. Doctor do not have it.
- **Visit page:**
  - The "Print slip" button is hidden for them.
  - The printable slip is not rendered at all, so the browser's own print gives no slip either.
  - A `?print=1` link does not auto-print for them.
- **Appointments list:** the "Print slip" half of each card's footer is hidden for them. The other action fills the whole width.
- The Staff accounts permission table has a new **Print slip** column.
- **Print Rx** (the prescription) is unchanged. Doctors still print prescriptions.

### 3. "Jr. Doctor" label
- `ROLE_LABELS.JUNIOR_DOCTOR` is now **"Jr. Doctor"**. This shows everywhere the role name appears: sidebar, staff list, role picker.
- The sidebar role chip is no longer uppercase or letter-spaced. It reads "Jr. Doctor", "Admin" and so on in normal case, slightly larger (0.74rem).
- The role summaries were updated:

| Role | Summary |
|---|---|
| Admin | everything, including payments, reports and staff accounts |
| Doctor | confirmed and completed visits (view only), vitals and prescriptions |
| Jr. Doctor | confirmed and completed visits (view only), and vitals & notes |
| Front desk | bookings, printing (slips and prescriptions) and schedule |

## Access now

| | Admin | Doctor | Jr. Doctor | Front desk |
|---|---|---|---|---|
| Payments / Reports | ✓ | — | — | — |
| Print slip | ✓ | — | — | ✓ |
| Print Rx | ✓ | ✓ | — | ✓ |
| Edit patient / status | ✓ | — | — | ✓ |
| Sees statuses | all | Confirmed, Completed (up to today) | Confirmed, Completed (up to today) | all |
| Schedule | ✓ | — | — | ✓ |
| Staff accounts | ✓ | — | — | — |

## Checked
- `tsc` is clean and 34/34 tests pass. The roles test now checks that only Admin has `payments.view`, and that `slip.print` is Admin and Front desk only.
- Signed in with each demo login:

| Login | Payments / Reports | Sidebar link | Print slip (list / visit) | Slip on page | Chip |
|---|---|---|---|---|---|
| admin@ | 200 / 200 | yes | yes / yes | yes | Admin |
| doctor@ | redirected | no | no / no | no | Doctor |
| nurse@ | redirected | no | no / no | no | Jr. Doctor |
| frontdesk@ | redirected | no | yes / yes | yes | Front desk |

- Not checked by eye.

## Later the same day: Schedule hidden for Doctor
- `schedule.edit` was removed from **Doctor**. Schedule is now Admin and Front desk only.
- Over HTTP, after a server restart: admin@ and frontdesk@ get the Schedule page (200) and the sidebar link. doctor@ and nurse@ are redirected (307) and have no sidebar link.
