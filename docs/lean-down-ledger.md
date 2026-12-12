# Lean-down ledger — PR 1 (Phase 0+1, commits 001–026)

Epic base: `lean-down/svelte-rewrite` ← `main`. One line per commit.
Hash column is filled in the following commit's ledger update (see commit rules).

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 001 | 5f28320 | chore(lean-down): create epic branch, ledger and blockers skeletons | docs-only; no deps installed yet (002 installs); lint/test/build n/a |
| 002 | 89465e3 | chore(lean-down): npm ci, record versions and clean-tree gate | PASS — see below |
| 003 | a5b1011 | feat(lean-down): add scripts/measure.mjs (LOC/files/deps/built gzip, frontend vs backend) | PASS — measure smoke + lint clean (see below) |
| 004 | 832689e | chore(lean-down): record baseline metrics from measure.mjs | PASS — measure re-run on clean tree identical (see below) |
| 005 | c30d6d4 | test(lean-down): freeze /api/trending demo fixture, snapshot contract shape | PASS — 3 new tests green, suite + lint via heavy gate (see below) |
| 006 | 08fc575 | test(lean-down): add frontend test harness (Vitest + Testing Library), one smoke test | PASS — smoke green; lint + backend 19/19 + build via heavy gate (see below) |
| 007 | e1858b2 | chore(lean-down): confirm backend suites green post-install | PASS — 19/19, zero pre-existing failures (see below) |
| 008 | 34f7dd0 | chore(lean-down): fix lint config errors (none found) | PASS — lint clean, ledger-only commit (see below) |
| 009 | bc63ac9 | feat(lean-down): add headless screenshot script (1440x900 + 390x844) | PASS — phase1-before PNGs captured (see below) |
| 010 | 6227438 | ci(lean-down): expand triggers to lean-down/**, split lint/test/build jobs | PASS — YAML parses, triggers verified; lint clean (see below) |
| 011 | 4b21a7c | feat(lean-down): add scripts/preflight.mjs + npm run preflight | PASS — preflight green locally, mirrors CI job steps (see below) |
| 012 | 76bf71b | feat(lean-down): seed budgets.json from baseline, add bundle-budget CI job | PASS — budget check green at baseline, OVER failure mode proven (see below) |
| 013 | 4009c41 | docs(lean-down): record PR-train topology and draft required checks | PASS — ledger-only (see below) |
| 014 | 295d2e4 | fix(lean-down): sol-loop round-1..3 fixes; push epic branch, prove CI fires | PASS — sol-loop APPROVED round 3; preflight green; CI proof below (see below) |
| 015 | f2b6a8d | chore(lean-down): delete src/services/engine.js (zero importers) | PASS — preflight green (see below) |
| 016 | b9715ab | chore(lean-down): delete dead exports in src/data/books.js | PASS — preflight green (see below) |
| 017 | f250e6c | feat(lean-down): remove fake rotating telemetry from Features, static factual copy | PASS — preflight green (see below) |
| 018 | 44285aa | chore(lean-down): delete unused src/utils/seo.js | PASS — preflight green (see below) |
| 019 | 5165c99 | chore(lean-down): delete unreferenced cover SVG | PASS — preflight green (see below) |
| 020 | 8d08ef9 | chore(lean-down): remove terser dependency + Vite config (esbuild minify) | PASS — preflight green (see below) |
| 021 | cbb4154 | chore(lean-down): remove gsap manualChunk from Vite config | PASS — preflight green (see below) |
| 022 | 04cb295 | chore(lean-down): delete half-built dark mode (ThemeToggle + data-theme state) | PASS — preflight green (see below) |
| 023 | 7cba967 | chore(lean-down): delete EmailDigest fake success flow + section | PASS — preflight green (see below) |
| 024 | 5bbabab | chore(lean-down): remove TrendingBoard affiliates/spreadTimeline rendering | PASS — preflight green (see below) |
| 025 | a1bc68a | chore(lean-down): prune unused lucide-react imports | PASS — preflight green (see below) |
| 026 | 2879e8e | docs(lean-down): audit every remaining src file has an importer; open PR 1 | PASS — audit proof below; PR steps follow (see below) |

026 importer audit (17 src files, scan + entry-chain grep):
- src/main.jsx ← index.html:38 (`/src/main.jsx`)
- src/App.jsx ← src/main.jsx:4; src/index.css ← src/main.jsx:3
- src/components/BookCover.jsx ← BookOfTheWeek.jsx, ConvergenceDetector.jsx, Features.jsx, TrendingBoard.jsx, BookCover.test.jsx
- src/components/BookCover.test.jsx ← entered via Vitest glob (vitest.config.js include src/**/*.test.{js,jsx}); test files have no static importer by design
- src/components/{BookOfTheWeek,ConvergenceDetector,DataProtocol,ErrorBoundary,Features,Footer,Hero,Navbar,TrendingBoard}.jsx ← src/App.jsx (eager or lazy)
- src/components/VibeFilterBar.jsx ← src/components/TrendingBoard.jsx
- src/hooks/useBookData.js ← src/App.jsx
- src/services/trendingApi.js ← src/hooks/useBookData.js (also backend/tests/trendingContract.test.js)
Every remaining src file has ≥1 importer (test-glob entry noted). Deleted this phase: engine.js, books.js, seo.js, ThemeToggle.jsx, EmailDigest.jsx.
026 addendum (post-audit sol-loop fix commit): round-1 PR review CHANGES fixed — fixture test now sanitizes via sanitizeExternalBookRecord and feeds independent envelope literals; eslint now covers scripts/*.mjs + root configs (surfaced + fixed screenshots.mjs ANSI-regex/browser-globals lint errors); measure requires both asset types; screenshots validates --label/--port (exit 2 proven). Preflight PASSED post-fix.

025 details: per-symbol scan of every lucide-react import in src/components (word-boundary occurrence count) found only TrendingBoard ArrowDown + Star unused (import-line only); all other files clean. Removed both; re-scan shows zero unused symbols project-wide.

024 details: neither field has a producer in the live pipeline (no producer in api/backend; normalizer never synthesizes them), so both always rendered null inside an empty expanded row. Removed SpreadTimeline/BuyLinks components, PLATFORM_LABELS, the expanded-row block + its now-dead expand state/chevron/cursor affordance, ExternalLink/Chevron imports, and .spread-timeline*/.buy-links CSS (83 lines). Post-edit grep over src/: zero matches.

023 details: no email backend exists (grep email|subscribe|digest over api/ and backend/: zero matches); the form only set local submitted state and falsely confirmed signup. Deleted EmailDigest.jsx, App lazy import/render, .email-digest-* CSS. Post-edit grep EmailDigest|email-digest: zero matches.

022 details: verified no CSS consumes data-theme (grep `[data-theme` in index.css: zero; sole writer was useBookData). Deleted ThemeToggle.jsx, Navbar toggle+props, App destructure/props, useBookData state/effect/readBool helper, .theme-toggle-btn CSS. Post-edit grep for isDarkMode|data-theme|ThemeToggle|bp-dark-mode|theme-toggle: zero matches. Toggle previously flipped only its own icon (sections hard-code colors).

021 details: dropped the gsap manualChunk branch (vendor/react chunk kept). GSAP itself remains a dependency until Phase 3; it now bundles into the regular chunk graph instead of a dedicated gsap chunk.

020 details: vite.config minify terser→esbuild, terserOptions dropped; `npm uninstall terser` removed 6 packages (audit 6→5 vulns). Zero console.* calls exist in src/, so losing drop_console changes nothing. Attempt 1 (no esbuild pkg) failed: Vite 8 requires esbuild installed separately (ERR_MODULE_NOT_FOUND). Attempt 2: `npm i -D esbuild` (0.28.2) → preflight PASSED, build 1.5s (vs ~4-6s terser), JS gzip 128408 vs budget 126503 (+1.5%, within 5% slack). Local allow-scripts warning noted; binary resolves via optional platform package. GSAP manualChunk untouched (021).

019 grep-proof: `son-of-a-dead|covers/` repo-wide → zero matches after 015/016 removed the only referrers (dead COVER_MAP/PHBOOKCLUB_BOOKS/engine override). Deleted public/covers/son-of-a-dead-1980s-bold-star.svg (sole file under covers/; public/favicon.svg and icons.svg untouched, out of scope).

