import test from "node:test";
import assert from "node:assert/strict";
import { mapWithConcurrency } from "../core/concurrency.js";

// (064) Core seam test for the worker pool extracted from ingestRun.js.
test("mapWithConcurrency preserves order regardless of completion order", async () => {
  const out = await mapWithConcurrency([30, 10, 20], 3, async (ms) => {
    await new Promise((r) => setTimeout(r, ms));
    return ms * 2;
  });
  assert.deepEqual(out, [60, 20, 40]);
});

test("mapWithConcurrency never exceeds the limit and handles empty input", async () => {
  let active = 0;
  let peak = 0;
  const out = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 5));
    active -= 1;
    return n;
  });
  assert.deepEqual(out, [1, 2, 3, 4, 5]);
  assert.ok(peak <= 2);
  assert.deepEqual(await mapWithConcurrency([], 4, async () => 1), []);
});

test("mapWithConcurrency propagates a worker rejection", async () => {
  await assert.rejects(
    mapWithConcurrency([1, 2], 2, async (n) => {
      if (n === 2) throw new Error("worker failed");
      return n;
    }),
    /worker failed/,
  );
});
