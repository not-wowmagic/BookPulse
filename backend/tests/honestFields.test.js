import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