018 grep-proof: `generateCinematicPoster|utils/seo|from.*seo` repo-wide → only seo.js:7 (definition). Zero importers. Deleted (48 lines, pure deletion).

017 details: Features TelemetryFeed (setInterval typewriter over hard-coded TELEMETRY_MESSAGES, fake ACTIVE pulse) replaced by static DataSources card listing the three real sources and the verified 60s snapshot refresh (useBookData.js:47). No fake events, no live-state claims. src/data/books.js deleted with its last consumer (grep: zero code importers remain). Antislop applied during editing (R-17/C-5 honesty; existing Brutalist Signal direction from AGENTS.md).

016 grep-proof (re-run): BOOKTOKPH_BOOKS/PHBOOKCLUB_BOOKS/GOODREADS_BOOKS/PLATFORMS/getBookCover/COVER_MAP referenced only inside books.js itself (PLATFORMS internal at :349,355,361; ConvergenceDetector.jsx:120 "PLATFORMS" is visible text, not an import). Sole live export TELEMETRY_MESSAGES (Features.jsx:5,120) retained — its consumer is removed at 017. Deleted 366 lines; pure-deletion exception.

014 CI proof: push of lean-down/svelte-rewrite triggered CI run 49016430449 — all 5 jobs green (lint, test-backend, test-frontend, build, bundle-budget), watch exit 0.
015 grep-proof: `runEnrichmentPipeline|services/engine|from.*engine` repo-wide → only engine.js:152 (definition) + docs/revival-audit.md:12 (prose). Zero importers. Deleted (fake scrapers + Math.random jitter). Pure deletion exception to 250-line target (271 lines).

014 details: sol-loop (3 rounds, session-default model) round 1 CHANGES (S1 blocker fixture tautology, S2–S4 shoulds, S5/S6 nits) → fixes: export-only pipeline seams + pipeline-built fixture test, screenshots fail-fast/banner-gated readiness/group-kill, measure null-on-empty-assets + guard drop → round 2 (S2 only open) → banner-gate fix proven both ways (occupied 4173 fails fast exit 1; happy path captures, port freed) → round 3 APPROVE. Epic branch pushed at this gate; CI-fires proof recorded in 015's ledger update.

013 PR-train topology:
- Epic base branch `lean-down/svelte-rewrite` cut from `main` @9e58329 (001); all phase work lands on the epic branch, never directly on main.
- PR 1 (this phase, 001–026): base `main` ← head `lean-down/svelte-rewrite`. Later phase PRs follow the same train (phase branch → epic base or epic → main per lead plan §4.1); no PR merges without green required checks; fix commits only, never amend after a PR opens.
- Draft required checks for branch protection on `main` (job display names = job ids in ci.yml): `lint`, `test-backend`, `test-frontend`, `build`, `bundle-budget`. (Setting protection itself is a repo-settings action for the lead/user; this ledger entry is the draft list only.)

012 details: budgets.json = 004 baseline built sizes (JS gzip 126503 B, CSS gzip 9479 B; LOC/deps deliberately unbudgeted — test tooling legitimately raised dep count). CI job `bundle-budget` builds then runs `measure.mjs --budgets budgets.json` (>5% over baseline fails). Preflight auto-wires the budget step (011). Failure mode proven locally with a temporary 1-byte budget (OVER, exit 1; temp file removed).

011 details: preflight runs lint → test:frontend → test:backend → build → measure sequentially, exits at first failure; measure step becomes `measure + budgets` automatically once budgets.json exists (012). Same npm scripts CI jobs invoke, so local green ⇒ CI green modulo environment (node 24 local vs 22 CI).

010 details: ci.yml triggers now push+PR on main and lean-down/**; single quality job split into lint / test-backend / test-frontend / build (frontend job added since harness landed at 006); concurrency cancel-in-progress kept, permissions contents:read kept, per-job timeouts 10/10/10/15 min, no secrets/env. YAML validated via python yaml.safe_load (jobs + triggers printed). Live-fire proof at 014.

009 details: `scripts/screenshots.mjs` (playwright devDep) spawns `vite preview`, mocks /api/trending from the frozen 005 fixture, captures full-page desktop+mobile PNGs to gitignored `artifacts/<label>-<viewport>.png` (.gitignore: verified missing, added `artifacts/`). Usage: `npm run screenshots -- --label phase1-before`. Run proof: phase1-before captures written (see artifacts/).

008 details: `npm run lint` exits 0 with no errors on @e1858b2 tree; explicit `npx eslint vite.config.js eslint.config.js vitest.config.js scripts/measure.mjs` also exit 0. No lint config errors exist to fix; no reformat performed. Ledger-only commit.

007 details: `npm run test:backend` post-install (vitest tooling added, backend/ untouched since 005): 19 pass / 0 fail (16 pre-existing + 3 from 005). No pre-existing test failures to log in BLOCKERS.md; backend behavior unchanged.

006 details: devDeps added vitest, @testing-library/react, @testing-library/dom, jsdom (56 packages). `vitest.config.js` (jsdom env, src/**/*.test.{js,jsx}); `test:frontend` script = `vitest run`. Smoke: `src/components/BookCover.test.jsx` renders title fallback with no cover.

005 details: `backend/tests/fixtures/trendingDemoResponse.json` freezes the demo-mode 200 response (11 merged demo books, published field set per ingestRun.js:125-145; golden-captured once via scoreBooks/addSnapshotMovement/buildTrendingResponse with fixed clock, coverUrl/publishedYear null as enrichment is out of test scope). `backend/tests/trendingDemoFixture.test.js` (TDD red→green): envelope deepEqual vs fixture, exact per-book key set vs independent literal, cross-source merge (Fourth Wing 51700 mentions, 2 sources), normalize buckets 4/4/4. No backend behavior change.

004 BASELINE (clean tree @a5b1011, dist from 002 build, `node scripts/measure.mjs`):
- Frontend (src/): 21 files, 3398 LOC (3043 non-empty)
- Backend (api/ + backend/): 30 files, 2884 LOC (2455 non-empty)
- Total: 51 files, 6282 LOC (5498 non-empty)
- Direct deps: 10 production + 9 dev = 19
- Built: JS 366688 B raw / 126503 B gzip; CSS 49433 B raw / 9479 B gzip
These numbers seed budgets.json at commit 012.

003 details: `node scripts/measure.mjs` on clean tree + dist from 002 build → frontend 21 files / 3398 LOC, backend 30 files / 2884 LOC, total 6282 LOC; deps 10 prod + 9 dev = 19 direct; built JS 366688 B raw / 126503 B gzip, CSS 49433 B / 9479 B gzip. measure.mjs also supports `--budgets budgets.json` (+5% slack gate) for commit 012. `npm run lint` clean after commit (scripts/ is outside eslint blocks, src/backend/api unchanged).

002 details: `npm ci` added 187 packages (31s). Local toolchain node v24.19.0 / npm 11.17.0 (CI pins node 22, ci.yml:24); installed vite 8.2.2, react ^19.2.4 per package-lock. Clean-tree gate on `lean-down/svelte-rewrite` @5f28320: `npm run lint` clean (no errors); `npm run test:backend` 16 pass / 0 fail; `npm run build` OK (1834 modules, CSS 49.43 kB / gzip 9.55 kB; JS incl. vendor 189.02 kB / gzip 59.90 kB, gsap chunk 112.55 kB / gzip 44.07 kB). npm audit at install: 6 vulnerabilities (1 moderate, 4 high, 1 critical) — pre-existing lockfile state, not introduced here; no audit fix in this phase (behavior frozen).

## PR 2 (Phase 2, commits 027-042)
Base: `lean-down/svelte-rewrite` <- `lean-down/phase-02-tokens-alignment`. Same hash convention: filled in following commit.

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 027 | 54a8640 | docs(lean-down): token audit maps hardcoded values to tokens | PASS — preflight green; audit artifact docs/phase2-token-audit.md (see below) |

