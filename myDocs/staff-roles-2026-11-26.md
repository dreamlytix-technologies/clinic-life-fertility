# Staff roles and permissions — 2026-11-26

## Roles
Defined in `ADMIN_ROLES` in `src/core/domain.ts`. Labels, permissions and the `can(role, permission)` helper are in `src/core/admin/roles.ts`.

| Role | See bookings | Edit / move / status | Read Rx | Write Rx | Payments & reports | Schedule | Staff accounts |
|---|---|---|---|---|---|---|---|
| Admin | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Doctor | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Junior doctor | ✓ | ✓ | ✓ | ✓ | – | – | – |
| Nurse (added) | ✓ | ✓ | ✓ | – | – | – | – |
| Front desk (`STAFF`) | ✓ | ✓ | ✓ | – | ✓ | ✓ | – |

- **Existing accounts:** `STAFF` keeps its stored value; it is now shown as "Front desk".
- **Where it is checked:** on the server, in every admin API handler (`requireAdmin(req, permission)` returns 403) and every panel page (`requireAdminPage(permission)` redirects to `/admin?denied=1` with a notice).
- **Menu:** shows only the pages the role can open.
- **Booking page:**
  - Edit, move and status sections appear only with `bookings.edit`.
  - The prescription section appears with `rx.view`. It is read-only without `rx.write`; with no prescription yet, it shows "A doctor writes it after the visit".
- **Appointment cards:** the footer button says "Add Rx" or "Prescription" depending on the role; roles that can't see prescriptions get "Open".
- **Dashboard:** roles without `payments.view` see no money figures; roles without `messages` see no message count.
- **Staff accounts page:** all six roles are in the dropdowns, each role has its own coloured badge, the add form shows a one-line summary of the chosen role, and a "What each role can do" table sits at the bottom.
- **Last-admin guard:** you can't move the last active admin to any other role.

## Prescriptions and who signed them
- **Recording the signer:** when a prescription is saved, the server stores `prescription.signedBy = { name, role }` from the signed-in account. The browser can't change it.
- **Signature line on the print:** the doctor's own name when a Doctor saved it; otherwise Dr. Debchandan Roy.
- **Junior doctors:** the print adds "Prepared by … (Junior doctor), under the supervision of Dr. Debchandan Roy."
- **Booking page:** "Last saved by" shows the name and role.

## Also fixed
- On the Staff accounts page, the two-column split now starts at 1280px. Account rows lay themselves out by the card's own width, so names no longer wrap one word per line at 1024px.

## Tested
- `npm test`: 28/28 pass. The new test covers role permissions and the last-admin guard when changing an admin to Doctor.
- Type check is clean.
- In the browser, signed in as each role:

| Role | Menu | Save Rx | CSV export | Staff accounts API | Payments page | Rx print page |
|---|---|---|---|---|---|---|
| Junior doctor | Appointments only | 200 | 403 | 403 | redirected | opens |
| Nurse | Appointments only | 403 | 403 | 403 | redirected | opens |
| Accounts | Appointments, Payments | 403 | 200 | 403 | opens | redirected |
| Doctor | Appointments, Payments, Messages, Schedule | 200 | 200 | 403 | opens | opens |

- The printed prescription shows the junior-doctor "Prepared by" line.

## Sidebar trimmed
- The left menu no longer has "My account" or "View website".
- **My account** (where you change your password) is still there: click your name and photo circle at the bottom of the sidebar.
- If a role has no pages left under Settings (everyone except Admin), the "Settings" heading is hidden too.

## Accounts list made minimal (`src/components/admin/UsersManager.tsx`)
- **Row layout:** each account is now one slim line, about 54px tall (it was about 118px). It holds:
  - initials
  - name and email
  - last sign-in
  - the role
  - two small icon buttons: lock for reset password, × for deactivate (✓ to reactivate)
- **Role pill:** the coloured role pill is itself the role dropdown, so there is no separate "Doctor ▾" box.
- **Icon buttons:** each shows its name on hover and has a screen-reader label.
- **Your own row:** your role can't be changed and has no deactivate button, as before.
- **Narrow card:** the last sign-in moves under the email.
- **Deactivated accounts:** shown faded.
- **Dropdown value:** it now always shows the saved role. If a change is refused, it goes back to the saved role instead of showing the refused one.

