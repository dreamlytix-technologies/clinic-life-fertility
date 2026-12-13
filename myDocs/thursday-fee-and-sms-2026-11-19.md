# Thursday fee, and SMS options — 2026-11-19

## Thursday: ₹750 visit
- **Where it's set:** `src/content/facts.ts` holds `thursdayFeeRupees: 750`. `src/content/seed.ts` uses it as `consultationFeeByWeekday: { 4: … }` (4 = Thursday).
- **Rule:** `BookingRules.consultationFeeByWeekday` (in `src/core/domain.ts`) lets any weekday have its own fee. `consultationFeeOn()` and `quote(type, rules, currency, date)` live in `src/core/booking/pricing.ts`.
- **Booking:** the server prices each booking from its date, so a Thursday booking is saved with a ₹750 fee. The ₹200 registration fee stays the same, so ₹550 is paid at the centre.
- **Booking page:** the price box follows the chosen date. Thursday shows ₹750 / ₹200 / ₹550; other days show ₹600 / ₹200 / ₹400.
- **Moving a booking:** when staff move a booking onto or off a Thursday, the fee changes with it (`src/core/admin/service.ts`).
- **Text on the site:** the closing call-to-action, the FAQ and the terms now say "₹600 (₹750 on Thursdays)".
- **Hours:** Thursday is 10:00 AM – 2:00 PM, but so is every other day. Mon–Sat 10–2 is the current setting. If the other days actually run later, update `weekly` and `hoursLabel`.
- **Tests:** 25/25 pass. The two new tests cover the Thursday quote and the fee changing when a booking is moved. Checked in the browser on the booking page: Thursday shows ₹750 and Friday shows ₹600.

## SMS for booking confirmations (India)
- **The rule:** every business SMS in India must be registered on DLT (TRAI rules). This means a registered company or clinic, a 6-letter sender ID (e.g. `LFCMLD`), and approved message templates. Without DLT, operators block the messages, whichever provider sends them.
- **Recommended provider:** MSG91 (transactional route). It's Indian, cheap, has a simple API and helps with the DLT paperwork.
  - Fast2SMS (DLT route) is a cheaper fallback.
  - Twilio works but costs more and still needs DLT.
- **Messages to register:**
  - Booking confirmed: ID, date, time, amount due.
  - Booking moved.
  - Booking cancelled.
  - Reminder the day before.
- **Optional extra: WhatsApp.** Use Meta's WhatsApp Cloud API with "utility" templates, either directly or through Interakt or AiSensy. Patients read WhatsApp more than SMS, and it can carry the slip as a PDF. It needs a verified Meta Business account.
- **Code plan:** add an `SmsProvider` alongside the email notifier (`src/core/notifications`), chosen by `SMS_PROVIDER=console|msg91`. Send on payment confirmed, move and cancel, and add a reminder job later.
