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

For the free Render demo deployment and its SQLite persistence limitations, see [Online demo deployment](docs/deployment.md).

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

Sign in to view the event catalog and use search. New databases start with no events. Sign in as the configured admin, open **Admin**, and publish an upcoming event before trying the customer booking flow. Open a private window to register a separate customer account.

Search query parameters: `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, and `max_price`. Date values accept ISO-8601 dates or date-times.

## Screenshots

| Event catalog | Booking confirmation | Admin inventory |
|---|---|---|
| [Catalog screenshot](docs/screenshots/event-catalog.png) | [Booking screenshot](docs/screenshots/booking-confirmation.png) | [Admin screenshot](docs/screenshots/admin-inventory.png) |

![Event search and filters](docs/screenshots/event-catalog.png)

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

The [test report](docs/test-report.md) records 25 backend tests, 10 frontend tests and 5 live browser tests. Backend and browser integration tests use temporary SQLite files on disk. Component tests stub HTTP responses.

After installing the backend requirements and running `npm ci` in the frontend, run the browser suite from `frontend/`.

```bash
npm exec -- playwright install chromium
npm run test:e2e
```

To use an installed Google Chrome, run `E2E_BROWSER_CHANNEL=chrome npm run test:e2e`. The suite starts Vite and FastAPI on loopback ports 15173 and 18080. It uses `python3` by default. If your backend dependencies are in a virtual environment, activate it first or set `E2E_PYTHON` to its Python executable.

Bookings reserve a quantity of general-admission tickets. The seat map is illustrative. Checkout does not collect payment or send mail.

## TDD Git history

This repository was initialized in the assessment workspace on 2026-12-13. The initial commits separate the API tests (`test:`), implementation (`feat:`), and refactor (`refactor:`). Later audit coverage was added in a separate `test:` commit before its corresponding UI/API corrections (`fix:`). See `.github/copilot-instructions.md` for the required step-by-step workflow for future features.

## My AI Usage

I used **Copilot SDK in VS Code** as an AI coding assistant. It helped structure the FastAPI/SQLite backend and React/Vite SPA, draft API tests before implementation, implement authentication and booking workflows, refine responsive styling, and interpret test/build failures. The tests provided a concrete feedback loop; issues found during testing (including deleting an event with a booking and SQLite worker-thread affinity) were covered by failing tests and fixed.

I used **OpenAI Codex** to compare the app with the rubric, write regressions, investigate dependency advisories and connect the redesigned React pages to the real API. The most useful feedback came from running Chrome against SQLite. When the redesign showed only demo events, an event created by the API was missing in the browser, even though the component tests passed. The end-to-end test exposed the disconnect and verified the fix through booking, page reload and cancellation.

Original session records are under `prompts/`. The [Copilot SDK log](prompts/github-copilot-sdk-events.jsonl) retains the original record sequence and JSONL format, with local home paths and email addresses redacted. The [Codex session link](prompts/codex-session.md) points to the original shared conversation.

## Security notes

- Set `TOKEN_SECRET`, `ADMIN_PASSWORD`, and database location through the environment; without a configured secret each application instance generates its own random key. Set a stable private secret across workers and restarts to keep sessions valid.
- Serve the app over HTTPS in production and use a strong unique administrator password.
- This assessment implementation keeps token lifetime and access behavior intentionally simple; production deployments should add operational key rotation, login throttling, and security monitoring.