027 details: three read-only audits (token/spacing, a11y, inline-style/container/grid) + computed contrast ratios, consolidated in docs/phase2-token-audit.md. Headline map: 67 hardcoded color lines, 42 arbitrary micro type sizes, 39 tokenizable inline styles, 8 dead CSS classes, 3 duplicate classes, container already unified on 6 sections (Hero drift), board grid already single-source (comment/pl-1/important drift). 026 hash backfilled from git log (2879e8e). Note: Tailwind v4 scans docs prose, CSS gzip moved 8868 to 8886 on this docs-only commit (within budget slack).


| 028 | 0e8be3a | refactor(lean-down): consolidate @theme tokens, replace hardcoded hex | PASS — preflight green (see below) |

028 details: @theme gains surface (#131313), surface-2 (#151515), up/down, platform-reddit/goodreads, radius container/card/icon/tag/pill, shadow brutal/brutal-hover/lift/glow/glow-hover, tracking-eyebrow. index.css alphas become color-mix on brand tokens; JSX hex duplicates (Features SVG, Navbar shadows, Trending surfaces/platforms, Hero glow, DataProtocol shadow) become token utilities. Four dark surface variants collapse to two tokens. Pulse/green-500/green-400 converge on --color-up. Vibe pill text raised white 45% to 60% (contrast 4.25 fail to pass, see 034). CSS gzip 8886 to 9272 (color-mix strings), within budget slack; 035 dead-CSS deletion is the shrink step. Gate: preflight PASSED.

| 029 | 4c4f2bb | refactor(lean-down): one container rule for all sections | PASS — preflight green (see below) |

029 details: Hero content div drops bare w-full px-8 for .container-bp, the same 80rem max-width and 2rem/3rem/4rem padding steps as the other six sections. Navbar stays a fixed pill nav and ErrorBoundary fallback stays containerless (both documented exceptions, not section containers). Gate: preflight PASSED.

| 030 | 94aa7fd | refactor(lean-down): one type ramp, kill one-off text sizes | PASS — preflight green (see below) |

030 details: --text-micro (0.625rem) added; all 42 arbitrary text-[9px]/[10px]/[11px] become text-micro (9px labels grow 1px, derived from script count). CSS micro sizes (badge, pill, momentum, ph-badge) converge on 0.625rem. Features headings move 3xl to 4xl base so all section displays share text-4xl/md:5xl/lg:6xl. Ramp: micro 10px / label 12px (text-xs) / body 16px (base) / display clamp + 4xl-6xl. Poster stamp 0.45rem stays a documented art exception. Gate: preflight PASSED.

| 031 | 54a5b87 | refactor(lean-down): radii tokens, containers 2rem cards 1.5rem pills full | PASS — preflight green (see below) |

031 details: rounded-2xl x7 to rounded-card, rounded-xl x10 and rounded-lg x3 to rounded-icon, CSS 2rem/1.5rem/1.25rem/0.75rem/0.35rem/9999px to radius vars, Navbar inline radius to rounded-container. Boards grow 1rem to 1.5rem radius (the AGENTS.md lock). Exceptions kept: scrollbar 3px, focus 4px (034), pulse 50 percent. Gate: preflight PASSED.

| 032 | af10622 | refactor(lean-down): remove hand-written reset duplicating preflight | PASS — preflight green (see below) |

032 details: deleted the universal margin/padding/box-sizing rule (7 lines). Tailwind preflight already applies the same reset in its base layer (confirmed in built CSS). Visual verification via phase2-mid screenshots at 033. Gate: preflight PASSED.

| 033 | e2b3226 | refactor(lean-down): noise overlay to spec opacity 0.05 | PASS — preflight green (see below) |

033 details: .noise-overlay opacity 0.03 to 0.05 per AGENTS.md (fixed, pointer-events none already). Visual proof: phase2-mid 1440x900 and 390x844 screenshots captured and viewed against phase2-before; layout, spacing and type unchanged after 032 reset deletion, boards/cards show the 031 radius lock. Gate: preflight PASSED.

| 034 | 4d19cd2 | refactor(lean-down): unify focus-visible, fix skip link and faint text contrast | PASS — preflight green (see below) |

034 details: one :focus-visible rule (signal 2px, offset 2px). Skip-link target section gains tabIndex -1; the .sr-only layer conflict is removed at 035. Contrast bumps to AA-normal pass: white/12,15,20,25,30,35 text to /50 (steady pill /60, momentum flat to 60 percent), midgray/50 to midgray, black/45 to /70 and black/35 to /60 on light cards, Features paper labels to black/70, SVG axis to black 65 percent. Kept documented brand exceptions: white on signal 4.18 (hover signal-dark 5.54 passes) and signal small text on tinted dark 4.02-4.19; remaining /40s are large bold text. Also: columnheader roles (header row no longer aria-hidden), velocity SVG role img with value label, aria-hidden on 11 decorative icons, Hero CTA aria-label removed (visible label names it), split headings merged in 3 sections, footer dead spans lose fake pointer affordance, footer smooth scroll respects reduced motion. Gate: preflight PASSED.

| 035 | 238204d | refactor(lean-down): delete dead and Tailwind-duplicate CSS classes | PASS — preflight green (see below) |

035 details: pure deletion exception (138 CSS lines). Deleted 8 dead classes (genre-bar x4, forecast-card/delta, ph-spotlight-card/flag, zero JSX usage grep-confirmed), duplicate .font-data/.tabular-nums/.sr-only (Tailwind provides all three; deleting the unlayered .sr-only fixes the skip-link reveal conflict from 034), .ph-badge/.convergence-icon-wrap/.vibe-filter-bar (usages inlined as utilities). .font-drama kept by design (italic + weight on top of family token). CSS gzip 9214 to 8854. Gate: preflight PASSED.

| 036 | e29b07f | refactor(lean-down): shrink index.css to tokens plus custom rules | PASS — preflight green (see below) |

036 details: usage audit confirms all 24 remaining classes have JSX consumers (script count). .convergence-badge--card inlines to utilities at its one call site and is deleted; stale v2 banner comments trimmed. index.css now holds @theme tokens, container/section/grid rules, poster fallback, board badges/tags, vibe scroll, card-brutal, noise, focus and reduced-motion only. Gate: preflight PASSED.

| 037 | 2df2f02 | refactor(lean-down): single shared grid source for board header and rows | PASS — preflight green (see below) |

037 details: .book-grid-v2 was already the one template for header and rows. Removed stale sparkline comment (column 4 is Previous), dropped display !important (media-gated unlayered rule plus md:grid utility agree), removed the Title header pl-1 drift with no row counterpart. Column widths stay locked by the fixed rem tracks. Gate: preflight PASSED.

| 038 | 782ce20 | refactor(lean-down): tabular numerals everywhere, locked stat columns | PASS — preflight green (see below) |

038 details: tabular-nums added to Features stat values (rank, velocity, score) and velocity end value, mobile delta, and the momentum-tag rule. Stat/previous/score column widths were already locked by the fixed rem grid tracks at 037; rank/stat/score cells already right-aligned with tabular numerals. Gate: preflight PASSED.

| 039 | c7d6bee | refactor(lean-down): one section-padding token, delete per-section paddings | PASS — preflight green (see below) |

039 details: .section-bp (4rem block padding, 6rem at md+) replaces inline 4rem/6rem section styles in BookOfTheWeek, ConvergenceDetector, TrendingBoard and DataProtocol, plus py-16/md:py-24 in Features and py-16/md:py-20 in Footer. Desktop BookOfWeek/Convergence grow 4rem to 6rem; mobile Trending/DataProtocol shrink 6rem to 4rem. That is the alignment intent. Gate: preflight PASSED.

| 040 | 6205ead | refactor(lean-down): kill inline layout style one-offs | PASS — preflight green (see below) |

040 details: 39 static inline styles become utilities or tokens (row/card/header padding, gaps, margins, letterSpacing to tracking-eyebrow x10, hero clamp to arbitrary utility, hero grid bg to .hero-grid-bg, watermark size to utility). Remaining style props are exactly the dynamic set: BookCover prop sizing x3 and GSAP initial opacity x9 (GSAP port is Phase 3). Verified by grep over src. Gate: preflight PASSED.

| 041 | ddf02c2 | refactor(lean-down): mobile 320/390 pass, tap targets 44px | PASS — preflight green plus probe (see below) |

041 details: BookOfWeek and DataProtocol card padding p-6 on mobile (was p-12), platform header and empty board px-5 on mobile, hero meta wraps, vibe pills min-height 44px, navbar logo and PH button min-h-11, skip link focus py-3 min-h-11. Probe proof (Playwright, temp script deleted after run): scrollWidth equals innerWidth at 320, 390 and 768 (no h-scroll); pill/logo/PH heights measure 44px; focused skip link computes position fixed, clip none, 44px tall, confirming the 035 sr-only fix. Gate: preflight PASSED.

| 042 | 0e16cdc | docs(lean-down): phase screenshots, bundle deltas, open PR 2 | PASS — preflight green (see below) |

042 details: phase2-after 1440x900 and 390x844 screenshots captured and viewed against phase2-before. Visible deltas are the intended ones: brighter small metadata text (034 contrast), rounder board/card corners (031 lock), uniform section rhythm (039), roomier mobile DataProtocol cards (041). No new overlap or overflow at either viewport, and the 041 probe showed none at 320/768 either. Phase-end measure (final preflight, this tree): frontend 17 files/2116 LOC (baseline 2266, -150), backend unchanged 31/2985, JS gzip 126001 (baseline 126330, -329), CSS gzip 9173 (baseline 8868, +305: token utilities and color-mix strings outweigh deleted CSS; still under the 9479 budget). index.css measured lines 438 to 331 (Measure-Object -Line, same method both ends). Gate: preflight PASSED (5 steps, 17.5s).

Sol-loop round 1 (session default model) CHANGES: S1 Features footer micro text white/20 missed at 034, S2 convergence-badge utilities lost to unlayered CSS, S3 footer nav landmark with no links. All fixed in the next commit (unlayered-vs-layered score: badge now in @layer components). Gate: preflight PASSED.

| fix | 802dd8c | fix(lean-down): sol-loop round-1 fixes for badge layer and faint text | PASS — preflight green; PR 2 CI repo jobs green (see below) |

PR 2 CI proof: runs 49023651359 and 49023686915 both completed success on repo jobs (lint, test-frontend, test-backend, build, bundle-budget). Vercel check fails with the pre-existing Hobby cron limit (BLOCKERS.md, unchanged vercel.json); documented on the PR, not chased. Sol-loop: round 1 CHANGES (S1-S3), round 2 APPROVE (session default model).

## PR 3 (Phase 3, commits 043-054)

Base: `lean-down/phase-02-tokens-alignment` <- `lean-down/phase-03-no-gsap`. Same hash convention: filled in following commit.

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 043 | 9e87437 | docs(lean-down): document duplicate-DOM cost in BookRow | PASS — preflight green; audit in docs/phase3-duplicate-dom.md (see below) |
| 044 | cbca505 | refactor(lean-down): BookRow as one responsive DOM | PASS — preflight green; see below |
| 045 | fcacc15 | feat(lean-down): Reveal utility (IntersectionObserver + CSS) | PASS — preflight green; see below |
| 046 | a00706a | refactor(lean-down): port Hero entrances to Reveal, delete GSAP | PASS — preflight green; see below |
| 047 | 48d3bd4 | refactor(lean-down): port Navbar entrance to Reveal, delete GSAP | PASS — preflight green; see below |
| 048 | 307549a | refactor(lean-down): port TrendingBoard entrances to Reveal | PASS — preflight green; see below |
| 049 | e060aa1 | refactor(lean-down): port BookOfTheWeek card to Reveal | PASS — preflight green; see below |
| 050 | 3f9942c | refactor(lean-down): port ConvergenceDetector cards to Reveal | PASS — preflight green; see below |
| 051 | 9c81719 | refactor(lean-down): port Features animations off GSAP | PASS — preflight green; see below |
| 052 | c185844 | refactor(lean-down): port DataProtocol stacking to Reveal | PASS — preflight green; see below |
| 053 | 32e2927 | refactor(lean-down): port VibeFilterBar entrance to Reveal | PASS — preflight green; see below |
| 054 | 63fd9fc | chore(lean-down): remove gsap dependency, verify no-JS/reduced-motion | PASS — preflight green plus probe (see below) |
| 054-fix | f178e12 | fix(lean-down): restore DataProtocol watermark paint order | PASS — preflight green; crop verified (see 054 details) |
| fix | f1f0fb3 | fix(lean-down): sol-loop round-1 fixes for Reveal class wipe, listitem, delta glyph, indicators | PASS — preflight green; sol-loop round 2 APPROVE (see below) |

043 details: BookRow renders desktop grid (TrendingBoard.jsx:73-172) and mobile card (:175-209) unconditionally for every book, CSS-hidden only. Per book: 33-42 JSX elements, 35-48 DOM nodes, 2 BookCover instances (sizes 52 and 44), 2 role=row, 10 role=cell. Demo fixture multiplies to 12 BookRow renders (Fourth Wing on 2 boards), 24 row roles, 24 BookCover instances, roughly 474 DOM nodes with 13-28 hidden-branch nodes per book. Desktop-only fields: stat, previous, genre, vibe, status pill text, /100 suffix. Mobile has no unique data field. Full evidence with file:line in docs/phase3-duplicate-dom.md. Baseline preflight on this branch @5c74cf1 PASSED (JS gzip 126012, CSS gzip 9186, frontend 2118 LOC) before 043.

044 details: one row div per book. Desktop keeps the Phase 2 source `.book-grid-v2` 7-track template shared with column headers; mobile uses new `.book-row-single` grid areas in index.css (rank/title span both rows, score over delta in the last column, rank 2rem / title 1fr / stack auto), so the mobile score-over-delta arrangement is preserved without a second subtree. One BookCover per row at size 48 (was 52 desktop / 44 mobile, a 4px convergence at each end; fallback poster scales with size so no layout shift). Desktop aria-label with author now applies at all viewports (mobile previously omitted author). Desktop-only cells (stat, previous, status pill) are `hidden md:flex`; genre/vibe suffixes and CROSSOVER text are `hidden md:inline`; trending Zap is `md:hidden` beside the mobile score while the desktop status pill carries it at md and up; flat delta pill is `max-md:hidden` (zero delta shows nothing on mobile as before, pill with icon at all sizes when delta is non-zero, was plain arrow text on mobile). Score colour thresholds unified responsively (85 signal, 70 white at md / white-50 mobile). TrendingBoard GSAP board/header animations untouched (port is 048). JS gzip 125893, CSS gzip 9337 (mobile areas CSS, within budget). Gate: preflight PASSED.

045 details: new src/components/Reveal.jsx plus Reveal.test.jsx (3 tests). Contract: markup renders visible with no reveal classes; useLayoutEffect arms (.reveal-armed: opacity 0, translateY(var) scale(var)) before paint only when IntersectionObserver exists and prefers-reduced-motion does not match; first intersection adds .reveal-revealed, disconnects the observer, and a timeout at delay+duration+120ms drops all reveal classes/vars so element hover transitions are never delayed by entry stagger. Classes/vars are applied imperatively via ref (no React state): the first state-based draft failed lint (react-hooks/set-state-in-effect, react-hooks/refs on createElement) and was rewritten before the gate passed. Curve is the locked power3.out cubic-bezier(.215,.61,.355,1) in index.css .reveal (duration/delay/y/scale via --reveal-* custom props, defaults 600ms/0/24px/1). Stagger is transition-delay computed by callers in 0.08s steps. Reduced motion is enforced in JS (never arms), in .reveal media rules, and by the existing global reduced-motion block. Tests cover: visible with no IntersectionObserver, arm/reveal/disconnect with a stub observer, and no arm under reduced-motion matchMedia. Call sites port in 046-053. CSS gzip 9503 (over the raw 9479 budget, within +5% slack at 9953). Gate: preflight PASSED.

046 details: Hero GSAP timeline (delay 0.4, six fromTo tweens, power2.out) replaced by Reveal on the same six elements with the timeline absolute start offsets as delays (line1 400ms y60/800ms, line2 650ms y60/800ms, subtitle 1150ms y20, platforms 1600ms y14, CTA 2000ms y14 scale .97, meta 2500ms y10; sub-600ms GSAP durations normalized to the 600ms doctrine floor). rootMargin 0px so every hero element reveals on load without scroll (prior timeline ran regardless of scroll position). All six inline opacity:0 styles deleted; markup is visible without JS. Section heroRef scope and all element refs deleted. End states identical (opacity 1, transform none). Gate: preflight PASSED.

047 details: Navbar mount tween (y -80 to 0, opacity, 0.8s power3.out, delay 0.3) becomes Reveal as nav with the same y/duration/delay and rootMargin 0px. Inline opacity:0 deleted. Reveal transform composes with the Tailwind v4 -translate-x-1/2 standalone translate property (verified in built CSS), so centering is preserved while armed. During the 0.8s entrance the unlayered .reveal transition overrides the nav transition-all, so the scrolled top-3/top-5 shift is not eased for that window only; Reveal drops its classes at delay+duration+120ms and normal transitions resume. Scroll listener unchanged. Gate: preflight PASSED.

048 details: both TrendingBoard GSAP sites deleted. PlatformBoard entrance (y20, 0.5s power2.out, ScrollTrigger top 88%) becomes Reveal on the board root (empty and populated states) with rootMargin -12% bottom (top 88% line) and duration normalized to 600ms. Section header stagger (children y24, 0.6s, stagger 0.08, top 85%) becomes Reveal as p/h2/p with delays 0/80/160ms and rootMargin -15%. boardRef/sectionRef/headerRef and the now-unused useEffect/useRef imports deleted. BookRow one-DOM markup from 044 untouched. Gate: preflight PASSED.

049 details: BookOfTheWeek card tween (y40, scale .98, 0.8s power3.out, ScrollTrigger top 88% on the card) becomes Reveal with the same y/scale/duration and rootMargin -12%. Inline opacity:0 on the card deleted. sectionRef/cardRef scope and context deleted. Note: the GSAP effect ran once on mount, so a late-arriving topBook (cardRef null at first effect) never animated and the inline opacity stayed only if GSAP set it; Reveal arms when the card actually mounts, which matches the intended entrance in both timings. Gate: preflight PASSED.

050 details: ConvergenceDetector card stagger (children y30, 0.6s power3.out, stagger 0.08, ScrollTrigger top 85% on the grid, effect deps on convergentBooks) becomes one Reveal wrapper per card with delay index*80ms, y30, 600ms, rootMargin -15%. Wrappers carry h-full and articles gain h-full so grid stretch/equal heights are preserved; the card hover transform/transition classes are untouched (Reveal is the wrapper, not the card). sectionRef/cardsRef and the context effect deleted. Each card reveals on its own intersection, so a re-sorted feed re-arms new wrappers on mount instead of re-running one context effect. Gate: preflight PASSED.

051 details: all three Features GSAP sites deleted. (1) PlatformShuffler repeating fade (fromTo opacity/y10 0.4s on every book change) becomes the .shuffler-in CSS keyframe (same curve/duration/from-values) replayed by remounting the content div with a platform-book key; reduced motion kills it via the global block, and the cover img is served from browser cache on remount. (2) VelocityMap stroke draw (dashoffset 2s power2.inOut, ScrollTrigger top 80%) becomes an IntersectionObserver (rootMargin -20%) that transitions stroke-dashoffset 0 over 2000ms with the power2.inOut cubic-bezier(.42,0,.58,1); dasharray/offset are set only by JS after measuring, so no-JS renders the full path, and reduced-motion/no-IO sets offset 0 immediately. Effect deps change from the per-render data array (which re-ran the GSAP tween on every render) to primary.trendScore. (3) Card stagger (y50, 0.8s, stagger 0.15, top 75%) becomes Reveal wrappers with 0.08s steps per the locked doctrine, y50/800ms, rootMargin -25%; card roots gain h-full for equal heights. Gate: preflight PASSED.

052 details: DataProtocol stacking reveal (children y20, 0.5s power2.out, stagger 0.1, ScrollTrigger top 85% on the card stack) becomes one Reveal wrapper per protocol card, delay index*80ms, y20, duration normalized to 600ms, rootMargin -15%. Reveal wraps each article so the article hover shadow/translate transition-all is untouched and the stacked end-state (full-width cards, gap-12, same order) is identical. sectionRef/cardsRef and the context effect deleted. JS gzip fell to 107399: with DataProtocol ported, no file imports ScrollTrigger any more, so its chunk left the build (gsap core remained only via VibeFilterBar until 053). Gate: preflight PASSED.

053 details: VibeFilterBar mount fade (y12, opacity, 0.5s power3.out via useEffect) becomes Reveal with y12, duration normalized to 600ms, rootMargin 0px so it reveals the moment it enters the viewport (the GSAP mount tween played unseen below the fold; end-state identical). Inline opacity:0 deleted. This removes the last gsap import from src/; dependency removal itself is 054. JS gzip 79761 (bundle already GSAP-free before the dependency came out). Gate: preflight PASSED.

054 details: `npm uninstall gsap` (package.json plus 7 lockfile lines). Grep proof over src/ for gsap|ScrollTrigger after rewording one Reveal.jsx comment: zero matches (imports and registrations were already zero since 053). Phase-end measure at this tree: frontend files/LOC and built sizes in the final preflight below; JS gzip 126012 (Phase 2 end) to the 054 build, CSS gzip 9186 to the 054 build (Reveal CSS plus BookRow mobile areas plus shuffler keyframe; budget 9479 with 5% slack). Verification probe (Playwright against vite preview with the frozen demo fixture, temp script deleted after run): NORMAL mode all sections (nav, hero h1/meta, book-of-week card, convergence card, 3 boards, 3 feature cards, 3 protocol cards) computed opacity 1 after scroll-settle; book rows in rowgroups 12 (was 24 with both branches), BookCover fallback posters in boards 12 (was 24), column header rows 3; NO-IO mode (IntersectionObserver deleted pre-load) all opacity 1; reducedMotion reduce emulated all opacity 1; scrollWidth equals innerWidth at 320 and 390 (no h-scroll). JS-disabled context loads only the CSR shell with the page title (pre-existing Vite SPA behavior, unchanged by this phase): no-JS visibility of entrances is guaranteed by construction, since markup and CSS now contain zero opacity:0 initial states (all nine inline styles deleted in 046-053, .reveal-armed exists only after JS arms it) and the probe's no-IO/reduced-motion runs confirm content never strands when arming is skipped. Screenshots phase3-after at 1440x900 and 390x844 captured and viewed against phase2-after: desktop end-states identical at full-page scale except the intentional 52 to 48 cover convergence (page height 7351 to 7276px, 12 rows times 6px). One unintended delta found by crop comparison and fixed before push: the DataProtocol card watermarks (01/02/03 at opacity .02, z-index -1) disappeared because GSAP left a persistent inline transform on the cards (a stacking context letting the negative-z watermark paint above the white card background), while Reveal cleanup removes transforms. Adding Tailwind `isolate` to the protocol article restores the exact prior paint order. Gate: preflight PASSED.

Sol-loop round 1 (session default model) APPROVE with nits S1-S5, all fixed in the fix commit: S1 Navbar scrolled top moved from className to inline style so React re-renders no longer wipe Reveal's imperative classes mid-entrance; S2 DataProtocol role listitem moved onto the Reveal wrapper (direct child of role list) and dropped from the article; S3 mobile delta restores the prior arrow-glyph text (md:hidden) beside the desktop pill (max-md:hidden), matching the pre-044 mobile end-state exactly; S4 PlatformShuffler indicators moved outside the keyed remount subtree so their 500ms cross-fade still animates (BookCover remount per tick accepted: cached img, static data); S5 ledger hashes/rows backfilled. Gate: preflight PASSED. Sol-loop round 2 (session default model) APPROVE: S1-S5 all resolved, no new findings.

PR 3 CI proof: runs 49027529386 (push) and 49027558171 (PR) both completed success on repo jobs (lint, test-frontend, test-backend, build, bundle-budget, 5/5 each) at head 8b20840. Vercel deployment check fails with the pre-existing Hobby cron limit (BLOCKERS.md; vercel.json diff vs base is empty); documented on the PR, not chased. Babysit: pr-wait exited 1 on the Vercel check only, repo jobs verified green via gh pr checks.

## PR 4 (Phase 4, commits 055-072)

Base: `lean-down/phase-03-no-gsap` <- `lean-down/phase-04-backend`. Behavior-identical backend lean-down. Same hash convention: filled in following commit. Backend baseline: Phase 0 2884 LOC, PR3 head 2985 LOC (31 files, measure.mjs same-method); target <=2163 (-25% vs Phase 0) reported honestly at 069.

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 055 | f47c5a0 | test(lean-down): characterization tests for openLibrary resolution | PASS — 11 new tests green on UNMODIFIED code; backend 30/30 via heavy gate |
| 056 | 00a51f0 | refactor(lean-down): dedupe fetch/retry/jitter helpers in core/http | PASS — backend 36/36 via heavy gate (see below) |
| 057 | 9dd5b4e | refactor(lean-down): dedupe time helpers, single UTC-ISO source | PASS — backend 42/42 via heavy gate (see below) |
| 058 | c8ee72e | refactor(lean-down): extract shared adapter plumbing in sourceAdapters/shared | PASS — backend 42/42 via heavy gate (see below) |
| 059 | df5c8ba | refactor(lean-down): trim source adapters to shared plumbing calls | PASS — backend 46/46 via heavy gate (see below) |
| 060 | 87676de | refactor(lean-down): split openLibrary into cache/lookup/verify modules | PASS — backend 46/46 + lint clean via heavy gate (see below) |
| 061 | bb343e0 | refactor(lean-down): dedupe fuzzy/canonical text normalization behind one seam | PASS — backend 49/49 via heavy gate (see below) |
| 062 | 87b3922 | refactor(lean-down): dedupe env validation accessors | PASS — backend 51/51 via heavy gate (see below) |
| 063 | c411fa3 | refactor(lean-down): dedupe repository query shaping | PASS — backend 63/63 via heavy gate (see below) |
| 064 | 7258a5b | refactor(lean-down): extract mapWithConcurrency into core | PASS — backend 66/66 via heavy gate (see below) |
| 065 | 4e0cf77 | docs(lean-down): frontend sanitize kept per blocker protocol, backend sole ingest sanitizer | PASS — docs-only; no src/ change (see below) |
| 066 | 69aa9bf | refactor(lean-down): delete proven-unused backend exports | PASS — backend 66/66 via heavy gate (see below) |
| 067 | 8c4df01 | test(lean-down): table tests for scoreBooks freshness/source/ties | PASS — backend 70/70 via heavy gate (see below) |
| 068 | b224930 | test(lean-down): partial-failure ingest preserves previous snapshot | PASS — backend 73/73 via heavy gate (see below) |
| 069 | 6882e22 | docs(lean-down): backend LOC measured vs baseline, -25% target MISSED honestly | MEASURED — see table below; no fudge applied |
| 070 | 24aa0ec | docs(lean-down): grep-proof no backend->src imports, no circular imports | PASS — proofs below |
| 071 | 05ab518 | docs(lean-down): full preflight + demo-mode ingest:once (no secrets) | PASS — preflight green; demo ingest fails cleanly at fake-Supabase seam as expected (see below) |
| 072 | 1062bd8 | docs(lean-down): phase-end test counts and LOC table, open PR 4 | PASS — preflight green (071); sol-loop before push (see below) |
| fix | 95c730c | fix(lean-down): sol-loop round-1 test-strengthening nits (env path, error fallback) | PASS — backend 74/74 via heavy gate (see below) |

072 details: Phase 4 end state. Backend tests: 19 at phase start (PR3 head) -> 73 after (+54: 055 openLibrary characterization 11, 056 http 6, 057 time 6, 059 adapters 4, 061 hash goldens 3, 062 env 2, 063 repositories 12, 064 concurrency 3, 067 scorer tables 4, 068 partial-ingest 3). Frontend tests unchanged 4/4; lint clean; build/budgets unchanged (JS gzip 79829, CSS gzip 9562 within slack; budgets.json untouched). Backend LOC (same method, 069): total 2985 -> 3748 (+25.6%, test growth +865 mandated), production 2635 -> 2533 (-102, -3.9%); the -25% vs Phase 0 target (<=2163) is MISSED — see 069 for the full per-file table and reasoning; no formatting compression or behavior deletion was used to chase it. Characterization-first evidence: 055 suite green on the unmodified monolith and green unchanged after the 060 split; 067/068 table/partial tests pin pre-existing scorer and publish-gating semantics (incl. the confidence-0 -> 0.85 quirk). Grep proofs at 066 (unused exports) and 070 (no production backend->src imports; 0 import cycles). Phase 5 risks (contract surfaces frozen for the Svelte port): the /api/trending per-book field set and envelope (005 fixture) must be mirrored exactly by any new frontend types; canonical keys are frozen (hash policy differs from fuzzy lookup policy on diacritics/apostrophes — textNorm.js keeps both); scorer quirks now pinned (confidence 0 -> default .85, missing lastSeen x.8, mentions tie-break) must not be "fixed" silently during the port; OpenLibrary fallback order and HEAD-probe semantics (055) are observable pipeline behavior. Sol-loop: run before push; findings and fixes recorded in the fix commit / PR body.

Sol-loop round 1 (session default model) APPROVE with 2 nits, both fixed in the fix commit (test-only, no behavior diff change, no new round needed): S1 env ADMIN_EDIT_TOKEN test now asserts the rendered `path: message` form so a wrong zod path fails; S2 repositories test now pins the requireData fallback split (trending -> "Unknown Supabase error" vs metadata -> interpolated `undefined` for a message-less error). Backend 74/74 post-fix (73 + 1 new fallback test; env regex strengthened in place). Preflight re-run green before push (see PR body).

PR 4 CI proof: runs 49030047494 (push) and 49030058086 (PR) both completed success on repo jobs (lint, test-frontend, test-backend, build, bundle-budget, 5/5 each) at head 56b149b. Vercel deployment check fails with the pre-existing Hobby cron limit (BLOCKERS.md; vercel.json diff vs base d25978f is empty); documented on the PR, not chased. Babysit: pr-wait exited 1 on the Vercel check only, repo jobs verified green via gh pr checks. PR opened unmerged per phase instructions.

071 details: full gate via heavy claim `npm run preflight` — PASSED (5 steps, 15.0s): lint clean, frontend tests 4/4 (2 files, vitest), backend tests 73/73, build OK, measure+budgets ok (JS gzip 79829 vs budget 126503; CSS gzip 9562 vs 9479 raw budget, within +5% slack 9953 — budgets.json untouched). Demo ingest exact command: with BOOKPULSE_MODE=demo, SUPABASE_URL=https://example.supabase.co, SUPABASE_SERVICE_ROLE_KEY=demo-fake-key, CRON_SECRET=demo-cron-secret-1234567890, ALLOW_DEMO_SOURCES=true set in the shell environment, `npm run ingest:once` (via heavy claim). Output summary: `[cache] REDIS_URL is not configured. Using in-memory cache and lock fallback.` then `Ingestion failed Error: startIngestRun failed: TypeError: fetch failed` (stack through repository/shared.js requireData -> startIngestRun -> runIngestion), exit 1. This is the expected no-secrets demo outcome: env validation passes in demo mode, the Supabase write seam is reached first in runIngestion and fails against the intentionally fake host; no real secret or production data was touched, and demo sources are never fetched without a DB to record the run.

070 details: (1) backend->src imports: regex `from\s+["'][^"']*src/` over api/ = zero matches; over backend/ = exactly 2 matches, both pre-existing contract TESTS (`backend/tests/trendingDemoFixture.test.js:5`, `backend/tests/trendingContract.test.js:4` importing `src/services/trendingApi.js` — the Phase 0/1 frozen-fixture harness, not production backend code). Production backend+api files importing src/: ZERO. (2) Circular imports: static+dynamic relative-import graph over the 30 production files (api/+backend/ excluding tests), 50 edges, DFS three-color cycle detection — 0 cycles. New seams checked: openLibrary.js -> {cache.js, verify.js} -> lookup.js -> core/*; repository/shared.js has no repo imports; core/textNorm.js is a leaf.

069 MEASUREMENT (same method both ends: measure.mjs split-line count over api/+backend/, verified against `node scripts/measure.mjs`): TOTAL 2985 (PR3 head, 31 files) -> 3748 (45 files), +763 (+25.6%). Split: PRODUCTION 2635 -> 2533 (-102, -3.9%); TESTS 350 -> 1215 (+865, +247%). Against the Phase 0 baseline (2884 total, 004): total is +864 (+30.0%), production-only 2533 is still 370 above the <=2163 target. TARGET >=25% BELOW BASELINE: MISSED on both the total measure and production-only.

Per-file production deltas (PR3 head -> now, same method): openLibrary.js 755 -> 203 + new modules cache.js 19, lookup.js 188, verify.js 285 (family 755 -> 695, -60 from the 060 internal dedupes); sourceAdapters tiktok/reddit/goodreads 27x3 -> 9x3 and shared.js 52 -> 76 (family 133 -> 103, -30); trendingRepository 122 -> 103, metadataRepairRepository 110 -> 89, new repository/shared.js 33 (family 232 -> 225, -7); ingestRun.js 289 -> 273 with mapWithConcurrency now in new core/concurrency.js 19 (combined -13 net of seam overhead); env.js 182 -> 175; fuzzyMatch.js 129 -> 116, hash.js 25 -> 17, new core/textNorm.js 19 (combined -2); http.js 100 -> 106 (sleep/bearerHeaders seams added here, removed from callers); time.js 40 -> 36; api/cron/ingest.js 88 -> 87. Unchanged: trendScorer 77, sanitize 79, redis gateway 124, supabase gateway 68, cover-override 123, trending/health api 70/50, readModel 22, demo data 21, runIngestOnce 28.

Why missed, honestly: (1) the spec-mandated test commits (055 characterization, 056/057/059/061/062/063 pinning tests, 064 seam test, 067 table tests, 068 partial-failure tests) added 865 test LOC that must not be weakened or deleted to chase a number; (2) genuine dedupe netted only ~102 production lines because the remaining production code is live behavior (fallback ordering, cache states, conflict targets, error formats) that the behavior-identical law forbids deleting, and new seam modules (cache/lookup/verify split, repository/shared, textNorm, concurrency) add import/export overhead back; (3) the only remaining paths to <=2163 are formatting compression (fudging the measure) or deleting live fallbacks/fixtures (behavior change) — both forbidden by this phase's law. Remaining honest micro-dedupes identified but not taken (est. ~60 prod LOC, would not change the verdict): redis gateway memory/redis unification, sanitize control-char regex, shared api json()/auth-header helpers, trendScorer recency table. They are Phase 6 candidates if the lead wants them.


068 details: `backend/tests/ingestPartial.test.js` drives the real `runIngestion` with a recording fake Supabase (insert/update/upsert/select/single/maybeSingle chains resolved per table) and fresh-cache enrichment short-circuit. Three cases: (1) reddit token missing -> tiktok+goodreads succeed, result partial_failed/published=false, `publishTrendingReadModel` never called (0 read_models writes), finalized row carries "Existing read model was preserved"; (2) all sources live -> completed, exactly one publish of 3 books under `trending:latest`; (3) all sources failing -> partial_failed, 0 books, no publish. No production code changed. Backend 73/73.

## PR 5 (Phase 5, commits 073-096)
Base: `lean-down/phase-04-backend` <- `lean-down/phase-05-sveltekit`. Legacy src/, backend/, api/ untouched. Same hash convention: filled in following commit (backfill commit after 096).

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 073 | 017fb4e | feat(lean-down): scaffold SvelteKit+TS strict+Tailwind4 in apps/web (adapter-vercel) | PASS — apps/web check (svelte-check strict, 0 errors) + build green via heavy gate (see below) |
| 074 | 54eed9a | refactor(lean-down): port Phase-2 design tokens into new global CSS | PASS — apps/web check + build green via heavy gate (see below) |
| 075 | 9dca6c5 | feat(lean-down): port fonts display=swap, preload Space Grotesk 700 | PASS — apps/web check + build green via heavy gate (see below) |
| 076 | pending | feat(lean-down): inline SVG icon component, port only used icons | PASS — apps/web check + build green via heavy gate (see below) |

075 details: app.html gains legacy-parity font preconnects + the DM Serif Display italic / Space Grotesk 400-700 / Space Mono 400+700 stylesheet with display=swap, plus a preload of the latin Space Grotesk 700 woff2 (v22, fetched from the css2 response for this exact family/weight; same-size font-display swap means the preload only removes the heading FOUT window, no layout shift either way) and the cover-host preconnects. IBM Plex Mono @import restored at the top of app.css (poster font, legacy line 1). No font family/weight changed.

076 details: icon inventory from legacy imports (grep `from "lucide-react"`, 9 files): Hash, MessageCircle, BookOpen, Zap, ArrowUp, TrendingUp, TrendingDown, Layers, Crown, Newspaper, ArrowDown, Clock, Radio, ChevronDown, Download, Filter, LayoutDashboard, AlertTriangle, RefreshCw = 19 glyphs, all present in `src/lib/components/icon-paths.ts` as literal SVG nodes copied from the installed lucide-react 1.35.0 sources (filter maps to funnel; alert-triangle to triangle-alert). `Icon.svelte` renders one `<svg>` (24 viewBox, currentColor stroke, stroke-width 2, aria-hidden default like every legacy decorative icon, optional fill for the filled Zap) selecting by typed `IconName` key. No icon dependency added to apps/web (zero lucide imports there).

074 details: apps/web/src/app.css is the legacy src/index.css token system verbatim (@theme Brutalist Signal palette/radii/shadows/tracking/micro type, container-bp/section-bp rules, book-grid-v2 + book-row-single areas, hero grid/gradient, pulse, unified :focus-visible, neo-brutalist poster, vibe/convergence/momentum/book-of-week/convergence/card-brutal rules, Reveal CSS, shuffler-in keyframe, reduced-motion block, noise 0.05 fixed pointer-events-none) minus the IBM Plex Mono @import (moves to 075 with the other font loading). Root layout gains the legacy noise overlay div and skip-to-content link (App.jsx parity); Navbar joins the layout at 079. Prerender handleMissingId set to warn interim because the skip-link target #trending-board lands at 082 (strict restored at 091). File-copy port, no token value changed.

073 details: apps/web scaffold (SvelteKit 2.70.4, Svelte 5.60.2, vite-plugin-svelte 5, adapter-vercel 5.10.3, Tailwind 4.3.5 via @tailwindcss/vite, vite 6.4.6, vitest 3.2.7, svelte-check 4.8.0, TS 5.9.3 strict:true; npm only, lockfile committed, scaffold exception to 250-line target). Adapter choice evidence: adapter-vercel({runtime:"nodejs22.x"}) pinned because it refuses local Node 24 without a runtime (CI pins Node 22); route prerendered (+layout.ts prerender=true) because non-prerendered ISR function creation fails on this Windows box with EPERM symlink (Developer Mode registry write denied, not admin) — prerendered route needs no function symlink and builds green locally and on Linux CI. Favicon: signal-red bars (legacy /vite.svg link target does not exist in public/). Root wiring deliberately none yet (093/094); legacy preflight untouched by apps/web files (root eslint/vitest globs cover src/, backend/, api/, scripts/ only).

067 details: 4 table tests appended to trendScorer.test.js, expected values derived by hand from the weights (mentions .65/sources .20/confidence .15; recency <=1h x1, <=6h x.95, <=24h x.85, else x.7, missing x.8). Recency table pins all band boundaries (exactly 1h/6h/24h land in the higher band). Source-count table caught a real quirk on first run (red): `confidence: 0` does NOT clamp to .1 — the falsy-0 hits `confidence || 0.85`, so the pinned values are 50/65 via the .85 default, documented in-test. Tie-break test constructs two books rounding to 70 with different mentions (1000@25h vs 729@12h) and pins mentions-descending order; empty/non-array inputs return []. No scorer code changed. Backend 70/70.

066 details: whole-repo export scan (every backend/api export vs word occurrences in backend+api+src+scripts, defining file excluded). Only fully-unused export: `normalizedText` (hash.js, definition only) — deleted. Internal-only exports unexported (function kept, used in-file): `fetchJsonRateLimited` (lookup.js), `fetchSourceRecords` + `fetchDemoRecords` (sourceAdapters/shared.js, used by makeSourceAdapter). All other exports have >=1 production importer or are test-seam exports with test importers (levenshteinDistance, similarityPercent, computeTrendScore, resetCachedEnvForTests kept); Vercel `config`/default handler exports are framework-consumed and untouched. Backend 66/66.

065 details: grep-proof — `security/sanitize|sanitizeExternalBookRecord|sanitizeFreeText` in src/: zero matches; `sanitize(` in src/: only TrendingBoard.jsx:45 definition + :61-63 BookRow call sites. Backend `sanitizeExternalBookRecord` importers are all backend (sourceAdapters/shared.js:2,44,52 live+demo paths; tests). The frontend copy is live UI code with divergent semantics (see BLOCKERS.md Phase 4 entry), so per the behavior-identical law it is KEPT and logged as a blocker; no src/ file changed. Docs-only commit.

064 details: TDD red->green: `backend/tests/concurrency.test.js` (order preservation under reversed completion, limit ceiling + empty input, rejection propagation) failed on the missing module, then the ingestRun-local pool moved verbatim to `backend/core/concurrency.js` and ingestRun imports it (sole call site enrichment, limit 4, unchanged). Backend 66/66.

063 details: `backend/tests/repositories.test.js` first (12 tests green on unmodified repos/gateway: insert/upsert/select/single/maybeSingle chains, snake_case row maps, conflict targets incl. retry-safe `canonical_key,source,captured_at`, empty-array guards, `trending:latest` key + payload-timestamp, count-head filter, cover-override null semantics, REST url/headers/first-row/error slicing). Refactor: new `backend/repository/shared.js` (`requireData` with the trending "Unknown Supabase error" default; metadata callers pass null to preserve their direct `error.message` interpolation; `upsertAndSelect` owns the 4 upsert sites' `{onConflict, ignoreDuplicates:false}` + select + optional single) used by both repositories; metadata repo's 3 inline error throws and its duplicate `ensureData` deleted; gateway REST pair deduped behind `restFirstRow` (raw fetch kept — no retry/timeout added). No table/column/conflict/single-vs-maybeSingle semantics changed. Backend 63/63.

062 details: env.test.js gains edge-cache/reset + ADMIN_EDIT_TOKEN-path tests first (green on unmodified env.js). Refactor: `makeCachedGetter(schema)` closure replaces the duplicated cachedNodeEnv/cachedEdgeEnv getter pair (first-source-wins caching and reset-clears-both preserved via a resets registry); the separate ADMIN_EDIT_TOKEN superRefine block folds into the production-required loop as its last entry (same message/path/order). Call-site dedupe in api/cron/ingest.js: env/cache hoisted out of try so the finally lock release reuses them instead of recreating both (memory store is module-global, redis client is a singleton — release semantics identical). Backend 51/51.

061 details: `backend/tests/hash.test.js` first (3 tests green on unmodified hash.js, golden keys captured by running the old code: `Café: Édition!`/`O'Brien` -> `caf dition::o brien`, `José` -> `jos::jos` vs fuzzy `jose`/`o'brien` — the two policies genuinely differ). New `backend/core/textNorm.js` `normalizeMatchText(raw, {stripDiacritics, keepApostrophe})` is the single pipeline; fuzzyMatch lookup exports use the strip+keep policy, hash.js canonical keys use defaults (NFKC, split apostrophes). Only divergence absorbed: hash tag regex `<[^>]+>` -> `<[^>]*>` (empty-tag token becomes separator either way after the char-class replace + collapse — final outputs identical, proven by goldens + frozen fixture keys). Backend 49/49 post-refactor.

060 details: openLibrary.js (754 lines) split behind the unchanged public seam `resolveOpenLibraryMetadata` (ingestRun import/call untouched): `openLibrary/cache.js` (SWR envelope + fresh/stale predicates), `openLibrary/lookup.js` (module-global rate limiter, search/work/editions fetching, cover URL builders, doc scoring, ISBN extraction), `openLibrary/verify.js` (image probing, Google/Firecrawl fallbacks, tripleCheckVerification); main file keeps writeVerificationLog/refreshEntry/resolve verbatim. Internal dedupes during the move: one `fetchOpenLibraryJson` for the three `{OPEN_LIBRARY_TIMEOUT_MS, retries:0}` option blocks, one `coverUrl(kind,id)` builder, one `validIsbns`+`isbnArraysFrom` behind the three ISBN extractors, one `firecrawlPost` (headers/body), one `resolvedWith` builder for the search/work/ISBN success returns, single-branch `pickFirecrawlSearchUrl`. Characterization evidence: the 055 suite (11 tests written against the monolith) passes unchanged post-split — backend 46/46, lint clean.

059 details: `backend/tests/sourceAdapters.test.js` first (4 tests green on the untrimmed adapters: demo records per source, ALLOW_DEMO_SOURCES branch, exact per-source missing-config messages incl. endpoint-without-token, live bearer/items-parse/zero-mention filter). Then tiktok/reddit/goodreads.js (26 lines each) become 8-line `makeSourceAdapter({...})` calls differing only in sourceName/label/env keys. Backend 46/46 post-trim; demo fixture snapshot unchanged.

058 details: shared.js gains `fetchDemoRecords(sourceName)` (demo sanitize-map, deliberately no mentions>0 filter — the live path in `fetchSourceRecords` keeps its filter) and `makeSourceAdapter({sourceName,label,endpointKey,tokenKey})` owning the demo branch, per-source config guard (message `${label} source config missing in production mode`), and live delegation with SOURCE_TIMEOUT_MS/SOURCE_RETRY_ATTEMPTS. The three adapter files are trimmed to factory calls at 059; this commit leaves them untouched. Backend 42/42.

057 details: `backend/tests/time.test.js` first (6 tests green on unmodified time.js: utcNowIso shape/freshness, toUtcIso Date/string identity, both Invalid-date messages, hoursBetween 6.5h + negative clamp 0 + distinct message, toPhtDisplay zone rendering). Refactor: one private `parseDate(value, message)` seam replaces the 4 copies of instanceof/new Date + isValidDate guard in time.js, preserving each function's exact error message; `metadataRepairRepository` now calls `utcNowIso()` instead of `toUtcIso(new Date())` at its 3 default-timestamp sites (identical fresh instant). Backend 42/42 post-refactor.

056 details: `backend/tests/http.test.js` first (6 tests, green on unmodified http.js: JSON success no-retry, 503 retry-then-success, 404 no-retry with HTTP error shape, network-error retries exhausted = retries+1 calls, non-JSON text parse / empty body {}, 429 exhausted status error). Refactor: `sleep` now exported once from core/http.js (byte-identical copy deleted from openLibrary.js), `bearerHeaders(token, extra)` exported from http.js and used by both Firecrawl calls in openLibrary.js and the source-adapter shared fetch, status-error construction extracted as `httpStatusError` (same message, .status, 400-char slice). Retryable statuses/backoff/jitter formula unchanged. Backend 36/36 post-refactor.

055 details: `backend/tests/openLibrary.test.js` pins `resolveOpenLibraryMetadata` (sole export, openLibrary.js:647) through its public seam with fake cache/fetch/supabase: fresh hit (zero fetch calls), stale-but-usable (returns stale, background refresh rewrites cache to unresolved), miss via search cover_i HEAD, no-match unresolved, work-cover and ISBN fallbacks in order, HEAD 405 -> ranged GET, HEAD 404 not retried with GET and exhausts unresolved, fetch-failure unavailable shape (exact deepEqual), fetch-failure stale-fallback on expired cache, manual override (no search fetch, cache write, missing_metadata_log insert status manual_override). Ran BEFORE any openLibrary edit: backend 30/30 (19 baseline + 11 new) via heavy claim (plain-node heavy.cjs, cmd /c npm; Electron-exe claim spawn npm ENOENT as recorded in Phases 1-3). No production code changed.
