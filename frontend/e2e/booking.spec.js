import { expect, test } from "@playwright/test";

function button(page, name) {
  return page.getByRole("button", { name });
}

function card(page, title) {
  return page.getByRole("article").filter({ has: page.getByRole("heading", { name: title }) });
}

async function authenticate(page, email, password, register = false) {
  await page.goto("/");
  if (register) await button(page, "Create an account").click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await button(page, register ? /^Create account/ : /^Sign in/).click();
  await expect(button(page, "Sign out")).toBeVisible();
}

async function adminLogin(page) {
  await authenticate(page, "admin@example.test", "e2e-admin-password");
}

async function publish(page, { code, title, category = "Music", seats = "1" }) {
  await button(page, "Manage events").click();
  const form = page.locator(".event-form");
  await form.getByLabel("Event name").fill(title);
  await form.getByLabel("Event code").fill(code);
  await form.getByLabel("Venue").fill("Central Park");
  await form.getByLabel("Category").fill(category);
  const future = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 16);
  await form.getByLabel("Date & time").fill(future);
  await form.getByLabel("Price per ticket").fill("25");
  await form.getByLabel("Available seats").fill(seats);
  await button(page, /^Publish event/).click();
  await expect(page.locator(".admin-event-row").filter({ hasText: title })).toBeVisible();
}

test("user registers, signs back in, searches, books the final seat, and cancels", async ({ page }) => {
  await adminLogin(page);
  await publish(page, { code: "USER-1", title: "River Festival" });
  await button(page, "Sign out").click();
  await authenticate(page, "buyer@example.test", "e2e-user-password", true);
  await button(page, "Sign out").click();
  await authenticate(page, "buyer@example.test", "e2e-user-password");
  await expect(button(page, "Manage events")).toHaveCount(0);

  await page.getByLabel("Search event name").fill("unmatched-event");
  await expect(page.getByText("No events match just yet.")).toBeVisible();
  await page.getByLabel("Search event name").fill("River");
  await page.getByLabel("Search venue").fill("Central");
  const event = card(page, "River Festival");
  await expect(event).toBeVisible();
  await button(event, /^Book/).click();
  await expect(button(event, /^Sold out/)).toBeDisabled();

  await button(page, "My bookings").click();
  const booking = page.getByRole("article").filter({ hasText: "River Festival" });
  await expect(booking.getByText("$25.00")).toBeVisible();
  await expect(booking.getByText("confirmed", { exact: true })).toBeVisible();
  await button(booking, "Cancel booking").click();
  await expect(booking.getByText("cancelled", { exact: true })).toBeVisible();
  await expect(button(booking, "Cancel booking")).toHaveCount(0);
  await button(page, "Discover").click();
  await expect(button(event, /^Book/)).toBeEnabled();
});

test("admin publishes, edits, adds seats, and deletes an event", async ({ page }) => {
  await adminLogin(page);
  await publish(page, { code: "ADMIN-1", title: "Theatre Preview" });
  await button(page, "Discover").click();
  await button(card(page, "Theatre Preview"), "Edit").click();
  await expect(page.getByLabel("Event code")).toHaveValue("ADMIN-1");
  await page.getByLabel("Event name").fill("Theatre Premiere");
  await button(page, /^Save changes/).click();
  await expect(page.locator(".admin-event-row").filter({ hasText: "Theatre Premiere" })).toBeVisible();

  await button(page, "Discover").click();
  const event = card(page, "Theatre Premiere");
  await event.getByLabel("Seats to add for Theatre Premiere").fill("3");
  await button(event, "Add").click();
  await expect(event.getByText("4 SEATS LEFT")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await button(event, "Delete").click();
  await expect(event).toHaveCount(0);
});

test("users can switch directly between categories after filtering", async ({ page }) => {
  await adminLogin(page);
  await publish(page, { code: "CAT-1", title: "Jazz Night", category: "Jazz" });
  await publish(page, { code: "CAT-2", title: "Clay Workshop", category: "Craft" });
  await button(page, "Sign out").click();
  await authenticate(page, "filters@example.test", "e2e-user-password", true);
  const category = page.getByRole("combobox", { name: "Category" });
  await category.selectOption("Jazz");
  await expect(card(page, "Clay Workshop")).toHaveCount(0);
  await expect(category.getByRole("option", { name: "Craft" })).toBeAttached();
  await category.selectOption("Craft");
  await expect(card(page, "Clay Workshop")).toBeVisible();
  await expect(card(page, "Jazz Night")).toHaveCount(0);
});

test("saving an event name preserves seats booked while the editor was open", async ({ page, browser }) => {
  await adminLogin(page);
  await publish(page, { code: "INV-1", title: "Open Studio" });
  await button(page, "Discover").click();
  await button(card(page, "Open Studio"), "Edit").click();
  await expect(page.getByLabel("Available seats")).toHaveValue("1");

  const buyer = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const buyerPage = await buyer.newPage();
    await authenticate(buyerPage, "studio@example.test", "e2e-user-password", true);
    const listing = card(buyerPage, "Open Studio");
    await button(listing, /^Book/).click();
    await expect(button(listing, /^Sold out/)).toBeDisabled();
  } finally {
    await buyer.close();
  }

  await page.getByLabel("Event name").fill("Open Studio Tour");
  await button(page, /^Save changes/).click();
  const updated = page.locator(".admin-event-row").filter({ hasText: "Open Studio Tour" });
  await expect(updated.getByText("INV-1 · 0 seats")).toBeVisible();
});
