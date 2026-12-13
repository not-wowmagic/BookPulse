// Backfill books.is_ph_author from the curated list (Phase 7, commit 110).
// Idempotent: it only ever sets is_ph_author = true for curated names,
// so re-running it is a no-op for rows already flagged.
//
// Usage:
//   node backend/scripts/backfillPhAuthors.js --dry-run
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node backend/scripts/backfillPhAuthors.js
//
// Without credentials (or with --dry-run) it prints the plan and touches
// no database. See BLOCKERS.md (Phase 7 backfill entry) for the state of
// this checkout: no .env and no Supabase env vars are present here.
import { pathToFileURL } from "node:url";
import { PH_AUTHOR_ENTRIES, isPhilippineAuthor } from "../data/phAuthors.js";

/** Deduped curated names a backfill would flag, from any author strings. */
export function buildBackfillPlan(authors) {
  const planned = new Map();
  for (const author of authors || []) {
    if (isPhilippineAuthor(author)) {
      const trimmed = String(author).trim();
      const key = trimmed.toLowerCase();
      if (!planned.has(key)) planned.set(key, trimmed);
    }
  }
  return [...planned.values()].sort();
}

export async function runBackfill({ env = process.env, dryRun = false, createClientImpl, logger = console.log } = {}) {
  const planned = buildBackfillPlan(PH_AUTHOR_ENTRIES.map((entry) => entry.name));
  const url = env.SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (dryRun || !url || !serviceKey) {
    return { dryRun: true, planned, updated: 0, reason: dryRun ? "--dry-run" : "missing SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY" };
  }

  const makeClient =
    createClientImpl ||
    (async () => {
      const { createClient } = await import("@supabase/supabase-js");
      return createClient(url, serviceKey);
    });
  const supabase = await makeClient();

  // Match on the DB-exact author strings through the same normalized
  // predicate ingest uses, so variant spellings ("F. Sionil Jose"
  // unaccented, casing differences) are flagged too; each distinct DB
  // spelling updates by itself.
  // Paginated like getFirstSeenBySource: a single PostgREST response is
  // capped, and authors past the cap would be silently missed.
  const bookRows = [];
  for (let from = 0; ; from += 1000) {
    const { data: page, error: selectError } = await supabase
      .from("books")
      .select("author")
      .order("canonical_key", { ascending: true })
      .range(from, from + 999);
    if (selectError) {
      throw new Error(`backfillPhAuthors failed: ${selectError.message}`);
    }
    bookRows.push(...(page || []));
    if (!page || page.length < 1000) break;
  }
  const dbPlanned = [
    ...new Set((bookRows || []).map((row) => String(row?.author || "").trim()).filter(Boolean)),
  ]
    .filter((author) => isPhilippineAuthor(author))
    .sort();
  if (dbPlanned.length === 0) {
    return { dryRun: false, planned: dbPlanned, updated: 0 };
  }

  const { data, error } = await supabase
    .from("books")
    .update({ is_ph_author: true })
    .in("author", dbPlanned)
    .select("canonical_key, author");
  if (error) {
    throw new Error(`backfillPhAuthors failed: ${error.message}`);
  }
  logger(`backfillPhAuthors: flagged ${data?.length || 0} book row(s)`);
  return { dryRun: false, planned: dbPlanned, updated: data?.length || 0 };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const dryRun = process.argv.includes("--dry-run");
  runBackfill({ dryRun })
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
      if (result.dryRun) {
        console.log("dry-run: no database contacted (missing credentials or --dry-run).");
      }
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