## Add staff: auto password by email; labelled buttons
- **Add a staff member form:** Name, Mobile (optional, 10-digit Indian number), Email, Role. There is no password box any more.
  - The server makes a random password like `k7Rm-x4Pq-9wTe` (no look-alike characters such as 0/O or 1/l) and emails it, with the sign-in link.
  - Code: `generatePassword()` in `core/admin/auth.ts`, `createStaffAccountWithPassword()` in `core/admin/service.ts`, `sendStaffPassword()` in `core/notifications/email.ts`.
- **Reset password:** asks you to confirm, then makes a new random password and emails it. The person is signed out everywhere.
  - New route: `POST /api/admin/users/[id]/reset-password` (`resetStaffPassword()`). The old type-it-in prompt is gone.
- **When email isn't set up** (`EMAIL_PROVIDER` is not `resend`, as in local dev), or sending fails:
  - The new password is shown once at the top of the Accounts card, with a Copy button, so the admin can pass it on privately.
  - It is never stored in plain text.
- **To send real emails** (for example on Railway), set:
  - `EMAIL_PROVIDER=resend`
  - `RESEND_API_KEY`
  - `EMAIL_FROM`
  - `NEXT_PUBLIC_SITE_URL`, so the email's sign-in link points to the live site.
- **Mobile:** saved on the account (`AdminUser.mobile`) and shown next to the email in the list.
- **Row buttons:** they now show their names, "Reset password" and "Deactivate" (or "Reactivate"), each with its icon. On a narrow card they move to their own line.
- **Checked:**
  - New test: generated password format, mobile cleaned to 10 digits, reset changes the password and the old one stops working, bad mobile refused. `npm test` 29/29, type check clean.
  - In the browser: created "Priya Front Desk" with a mobile. The account appeared with the mobile and the password was shown once (email not set up locally). Reset password returned a new one.

## Accounts role removed
- **Roles now:** Admin, Doctor, Junior doctor, Nurse, Front desk. `ACCOUNTS` is out of `ADMIN_ROLES` and the role tables.
- **Front desk (`STAFF`)** handles fee payments, Payments & reports with CSV export, printing slips and prescriptions, bookings and the schedule. Its permissions were already this; only the description changed.
- **Accounts already saved as `ACCOUNTS` in MongoDB** are read as Front desk (`toAdmin` in `core/store/mongo.ts`), so nobody is locked out.
- **Checked:** 29/29 tests pass and the type check is clean. The add form and the role table list only the five roles.

## Nurse merged into "Junior doctor / Nurse"
- **Roles now:** Admin, Doctor, Junior doctor / Nurse, Front desk.
- **Junior doctor / Nurse:** the `JUNIOR_DOCTOR` role, renamed. It can see, edit and print bookings, and write prescriptions for the doctor's review. `NURSE` is removed.
- **The printed prescription** says "Prepared by … (Junior doctor / Nurse), under the supervision of Dr. Debchandan Roy."
- **Old role values** (`NURSE`, `ACCOUNTS`) still stored in the database are read as `JUNIOR_DOCTOR` and `STAFF` by `normalizeRole()` in `core/admin/roles.ts`. It is used by both stores, at sign-in (`identityOf`) and on the staff page.
- **Fixed during this change:** the Staff page showed an error for an old Nurse account still held in the running demo server. It now shows that person as "Junior doctor / Nurse".

## Yes / No popups instead of browser alerts
- **New component:** `src/components/admin/ConfirmDialog.tsx`, a styled popup with **No** and **Yes, …** buttons, built on `<dialog>`. Escape or a click outside counts as No. Risky actions get a red Yes button.
- **Staff accounts:**
  - **Changing a role** in the dropdown asks "Change X's role? From A to B". It saves only on Yes; on No the dropdown stays on the saved role.
  - **Reset password** asks first.
  - **Deactivate / Reactivate** asks first, with a red button for Deactivate.
- **Also switched from browser confirm boxes:** booking status changes (Did not come, Cancel booking, Refund started) on the booking page, and Remove on Schedule → Closed days.
- **Staff list:** each row shows the mobile number first, then the email, then the last sign-in. The role pill is wider so "Junior doctor / Nurse" fits.
- **Add a staff member form:** inputs and the role dropdown are 36px tall with 13.4px text (they were about 44px and 16px). The button is smaller too.
- **Checked in the browser:**
  - Role change, No: the popup opened, nothing saved, and the dropdown stayed on Front desk.
  - Role change, Yes: saved as "Junior doctor / Nurse".
  - Deactivate popup opened and closed on No.
  - The type check is clean.

