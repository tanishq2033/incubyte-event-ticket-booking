import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const api = "http://127.0.0.1:18080";

test("the website books and cancels SQLite inventory that survives a reload", async ({ page, request }) => {
  const adminLogin = await request.post(api + "/api/auth/login", {
    data: { email: "admin@example.test", password: "e2e-admin-password" },
  });
  const adminHeaders = { Authorization: "Bearer " + (await adminLogin.json()).access_token };
  const created = await request.post(api + "/api/events", { headers: adminHeaders, data: {
    event_code: "LIVE-1", name: "Real Booking Test", venue: "Test Hall", category: "Music",
    date_time: new Date(Date.now() + 7 * 86400_000).toISOString(),
    ticket_price: 25, seats_available: 1,
  } });
  expect(created.status()).toBe(201);

  const email = "persistent-booker@example.test";
  const password = "Booking-test-123";
  await request.post(api + "/api/auth/register", { data: { email, password } });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/explore");
  await page.getByRole("link", { name: "Real Booking Test", exact: true }).last().click({ timeout: 5000 });
  await page.getByRole("button", { name: /Quick Reserve/ }).click();
  await page.getByRole("button", { name: "Confirm Reservation" }).click();
  await expect(page.getByText("Booking confirmed", { exact: true })).toBeVisible();
  if (process.env.E2E_SCREENSHOTS) {
    await page.screenshot({ path: resolve(process.env.E2E_SCREENSHOTS, "booking-confirmation.png") });
  }

  const events = async () => (await (await request.get(api + "/api/events", { headers: adminHeaders })).json())
    .find(event => event.event_code === "LIVE-1");
  expect((await events()).seats_available).toBe(0);
  await page.goto("/my-tickets");
  await expect(page.getByRole("heading", { name: "Real Booking Test" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Cancel Booking", exact: true }).click();
  await expect.poll(async () => (await events()).seats_available).toBe(1);
});
