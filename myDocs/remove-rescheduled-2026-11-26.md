# Rescheduled removed from the panel — 2026-11-26

## Request
"There is no reschedule option, remove it." The panel has no button to reschedule a booking, so the Rescheduled status should not appear.

## What changed
- **Status filter** on Appointments (`src/app/admin/(panel)/appointments/page.tsx`): "Rescheduled" was removed. The choices are now All statuses, Cancelled / No-show, Completed, Confirmed, Pending and Refunded.
- **Demo data** (`src/core/store/demo-data.ts`): upcoming bookings are no longer made Rescheduled. Those are now Confirmed. The "moved to … · Asked by phone" history line was removed with them.

## Left in place (not visible in the panel)
- The `RESCHEDULED` status itself, its badge colour and label, and the status rules that mention it. Real data could still hold it.
- The reschedule API (`POST /api/admin/appointments/:id/reschedule`) and `rescheduleAppointment()`. No screen calls them, and the reschedule test still covers them.
- Public pages that mention rescheduling by phone, such as the FAQ and the cancellation policy. That is about calling the centre, not a panel button.

## Checked
- `tsc` is clean and **37/37 tests pass**.
- After a dev-server restart (the demo data rebuilt; this also undoes the test payment and the "Test Desk Patient" booking from earlier):
  - **0** Rescheduled bookings;
  - the filter shows the 5 statuses above;
  - Arpita Majumder (27 Nov, Confirmed) is still there.
