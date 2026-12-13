import assert from "node:assert/strict";
import test from "node:test";

import { apiRequest } from "./api.js";

test("uses relative API paths when VITE_API_URL is empty for same-origin hosting", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;

  globalThis.fetch = async (url) => {
    requestedUrl = url;
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" },
    });
  };
  try {
    await apiRequest("/api/events");
    assert.equal(requestedUrl, "/api/events");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
