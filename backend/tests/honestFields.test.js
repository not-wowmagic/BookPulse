import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PH_AUTHOR_ENTRIES, isPhilippineAuthor, normalizeAuthorName } from "../data/phAuthors.js";
import { buildBackfillPlan, runBackfill } from "../scripts/backfillPhAuthors.js";

// Phase 7 honest-fields contract tests (109-117). One seam per field:
// present when a real source produced it, null/false when it did not.

test("109 migration: additive is_ph_author/genre columns with safe defaults, documented reverse, no destructive up", () => {
  const sql = readFileSync(
    new URL("../../supabase/migrations/202608270002_phase7_honest_fields.sql", import.meta.url),
    "utf8",
  );
  const upLines = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  assert.match(upLines, /add column if not exists is_ph_author boolean not null default false/);
  assert.match(upLines, /add column if not exists genre text/);
  assert.match(upLines, /create index if not exists idx_source_mentions_key_source_captured/);
  assert.doesNotMatch(upLines, /drop\s+(column|table)/i);
  // Reverse is documented in the header.
  assert.match(sql, /alter table books drop column if exists is_ph_author/);
  assert.match(sql, /alter table books drop column if exists genre/);
});

test("110 curated PH list: every entry carries source + citation; matching is normalized and defaults false", () => {
  assert.ok(PH_AUTHOR_ENTRIES.length >= 6);
  for (const entry of PH_AUTHOR_ENTRIES) {
    assert.equal(typeof entry.name, "string");
    assert.ok(entry.source.length > 10, `source for ${entry.name}`);
    assert.match(entry.citation, /^https:\/\//, `citation for ${entry.name}`);
  }
  assert.equal(isPhilippineAuthor("Budjette Tan"), true);
  assert.equal(isPhilippineAuthor("patricia evangelista"), true);
  assert.equal(isPhilippineAuthor("F. Sionil Jose"), true);
  assert.equal(normalizeAuthorName("  F. Sionil José "), "f sionil jose");
  // Not curated: must default false, never inferred from a name shape.
  assert.equal(isPhilippineAuthor("Rebecca Yarros"), false);
  assert.equal(isPhilippineAuthor("Carl Cervantes"), false);
  assert.equal(isPhilippineAuthor(""), false);
  assert.equal(isPhilippineAuthor(null), false);
});

test("110 backfill: plan flags only curated names; dry-run/no-creds contacts no database", async () => {
  assert.deepEqual(
    buildBackfillPlan(["Budjette Tan", "budjette tan", "Rebecca Yarros", "Trese Author", "Patricia Evangelista"]),
    ["Budjette Tan", "Patricia Evangelista"],
  );
  const result = await runBackfill({
    env: {},
    createClientImpl: async () => {
      throw new Error("must not be called without credentials");
    },
  });
  assert.equal(result.dryRun, true);
  assert.equal(result.updated, 0);
  assert.ok(result.planned.includes("Budjette Tan"));
});
