# Gather — Event Ticket Booking

Gather is a full-stack event ticket booking application. Discover upcoming events, search by event name, venue, category, dates, and price, reserve tickets, and manage bookings. Admins can publish and maintain event listings and seat inventory.

## Stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, responsive CSS
- **API:** FastAPI with Python 3.10+
- **Persistence:** SQLite on disk (`backend/data/events.sqlite3` by default)
- **Authentication:** Signed, one-hour bearer tokens; PBKDF2-HMAC-SHA256 password hashes
- **Tests:** pytest with FastAPI's TestClient, Node's test runner and jsdom

## Features

- Register and sign in as a regular user; admin role is granted only to the configured bootstrap account.
- Browse upcoming events, with filters for name, venue, category, date range, and ticket-price range.
- Book one or more tickets, with availability checked and inventory decremented in a SQLite write transaction.
- View personal bookings and cancel a confirmed booking before the event starts. A cancellation restores seats and cannot be repeated.
- Admin event CRUD, unique event codes, seat additions, and booking-aware delete protection.
- Mobile-friendly event dashboard, booking page, and admin studio.

## Local setup

### 1. Backend

From the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Configure an administrator before starting the API. Use a unique random signing secret outside local development:

```bash
export ADMIN_EMAIL="admin@example.com"
export ADMIN_PASSWORD="local-admin-password"
export TOKEN_SECRET="local-development-signing-secret"
export DATABASE_PATH="data/events.sqlite3"
uvicorn app.main:create_app --factory --reload
```

The database and schema are initialized on startup. The configured admin is created once if the email is not already present. Registration always creates a `user` account; it does not accept a client-selected role.

For evaluator setup, the example values above are local-only seed credentials: sign in with `admin@example.com` and `local-admin-password`. Replace them with private strong values outside a local assessment run; do not deploy the example credentials or signing secret.

The API listens at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`. To run the API without an admin seed, omit both admin environment variables. Admin endpoints will then require an admin account provisioned by an operator.

### 2. Frontend

In another terminal, from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Use Node.js 22 or newer. Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Set `VITE_API_URL` before `npm run dev` if the API is hosted somewhere other than `http://localhost:8000`. Configure `CORS_ORIGINS` on the API when using a different frontend origin; its default permits the local Vite origins.

### 3. Production build

```bash
cd frontend
npm run build
```

The static output is written to `frontend/dist/`. Install `backend/requirements-runtime.txt` for the deployed API. The full `backend/requirements.txt` includes the test tools for local development and CI. Run the API with production environment variables and serve the frontend from a static host configured to route SPA requests to `index.html`.

## API overview

All event and booking endpoints require `Authorization: Bearer <access_token>`. Event reads and bookings are available to authenticated users; event creation, modification, deletion, and seat additions require the admin role.

| Method | Route | Access |
|---|---|---|
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/events` | Authenticated |
| `GET` | `/api/events/search` | Authenticated |
| `POST` | `/api/events` | Admin |
| `PUT` | `/api/events/{id}` | Admin |
| `DELETE` | `/api/events/{id}` | Admin |
| `POST` | `/api/events/{id}/book` | Authenticated |
| `POST` | `/api/events/{id}/add-seats` | Admin |
| `GET` | `/api/bookings/me` | Authenticated |
| `POST` | `/api/bookings/{id}/cancel` | Booking owner |

Create events with the following JSON. Updates accept a subset of these fields.

```json
{
  "event_code": "MUSIC-01",
  "name": "Summer Festival",
  "venue": "Central Park",
  "category": "Music",
  "date_time": "2035-06-15T18:30:00Z",
  "ticket_price": 45.50,
  "seats_available": 100
}
```

Event responses also include the older names `starts_at` and `available_seats`. When writing, send only one name for each field. Book with `{"tickets": 2}` and add inventory with `{"seats": 5}`. Both counts must be positive JSON integers.

Search query parameters: `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, and `max_price`. Date values accept ISO-8601 dates or date-times.

## Screenshots

The responsive event dashboard is shown below; the full-size image is available at [`docs/screenshots/events-dashboard.png`](docs/screenshots/events-dashboard.png).

![Gather event dashboard on a mobile viewport](docs/screenshots/events-dashboard.png)

## Test and build results

Run the backend tests:

```bash
cd backend
python -m pytest -q
```

Run the frontend production build:

```bash
cd frontend
npm run build
npm test
```

The initial backend test commit preceded the implementation, but its first run failed during test collection because `app` did not exist. That import failure was not a meaningful behavioral red result, so the initial history does not prove a separate Red–Green cycle for every requirement.

The current suite has **23 backend tests** and **6 frontend tests**. Backend tests use temporary SQLite files on disk. They cover simultaneous attempts to buy the final seat, reopening the database, authorization and inventory consistency. React unit tests use jsdom and stub HTTP responses. Four separate Playwright tests ran in Chrome against the live FastAPI server and a temporary SQLite file. They cover registration, sign-in, search, booking, cancellation, admin event management, switching categories and preserving seat inventory during edits.

After installing the backend requirements and running `npm ci` in the frontend, run the browser suite from `frontend/`.

```bash
npm exec -- playwright install chromium
npm run test:e2e
```

To use an installed Google Chrome, run `E2E_BROWSER_CHANNEL=chrome npm run test:e2e`. The suite starts Vite and FastAPI on loopback ports 15173 and 18080. It uses `python3` by default. If your backend dependencies are in a virtual environment, activate it first or set `E2E_PYTHON` to its Python executable.

The production build and frontend tests passed locally, with tests run in both Asia/Kolkata and America/Los_Angeles. The earlier clean-clone verification applies to the original bundle only.

## TDD Git history

This repository was initialized in the assessment workspace on 2026-12-13. The initial commits separate the API tests (`test:`), implementation (`feat:`), and refactor (`refactor:`). Later audit coverage was added in a separate `test:` commit before its corresponding UI/API corrections (`fix:`). See `.github/copilot-instructions.md` for the required step-by-step workflow for future features.

## My AI Usage

I used **Copilot SDK in VS Code** as an AI coding assistant. It helped structure the FastAPI/SQLite backend and React/Vite SPA, draft API tests before implementation, implement authentication and booking workflows, refine responsive styling, and interpret test/build failures. The tests provided a concrete feedback loop; issues found during testing (including deleting an event with a booking and SQLite worker-thread affinity) were covered by failing tests and fixed.

OpenAI Codex assisted with subsequent regression tests, API contract and validation fixes, signing key configuration, React workflows, refactoring and verification.

No Gemini tool or session was used for this assessment. The user-provided assessment request is preserved in `prompts/assessment-request.md`. The VS Code session interface available during this work did not provide an export of the complete raw assistant/user transcript to this workspace, so no synthetic or edited transcript is presented as an exact chat log. Export the actual session using VS Code's **Chat: Export Session...** command if a complete transcript is required.

## Security notes

- Set `TOKEN_SECRET`, `ADMIN_PASSWORD`, and database location through the environment; without a configured secret each application instance generates its own random key. Set a stable private secret across workers and restarts to keep sessions valid.
- Serve the app over HTTPS in production and use a strong unique administrator password.
- This assessment implementation keeps token lifetime and access behavior intentionally simple; production deployments should add operational key rotation, login throttling, and security monitoring.
