# Staff panel: left menu and new pages — 2026-11-19

## Layout
- **Desktop:** a fixed menu on the left, 16rem wide, in plum. At the bottom it shows the user's initials, name, email, role and a Sign out button. A "View website" link opens the public site in a new tab.
- **Content width:** the content uses the full width next to the menu, with 32px padding on large screens, 24px on tablets and 16px on phones. There is no max-width cap, so wide monitors are not left with empty side margins.
- **Phones and tablets:** a top bar with a menu button opens the same menu as a slide-in drawer. The drawer closes on Esc, a tap outside, or navigating.
- **Code:** `src/components/admin/AdminNav.tsx` (`AdminShell`, `SignOutButton`) and `src/app/admin/(panel)/layout.tsx`.
- **Menu order:** Dashboard, Appointments, Payments & reports, Messages (with a badge counting messages still to do), Schedule, then Staff accounts (admins only) and My account.

## Pages
| Page | Path | What it does |
|---|---|---|
| Dashboard | `/admin` | Greeting and today's hours; booked, seen and collected-online counts for today; new messages; the next patients today; a 7-day bar list (closed days shown); this month's totals; coming changes to hours |
| Appointments | `/admin/appointments` | The day list (moved here from `/admin`). Booking detail, edit, move, status and print slip are unchanged |
| Payments & reports | `/admin/payments` | Date range with presets (today, 7 days, this month, last month); collected online, due at the centre (patients seen) and total; payments table; day-by-day totals; **Download Excel (CSV)** |
| Messages | `/admin/messages` | Contact-form inbox with To do / Done / All tabs; mark as done (records who and when); reply by email or call |
| Schedule | `/admin/schedule` | Close a whole day or set different hours for a date (shown to patients); remove them again; block or unblock single times; block all free times or open all blocked; weekly hours and fees (read-only) |

## Backend
- **Store methods:** `listContactMessages`, `setContactMessageHandled`, `listStaffExceptions`, `saveStaffException`, `deleteStaffException`, `listSlotBlocks` and `setSlotBlocked`.
  - They are built for the demo store and MongoDB.
  - Mongo collections: `scheduleExceptions` (keyed by date) and `slotOverrides`.
  - The PostgreSQL store does not support these.
- **Closures reach patients:** staff closures and special hours are merged into `getSettings().exceptions`. The public calendar, the opening-hours text and the dashboard therefore all follow them.
- **Reports:** `src/core/admin/reports.ts` has `listRange`, `summarise`, `bookingsCsv` (UTF-8 BOM, formula-injection safe) and the schedule validation.
- **New API routes:**
  - `GET /api/admin/messages`
  - `PATCH /api/admin/messages/[id]`
  - `POST`/`DELETE /api/admin/schedule`
  - `POST /api/admin/schedule/slots`
  - `GET /api/admin/export?from=&to=`

## Tested
- `npm test`: 26/26 pass. The new test covers closing a day, invalid hours, blocking a time (patients see it as unavailable), marking messages done (the IP hash never leaves the store) and CSV injection.
- `npm run build` succeeds.
- In the browser (demo mode):
  - the dashboard with test bookings
  - the payments page and CSV download
  - closing 25 Nov
  - blocking 20 Nov 10:30: the public availability shows it as unavailable, and booked times can't be clicked
  - marking a message done, which clears the badge
  - the phone drawer at 375px, with no sideways scroll
- **Dev-only gotcha:** after the store gains new methods, restart `next dev`. The demo store object is cached across hot reloads. This does not affect production.

## Demo data (`DEMO_DATA=1`)
- **What it does:** with no database configured and `DEMO_DATA=1` in `.env.local`, the in-memory store starts with made-up data. `src/core/store/demo-data.ts` builds it and `MemoryStore.loadDemo` loads it.
- **Bookings:** about 300, from 30 days back to 7 days ahead, on open days only, using real slot times. Thursday fees are ₹750.
  - Past days: completed, did not come, cancelled or refunded.
  - Upcoming days: confirmed, moved, a few cancelled, and a few awaiting payment.
- **Patient details:** Bengali and other local names, a partner name for fertility visits, patient notes and staff notes, history entries and mock payments.
- **Messages:** 6 contact messages, 4 still to do.
- **Same every restart:** a fixed random seed means the same demo data comes back after each restart.
- **Only in demo mode:** it is skipped whenever `MONGODB_URI` or `DATABASE_URL` is set. Do not set `DEMO_DATA` on Railway.
- **Patient pages:** the made-up bookings have no patient access token, so their patient confirmation pages can't be opened. Only staff see them.

## Still to do
- Run against MongoDB Atlas: `MONGODB_URI` is not set in `.env.local` yet.
- Fees and weekly hours are still set in code (`src/content/facts.ts`, `seed.ts`), not from the panel.
