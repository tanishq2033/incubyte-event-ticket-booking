import { defineConfig } from "@playwright/test";

const api = "http://127.0.0.1:18080";
const frontend = "http://127.0.0.1:15173";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: {
    baseURL: frontend,
    channel: process.env.E2E_BROWSER_CHANNEL || undefined,
    timezoneId: "UTC",
  },
  webServer: [
    {
      command: "${E2E_PYTHON:-python3} e2e/serve_api.py",
      url: api + "/openapi.json",
      reuseExistingServer: false,
      env: { CORS_ORIGINS: frontend },
    },
    {
      command: "npm exec -- vite --host 127.0.0.1 --port 15173 --strictPort",
      url: frontend,
      reuseExistingServer: false,
      env: { VITE_API_URL: api },
    },
  ],
});