## Schedule: website notices tab
- The Schedule card now has three tabs: **Closed day | Special hours | Notice**.
- **Notice tab:** a one-line form with:
  - **Notice:** up to 120 characters, shown at the top of the website.
  - **Type:** Info, Important or Good news.
  - **From:** defaults to today.
  - **Until:** optional; without it the notice stays until removed.
  - The **Add notice** button.
- **The list:**
  - Staff notices have **Remove**, which opens the Yes/No popup.
  - The built-in notices from `content/notices.ts` show "Website" and can't be removed here.
  - Ended notices are faded; future ones say "starts later".
- **Storage:**
  - Store methods `listStaffNotices` / `saveStaffNotice` / `deleteStaffNotice`: memory, plus the Mongo collection `notices`.
  - Validation: `noticeSchema` in `core/admin/reports.ts`.
  - API: `POST` / `DELETE /api/admin/notices` (needs `schedule.edit`).
- **On the website:** the ticker (`lib/notices.ts` → `activeNotices(settings, staffNotices)`) shows, in order:
  1. upcoming closures
  2. staff notices on their dates
  3. the built-in notices
- **Page intro, now one line:** "Close a day, shorten a day, block single times or post a website notice. Existing bookings stay as they are."
- **Staff accounts:** the "What each role can do" heading is removed; the role table stays.
- **Checked:**
  - New test: validation, saving, only shown between From and Until, removing. `npm test` 30/30, type check clean.
  - Against the running server:
    - A notice that is too short is refused (422).
    - Adding one works (201) and it appears on the website.
    - The Schedule page has the Notice tab.
    - Removing it works (200) and it is gone from the website.
- **Dev server:** I restarted it so the demo store picks up the new methods. This cleared the demo sign-ins and data; sign in again.

## Schedule: Closed days & special hours card made compact (`ScheduleManager.tsx`)
- **Type switch:** a small two-part tab on the right of the card title ("Closed day" / "Special hours") replaces the two big pill buttons.
- **Form:** one row on wide screens: Date, Reason, then Opens and Closes for special hours, then the button ("Close day" / "Save hours"). It is 84px tall.
- **List rows:** a small date badge (day number and month), the reason with the full date under it, a coloured status chip ("Closed" in red, or the hours in gold), then "Remove". Rows that come from the website settings show "Website" instead of Remove.
- The whole card is about 289px tall (it was about 520px).
- **"Block single times" card, smaller controls:** the date box and the "Block all free times" / "Open all blocked" buttons are now 32px tall (they were 40px), with slightly smaller text (buttons 12.2px, date 13.1px).
- **"Block single times" card:** the visible "Date" label above the date box is hidden. It stays for screen readers (`sr-only`).
- **"Block single times" card:** the help line ("Tap a free time to block it… Booked times stay with the patient.") is removed. The Free / Blocked / Booked legend stays.

## Staff page: equal-height columns
- From 1280px wide, the Accounts card and the "Add a staff member" card stretch to the same height (`xl:items-stretch` in `UsersManager.tsx`).
- Checked at 1600px: both run from 176px to 758px.
- **Add form, simplified:**
  - The role description under the Role dropdown is removed (the "What each role can do" table at the bottom still explains each role).
  - The pink note has no icon and is shortened to two lines: "Password is auto-generated and emailed. They can change it in "My account"."

## Appointment cards: patient note removed
- The pink quote box with the patient's booking note (for example "Thyroid reports done last week") no longer appears on the appointment cards (`src/app/admin/(panel)/appointments/page.tsx`).
- The note is still saved and still shows on each booking's own page.
- Checked: the Appointments page shows 14 cards for today and none has a note box.

- Block single times: the Free / Blocked / Booked legend now sits on the left of the top row; the date box and the "Block all free times" / "Open all blocked" buttons sit on the right (wraps on narrow screens).
- Block single times: the date box has a fixed width (9.5rem), so the legend, date and both buttons fit on one line (no wrap from lg up).
- Admin page header intro text widened from max-w-2xl to max-w-4xl (all admin pages), so the Schedule intro fits on one line.
