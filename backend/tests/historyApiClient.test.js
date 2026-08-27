import test from "node:test";
import assert from "node:assert/strict";
import { fetchBreakouts, fetchSourceHealth } from "../../src/services/historyApi.js";

test("history clients reject successful non-API responses", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("export default function handler() {}", {
    headers: { "content-type": "text/javascript" },
  });

  try {
    await assert.rejects(fetchSourceHealth(), /invalid response/);
    await assert.rejects(fetchBreakouts(), /invalid response/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
