import assert from "node:assert/strict";
import { test, before } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import { act, createElement } from "react";

let App, createRoot;
before(async () => {
  const server = await createServer({
    configFile: false, esbuild: { jsx: "automatic" },
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    App = (await server.ssrLoadModule("/src/App.jsx")).default;
  } finally {
    await server.close();
  }
});

const future = new Date(Date.now() + 86400000).toISOString();
const event = {
  id: 1, name: "Festival", category: "Music", venue: "Park", event_code: "F1",
  date_time: future, seats_available: 2, ticket_price: 25,
};
const button = label => [...document.querySelectorAll("button")]
  .find(el => el.textContent.trim().startsWith(label));
const click = label => act(async () => button(label).click());

async function render(t, role, routes) {
  const { window } = new JSDOM("<div id='root'></div>", { url: "http://localhost" });
  window.scrollTo = () => {};
  Object.assign(globalThis, {
    window, document: window.document, localStorage: window.localStorage,
    FormData: window.FormData, IS_REACT_ACT_ENVIRONMENT: true,
  });
  const session = { email: "test@example.com", access_token: "token", role };
  if (role) localStorage.setItem("gather-session", JSON.stringify(session));
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const path = new URL(url).pathname;
    calls.push([path, options]);
    return Response.json(routes[path] ?? { detail: "Expired" }, {
      status: path in routes ? 200 : 401,
    });
  });
  ({ createRoot } = await import("react-dom/client"));
  const root = createRoot(document.querySelector("#root"));
  t.after(async () => {
    await act(async () => root.unmount());
    window.close();
  });
  await act(async () => root.render(createElement(App)));
  return calls;
}

test("users can book and cancel, with no admin or unavailable actions", async t => {
  const calls = await render(t, "user", {
    "/api/events": [event, { ...event, id: 2, seats_available: 0 },
      { ...event, id: 3, date_time: "2020-01-01T00:00:00Z" }],
    "/api/events/1/book": { tickets: 1 },
    "/api/bookings/me": [{ id: 5, status: "confirmed", starts_at: future,
      event_name: "Festival", tickets: 1, total_price: 25 }],
    "/api/bookings/5/cancel": { status: "cancelled" },
  });
  assert.equal(button("Manage events"), undefined);
  assert.ok(button("Sold out").disabled);
  assert.ok(button("Started").disabled);
  await click("Book");
  const booking = calls.find(([path]) => path.endsWith("/book"));
  assert.deepEqual(JSON.parse(booking[1].body), { tickets: 1 });
  assert.equal(booking[1].headers.Authorization, "Bearer token");
  await click("My bookings");
  await click("Cancel booking");
  assert.ok(calls.some(([path]) => path === "/api/bookings/5/cancel"));
});

test("dashboard Edit opens the populated admin form", async t => {
  await render(t, "admin", { "/api/events": [event] });
  await click("Edit");
  assert.ok(button("Save changes"));
  assert.equal(document.querySelector(".admin-page input").value, "Festival");
});

test("expired sessions return to login and allow switching to registration", async t => {
  await render(t, "user", {});
  assert.equal(localStorage.getItem("gather-session"), null);
  assert.ok(button("Sign in"));
  await click("Create an account");
  assert.ok(button("Create account"));
});
