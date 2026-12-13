# Backend, staff panel and Railway deployment — 2026-11-19

## What was built

One Next.js service holds the public site, the booking API, and a staff panel at `/admin`. Railway runs it as a single service, and MongoDB Atlas stores the data.

### Storage
- `src/core/store/mongo.ts` is the MongoDB store. It is used when `MONGODB_URI` is set.
  - Collections: `appointments`, `locks`, `slotOverrides`, `webhookEvents`, `contactMessages`, `adminUsers`, `adminSessions`.
  - Slot safety: a booking runs inside a transaction that holds a per-day lock document, so two people can never get the same seat.
  - Indexes are created on start-up. Expired sessions are removed by a TTL index.
- If neither `MONGODB_URI` nor `DATABASE_URL` is set, the app runs in **demo mode**: data is kept in memory and is lost on restart. The panel shows a banner when this happens.
- Doctor, services and clinic settings still come from the code (`src/core/content`). The database only holds bookings, payments and staff.

### Staff panel (`/admin`)
- **Sign in:** `/admin/login`.
  - Passwords are hashed with scrypt.
  - Sessions last 12 hours and use an httpOnly cookie (`lfc_admin`).
  - Sign-in is rate-limited to 10 tries per 10 minutes.
- **First admin:** the first sign-in, while no accounts exist, creates the owner account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- **Roles:**
  - **Admin:** everything, plus managing staff accounts.
  - **Staff:** view, edit, move and print bookings.
- **Appointments** (`/admin`):
  - Day view with prev / today / next.
  - Counts for booked, waiting, seen, awaiting payment and cancelled.
  - Filter by status, or search all dates by booking ID, name or mobile.
- **Booking page** (`/admin/appointments/[id]`):
  - Edit patient details and add a private staff note.
  - Move to another date or time: staff can book up to 90 days ahead, and full slots are refused.
  - Change status: seen, cancelled, did not come, refund started.
  - Payment details and a full history (who did what, and when).
  - **Print slip** prints the same Appointment Acknowledgement the patient downloads. Add `?print=1` to the URL to open the print dialog straight away.
- **Slip status:** the slip shows the real status after the visit (e.g. "Completed", "Cancelled") instead of always saying "Confirmed".
- **Staff** (`/admin/users`, admins only): add accounts, change roles, reset passwords, and deactivate or reactivate accounts. You cannot remove the last admin.
- **My account** (`/admin/account`): change your own password. This signs out all of your sessions.
- **Health check:** `/api/health` returns `{ ok, store }` and pings the database. Railway uses it as the healthcheck.

### Key files
- `src/core/admin/auth.ts`: passwords, sessions, cookie, first-admin setup.
- `src/core/admin/service.ts`: edit and move rules, and staff account rules.
- `src/core/api/index.ts`: the admin API handlers.
- `src/app/api/admin/*` and `src/app/api/health`: the routes.
- `src/app/admin/*` and `src/components/admin/*`: the panel UI.
- Public pages moved into `src/app/(site)/` so the panel has its own layout. URLs are unchanged.
- `railway.json`: build and start commands, healthcheck, restart policy.
- `.env.example`: every variable, with notes.

## Deploying to Railway

1. **MongoDB Atlas**
   - Create a cluster (free M0 is fine to start) and a database user.
   - In **Network Access**, allow `0.0.0.0/0`. Railway has no fixed outgoing IP unless your plan includes one.
   - Copy the connection string (`mongodb+srv://…`).
2. **Railway**
   - New Project → Deploy from GitHub repo → pick this repository. Railway reads `railway.json`, which builds with `npm run build` and starts with `npm start`.
3. **Variables** (service → Variables):

   | Variable | Value |
   |---|---|
   | `MONGODB_URI` | Atlas connection string |
   | `MONGODB_DB` | `life_fertility` |
   | `NEXT_PUBLIC_SITE_URL` | the Railway domain, e.g. `https://xxx.up.railway.app` (or your own domain) |
   | `ADMIN_EMAIL` | owner's email |
   | `ADMIN_PASSWORD` | strong password, 10+ characters |
   | `ADMIN_NAME` | e.g. `Clinic admin` |
   | `PAYMENT_PROVIDER` | `mock` for now (`razorpay` later, with the `RAZORPAY_*` keys) |
   | `MOCK_PAYMENT_SECRET` | long random string |
   | `RATE_LIMIT_SALT` | long random string |

4. **Domain:** Settings → Networking → Generate Domain. Set `NEXT_PUBLIC_SITE_URL` to that domain, then redeploy, because `NEXT_PUBLIC_*` values are built into the app.
5. **First sign-in:** open `/admin/login` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. This creates the owner account. After that you can delete `ADMIN_PASSWORD` from Railway.
6. **Check:** `/api/health` should return `"store":"mongo"`.

## Tested (locally, demo mode)
- `npm test`: 23/23 pass. This includes 5 new admin tests: hashing, first admin, session expiry, deactivation, last-admin guard, edits plus history, and moving a booking (full slot refused, old slot freed, cancelled bookings cannot move).
- `npm run build` succeeds, and the type check is clean.
- In the browser:
  - sign-in and the day view
  - editing age and staff note (logged in history)
  - moving a booking 21 Nov 11:30 → 23 Nov 11:00
  - Mark as seen
  - the slip showing the new date, time, age and the "Completed" status
  - Staff page, and creating a staff account
  - a staff login gets bookings (200), is refused staff management (403), and is redirected away from `/admin/users`

## Not tested yet
- The MongoDB store against a real Atlas cluster. This needs the Atlas URI.
- The old PostgreSQL option (`DATABASE_URL`) does not support the staff panel. Use MongoDB.
- Real Razorpay payments. The site still uses the mock checkout.
