# Lean-down final report — the 162-commit run (PRs 1–12)

Branch train (each PR bases on the previous phase branch):
`main` <- PR 1 `lean-down/svelte-rewrite` <- PR 2 `lean-down/phase-02-tokens-alignment`
<- PR 3 `lean-down/phase-03-no-gsap` <- PR 4 `lean-down/phase-04-backend`
<- PR 5 `lean-down/phase-05-sveltekit` <- PR 6 `lean-down/phase-06-cutover`
<- PR 7 `lean-down/phase-07-honest-fields` <- PR 8 `lean-down/phase-08-detail-api`
<- PR 9 `lean-down/phase-09-detail-ui` <- PR 10 `lean-down/phase-10-search`
<- PR 11 `lean-down/phase-11-watchlist` <- PR 12 `lean-down/phase-12-polish`.

## Required branch-protection checks (verbatim)

The owner enables these eight checks on `main` in repo settings (job ids in
`.github/workflows/ci.yml`). Until then they gate by convention, not by GitHub:

- lint
- typecheck
- test-backend
- test-frontend
- build
- bundle-budget
- e2e-smoke
- security

## Merge order

Merge strictly PR 1, then PR 2, … PR 12, in order, never out of sequence: each
PR bases on the previous phase branch, so merging a later PR first strands the
stack. After each merge, the next PR retargets onto its new base and re-runs CI
before it merges. No PR in the train is merged as of this report.

## What shipped, per phase

- PR 1 (001–026): epic branch, budgets, preflight, frozen demo fixture, dead-code and fake-telemetry removal.
- PR 2 (027–042): token consolidation, one container/type/radius system, mobile pass.
- PR 3 (043–054): GSAP deleted, IntersectionObserver Reveal, single-DOM book rows.
- PR 4 (055–072): behavior-identical backend dedupe, characterization tests (backend 106 tests at run end).
- PR 5 (073–096): SvelteKit + TypeScript strict + Tailwind 4 port in `apps/web`.
- PR 6 (097–108): root cutover to the SvelteKit app, Vercel output verification, 8-job CI.
- PR 7 (109–122): honest fields (genre, PH author, trending flag, spread, buy search links).
- PR 8 (123–126): `/api/book` detail endpoint with dense daily series, frozen contract.
- PR 9 (127–136): `/book/[key]` detail UI, grouped SVG chart with a11y table, press semantics.
- PR 10 (137–144): URL search/sort/platform/genre filters (`?q/sort/src/genre`), named empty states.
- PR 11 (145–150): local-only watchlist (`bp-watchlist-v1`, `?watch=1`), bookmark toggles.
- PR 12 (151–162): five-width proof tour, AA contrast token fixes, cover CLS probe, copy-honesty fixes, security sweep, final measure, CI matrix, this report.

## Final measure (156, same methods as Phase 0)

Method: `scripts/measure.mjs` split-line LOC over `src/` (frontend) and
`api/ + backend/` (backend), direct dependency keys from `package.json`, and
per-file `node:zlib` gzip sums over `.svelte-kit/output/client`. First-load JS
is the prerendered home HTML modulepreload closure
(`scripts/measure-first-load.mjs`, cross-checked against the client manifest),
same per-file gzip method.

| Metric | Phase 0 baseline | Final | §8 target | Status |
|---|---|---|---|---|
| JS gzip, total shipped | 126503 B | 80308 B | budget 83000, ceiling 122880 | PASS |
| JS gzip, home first-load | n/a (React single graph) | 71258 B (16 files) | ≤120 KB | PASS |
| CSS gzip (total = first-load, 1 file) | 9479 B | 10305 B | ≤20 KB, budget 10810 | PASS |
| Frontend LOC (`src/`, incl. tests) | 3398 | 7924 (prod 4943 + tests 2981) | −35% (≤2208) | MISSED |
| Backend LOC (`api/ + backend/`, incl. tests) | 2884 | 5383 (prod 3323 + tests 2060) | −25% (≤2163) | MISSED |
| Direct deps (prod + dev) | 19 (10 + 9) | 21 (3 + 18) | fewer | MISSED (+2, toolchain swap) |

The LOC misses are stated without cosmetics: the SvelteKit port plus three
feature phases the React baseline never had (detail, search, watchlist) and
2,981 lines of mandated frontend tests and 2,060 lines of backend tests account
for the growth. Bundle ceilings pass with headroom (first-load JS at 59% of the
120 KB ceiling).

