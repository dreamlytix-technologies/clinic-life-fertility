# "Sign out" renamed to "Logout" — 2026-11-26

## Request
Change the "Sign out" button to "Logout".

## What changed (`src/components/admin/AdminNav.tsx`)
- Button: **Sign out** → **Logout**. While it works it reads **Logging out…**
- Confirm dialog: title **Logout?**, confirm button **Yes, logout**. The body text is unchanged.

## Left as is
- Sentences that explain what happens, such as "they are signed out" on password reset or deactivation and in Change password, still say "signed out".
- The `logout` icon and the sign-in page wording are unchanged.

## Checked
- The edited lines were reviewed in the file. Nothing else changed, so no test run was needed.
