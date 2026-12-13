# Staff login screen redesign — 2026-11-26

## What changed
The staff sign-in screen (`/admin/login`) was a plain centred card. It's now a two-part screen in the clinic's plum and gold style.

**Left panel (laptops and larger)**
- deep plum background with soft glows
- logo, "Life Fertility Centre", STAFF PANEL
- headline "Caring for every *step of the journey.*" (second line in gold italic)
- three lines on what the panel does, each with an icon: today's queue, bookings and schedule; vitals, prescriptions and past visits; payments and daily reports
- on wide screens (xl and up), the arch artwork from the website in a gold keyline frame
- © year, Life Fertility Centre, Malda

**Sign-in card (right side, or the whole screen on phones)**
- cream background with soft blush and gold glows
- a gold "STAFF ONLY" pill, a large "Welcome back" heading, and "Sign in with your clinic email to continue."
- Email and Password fields with mail and lock icons; the icon turns plum while you type
- a **Show / Hide** button for the password
- the error message now has an alert icon
- a taller **Sign in →** button whose arrow nudges on hover
- below the card: "Forgot your password? Ask the clinic admin to reset it."

On phones the left panel is hidden and the logo shows above the card.

## Files
- `src/app/admin/login/page.tsx`
- `src/components/admin/LoginForm.tsx` (sign-in logic unchanged: POST `/api/admin/login`, then go to `/admin`)

## Checked
- `tsc` is clean.
- Seen in the browser pane at 800 px, 1440 px (with arch art) and phone width (375 px).
- Submitting empty shows "Wrong email or password" with the icon.
- No console errors.
