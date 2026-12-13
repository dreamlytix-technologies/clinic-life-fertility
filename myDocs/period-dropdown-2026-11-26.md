# Payments & Reports: period dropdown — 2026-11-26

## Request
On Payments and Reports, replace the From / To / Show bar and the quick-range buttons with a **dropdown filter** offering Total, Last 7 days, This month, Last month and This year.

## What changed
- `src/components/admin/RangeFilter.tsx`
  - `resolveRange(sp, today)` now reads `?range=total|7d|month|lastmonth|year`. With no range it defaults to **This month**. Old `?from=&to=` links still work and count as custom dates.
  - It returns `{ from, to, preset }`.
  - New `rangeTitle()` builds the page heading, for example "This month · Sun, 1 Nov – Thu, 26 Nov" or "Total (all time)".
  - `RangeFilter` is now one slim card holding the dropdown.
- `src/components/admin/RangeSelect.tsx` (new, client)
  - A **Period** dropdown with 6 options:
    1. Total
    2. Last 7 days
    3. This month
    4. Last month
    5. This year
    6. Custom dates
  - Picking a preset loads it immediately; there is no Show button.
  - Picking **Custom dates** reveals From / To date pickers and a Show button, so any period can still be chosen.
- `payments/page.tsx` and `reports/page.tsx` use the new title and pass `preset` to the filter. The CSV download still uses the resolved from / to dates.

### Meaning of each option

| Option | Period |
|---|---|
| Total | Every booking (from 1 Jan 2020) to today |
| Last 7 days | Today and the 6 days before |
| This month | 1st of this month to today |
| Last month | The whole previous month |
| This year | 1 Jan this year to today |
| Custom dates | From / To |

**Assumption:** "Total" was taken to mean all time, since it replaced "Today" in the user's list. If "Today" was meant, change the `total` entry in `RangeFilter.tsx`.

## Update: filter in the header, new Reports columns

### Filter beside Download
- The Period dropdown now sits in the page header, to the left of **Download Excel (CSV)**, on both Payments and Reports.
- The separate filter card is gone.
- Custom dates still opens the From / To fields and the Show button inline, in the same row.

### Reports › Day by day

| Column | What it counts |
|---|---|
| Date | Links to that day's appointments |
| **Booked** | Every paid booking for the day: confirmed, rescheduled, completed, cancelled, no-show and refunded. Unpaid or expired attempts are left out. |
| **Seen** | Completed visits |
| **Cancelled** | Cancelled + no-show + refunded. Shown red when above 0. |
| Online | Registration fees paid online |
| At centre | Fee due at the centre for patients seen |
| **Total** | Online + at centre for that day |

- A footer row totals every column.
- The 4th card at the top is now **Booked**, with "N seen · N cancelled", so it matches the table. It used to be "Bookings", which left cancelled ones out.
- Booked minus Seen minus Cancelled = patients still waiting, for today or future days.

Last 7 days, demo data: Booked 87, Seen 58, Cancelled 13, Online ₹17,640, At centre ₹23,700, Total ₹41,340. These equal the cards at the top.

## Update: starts from Today, no custom dates
- The dropdown is now, in order:
  1. **Today** (default)
  2. Last 7 days
  3. This month
  4. Last month
  5. This year
  6. Total
- Opening Payments or Reports with no choice shows **Today**.
- **Custom dates was removed**, along with the From / To fields and the Show button. `resolveRange` now reads only `?range=`; old `?from=&to=` links fall back to Today.
- `RangeSelect` is now just the dropdown; picking an option loads it at once.
- Signed in as admin, every option returned 200 on both pages with the right title, for example "Today · Thu, 26 Nov" or "Total (all time)".

## Update: Total removed
**Total** was removed from the dropdown at the user's request. The options are now:
1. Today (default)
2. Last 7 days
3. This month
4. Last month
5. This year

An old `?range=total` link falls back to Today. Checked: both pages return 200, and the default and `?range=total` both show "Today · Thu, 26 Nov".

## Checked
- `tsc` is clean.
- Signed in, every option returned 200 on both pages with the right heading. Demo data, Reports bookings / Payments count:

| Option | Reports bookings | Payments |
|---|---|---|
| Total | 312 | 354 |
| Last 7 days | 77 | 89 |
| This month | 254 | 288 |
| Last month | 58 | 66 |
| This year | 312 | 354 |
| Custom dates 10–12 Nov | 38 | 42 |

- The dropdown itself (auto-load on pick, Custom dates revealing the date fields) has not been checked by eye. The browser pane isn't signed in.
