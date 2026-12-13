# Partner's name removed (2026-11-26)

The clinic does not need the partner's name, so it is no longer collected or shown anywhere.

## What changed

- **Booking form** (`components/booking/BookingFlow.tsx`): the optional "Partner's name" field (shown for fertility visits) is gone, and it is no longer sent.
- **Validation** (`core/validation.ts`): `partnerName` removed from the booking patient schema (unknown keys are dropped by Zod).
- **Booking service** (`core/booking/service.ts`): no longer saves `partnerName` on new bookings.
- **Admin edit** (`AppointmentEditor.tsx`): the "Partner's name" input is removed; Mobile and Email now share a 2-column row.
- **Admin patch** (`core/admin/service.ts`, `core/store/types.ts`, `core/store/shared.ts`): `partnerName` removed from the staff edit schema, the `AppointmentPatch` type and the history labels.
- **Appointments cards**: the "· w/ partner" text is removed.
- **Prescription print** (`app/admin/rx/[id]`): the "Partner: …" line is removed.
- **CSV export** (`core/admin/reports.ts`): the "Partner" column is removed.
- **Privacy policy**: the "Partner's name" bullet is removed.
- **Demo data**: no longer generates partner names (takes effect after a dev server restart, since the memory store is cached).

## Kept on purpose

`partnerName?` stays optional on the stored patient type (`core/domain.ts`) and in the Mongo/Prisma mappers, so older bookings that already have one still load. It is simply never shown.

## Checks

- `tsc --noEmit` clean; `npm test` 30/30 pass.
- Appointments list, an appointment page and the privacy policy render (200) with no partner text.
