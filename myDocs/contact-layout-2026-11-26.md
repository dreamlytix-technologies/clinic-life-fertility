# Contact page and Visit section layout — 2026-11-26

## Visit section buttons (`src/components/sections/Location.tsx`)
- Directions, phone and WhatsApp now sit in one row at every width. Each button has tighter side padding and does not wrap its text.
- On phones below 640px the phone button reads "Call". From 640px up it shows the number.
- The section is used on the home page and the contact page, so both change.

## Contact form (`src/components/sections/ContactForm.tsx`, `src/app/(site)/contact/page.tsx`)
- **Inputs:** about 44px tall, down from 52px.
- **Message box:** starts at 3 rows (at least 96px) instead of 5. On wide screens it grows to fill leftover space.
- **Spacing:** less gap between fields, slightly less padding inside the form.
- **Columns:** from 1024px up, the left column (Phone, WhatsApp, Email and Facebook cards plus the emergency note) and the right column ("Send a message" and the form) end at the same line. The four contact cards share the extra height evenly.

## Subject field removed
- **Form:** the contact form now asks only for name, mobile (optional), email and message.
- **Server:** `contactSchema` in `src/core/validation.ts` now treats `subject` as optional. When it is missing, the server stores "Website enquiry", so the admin Messages page and its email-reply link still have a heading. Older messages keep their own subjects.
- **Privacy policy:** no longer lists "subject" among the details collected.
- **Checked:**
  - Tests 28/28 pass and the type check is clean.
  - In the browser, the form shows the four fields.
  - A test message sent without a subject was accepted (201) and appears under Messages as "Website enquiry".

## Checked in the browser
- **1440px:** both columns run from the same top to the same bottom.
- **1024px:** the three buttons fit inside the left column.
- **375px:** the three buttons fit in one row (Directions, Call, WhatsApp), with no sideways scroll.
