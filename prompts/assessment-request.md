You need to build, test, and submit a full-stack Event Ticket Booking System from scratch while strictly following a Test-Driven Development (TDD) Git workflow and documenting your AI usage:

1. **Set up a brand-new Git repository**

- Create a fresh repository dated after you received the assessment (reusing or adapting an older kata repository leads to rejection).
- Structure it with folders for `backend/`, `frontend/`, and `prompts/`, plus a `README.md` at the root.
2. **Build the backend REST API using strict TDD (Red $\rightarrow$ Green $\rightarrow$ Refactor)**

- Use Node.js/TypeScript (Express/NestJS), Python (FastAPI/Django), or Ruby on Rails, connected to a real persistent database such as SQLite, PostgreSQL, or MongoDB (in-memory databases are not allowed).
- Write failing tests *before* writing implementation code, and commit each phase separately (`test:` $\rightarrow$ `feat:` $\rightarrow$ `refactor:`) following SOLID principles so your Git history clearly proves TDD.
- **Authentication:** Implement `POST /api/auth/register` and `POST /api/auth/login` with token-based authentication (such as JWT) and role distinction (`admin` vs. regular `user`).
- **Events (Protected):** Implement `POST /api/events` (Admin), `GET /api/events` (upcoming events), `GET /api/events/search` (filter by name, venue, category, date range, or price range), `PUT /api/events/:id` (Admin), and `DELETE /api/events/:id` (Admin). Every event must store a unique ID, unique event code, name, venue, category, date/time, ticket price, and available seats.
- **Bookings (Protected):** Implement `POST /api/events/:id/book`, `POST /api/events/:id/add-seats` (Admin), `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel`.
- **Business Rules:** Enforce unique event codes, require ticket counts to be whole numbers $\ge 1$ and $\le$ available seats, block bookings for past events, save each booking with a price snapshot (`ticket_price * tickets`) and `confirmed` status, and allow only the booking owner to cancel before the event starts (restoring seats and preventing double cancellation).
3. **Build the frontend Single-Page Application (SPA)**

- Build a responsive UI using HTML5, CSS3, Tailwind CSS, and React that connects to your backend API.
- Include registration and login forms, an upcoming events dashboard with search and filtering, a "Book" button that lets users choose ticket quantities (disabled if sold out or already started), a "My Bookings" page with a "Cancel" button for eligible bookings, and an Admin interface to create, edit, delete events, and add seats.
4. **Document AI usage in commits and the `prompts/` folder**

- For every commit where you used an AI tool, leave two blank lines at the end of the commit message and add a trailer: `Co-authored-by: <AI Name Tool> <AI@users.noreply.github.com>`.
- Save the exact, unedited chat history (`.md`, `.json`, `.jsonl`, `.txt`, or public share links) of every AI conversation used during the assessment inside `prompts/` at the root of your repository. Do not summarize or edit the logs (you may redact credentials, personal info, and local file paths).
5. **Write a thorough `README.md`**

- Include an overview of the project, step-by-step local setup instructions for both backend and frontend, screenshots of the finished application, your test suite report/results, and a mandatory **"My AI Usage"** section detailing which AI tools you used, how you used them, and how they impacted your workflow.
6. **Submit (and optionally deploy)**

- Optionally host the live app on Vercel, Netlify, Heroku, or AWS for bonus points.
- Submit either a public GitHub repository link or a verified Git bundle created from your project root using `git bundle create <your-full-name>.bundle --all` and checked with `git bundle verify <your-full-name>.bundle`.
Would you like to start by setting up the FastAPI + SQLite backend folder structure and writing the first failing auth tests?
