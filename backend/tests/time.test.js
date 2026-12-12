import test from "node:test";
import assert from "node:assert/strict";
import { hoursBetween, toPhtDisplay, toUtcIso, utcNowIso } from "../core/time.js";

// Characterization (057): time helper messages/clamping pinned before dedupe.
test("utcNowIso returns a current UTC ISO timestamp", () => {
  const before = Date.now();
  const value = utcNowIso();
  assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.ok(Math.abs(new Date(value).getTime() - before) < 5000);
});

test("toUtcIso normalizes Date and string inputs identically", () => {
  assert.equal(toUtcIso(new Date("2026-04-05T08:00:00.000Z")), "2026-04-05T08:00:00.000Z");
  assert.equal(toUtcIso("2026-04-05T08:00:00.000Z"), "2026-04-05T08:00:00.000Z");
});

test("toUtcIso and toPhtDisplay throw their Invalid date value messages", () => {
  assert.throws(() => toUtcIso("not-a-date"), /Invalid date value: not-a-date/);
  assert.throws(() => toPhtDisplay("not-a-date"), /Invalid date value: not-a-date/);
});

test("hoursBetween measures elapsed hours and clamps negatives to 0", () => {
  const older = "2026-04-05T00:00:00.000Z";
  assert.equal(hoursBetween(older, new Date("2026-04-05T06:30:00.000Z")), 6.5);
  assert.equal(hoursBetween(older, new Date("2026-04-04T00:00:00.000Z")), 0);
});

test("hoursBetween throws its distinct invalid-date message", () => {
  assert.throws(() => hoursBetween("nope", new Date()), /Invalid date for hoursBetween\(\)/);
});

test("toPhtDisplay renders the instant in the requested zone", () => {
  const rendered = toPhtDisplay("2026-04-05T00:00:00.000Z", "Asia/Manila");
  assert.match(rendered, /Apr/);
  assert.match(rendered, /2026/);
  assert.match(toPhtDisplay("2026-04-05T00:00:00.000Z", "UTC"), /UTC|Coordinated/);
});
