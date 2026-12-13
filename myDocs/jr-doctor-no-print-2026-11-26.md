# Jr. Doctor cannot print anything — 2026-11-26

## Request
Jr. Doctor can't print anything.

## What changed
- New permission **`rx.print`** (print prescriptions), given to Admin, Doctor and Front desk, but **not Jr. Doctor**. `rx.view` now means read only.
- Jr. Doctor already had no `slip.print`. So they now have **no print permission at all**.
- **Hidden for Jr. Doctor:**
  - the **Print Rx** button on the prescription card (`PrescriptionEditor.tsx`, `canPrint`);
  - the **Print Rx** link in Previous visits (`PreviousVisits.tsx`, `rxPrint`);
  - the Print slip button and the list link (hidden since earlier today).
- **Print page `/admin/rx/:id`:** now requires `rx.print`, so a Jr. Doctor opening it directly is sent back to the dashboard. The page also gained the future-date check, so a Doctor can't open a future booking's Rx there either.
- **Staff accounts:** the permissions table has a new **Print Rx** column.

| | Admin | Doctor | Jr. Doctor | Front desk |
|---|---|---|---|---|
| Print slip | ✓ | — | — | ✓ |
| Print Rx | ✓ | ✓ | — | ✓ |

## Checked
- `tsc` is clean and **36/36 tests pass**. The roles test now checks that Jr. Doctor has neither `rx.print` nor `slip.print`, and that Admin, Doctor and Front desk have `rx.print`.
- After a dev-server restart (the test logins had hit the sign-in rate limit), signed in as each demo login on a completed visit from 25 Nov:

| Login | Print slip (list / visit) | Print Rx on visit | Rx print page |
|---|---|---|---|
| admin@ | shown / shown | shown | 200 |
| frontdesk@ | shown / shown | shown | 200 |
| doctor@ | hidden / hidden | shown | 200 |
| nurse@ (Jr. Doctor) | hidden / hidden | **hidden** | **307 (redirected)** |
