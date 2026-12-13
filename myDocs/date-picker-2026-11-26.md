# Date picker (calendar) — 2026-11-26

## Why
The browser's own `<input type="date">` looked different in every browser and didn't match the admin design. All admin date boxes now use one shared picker.

## The component
`src/components/ui/DateField.tsx` (client component)

- **Closed:** a field-styled button with a gold calendar icon and the date as "Thu, 24 Dec 2026", or a grey placeholder ("Pick a date", "No follow-up", "No end date").
- **Open:** a small month calendar in the same style as the patient booking calendar:
  - month name with round previous/next buttons
  - Sunday column in gold
  - today ringed in gold, the selected day filled plum
  - days outside `min`/`max` greyed out and not clickable
  - footer with **Today**, plus **Clear** (only when the date is optional) or **Close**
- **Keyboard:** arrow keys move a day or a week, PageUp/PageDown change month, Enter picks, Esc closes. A click outside also closes it.
- **Props:**
  - `value` + `onChange` (controlled) or `defaultValue` (uncontrolled; goes back to the default on form reset)
  - `name`: posts a plain `YYYY-MM-DD`, so it works in GET filter forms and FormData forms
  - `min`, `max`, `required` (blocks submit when empty)
  - `align="right"` to open towards the left near the right edge
  - `submitOnPick` to submit the filter form as soon as a date is picked
- Today is worked out in India time (Asia/Kolkata).

## Where it's used (all 6 old date boxes)
| Page | Field |
|---|---|
| Appointments | Date filter (submits as soon as a date is picked) |
| Payments | From and To (both required) |
| Booking page, Prescription | Follow-up (optional; the 7d / 15d / 30d chips were removed on request) |
| Schedule, notice | From (required) and Until (optional) |
| Schedule, closure | Date (required) |
| Schedule, block single times | Date |

The patient booking page already had its own calendar (`components/booking/CalendarPicker.tsx`) and is unchanged. Time inputs (`type="time"`) on the Schedule page are unchanged.

## Checked
- `tsc` is clean and 31/31 tests pass.
- Over HTTP, the appointments, payments, schedule and booking pages (with the Rx form open) all render the new picker, and no `type="date"` is left.
- `/admin/appointments?date=2026-11-27` keeps the picked date in the filter.
- The calendar popup hasn't been seen in the browser yet, because the browser pane is signed out.
