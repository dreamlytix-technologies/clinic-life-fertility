# Appointments: "No appointments found" fills the screen (2026-11-26)

## Request
Make the empty "No appointments found" card fit the screen.

## Change (`src/app/admin/(panel)/appointments/page.tsx`)
When there is nothing to show:
- **Desktop:** the page is marked `data-fit-screen`, the same mechanism the Dashboard uses. The staff panel then fills exactly one screen. The page is a two-row grid: the toolbar, then the empty card, which takes all the remaining height (`h-full`) with its icon and text centred.
- **Phones and tablets:** the page is at least the screen height minus the header (`min-h-[calc(100dvh-8rem)]`), so the card still stretches to the bottom.

When there are appointments, nothing changes: the page scrolls normally.

## Checks
- `tsc` is clean.
- Signed in as Admin: a search with no results has `data-fit-screen` and the empty card. 27 Nov, which has bookings, does not have `data-fit-screen`.
- Not seen in the browser: the browser pane is signed out of the staff panel.
