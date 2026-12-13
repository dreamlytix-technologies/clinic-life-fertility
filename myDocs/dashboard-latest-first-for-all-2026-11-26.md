# Dashboard: doctor's order for all roles (2026-11-26)

## Request
On the Dashboard, arrange appointments the same way as the doctor's dashboard, for every role.

## Change
`src/app/admin/(panel)/page.tsx`:
- "Today's patients" is now sorted **latest time first** for every role. Before, only Doctor and Jr. Doctor had this order; Admin and Front desk saw earliest first.
- The red "Now" line sits above the first patient whose time has already started.
- "Next" is the earliest patient still waiting.
- The `latestFirst` option and the unused `visibleStatuses` import were removed.

What each role can see did not change: the doctor roles still see only their own statuses (`canSeeStatus`).

## Not changed
The **Appointments** list page still uses earliest-first order for Admin and Front desk (`appointments/page.tsx`, line 95).

## Checks
- `tsc` is clean.
- `npm test`: 37/37 pass.
- Not checked in the browser: the browser pane is signed out.
