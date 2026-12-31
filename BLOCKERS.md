# Blockers — lean-down run

Format per entry: blocker, phase/commit, attempts (3 distinct approaches),
workaround chosen, remainder for user. Entries are appended, never rewritten.

## Open

### Vercel preview deployments blocked by Hobby cron limit (Phase 0+1, PR 1)

- Blocker: Vercel deployment fails before build with "Hobby accounts are limited to daily cron jobs. This cron expression (*/15 * * * *) would run more than once per day." (`vercel.json` /api/cron/ingest). No preview URL is produced for PR 1 (deployment dpl_6GHq7AczrcbJGskUjVE9157U7jtP, state ERROR, zero build log events).
- Attempts: (1) confirmed local + CI `vite build` green; (2) `vercel inspect --logs` via CLI hung on auth, switched to Vercel MCP `get_deployment`/`ui_get_build_log_excerpt` — error is cron validation, not code; (3) verified `vercel.json` diff vs main is empty (cron predates PR, added 062e4a9) and recent deployments on multiple commits show the same ERROR.
- Workaround chosen: none in code (changing ingest cadence = backend behavior, Phase 4; plan upgrade = owner decision). Diagnosed and commented on PR 1 (#issuecomment-7658890370).
- Remainder for user/lead: upgrade Vercel plan, or change the cron to a daily schedule (accepting slower ingest), or move cron off Vercel. Until then no Vercel previews for any branch.

### Frontend sanitize copy cannot be removed behavior-identically (Phase 4, commit 065)

- Blocker: `src/components/TrendingBoard.jsx:45-54` has a local `sanitize(str)` used by live UI paths (`:61-63` title/author/genre in BookRow, rendered at aria-label/cover/title/author/genre). It is not a duplicate of the backend sanitizer: backend `cleanText` (backend/security/sanitize.js:27-34) replaces control chars with space, NFKC-normalizes, strips tags to space, collapses whitespace and caps length; the frontend copy drops control chars, deletes `<>` without tag stripping, and has no NFKC/collapse/cap. Deleting it or swapping in backend semantics changes rendered text — forbidden in this behavior-identical phase, and `src/` stays unchanged.
- Attempts: (1) grep-proof: zero `security/sanitize` imports in src/, frontend `sanitize(` matches only TrendingBoard definition + 3 BookRow call sites; (2) semantic diff of the two implementations (above) — outputs differ for control chars, tags, whitespace runs, long/composed strings; (3) considered importing backend `sanitizeFreeText` into src/ — pulls zod + backend time helpers into the browser bundle and changes display output, i.e. a behavior change, not a duplicate removal.
- Workaround chosen: keep the frontend copy untouched. Confirmed backend `sanitizeExternalBookRecord` remains the sole ingest sanitizer (importers: sourceAdapters/shared.js + demo path via adapters, all under backend/). Phase 4 makes no src/ change at 065.
- Remainder for user/lead: a future frontend phase may deliberately unify display sanitization (with before/after screenshots and its own behavior decision); until then both copies stay, documented as divergent.

### SvelteKit app has no Vercel preview either (Phase 5, PR 5)

- Blocker: same Hobby cron limit as the open entry above. On push, the apps/web branch gets its own
  deployment record (dpl_2v5pR2G8BJzUQxjDKehWYQxGVhP7, alias
  book-pulse-git-lean-down-phase-b45a27-gmawong10-5302s-projects.vercel.app, source git, commit
  c6f23ce) whose `state` is ERROR with `errorMessage`: "Hobby accounts are limited to daily cron jobs.
  This cron expression (*/15 * * * *) would run more than once per day. Upgrade to the Pro plan to
  unlock all Cron Jobs features on Vercel." It fails before any build step, so no preview URL can be
  opened. This phase did not change `vercel.json` (cron cadence is backend behaviour) or any Vercel
  project setting; the project's framework is still detected as `vite` at the repo root, which is a
  Phase 6 decision.
- Attempts: (1) local production proof instead of a hosted preview: apps/web `npm run build`
  (adapter-vercel, strict prerender) + `vite preview` captures at 1440x900 and 390x844
  (`artifacts/phase5-new-*.png` via `scripts/screenshots-web.mjs`, fixture-mocked `/api/trending`),
  layout metrics measured equal to the legacy captures; (2) the deployment record read through the
  Vercel MCP (`get_deployment`) for this branch head, quoted above: ERROR + cron validation message,
  hence no URL to load; (3) confirmed the deployment's commit is this phase's head and that
  `vercel.json` diff vs the phase base is empty, so the rejection is inherited, not introduced.
- Workaround chosen: none in code. The local production build is the preview proof for this phase;
  the PR body states plainly that no live preview exists and why.
- Remainder for user/lead: unchanged from the Phase 0 entry (upgrade the plan, move the cron off
  Vercel, or accept a daily schedule), plus the Phase 6 question of where `apps/web` deploys from
  once the root is flattened: a root-level `vercel.json` cron still blocks every deployment, and the
  detected framework is still the legacy `vite` app at the repo root.

### One accepted dependency advisory: @sveltejs/kit <3 form-data DoS (Phase 6, commit 105)

- Blocker: after the cutover `npm audit` reports one high advisory, GHSA-3r8g-jcqq-3p5j
  ("DoS while parsing form data from a remote functions form") plus lower-severity entries in the
  same tree. The published fix is `@sveltejs/kit` 3.5.2, whose peers are `vite ^8.0.12`,
  `typescript ^6.0.0 || ^7.1.0` and `@sveltejs/vite-plugin-svelte ^7.0.0` (checked with
  `npm view @sveltejs/kit@3.5.2 peerDependencies`). Kit 2.42 through 3.1.0 is the affected range, so
  no patch release exists on the current major. Moving majors would drag Vite 8, TypeScript 6 and the
  new Svelte Vite plugin into a cutover PR that is locked to the Phase 5 toolchain.
- Attempts: (1) `npm audit fix` (semver-safe, no `--force`) left the advisory in place; (2) upgraded
  `vitest` 3.2.7 -> 5.1.2, whose peers accept the installed vite 6.4.6 and jsdom, which cleared the
  two criticals (tinypool RCE gadget) and the vulnerable @vitest/mocker, with the frontend suite still
  28/28; (3) removed the transitive `tar` high that comes through @vercel/nft by pinning an npm
  override to tar 8.1.8 (build, e2e and budget gates still green); (4) evaluated the kit 3 move and
  deliberately did not take it inside this phase.
- Workaround chosen: `scripts/security.mjs` accepts this single advisory by id, with its reason, and
  fails on any other high or critical advisory, so the `security` job stays a real gate. The vulnerable
  surface is form actions and remote functions, neither of which this app uses.
- Remainder for user/lead: decide whether Phase 7 or later owns the SvelteKit 3 + Vite 8 + TypeScript 6
  toolchain move; until then the acceptance lives in the script and in this entry, not in a silenced
  audit.

### Cron route and health endpoint can only be proven locally (Phase 6, commits 098/107)

- Blocker: after the cutover the app is one SvelteKit deployment whose `/api/*` routes are served by
  the adapter output, and the `*/15` cron entry in `vercel.json` is unchanged, so every deployment for
  `lean-down/phase-06-cutover` is rejected before the build with the same Hobby message recorded in
  entries 1 and 3. No hosted preview, no hosted cron trigger and no hosted `/api/health` response can
  exist this phase.
- Attempts: (1) inspected the built Build Output API tree: `.vercel/output/config.json` routes
  `^/api/cron/ingest/?(?:/__data.json)?$` to `/api/cron/ingest`,
  `.vercel/output/functions/api/cron/ingest.func/.vc-config.json` declares `nodejs22.x` + `Nodejs`
  launcher + `sveltekit 2.70.4`, and `.svelte-kit/output/server/manifest.js` lists the route;
  (2) served the production build with `vite preview` and called the endpoints: `/api/health` 200 with
  the snapshot and last ingest run, `/api/cron/ingest` 401 without a secret and with a wrong bearer,
  405 on `PUT` (SvelteKit method guard, routing only), `/api/trending` 200 `mode:"demo"` with 11 books;
  (3) confirmed `vercel.json` still carries `{"path":"/api/cron/ingest","schedule":"*/15 * * * *"}`
  (diff of the cron block against `lean-down/phase-05-sveltekit` is empty) and changed no Vercel or
  Supabase project setting.
- Workaround chosen: local-equivalent evidence only, recorded in
  `docs/phase6-cron-health-proof.md` with the machine-readable artifact
  `artifacts/phase6-107-cron-proof.json` (manifest section plus endpoint responses plus page check).
  `npm run build` now also fails when the built output loses any of the four API routes or the cron,
  so the Linux CI build asserts the manifest on every push. The hosted deployment attempt happens
  through the repo's git integration on push: branch head e41aea1 produced deployments
  dpl_AveBdwnRva9NSh9rkRcES6s7n5hi and dpl_74MFnp1CdausEJUJrPCXYe6kMcfu, both ERROR before any build
  step with the Hobby message above. `git diff 85bf3e3..e41aea1 -- vercel.json` adds only
  framework/installCommand/headers, so the rejection is inherited from the cron entry, not introduced
  by this phase.
- Remainder for user/lead: the same three options as entry 1 (upgrade the plan, move the cron off
  Vercel, or accept a daily schedule). Until one is chosen, "preview builds clean" and "cron fires"
  cannot be demonstrated on Vercel for this branch or any other.

### Phase 7 backfill cannot run in this checkout: no Supabase credentials (Phase 7, commit 110)

- Blocker: `backend/scripts/backfillPhAuthors.js` needs `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` to flag existing `books` rows. This checkout has no `.env` file and
  none of `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_ANON_KEY` is present in the
  environment (names checked only, no values read or invented), so the production backfill and the
  109 migration cannot be applied from here. Per the Phase 7 brief this is not a run-stop: the
  deliverable is code plus contract tests.
- Attempts: (1) checked for a `.env` file (absent) and for the three env names above (all absent);
  (2) ran the backfill in dry-run mode, which prints the curated-name plan and contacts no database;
  (3) verified the ingest path sets `is_ph_author` from the same curated list for every newly
  upserted book (111/112), so new rows are correct without the backfill.
- Workaround chosen: migration (109) is additive with `default false`, so applying it is safe
  before the backfill; the backfill script is idempotent and dry-run-proven by test (110).
- Remainder for user/owner: apply `supabase/migrations/202608270002_phase7_honest_fields.sql`,
  then run `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node backend/scripts/backfillPhAuthors.js`
  (without `--dry-run`) against the production project to flag pre-existing rows.
- Ordering (sol-loop S5): apply the migration BEFORE deploying/merging this code.
  `upsertBooks` now always sends `genre` and `is_ph_author`, so a deploy-before-migration
  order fails every cron ingest against the old schema (previous snapshot preserved, runs
  marked failed) until 109 lands. Sequence: migration first, then deploy, then backfill.

## Final state at Phase 12 close (commit 161, append-only)

All entries above remain open by owner decision; none were code-fixable inside
the run's law. Declared open items with the owner action each needs:

1. Vercel Hobby cron limit blocks every deployment/preview (entries 1, 3, 5;
   same root cause). Owner: upgrade the plan, move the cron off Vercel, or
   accept a daily schedule. Until then repo CI is the only hosted gate.
2. Frontend `sanitize` display copy diverges from the backend ingest
   sanitizer (Phase 4 entry; roles re-proven at 155). Owner: schedule a
   deliberate unification phase if display semantics should change.
3. Accepted `@sveltejs/kit <3` advisory GHSA-3R8G-JCQQ-3P5J (Phase 6 entry).
   Owner: decide the SvelteKit 3 + Vite 8 + TypeScript 6 toolchain move.
4. Phase 7 backfill unrun, no credentials in the run checkout (Phase 7 entry).
   Owner sequence: apply migration 202608270002, deploy, then run
   `node backend/scripts/backfillPhAuthors.js` with production credentials.

No new blockers were opened in Phases 9-12; Phase 12's own findings (tablet
board clipping, contrast, fabricated copy surfaces) were fixed in-branch
(151-fix to 154, 160) and are recorded in `docs/lean-down-ledger.md`.

## Resolved 2026-12-31 — Vercel Hobby cron limit (entries 1, 3, 5)

- Resolved: the owner chose the daily-cron path. `vercel.json` now schedules
  `/api/cron/ingest` at `0 22 * * *` UTC (06:00 Asia/Manila), which Hobby
  accepts, so the pre-build rejection ("Hobby accounts are limited to daily
  cron jobs") no longer applies. Proof: preview deployment
  `dpl_JCQ56Y18swvUjKpRSpNPFkfXwZHV` (commit `1f4e119`, PR 28) reached state
  READY at https://book-pulse-p3iups5a7-gmawong10-5302s-projects.vercel.app;
  the production deployment for `main` after merge is the follow-on proof.
  `scripts/verify-vercel-output.mjs` pins `0 22 * * *` so the cadence cannot
  silently drift.
- Remainder unchanged: sanitizer divergence (item 2), `@sveltejs/kit`
  advisory acceptance (item 3), and the Phase 7 backfill sequence (item 4)
  stay open exactly as recorded above; this note resolves only the cron
  deployment blocker.
