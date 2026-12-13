import assert from "node:assert/strict";
import test from "node:test";

import { formatDateTimeLocal } from "./dateTime.js";

test("formats a UTC event in local datetime-local form and round-trips to UTC", () => {
  const timestamp = "2027-01-13T10:30:00.000Z";
  const localValue = formatDateTimeLocal(timestamp);
  const savedTimestamp = new Date(localValue).toISOString();

  assert.match(localValue, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(savedTimestamp, timestamp);
});
