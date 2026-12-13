# Payments and Reports: separate sidebar section — 2026-11-26

## Sidebar
"Payments & reports" is now its own heading in the sidebar, like **Settings**:

- **Clinic:** Dashboard, Appointments, Schedule
- **Payments & reports:** Payments (wallet icon), Reports (list icon). Shown only to roles with `payments.view`; if neither link is allowed, the heading is hidden like any empty section.
- **Settings:** Staff accounts

## Pages
The old combined page was split in two. Both share the same From / To date filter and the quick ranges (Today, Last 7 days, This month, Last month), and both keep **Download Excel (CSV)**.

- **Payments** (`/admin/payments`) is the transactions table:
  - columns: visit, patient, transaction ID, payment status, online amount, fee, booking status
  - the header shows "N payments · ₹X collected"
- **Reports** (`/admin/reports`) is new:
  - the 4 totals: collected online, due at the centre, total, bookings
  - the **Day by day** table, now always shown (even for one day), with a **Total** row at the bottom
  - each date links to that day's appointments

The dashboard's "This month so far" card now links **Reports** to `/admin/reports`.

## Files
- `src/components/admin/RangeFilter.tsx` (new): `resolveRange()` and the shared filter bar
- `src/app/admin/(panel)/payments/page.tsx`: payments table only
- `src/app/admin/(panel)/reports/page.tsx` (new)
- `src/components/admin/AdminNav.tsx`: new section
- `src/app/admin/(panel)/page.tsx`: Reports link

## Checked
- `tsc` is clean.
- Over HTTP:
  - Payments shows the table and no totals.
  - Reports shows the totals, day by day and Total row, but no transactions table.
  - The sidebar has the "Payments & reports" heading above Settings, with both links.
- Not seen in the browser (the browser pane isn't signed in).
