import { expect, test } from "@playwright/test";

test("signed-out checkout and seat selection redirect to sign-in with the full URL", async ({ page }) => {
  for (const destination of [
    "/book/evt-101?qty=2&section=Gold&seats=A1%2CA2",
    "/events/evt-101/seats?qty=2",
  ]) {
    await page.goto(destination);
    await expect(page).toHaveURL(/\/login\?redirect=/);
    expect(new URL(page.url()).searchParams.get("redirect")).toBe(destination);
  }


});

test("a new account survives sign-out and signs in with its password to resume booking", async ({ page, request }) => {
  const email = "booking-account@example.test";
  const password = "Booking-test-123";
  const loginResponse = await request.post("http://127.0.0.1:18080/api/auth/login", {
    data: { email: "admin@example.test", password: "e2e-admin-password" },
  });
  const response = await request.post("http://127.0.0.1:18080/api/events", {
    headers: { Authorization: "Bearer " + (await loginResponse.json()).access_token },
    data: {
      event_code: "AUTH-1", name: "Account test event", venue: "Hall", category: "Music",
      date_time: new Date(Date.now() + 7 * 86400_000).toISOString(),
      ticket_price: 25, seats_available: 5,
    },
  });
  expect(response.status()).toBe(201);
  const destination = `/book/${(await response.json()).id}?qty=2`;
  await page.goto(destination);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Full name").fill("Taylor Booker");
  await page.getByLabel("Email address").fill(email);
  await page.getByPlaceholder("At least 8 characters & 1 number").fill(password);
  await page.getByLabel("Confirm password").fill(password);
  const registration = page.waitForResponse(r => r.url().endsWith("/api/auth/register"));
  await page.getByRole("button", { name: "Create Account" }).click();
  expect((await registration).status()).toBe(201);
  await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe(destination);

  await page.getByRole("button", { name: /Taylor Booker/ }).click();
  await page.getByRole("button", { name: "Sign Out", exact: true }).click();
  await page.goto(destination);
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("incorrect-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid email or password");

  await page.getByLabel("Password", { exact: true }).fill(password);
  const login = page.waitForResponse(r => r.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  expect((await login).status()).toBe(200);
  await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe(destination);
  await expect(page.getByText("Review & confirm your tickets")).toBeVisible();
});
