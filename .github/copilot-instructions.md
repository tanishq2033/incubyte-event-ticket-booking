# Copilot instructions

These instructions apply to code changes in this repository. Follow existing project patterns and keep changes scoped to the requested feature.

## Test-driven workflow

For each independently reviewable backend behavior, use explicit Red → Green → Refactor steps and preserve the order in Git history:

1. Add or update focused tests only. Do not write or modify production implementation in this step.
2. Run the focused tests and verify that they fail for the expected missing behavior, not due to a test setup or collection error.
3. Commit the tests with a `test:` subject.
4. Implement the smallest change that makes those tests pass. Run the focused tests and relevant suite, then commit with a `feat:` or `fix:` subject.
5. Make behavior-preserving cleanup separately, rerun affected tests, and commit with a `refactor:` subject.

Do not combine a feature's new tests and implementation in the same commit. Do not claim a Red phase passed when the observed failure is only an import, dependency, or test-configuration error; fix the test setup and rerun it.

For every AI-assisted commit, end the commit message with two blank lines and this trailer:

`Co-authored-by: GitHub Copilot <copilot@users.noreply.github.com>`

Never amend or rewrite existing commits unless the user explicitly asks.

## Persistence

- Use the file-backed SQLite database configured by `DATABASE_PATH` (default: `backend/data/events.sqlite3`) for both application and integration tests.
- Never use SQLite `:memory:`, in-memory database substitutes, or mocks in place of persistence for behavior that must survive requests.
- Tests should provide a temporary on-disk database path, isolated per test, and clean it up with pytest's temporary-directory fixture.

## Event and booking invariants

When modifying these workflows, add tests before implementation and verify all relevant rules:

- Registration assigns the regular `user` role; only the configured bootstrap account receives the `admin` role.
- Event codes are unique on both create and update.
- Event search covers name, venue, category, inclusive date boundaries, and price boundaries.
- Ticket quantities are whole numbers of at least one and cannot exceed available seats. Events that have started cannot be booked.
- A confirmed booking stores the purchase-time total-price snapshot. Later ticket-price edits must not change existing booking totals.
- Booking cancellation is owner-only, allowed only before the event starts, restores seats exactly once, and rejects repeated cancellation.
- Event deletion must not break referential integrity for existing bookings.
- The UI disables booking for sold-out or started events; server-side validation remains authoritative.

## AI usage records

- Use VS Code's **Chat: Export Session...** command to export the actual, unedited Copilot session when available, and save it under `prompts/`.
- Never synthesize a transcript, label another assistant's output as Copilot, or claim a tool was used when it was not.
- If an export is unavailable, state that limitation in the README rather than presenting a prompt or summary as a full transcript.
- Keep the README's **My AI Usage** section factual about tools actually used and how they contributed.

## Verification

Run the smallest relevant test set while iterating, then run the backend suite (`cd backend && python -m pytest -q`), frontend tests (`npm test --prefix frontend`), and production build (`npm run build --prefix frontend`) before completing a full-stack change. Update directly related setup, test, and AI-usage documentation.
