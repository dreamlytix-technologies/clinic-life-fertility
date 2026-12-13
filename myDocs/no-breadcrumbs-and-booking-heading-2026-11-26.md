# Public site: breadcrumbs removed; smaller booking step headings (2026-11-26)

## Requests
1. Remove the "Home / Book a consultation" breadcrumb trail from all pages.
2. "What is the visit for?": reduce the font size a little.

## 1. Breadcrumbs
- `src/components/ui/bits.tsx` `PageHero`: the visible breadcrumb trail and the `crumbs` prop are removed. The kicker now sits at the top of the header band.
- `src/app/(site)/about/page.tsx`: its own hand-written "Home / Dr. Debchandan Roy" trail is removed.
- The `crumbs={...}` prop was removed from every caller: appointment, contact, faq, fertility, pregnancy, team, treatments, `treatments/[slug]`, urgent, and `PolicyLayout` (Terms, Privacy, Cancellation & refund).
- **Kept on purpose:** the hidden `BreadcrumbList` JSON-LD (`crumbs()` in `src/lib/seo.ts`). Visitors never see it; Google uses it for search results.

## 2. Booking step headings
`src/components/booking/BookingFlow.tsx`: the three step headings ("What is the visit for?", the date-and-time step and the details step) now use `clamp(1.35rem, 2.1vw, 1.8rem)` instead of the shared `t-2` size `clamp(1.65rem, 2.7vw, 2.35rem)`. At 1440px wide that is 28.8px, down from about 37.6px.

## Checks
- `tsc` is clean, including the unused-code check.
- 13 public pages return 200 and have no breadcrumb nav (`/treatments/ivf` is simply not a real treatment URL; `/treatments/infertility-evaluation` was checked instead).
- Booking page checked in the browser at 1440px.