## CI at run end (158)

Every phase branch head carries green push and pull_request workflow runs with
all eight jobs passing (run ids in the ledger, commit 158). The only red check
on every PR is the Vercel deployment, rejected before build by the Hobby cron
limit on the unchanged `*/15` ingest schedule (BLOCKERS). No preview URL exists
for any PR; local production builds are the preview proof, per phase.

## Sol-loop record (160)

Every phase ran the sol-loop (read-only reviewer subagent, session default
model, max 3 rounds; nit-only rounds closed without a further round). Closed
findings per PR, from the ledger:

| PR | Rounds | Closed (blockers / shoulds / nits) | Final verdict |
|---|---|---|---|
| 1 | 3 | Blocker: fixture tautology; shoulds: screenshot banner gate, measure null guard. Round 2: banner gate. Round 3 clean. | APPROVE |
| 2 | 2 | Round 1 CHANGES: faint footer text, badge CSS layer, dead footer landmark. | APPROVE |
| 3 | 2 | Round 1 APPROVE with 5 nits (Reveal class wipe, listitem role, delta glyph, shuffler indicators, hashes). | APPROVE |
| 4 | 1 | APPROVE with 2 test-strengthening nits (env path pin, error-fallback split). | APPROVE |
| 5 | 1 | APPROVE with 8 nits (warnings gate, self-hosted font, security headers in preview, parity). | APPROVE |
| 6 | 2 | Round 1 CHANGES: 3 shoulds (control-char corruption in BLOCKERS, vacuous audit pass, .env ignores) + 6 nits (route tests, fail-closed audit). Round 2 nits. | APPROVE |
| 7 | 3 | Blocker: firstSeen pagination cap fabricating values; should: backfill normalized match. Round 2: backfill pagination. Round 3: stable order. | APPROVE |
| 8 | 2 | APPROVE with 4 nits (pinned now, null mentions, production handler test; demo divergence declined as designed behavior). | APPROVE |
| 9 | 2 | Round 1 CHANGES: 2 shoulds (clipped card focus ring, dead skip target on 404) + 2 nits. | APPROVE |
| 10 | 2 | Blocker: debounced echo eating trailing space; should: debounce resurrecting cleared search. Plus post-approval contrast fix. | APPROVE |
| 11 | 2 | APPROVE with 4 nits (feed dedupe counts, toggle min-width; store-surface trim declined). | APPROVE |
| 12 | 2 | Round 1 CHANGES: VelocityMap unqualified superlative (blocker), empty-state scope (should), probe comment + index naming (nits). Round 2 pending at report write; fixes land with 160. | see ledger 160 |

Declined items across the run are recorded in the ledger with evidence (PR 8
demo divergence by design, PR 11 locked store API surface); none were agreed
to merely to close a loop.

## What is NOT done

- LOC targets missed (table above). No formatting compression or behavior deletion was used to chase them.
- Phase 7 backfill unrun: no Supabase credentials in this checkout. Owner order: apply
  `supabase/migrations/202608270002_phase7_honest_fields.sql`, deploy, then
  `node backend/scripts/backfillPhAuthors.js`.
- No Vercel previews: Hobby cron limit blocks every deployment until the owner
  upgrades the plan, accepts a daily cron, or moves the cron off Vercel.
- Branch protection not enabled: the eight required checks above need an owner
  click in repo settings; nothing in code can enable them.
- Accepted advisory: `@sveltejs/kit <3` GHSA-3R8G-JCQQ-3P5J, accepted by id in
  `scripts/security.mjs` (no form actions or remote functions in this app);
  the fix rides a future SvelteKit 3 toolchain decision.
- Frontend/backend sanitizers remain deliberately divergent (display copy vs
  ingest cleaner), documented in BLOCKERS since Phase 4 and re-verified at 155.

## Honesty matrix (closing state)

Every user-visible claim now traces to a payload or store field (154): demo is
labelled on the board banner, hero, and detail header; stale names the retained
snapshot and appends the poll error; warming matches the API wording; counts,
empty states, and watchlist panels derive from the presented feed and the local
store. Fabricated surfaces found and removed in this run: the Features rotation
"Rank", the blank "Velocity" cell, VelocityMap's synthesized curve, DataProtocol's
6-hour/spam-filter/velocity claims, and unconditional "live/real-time" wording.
