# Dashboard redesign — 2026-11-26

File: `src/app/admin/(panel)/page.tsx` (the staff panel home, `/admin`).

## Final version: minimal

After several rounds of feedback the dashboard now holds only a greeting banner and two rows of numbers.

1. **Greeting banner**: a compact plum card with one soft gold glow.
   - Left side:
     - The date, as a small spaced-out caps label.
     - "Good morning / afternoon / evening, {first name}".
     - The status line, for example "● Open now / 10:00 AM – 2:00 PM". It can also say "Opens 4:00 PM" or "Closed", or show the holiday label.
   - Right side:
     - A **progress ring** showing the % of today's bookings that are done (seen + no-show), with "5/21 seen" beside it.
     - A cream **Appointments →** pill button.
2. **Two groups of numbers**, side by side on wide screens. Each number is a white card with a coloured dot, a large value and a short hint. The card lifts slightly on hover. There are no icons and no money amounts.
   - **Today**:
     - Bookings (tomorrow's count)
     - Waiting (due now)
     - Seen (% done)
   - **{Month}**:
     - Bookings (so far)
     - Seen (% of bookings)
     - Missed (cancelled · no-show)

   - **Made smaller** (later request): each period is now one slim card. A tinted label cell on the left reads "TODAY" or "NOVEMBER", followed by 3 cells split by thin lines. Each cell has a thin coloured bar on its left edge (plum, gold, green or red), the number with its label on one line, for example "21 Bookings", and a tiny hint below. The two strips sit side by side with a smaller gap, about 60px tall instead of about 130px.
3. **Brought back below the numbers** (user: "I need the previous items, only change the [top]"):
   - **Today's patients** timeline. It is the left, wider column on large screens. Every booking today has a state dot, a red "Now" line, Vitals / ℞ chips, and a status.
   - **Last 7 days** bar chart. The "Tomorrow · N booked" and day-after chips under it were removed later at the user's request; tomorrow's count still shows under Today › Bookings.
   - **Coming changes to hours**, shown only when there are any. The Schedule link in its header stays off.

## Shrunk so the right column doesn't scroll
- **Number strips are now one line**, for example "**21** Bookings · 9 tomorrow".
  - The number is 1.1rem.
  - Cells have smaller padding.
  - The label cell is narrower, with rounded-xl corners.
  - The hint shows from `xl` (1280px) up. On smaller screens it is still available as a tooltip.
- **Banner**: `lg:py-4`, the heading is 1.75rem and the ring is 56px.
- **Last 7 days**: the chart is 6rem tall instead of 8rem.

**Eased back** (the user said it was reduced too much). The strips are two lines again: the number and label, with the hint below. They are a little tighter than the original:

| | Original | Now |
|---|---|---|
| Number | 1.35rem | 1.25rem |
| Cell padding | `py-2.5` | `py-2` |

The heading is 1.9rem, the ring 64px and the chart 7rem tall. The banner keeps `lg:py-4`.

## Label cell given room
"NOVEMBER" looked cramped in the 4.5rem label cell. The cell is now 6.25rem wide with `px-3`, and the letter spacing went from 0.16em to 0.12em. Long month names now have breathing space on both sides.

## Filling the empty space in the right column
The right column is now a flex column. On desktop:
- **Last 7 days** grows to fill the free height (at least 15rem). The bars stretch with it.
- **Coming changes to hours** keeps its natural height below it, so no blank white area is left.

A **summary row** was added under the chart, with three small tiles. Demo data: 11 · 21 · Today · +28%.
- **Avg / day**
- **Busiest**: count and day.
- **vs last week**: % change against the 7 days before. The page now also loads those 7 earlier days to work this out.

**Summary row removed** (later request): the Avg / day, Busiest and vs last week tiles are gone. The page no longer loads the extra week of bookings. The chart still stretches to fill the card.

## Fixed to one screen (no page scroll) on desktop
- The page root has `data-fit-screen` again. The staff panel layout (`AdminNav.tsx`) then sizes the screen to the viewport height (`h-dvh`) and lets the content area fill it.
- At `lg` (1024px and wider):
  - The banner and number strips keep their height.
  - The main grid takes the rest of the screen and has two columns from `lg`, not `xl`, so it fits.
  - **Today's patients** stretches to the bottom, and its list scrolls inside the card.
  - The right column (Last 7 days, hours changes) scrolls inside itself if it is taller than the space.
- The banner is slightly shorter on desktop (`lg:py-5`).
- Phones and tablets scroll normally as before, because the list is capped at 36rem there.

## Removed along the way, at the user's request
- Needs attention card
- Up next card, then the Schedule and Reports quick links
- Money amounts in the tiles
- The "This month so far" card. The month number cards replace it.

## Checked
- `tsc` is clean. Earlier in the day 33/33 tests passed; this change touches only this page.
- Signed-in HTTP check of `/admin` returned 200 with no errors. With the demo data it shows:
  - "Open now / 10:00 AM – 2:00 PM", ring at 24% (5/21 seen).
  - Today: 21 bookings (9 tomorrow), 16 waiting (3 due now), 5 seen.
  - November: 254 bookings, 219 seen (86%), 51 missed (32 cancelled · 19 no-show).
- **Not checked by eye**: the browser pane isn't signed in, and creating a throwaway test login was blocked by the permission check. Open `/admin` in your own browser to see it.
