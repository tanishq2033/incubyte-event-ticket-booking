import assert from "node:assert/strict";
import test from "node:test";

import { toEventPayload } from "./eventPayload.js";

test("event edits omit the database id from the API update payload", () => {
  const payload = toEventPayload({
    id: 17,
    event_code: "AUDIT-01",
    name: "Timezone Audit Concert",
    venue: "Audit Hall",
    category: "Music",
    starts_at: "2027-01-20T14:30",
    ticket_price: "26.75",
    available_seats: "10",
  });

  assert.equal("id" in payload, false);
  assert.equal(payload.event_code, "AUDIT-01");
  assert.equal(payload.ticket_price, 26.75);
  assert.equal(payload.available_seats, 10);
  assert.equal(
    payload.starts_at,
    new Date("2027-01-20T14:30").toISOString(),
  );
});
