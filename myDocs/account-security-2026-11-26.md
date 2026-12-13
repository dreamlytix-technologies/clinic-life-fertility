# Change password popup, sign-out confirmation, digits-only mobile — 2026-11-26

## 1. Change password is now a popup with 3 fields
**My account** (`/admin/account`) no longer shows the password form on the page. It shows a **Password** card with one **Change password** button, which opens a popup:

- **Current password**
- **New password** (at least 10 characters)
- **Confirm new password**
- a "Show passwords" tick box, plus Cancel and Change password buttons

The popup checks the fields first (empty current password, too short, same as current, don't match) and shows the message under the field. If the server says the current password is wrong, it shows that under **Current password**. On success every session is signed out and the page goes to the login screen.

**Server**
- New endpoint `POST /api/admin/me/password` with `{ currentPassword, password }`, backed by `changeOwnPassword()` in `core/admin/service.ts`.
  - It checks the current password and rejects a new one equal to the current one.
  - On success it saves the new hash, deletes every session for the account and clears the cookie.
  - It's limited to 10 tries per 15 minutes.
- `PATCH /api/admin/users/[id]` no longer lets anyone change **their own** password, so the current-password check can't be skipped.
  - Non-admins can no longer use this route at all; they never needed it for anything else.
  - Admins still reset other people's passwords with **Reset password** on the Users page.

## 2. Sign out asks first
Clicking **Sign out** opens the same Yes / No popup used elsewhere in the panel: "Sign out? You will need your email and password to sign in again." with **No** and **Yes, sign out**. Esc or clicking outside means No.

## 3. Mobile number fields take digits only
A new helper, `src/lib/phone.ts`, provides `cleanPhone`, `PHONE_INPUT` and `sanitizePhoneEvent`.
- Letters and symbols can't be typed: they are removed as you type, and the field stops at 10 digits.
- A pasted "+91 98765-43210" or "098765 43210" becomes `9876543210`.
- Phones show the number keypad (`inputMode="numeric"`).

It's applied to all three mobile fields:
- the patient booking form (`BookingFlow.tsx`)
- Patient details on a booking (`AppointmentEditor.tsx`)
- the add-staff form on Users (`UsersManager.tsx`)

The appointments search box is unchanged, because it also searches names and references. The server still validates with `phoneSchema`.

## Checked
- `tsc` is clean and 33/33 tests pass. New tests:
  - changing your own password: wrong, short, same as current or missing current is rejected; the session survives a failed try; success signs out and the new password works
  - `cleanPhone`
- Over HTTP, without changing the real admin password:
  - wrong current password → 422 `BAD_PASSWORD` on `currentPassword`
  - PATCH own password → 403
  - not signed in → 401
  - still signed in afterwards
  - the account page shows the button, not the form
- In the browser on the booking form, typing "asdf98abc765-43210xyz99" gives `9876543210`, and so does "+91 98765-43210".
- Not seen in the browser yet: the password popup and the sign-out confirmation, because the browser pane isn't signed in.

## Update: lock icon in the sidebar
At the bottom of the sidebar, a small round **lock icon** now sits after your name and email. Clicking it opens the same Change password popup from any page. Hovering shows "Change password". Clicking the name itself still goes to My account.
- `ChangePassword` takes `variant="icon"` for this; the default button stays on My account.
- In the phone drawer it appears the same way, since the drawer reuses the sidebar.
- Checked over HTTP: on `/admin` and `/admin/appointments` the icon comes right after the name. `tsc` is clean.

## Update: My account page removed
- The **My account** page (`/admin/account`) is deleted and now returns 404.
- The lock icon after your name in the sidebar is the only place to change your password.
- Your name and email in the sidebar are plain text now, not a link.
- `ChangePassword` is the icon only; the `variant` prop is gone.
- Wording that mentioned "My account" now points to the lock icon:
  - the 403 message for the old PATCH route
  - the note on the Users page
  - the password email sent to new or reset staff
- Checked over HTTP: `/admin/account` returns 404, the dashboard returns 200, nothing links to the old page, and the lock icon is present. `tsc` is clean.
