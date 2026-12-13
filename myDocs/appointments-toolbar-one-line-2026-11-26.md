# Appointments toolbar: correct date and one line (2026-11-26)

## Request
In the Appointments toolbar, the date box showed a different day from the heading (heading "Tomorrow, Friday 27 Nov", box "Sat 28 Nov"). The filters were also wrapping onto a second line.

## Cause
`DateField` without a fixed value only read its starting date once. Moving with the ← / → arrows changes the page but keeps the same component, so the box kept showing the date it had already. That was a later date picked earlier, and an earlier date after moving the other way.

## Fix
- `src/components/ui/DateField.tsx`: without a fixed value, the box now follows a new `defaultValue`. This fixes every page that uses the date box in a GET filter: Appointments, Payments and Reports.
- `src/app/admin/(panel)/appointments/page.tsx`: the toolbar is more compact so it fits on one line on a normal desktop.
  - Date box 10.5rem, status list 10.5rem, search 15rem with a shorter placeholder ("Search: booking ID, name or mobile"; the tooltip says it searches all dates).
  - The day navigation does not shrink, and the toolbar is a little less tall.
  - On narrow screens it still wraps.

## Checks
- `tsc` is clean.
- Not checked in the browser: the browser pane is signed out.
