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

  await page.goto("/events/evt-101");
  await page.getByRole("button", { name: "Increase ticket quantity" }).click();
  await page.getByRole("link", { name: "Sign In to Reserve" }).click();
  await expect(page).toHaveURL(/\/login\?redirect=/);
  expect(new URL(page.url()).searchParams.get("redirect")).toBe("/book/evt-101?qty=2");
});

test("a new account survives sign-out and signs in with its password to resume booking", async ({ page }) => {
  const email = "booking-account@example.test";
  const password = "Booking-test-123";
  await page.goto("/book/evt-101?qty=2");
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Full name").fill("Taylor Booker");
  await page.getByLabel("Email address").fill(email);
  await page.getByPlaceholder("At least 8 characters & 1 number").fill(password);
  await page.getByLabel("Confirm password").fill(password);
  const registration = page.waitForResponse(r => r.url().endsWith("/api/auth/register"));
  await page.getByRole("button", { name: "Create Account" }).click();
  expect((await registration).status()).toBe(201);
  await expect(page).toHaveURL(/\/book\/evt-101\?qty=2$/);

  await page.getByRole("button", { name: /Taylor Booker/ }).click();
  await page.getByRole("button", { name: "Sign Out", exact: true }).click();
  await page.goto("/book/evt-101?qty=2");
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("incorrect-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid email or password");

  await page.getByLabel("Password", { exact: true }).fill(password);
  const login = page.waitForResponse(r => r.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  expect((await login).status()).toBe(200);
  await expect(page).toHaveURL(/\/book\/evt-101\?qty=2$/);
  await expect(page.getByText("Review & confirm your tickets")).toBeVisible();
});
