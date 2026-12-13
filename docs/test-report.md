# Assessment test report

## Results

| Check | Result |
|---|---|
| FastAPI integration and dependency regression tests | 25 passed |
| React component and helper tests | 10 passed |
| Playwright in Chrome against FastAPI and SQLite | 5 passed |
| Vite production build | Passed |
| Python and npm dependency audits | No known vulnerabilities reported in the tested environment |

## Coverage

- Authenticated and admin-only access, validation, event-code conflicts, upcoming-event search, and positive integer quantities.
- Atomic final-seat booking, price snapshots, persisted records after database reopen, owner-only cancellation, and inventory restoration.
- Browser sign-up, wrong-password rejection, sign-out and sign-in, return to the intended booking, admin create/edit/add/delete, API-backed category filtering, and booking persistence through a page reload.

The first browser test for the API integration failed because an API-created event did not appear in the demo-only catalog. After the integration, the browser found the event, booked its last seat and cancelled it after reloading. The protected API reported zero seats after booking and one after cancellation.

Playwright starts a separate API with a temporary SQLite file so it does not mutate the developer's database. The browser run used desktop Chrome. React component tests use mocked HTTP responses.

The 25 backend tests, 10 frontend tests, 5 browser tests and production build also passed from a fresh clone after installing the frontend lockfile.
