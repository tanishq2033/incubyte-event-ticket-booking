# Online demo deployment

The repository includes a single-service Docker deployment in `render.yaml`. It builds the React application and serves the frontend and FastAPI from one origin, so the client calls relative `/api/...` paths.

1. Sign in to Render and open the [Gather Blueprint](https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2Ftanishq2033%2Fincubyte-event-ticket-booking).
2. Connect the public GitHub repository and deploy `gather-event-booking` using the **Free** plan.
3. Enter a private admin email and password when prompted. Render generates `TOKEN_SECRET`.
4. Open the deployed service URL. Register a customer, or use the admin login to publish an upcoming event.

## Free-plan storage warning

The free service sleeps when idle and stores SQLite in its ephemeral filesystem. Users, events and bookings can be lost when Render restarts or redeploys the service. This is only suitable for a temporary demo, not durable ticket sales. Persistent SQLite storage requires an eligible paid Render service with a persistent disk. The supplied Blueprint does not configure paid resources.
