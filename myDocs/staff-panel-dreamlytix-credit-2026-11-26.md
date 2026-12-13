# Staff panel: Dreamlytix credit tried, then reverted (2026-11-26)

## What happened
1. On request, the staff panel's yellow demo notice was replaced by a "Developed by Dreamlytix" line, first at the top of the page and then moved to a footer.
2. Then the user asked to **remove Dreamlytix and show the previous notice only**. That is the current state.

## Current state
- `src/components/admin/AdminNav.tsx` (`AdminShell`): the `demo` prop is back. The yellow notice shows again at the top of every staff page when no database is connected: "Demo mode: no database is connected, so bookings and staff accounts reset when the server restarts. Set MONGODB_URI to keep data." There is no Dreamlytix line in the staff panel.
- `src/app/admin/(panel)/layout.tsx`: checks `isDemo()` again and passes `demo`.

## Kept from this round
- `src/data.ts`: `DEVELOPER = { name: 'Dreamlytix', url: 'https://dreamlytix.com/' }`.
- The **public website footer** still says "Developed by Dreamlytix" (it did before this change). The name and link are now read from `DEVELOPER`.

## Checks
- `tsc` is clean, including the unused-code check.
- Signed in as Admin: the visible `/admin` page has the Demo mode notice and no Dreamlytix text.
