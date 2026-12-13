# Cleanup and one static-data file (2026-11-26)

## Request
1. Remove all dummy, unwanted and unused data/code.
2. Put all static content in one main file called `data` and use it from there.

Choices made: remove **all** demo data; the data file holds **content + fixed lists** (small UI labels stay inline).

## Removed
- **Demo data:** `src/core/store/demo-data.ts`, `src/core/store/demo-staff.ts`, the `DEMO_DATA` env flag (in `.env.example` and `.env.local`) and `MemoryStore.loadDemo`.
- **Prisma / PostgreSQL:** `src/core/store/prisma.ts`, the `prisma/` folder, the `prisma` and `@prisma/client` packages, `DATABASE_URL`, and the scripts `postinstall`, `db:generate`, `db:migrate` and `db:seed`.
- **Reschedule (no screen used it):** the API route `api/admin/appointments/[id]/reschedule`, `adminReschedule`, `rescheduleAppointment`, `rescheduleSchema`, `rxPartSchema`, store `reschedule` (memory + mongo), `applyReschedule`, `RESCHEDULABLE`, `RescheduleTarget` and `RescheduleResult`. The `RESCHEDULED` status value is kept so old records still display.
- **Sample team profiles** (and the "Sample profile" tag). The team groups are now empty, so each one shows "Details to be added".
- **Unused exports:** `PHOTOS`, `HOME_FAQS`, `upcomingExceptions`, `GALLERY_CATEGORY_LABELS`, `yearsOfExperience`, the `PatientInput` / `PatientData` / `AppointmentInput` / `BookingRequest` types, `ClinicApi`, `canSeeStatus`, and several unused imports.

## `src/data.ts`
It is the single home for static content, in sections:
- clinic facts
- photos
- treatments
- FAQs
- team
- press
- notices
- menus (from the deleted `components/layout/nav.ts`)
- home lists
- page lists
- booking help
- staff-panel lists

`src/content/` was deleted. The settings seed moved to `src/core/content/seed.ts`, and its test moved alongside it.

Lists that used to sit inside components, with their renames:

| Was | Now |
|---|---|
| `QUICK_LINKS` | `FOOTER_LINKS` |
| `SOCIAL` | `SOCIAL_LINKS` |
| `POLICIES` | `POLICY_LINKS` |
| `TILES` | `HOME_TREATMENT_TILES` |
| `GROUPS` | `TREATMENT_GROUPS` |
| `NOW` | `URGENT_NOW` |
| `SOON` | `URGENT_SOON` |
| `POINTS` | `LOGIN_POINTS` |
| `REASON_HELP` | `VISIT_REASON_HELP` |
| `COMMON_MEDICINES` | `RX_COMMON_MEDICINES` |
| `DOSES` | `RX_DOSES` |
| `WHEN` | `RX_WHEN` |

New in this file: `JOURNEY_STEPS`, `TRIMESTERS` and `SLIP_NOTES`.

## Behaviour change
Without `MONGODB_URI` the app starts **empty**. Only the `ADMIN_EMAIL` / `ADMIN_PASSWORD` admin can sign in; other staff are created on the Users page. Everything is lost on restart.

## Incident
A cleanup regex removed too much of `src/core/booking/schedule.ts`. It was restored from the dev server's source map (all functions except the unused `upcomingExceptions`).

## Checks
- `tsc --noEmit` is clean, including `--noUnusedLocals --noUnusedParameters`.
- `npm test`: 37/37 pass.
- `npm run build` succeeds.
- All public pages and `/admin/login` return 200.
- README updated.
