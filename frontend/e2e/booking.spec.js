import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

async function loginAsAdmin(page) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("admin@example.test");
  await page.getByLabel("Password", { exact: true }).fill("e2e-admin-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function publish(page, code, title, category) {
  await page.goto("/admin/events/new");
  await page.getByLabel(/Event title/).fill(title);
  await page.getByLabel(/Unique event code/).fill(code);
  await page.getByLabel(/Venue name/).fill("Assessment Hall");
  await page.getByLabel(/Category/).selectOption(category);
  const date = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 16);
  await page.getByLabel(/Date & time/).fill(date);
  await page.getByLabel(/Ticket price/).fill("25");
  await page.getByLabel(/Available seats/).fill("1");
  await page.getByRole("button", { name: "Publish Event" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
}

test("admin can publish, edit, add seats and delete through the real API", async ({ page }) => {
  await loginAsAdmin(page);
  await publish(page, "ADMIN-1", "Theatre Preview", "Theatre");
  const row = page.getByRole("row").filter({ hasText: "Theatre Preview" });
  await row.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel(/Unique event code/)).toHaveValue("ADMIN-1");
  await page.getByLabel(/Event title/).fill("Theatre Premiere");
  await page.getByRole("button", { name: "Save Changes" }).click();

  const updated = page.getByRole("row").filter({ hasText: "Theatre Premiere" });
  await updated.getByRole("button", { name: "Add Seats" }).click();
  await page.getByLabel("Additional seats to release").fill("3");
  await page.getByRole("dialog").getByRole("button", { name: "Add Seats" }).click();
  await page.reload();
  await expect(updated.getByText("4 available")).toBeVisible();
  if (process.env.E2E_SCREENSHOTS) {
    await page.screenshot({ path: resolve(process.env.E2E_SCREENSHOTS, "admin-inventory.png") });
  }
  await updated.getByRole("button", { name: "Delete Theatre Premiere" }).click();
  await page.getByRole("button", { name: "Delete Event" }).click();
  await expect(updated).toHaveCount(0);
  await page.reload();
  await expect(updated).toHaveCount(0);
});

test("catalog search calls the API and lets users switch categories", async ({ page }) => {
  await loginAsAdmin(page);
  await publish(page, "CAT-1", "Jazz Night", "Music & Concerts");
  await publish(page, "CAT-2", "Clay Workshop", "Workshops");
  await page.goto("/explore");
  const category = page.getByRole("combobox", { name: "Category" });
  const result = page.waitForResponse(response =>
    response.url().includes("/api/events/search?category=Music") && response.ok());
  await category.selectOption("Music & Concerts");
  await result;
  await expect(page.getByRole("heading", { name: "Jazz Night" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clay Workshop" })).toHaveCount(0);
  await category.selectOption("Workshops");
  await expect(page.getByRole("heading", { name: "Clay Workshop" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jazz Night" })).toHaveCount(0);
  await category.selectOption("");
  await expect(page.getByRole("heading", { name: "Jazz Night" })).toBeVisible();
  if (process.env.E2E_SCREENSHOTS) {
    await page.screenshot({ path: resolve(process.env.E2E_SCREENSHOTS, "event-catalog.png") });
  }
});
