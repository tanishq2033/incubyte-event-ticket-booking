import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";

let App, tmpDir;

before(async () => {
  tmpDir = fs.mkdtempSync(path.resolve(".tmp-ui-test-"));
  await build({
    configFile: false,
    mode: "development",
    logLevel: "silent",
    plugins: [react()],
    build: {
      outDir: tmpDir,
      emptyOutDir: true,
      lib: {
        entry: path.resolve("src/App.jsx"),
        formats: ["es"],
        fileName: () => "app.mjs",
      },
      rollupOptions: {
        external: [
          "react",
          "react-dom",
          "react-dom/client",
          "react/jsx-runtime",
          "react-router-dom",
          "lucide-react",
        ],
      },
    },
  });
  App = (await import(pathToFileURL(path.join(tmpDir, "app.mjs")).href)).default;
});

after(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function mountApp(t, initialUrl = "/", role = "customer") {
  const dom = new JSDOM("<div id='root'></div>", {
    url: `http://localhost:5173${initialUrl}`,
  });
  const { window } = dom;
  window.scrollTo = () => {};
  window.sessionStorage.setItem("gather-auth", JSON.stringify({
    expiresAt: Date.now() + 60_000,
    user: {
      id: role === "admin" ? "usr-admin-1" : "usr-customer-1",
      name: role === "admin" ? "Julian Mercer" : "Maya Lin",
      email: role === "admin" ? "admin@example.test" : "maya@example.test",
      role,
    },
  }));
  Object.assign(globalThis, {
    window,
    document: window.document,
    FormData: window.FormData,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  });

  const root = createRoot(document.querySelector("#root"));
  t.after(async () => {
    await act(async () => root.unmount());
    window.close();
  });

  await act(async () => {
    root.render(createElement(App));
  });
  return dom;
}

const findButton = (text) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent.includes(text));

test("renders homepage editorial hero, categories, and upcoming events", async (t) => {
  await mountApp(t, "/");
  const text = document.body.textContent;
  assert.ok(text.includes("Good things happen when we get together."));
  assert.ok(text.includes("Find experiences, meet people and make plans worth remembering."));
  assert.ok(text.includes("Music & Concerts"));
  assert.ok(text.includes("Candlelight Quartet at The Conservatory"));
});

test("navigates to Explore Events and filters by category query parameter", async (t) => {
  await mountApp(t, "/explore?category=Workshops");
  const text = document.body.textContent;
  assert.ok(text.includes("Explore events"));
  assert.ok(text.includes("Wheel-Thrown Stoneware & Glaze Studio"));
  assert.ok(!text.includes("Candlelight Quartet at The Conservatory"));
});

test("disables booking on sold-out and past events", async (t) => {
  await mountApp(t, "/events/evt-107");
  const soldOutBtn = findButton("Sold out");
  assert.ok(soldOutBtn);
  assert.equal(soldOutBtn.disabled, true);

  await mountApp(t, "/events/evt-110");
  const startedBtn = findButton("Event has already started");
  assert.ok(startedBtn);
  assert.equal(startedBtn.disabled, true);
});

test("completes booking flow from Event Details to Confirmation", async (t) => {
  await mountApp(t, "/events/evt-101");
  assert.ok(document.body.textContent.includes("Candlelight Quartet at The Conservatory"));

  const plusBtn = document.querySelector('button[aria-label="Increase ticket quantity"]');
  await act(async () => {
    plusBtn.click();
  });

  const reserveBtn = findButton("Reserve Tickets");
  await act(async () => {
    reserveBtn.click();
  });

  assert.ok(document.body.textContent.includes("Review & confirm your tickets"));
  const confirmBtn = findButton("Confirm Reservation");
  await act(async () => {
    confirmBtn.click();
  });

  assert.ok(document.body.textContent.includes("Booking confirmed"));
  assert.ok(document.body.textContent.includes("2 seats"));
});

test("My Tickets shows tabs, ticket details modal, and cancellation confirmation", async (t) => {
  await mountApp(t, "/my-tickets");
  assert.ok(document.body.textContent.includes("BKG-4821"));

  const detailsBtn = findButton("View Details");
  await act(async () => {
    detailsBtn.click();
  });
  assert.ok(document.body.textContent.includes("Tickets reserved"));
  await act(async () => {
    findButton("Done").click();
  });

  const cancelBtn = [...document.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "Cancel",
  );
  await act(async () => {
    cancelBtn.click();
  });
  assert.ok(document.body.textContent.includes("Cancel this reservation?"));
  await act(async () => {
    findButton("Cancel Booking").click();
  });
  assert.ok(document.body.textContent.includes("Booking cancelled and seats restored."));
});

test("Admin Dashboard adds seats and opens Create Event form", async (t) => {
  await mountApp(t, "/admin", "admin");

  assert.ok(document.body.textContent.includes("Manage events"));
  const addSeatsBtn = findButton("Add Seats");
  await act(async () => {
    addSeatsBtn.click();
  });
  assert.ok(document.body.textContent.includes("Additional seats to release"));

  const createLink = [...document.querySelectorAll("a")].find((a) =>
    a.textContent.includes("Create Event"),
  );
  await act(async () => {
    createLink.click();
  });
  assert.ok(document.body.textContent.includes("Create a new event"));
  assert.ok(document.body.textContent.includes("Unique event code"));
});
