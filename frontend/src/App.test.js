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
import { INITIAL_BOOKINGS, INITIAL_EVENTS } from "./data/mockData.js";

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

function mockBookingApi(t) {
  const resources = INITIAL_EVENTS.map(event => ({
    id: event.id, event_code: event.eventCode, name: event.name, venue: event.venue,
    date_time: event.eventDatetime, category: event.category,
    ticket_price: event.ticketPrice, seats_available: event.availableSeats,
  }));
  const bookingRow = ({ id, eventId, tickets, totalPrice, status, bookingDatetime }) => {
    const event = resources.find(resource => resource.id === eventId);
    return { id, event_id: eventId, tickets, total_price: totalPrice, status,
      created_at: bookingDatetime, event_code: event.event_code,
      event_name: event.name, venue: event.venue, starts_at: event.date_time };
  };
  const bookings = INITIAL_BOOKINGS.map(bookingRow);
  const fetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const { pathname, searchParams } = new URL(url, "http://localhost:8000");
    if (pathname === "/api/events") return Response.json(resources);
    if (pathname === "/api/events/search") {
      return Response.json(resources.filter(event => event.category === searchParams.get("category")));
    }
    if (pathname === "/api/bookings/me") return Response.json(bookings);
    const book = pathname.match(/^\/api\/events\/(.+)\/book$/);
    if (book) {
      const event = resources.find(row => row.id === book[1]);
      const { tickets } = JSON.parse(options.body);
      event.seats_available -= tickets;
      const booking = bookingRow({ id: "BKG-NEW", eventId: event.id, tickets,
        totalPrice: event.ticket_price * tickets, status: "confirmed", bookingDatetime: new Date().toISOString() });
      bookings.push(booking);
      return Response.json(booking);
    }
    const cancel = pathname.match(/^\/api\/bookings\/(.+)\/cancel$/);
    if (cancel) {
      const booking = bookings.find(row => row.id === cancel[1]);
      booking.status = "cancelled";
      return Response.json(booking);
    }
    return Response.json({ detail: "Unexpected request" }, { status: 404 });
  };
  t.after(() => { globalThis.fetch = fetch; });
}

async function mountApp(t, initialUrl = "/", role = "customer") {
  const dom = new JSDOM("<div id='root'></div>", {
    url: `http://localhost:5173${initialUrl}`,
  });
  const { window } = dom;
  window.scrollTo = () => {};
  mockBookingApi(t);
  window.sessionStorage.setItem("gather-auth", JSON.stringify({
    accessToken: "test-token",
    expiresAt: Date.now() + 60_000,
    user: { id: role === "admin" ? "usr-admin-1" : "usr-customer-1", name: "Test User",
      email: "viewer@example.test", role },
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
  await act(async () => {
    if (initialUrl.includes("category=")) await new Promise(resolve => setTimeout(resolve, 220));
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

test("completes quick reserve flow from Event Details to Confirmation", async (t) => {
  await mountApp(t, "/events/evt-101");
  assert.ok(document.body.textContent.includes("Candlelight Quartet at The Conservatory"));

  const plusBtn = document.querySelector('button[aria-label="Increase ticket quantity"]');
  await act(async () => {
    plusBtn.click();
  });

  const reserveBtn = findButton("Quick Reserve");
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

test("interactive venue map flow: ticket count modal, section selection, seat picker, and checkout", async (t) => {
  await mountApp(t, "/events/evt-101/seats");
  assert.ok(document.body.textContent.includes("Before you go!"));
  assert.ok(document.body.textContent.includes("Select number of tickets"));

  const twoBtn = [...document.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === "2",
  );
  await act(async () => {
    twoBtn.click();
  });
  await act(async () => {
    findButton("Proceed").click();
  });

  assert.ok(document.body.textContent.includes("Choose your section"));
  assert.ok(document.querySelector('svg[aria-label="Interactive venue seating map"]'));

  const goldSectionBtn = findButton("Gold");
  assert.ok(goldSectionBtn);
  await act(async () => {
    goldSectionBtn.click();
  });

  assert.ok(document.body.textContent.includes("Stage this way"));
  assert.ok(document.body.textContent.includes("2 / 2 chosen"));

  await act(async () => {
    findButton("Continue to Booking Review").click();
  });

  assert.ok(document.body.textContent.includes("Review & confirm your tickets"));
  assert.ok(document.body.textContent.includes("Gold"));

  await act(async () => {
    findButton("Confirm Reservation").click();
  });

  assert.ok(document.body.textContent.includes("Booking confirmed"));
  assert.ok(document.body.textContent.includes("General Admission"));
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
