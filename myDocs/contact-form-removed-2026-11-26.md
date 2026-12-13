# Contact form and Messages removed — 2026-11-26

The website no longer takes written messages. Patients call, WhatsApp, email or book online.

## Website
- **Contact page** (`src/app/(site)/contact/page.tsx`): the "Send a message" form is gone. The page now has three parts:
  - **Four contact cards** (Call, WhatsApp, Email, Facebook). They sit four in a row on desktop, two on tablets and one on phones. Each card shows an action line such as "Tap to call".
  - **A plum "Book online" panel** next to the emergency note ("Bleeding or severe pain in pregnancy? … go to the nearest hospital"). The note's wording changed from "Don't send a message" to "Don't wait for a call back".
  - **The Visit section** (address, hours, map, Directions/Call/WhatsApp), unchanged.
- **Hero text:** "Call or WhatsApp during clinic hours. To book a time with the doctor, use online booking."
- **Privacy policy:** the "Contact form" section is removed, as is the mention of the form under medical details.

## Deleted
- `src/components/sections/ContactForm.tsx`
- `src/app/api/contact/` (POST /api/contact now returns 404)
- `contactSchema` / `ContactInput` in `src/core/validation.ts`, plus the `contact` handler in `src/core/api/index.ts`

## Admin panel
- **Deleted:**
  - the Messages page: `src/app/admin/(panel)/messages/`
  - `src/components/admin/MessagesList.tsx`
  - `src/app/api/admin/messages/`
  - the `adminMessages` / `adminUpdateMessage` handlers
- **Menu:** Messages is gone. The panel no longer counts unread messages.
- **Dashboard:** the "New messages" stat box is replaced by "This month: bookings so far".
- **Roles** (`src/core/admin/roles.ts`):
  - The `messages` permission is removed, along with the Messages column in the "What each role can do" table.
  - The Doctor and Front desk role descriptions no longer mention messages.

## Left in place
- The store methods for contact messages (`createContactMessage`, `listContactMessages`, `setContactMessageHandled`), the demo messages and the store test are still there. Nothing calls them from the site, and any messages already saved in MongoDB are untouched. They can be deleted later if you want the code fully gone.

## Checked
- The type check is clean and `npm test` passes 28/28.
- **Contact page at 1440px:** the four cards are in one row (all 205px tall), there is no form, and nothing scrolls sideways at 375px.
- `/api/contact`, `/api/admin/messages` and `/admin/messages` all return 404.
- **Admin menu:** Dashboard, Appointments, Payments & reports, Schedule, Staff accounts.
