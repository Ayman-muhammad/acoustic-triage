# End-to-end tests (Playwright)

Playwright tests drive the real dashboard in a real Chromium browser
against the real backend and a real SQLite database. They complement — do
not replace — the unit and API tests, which cover behavior at a lower
level. Their purpose is to catch integration bugs that neither side alone
can see.

## What is covered

| File | Coverage |
|---|---|
| `login.spec.ts` | Valid login, wrong password, unauthenticated redirect |
| `register.spec.ts` | Account creation, weak-password rejection |
| `devices.spec.ts` | Admin registers a device, sees the one-time API key, appears in list |
| `observations.spec.ts` | The observations page renders (table or empty state) |
| `triage.spec.ts` | Triage page renders; a viewer cannot access it |

Not covered (by design): exhaustive form validation, every table column,
every filter. Those are unit-tested. Playwright is expensive; save it for
the flows that cross boundaries.

## One-time setup

```bash
cd tests/e2e
npm install
npx playwright install chromium