import test from "node:test";
import assert from "node:assert/strict";
import { fetchJsonWithRetry } from "../core/http.js";

// Characterization (056): retry/jitter/backoff semantics of fetchJsonWithRetry.
function resp({ status = 200, body = {}, contentType = "application/json", text } = {}) {
  return {
    ok: status < 300, status,
    headers: { get: (n) => (n.toLowerCase() === "content-type" ? contentType : null) },
    json: async () => body,
    text: async () => text ?? JSON.stringify(body),
  };
}
const OPTS = { timeoutMs: 1000, retries: 2, baseDelayMs: 1, jitterMs: 1 };

test("returns parsed JSON on first success without retrying", async () => {
  let calls = 0;
  const out = await fetchJsonWithRetry("https://x.test/a", { ...OPTS, fetchImpl: async () => { calls += 1; return resp({ body: { ok: 1 } }); } });
  assert.deepEqual(out, { ok: 1 });
  assert.equal(calls, 1);
});

test("retries a retryable 503 then succeeds", async () => {
  let calls = 0;
  const out = await fetchJsonWithRetry("https://x.test/a", {
    ...OPTS,
    fetchImpl: async () => { calls += 1; return calls === 1 ? resp({ status: 503, text: "busy" }) : resp({ body: { ok: 2 } }); },
  });
  assert.deepEqual(out, { ok: 2 });
  assert.equal(calls, 2);
});

test("does not retry a 404 and throws HTTP status error with sliced body", async () => {
  let calls = 0;
  await assert.rejects(
    fetchJsonWithRetry("https://x.test/a", { ...OPTS, fetchImpl: async () => { calls += 1; return resp({ status: 404, text: "nope" }); } }),
    /HTTP 404 calling https:\/\/x\.test\/a: nope/,
  );
  assert.equal(calls, 1);
});

test("retries network errors up to retries then rethrows the last error", async () => {
  let calls = 0;
  await assert.rejects(
    fetchJsonWithRetry("https://x.test/a", { ...OPTS, fetchImpl: async () => { calls += 1; throw new Error("network down"); } }),
    /network down/,
  );
  assert.equal(calls, 3);
});

test("non-JSON success bodies are parsed as text, empty body yields {}", async () => {
  const parsed = await fetchJsonWithRetry("https://x.test/a", { ...OPTS, fetchImpl: async () => resp({ contentType: "text/plain", text: '{"a":7}' }) });
  assert.deepEqual(parsed, { a: 7 });
  const empty = await fetchJsonWithRetry("https://x.test/a", { ...OPTS, fetchImpl: async () => resp({ contentType: "text/plain", text: "" }) });
  assert.deepEqual(empty, {});
});

test("retryable status exhausted throws the status error", async () => {
  let calls = 0;
  await assert.rejects(
    fetchJsonWithRetry("https://x.test/a", { ...OPTS, retries: 1, fetchImpl: async () => { calls += 1; return resp({ status: 429, text: "slow down" }); } }),
    (err) => err.status === 429 && /HTTP 429/.test(err.message),
  );
  assert.equal(calls, 2);
});
