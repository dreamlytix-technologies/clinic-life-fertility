# Sidebar profile card: lock moved next to Logout — 2026-11-26

## Request
A long name or email made the card at the bottom of the sidebar look cramped, because the lock (Change password) button sat beside the name. Move the lock down, or redesign to fit.

## What changed
- `src/components/admin/AdminNav.tsx`
  - **Top row:** avatar, then name and email, with the full width of the card. A long name or email is cut with "…", and the full text shows on hover (`title`).
  - **Bottom row:** role chip on the left; **lock (Change password)** and **Logout** on the right.
- `src/components/admin/ChangePassword.tsx`: the lock button is now a rounded square the same height and outline as Logout (was a small circle), so the two match.

## Checked
- `tsc` is clean.
- In the browser preview (1280×800), signed in as admin@demo.test, with the name and email temporarily replaced in the page by long text:
  - the name and email truncate on one line;
  - Admin chip, lock and Logout sit in one row at the bottom, with nothing overlapping.

## Later the same day: actions shown as a menu
Request: show the title (role), Logout and Change password one below another, as a menu.

- Below the name and email there is now a thin divider and a small menu, one item per line:
  1. **Role** (shield icon, gold text, e.g. "Jr. Doctor"). It is a label only, not clickable.
  2. **Change password** (lock icon) opens the same Change password dialog.
  3. **Logout** (logout icon) asks "Logout?" first, as before.
- Change password and Logout look the same: no border, highlighted on hover. The style is shared through `MENU_ROW` in `AdminNav.tsx`.
- Logout is placed last, as is usual for menus.
- Checked in the preview at 1280×800: the menu fits under the sidebar links without scrolling. Change password opened its dialog, and Logout opened its confirmation (closed without logging out). `tsc` is clean.

## Later the same day: "Name (Role)", then email
Request: show the name with the role in brackets after it; when it is long, let it go onto 2 lines; then the email.

- The top line now reads **Name (Role)**, for example "Demo Admin (Admin)", with the role in gold. The role is no longer a separate menu item, so the menu is just **Change password** and **Logout**.
- A long name wraps onto the next line instead of being cut. The role is kept together (never split), and wraps with it. The email stays on one line below (cut with "…" if very long, full text on hover).
- An earlier try limited the name to exactly 2 lines. With a very long name that hid the role, so the limit was removed. A typical long name now shows as 2 lines and the role is always visible.
- Checked in the preview at 1280×800:
  - "Demo Admin (Admin)" fits on one line.
  - A long test name, "Dr. Anuradha Bandyopadhyay (Jr. Doctor)", wrapped onto 3 lines with the role on its own line, and the email was below it.
- `tsc` is clean.

## Later the same day: Change password and Logout on one line
- The two buttons now sit side by side on one line under the divider: **Change password** on the left, **Logout** on the right.
- They are slightly smaller (0.8rem), with tighter padding, and never wrap (`whitespace-nowrap`). The row reaches a little into the card padding (`-mx-1.5`) so both fit in the sidebar width.
- Checked in the preview at 1280×800. The first version overflowed the row by 15px, and tighter spacing fixed it: now both buttons are on the same line, inside the card, with no overflow. `tsc` is clean.

## Later the same day: a more attractive card
Request: make the profile card cooler and more attractive.

- **Card:** a soft diagonal glass gradient (cream at 13% → 2%), a slightly stronger outline, a drop shadow, and a blurred gold glow in the top-right corner.
- **Avatar:** gold gradient initials inside a thin gold-gradient ring with a plum gap, a soft gold glow under it, and a small green "signed in" dot.
- **Name (Role):** the name is bolder; the role stays in brackets in gold, a touch smaller. A long name still wraps and the role always shows.
- **Email:** a small mail icon before it, and it is cut with "…" if long.
- **Buttons:** Change password and Logout sit in one dark two-part pill on one line, both centred. On hover, Change password lights up softly, and Logout gets a rose tint, so it reads as the "leave" action.
- **Checked** in the preview at 1280×800:
  - The first try overflowed the pill by 16px. With tighter padding and the pill reaching slightly into the card padding, the overflow is 0, both buttons are on one line, and both are inside the card.
  - A long test name, "Supratim Das Bandyopadhyay (Jr. Doctor)", wrapped onto 2 lines with the role visible.
  - `tsc` is clean. The hover colours were not checked in the browser.

## Later the same day: "Change password" → "Profile"
- The left button now reads **Profile**, with a person icon instead of the lock. It still opens the **Change password** dialog, and its hover tooltip says "Profile: change your password".
- With the shorter label, the pill is split into two equal halves (`grid-cols-2`): Profile | Logout.
- Checked in the preview at 1280×800: both buttons are 104px wide, there is no overflow, and clicking Profile opened the Change password dialog. `tsc` is clean.
