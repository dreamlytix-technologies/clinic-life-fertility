# Doctor / Jr. Doctor: latest first, and Rescheduled patients shown — 2026-11-26

## Requests
1. Show the latest first: Doctor and Jr. Doctor see, for example, the 10:10 patient above the 10:05 one. Admin and Front desk keep the current order.
2. Doctor and Jr. Doctor can see future-date patients. Clarified: also show **Rescheduled** patients to them.

## What changed
### 1. Order on the Appointments list (`src/app/admin/(panel)/appointments/page.tsx`)
- For **Doctor and Jr. Doctor**, the list is sorted **latest time first**, by date and then start time, newest on top. Search results across dates show the newest date first.
- **Admin and Front desk** are unchanged: earliest time first.
- The dashboard's "Today's patients" timeline does the same (see below).

### 2. Rescheduled visible to Doctor and Jr. Doctor (`src/core/admin/roles.ts`)
- They now see **Confirmed, Rescheduled and Completed**. Before, it was Confirmed and Completed only.
- A rescheduled booking is a patient coming on the new date, so it now shows on that day, including future days.
- The status filter for them now offers Completed, Confirmed and Rescheduled. The visit page and API also allow these.
- **Vitals and Rx** can now be added while a visit is **Confirmed or Rescheduled**, because a rescheduled patient is seen on the new date. After Completed, only Admin can change them, as before.
- Role summaries now say "Confirmed, rescheduled and completed visits (view only)…".

Future dates were already reachable: the Appointments day arrows and date picker work for doctors, and future Confirmed patients were already listed. The missing ones were the Rescheduled patients.

## Checked
- `tsc` is clean. **35/35 tests pass.** The roles tests now expect Confirmed, Rescheduled and Completed for Doctor and Jr. Doctor, and allow vitals on Rescheduled.
- Over HTTP, signed in as each demo login, on 26 and 27 Nov:

| Login | Order | Rescheduled shown |
|---|---|---|
| admin@, frontdesk@ | 10:05, 10:15, 10:25 … (earliest first) | yes |
| doctor@, nurse@ | 1:50 PM, 1:45 PM, 1:35 PM … (latest first); 27 Nov starts 1:25 PM | yes (3 on 27 Nov) |

- Not checked by eye in the browser.

## Later the same day: dashboard timeline too
- On the dashboard, **Today's patients** is now latest first for Doctor and Jr. Doctor (`src/app/admin/(panel)/page.tsx`). Admin and Front desk keep time order.
- The red **Now** line still sits between the bookings still to come and those that already started. In the latest-first list, that means above the first booking that has started.
- The highlighted **next** patient is still the earliest one waiting. In a latest-first list it sits lower down.
- Checked over HTTP after 1:50 PM:
  - doctor@ and nurse@ get 1:50 PM, 1:45 PM, 1:35 PM … 10:05 AM, with the Now line on top (every slot has started) and next = 1:35 PM.
  - admin@ and frontdesk@ get 10:05 AM … 1:50 PM, then Now, and next = 1:35 PM.
  - `tsc` is clean.
- Later on 2026-11-26 Rescheduled was hidden again; see `doctor-rules-update-2026-11-26.md`.
