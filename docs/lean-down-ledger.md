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
| 076 | c408b14 | feat(lean-down): inline SVG icon component, port only used icons | PASS — apps/web check + build green via heavy gate (see below) |
| 077 | 0a76a08 | refactor(lean-down): port trendingApi normalization to TS, types mirror frozen fixture | PASS — fixture tests 6/6 + check 0 errors via heavy gate (see below) |
| 078 | aa49823 | refactor(lean-down): port polling to Svelte 5 runes store | PASS — unit tests 6/6 (interval/abort/stale-error/flags) + check 0 errors via heavy gate (see below) |
| 079 | b868294 | refactor(lean-down): port Navbar + Reveal utility, wire layout shell | PASS — apps/web 15/15 tests + check 0 errors + build green via heavy gate (see below) |
| 080 | b1b0262 | refactor(lean-down): port Hero (PHT clock, last-updated, CTAs) | PASS — apps/web 15/15 tests + check 0 errors + build green via heavy gate (see below) |
| 081 | eed8e1c | refactor(lean-down): port BookCover incl. poster fallback and error state | PASS — 17/17 tests + check 0 errors/0 warnings via heavy gate (see below) |
| 082 | faf65e5 | refactor(lean-down): port TrendingBoard single-DOM rows, boards, status banners | PASS — 22/22 tests + check 0 errors + build green via heavy gate (see below) |
| 083 | edd0a5c | refactor(lean-down): port platform config to one typed module | PASS — 24/24 tests + check 0 errors + build green via heavy gate (see below) |
| 084 | c191696 | refactor(lean-down): port BookOfTheWeek (no detail links) | PASS — 24/24 tests + check 0 errors + build green via heavy gate (see below) |
| 085 | a1d677b | refactor(lean-down): port ConvergenceDetector | PASS — 27/27 tests + check 0 errors + build green via heavy gate (see below) |
| 086 | 4f13c82 | refactor(lean-down): port Features (factual static copy only) | PASS — 27/27 tests + check 0 errors + build green via heavy gate (see below) |
| 087 | 5eddd11 | refactor(lean-down): port DataProtocol (stacking reveal end state) | PASS — 27/27 tests + check 0 errors + build green via heavy gate (see below) |
| 088 | 47a9970 | refactor(lean-down): port Footer + error boundary with brand styling | PASS — 27/27 tests + check 0 errors + build green via heavy gate (see below) |
| 089 | acc1e34 | refactor(lean-down): port loading/empty/demo/stale states identical semantics | PASS — 27/27 tests + check 0 errors + build green via heavy gate (see below) |
| 090 | 2c61020 | chore(lean-down): parity screenshots legacy-vs-new at 1440x900 + 390x844 | PASS — captures viewed; layout metrics equal at both viewports after one fix (see below) |
| 091 | b6aa3fc | refactor(lean-down): a11y pass (skip link, focus order, labels, keyboard) | PASS — probe below; check 0 errors + build green (strict prerender restored) |
| 092 | 45f10af | chore(lean-down): measure new bundle gzip vs React baseline, log delta | MEASURED — JS gzip -22.8%, CSS gzip -3.5% vs React baseline (method below) |
| 093 | 15b0780 | ci(lean-down): wire typecheck job + check script into preflight | PASS — preflight 6 steps green locally (see below) |
| 094 | 687173a | ci(lean-down): wire apps/web suite into test-frontend CI job | PASS — preflight 8 steps green locally (see below) |
| 095 | cddfa5f | docs(lean-down): parity checklist signed, every legacy surface accounted | PASS — docs/phase5-parity-checklist.md (see below) |
| 096 | c876f8d | docs(lean-down): phase-end counts, preview evidence, open PR 5 | PASS — preflight 8 steps green; preview cron-blocked, local proof recorded (see below) |
| fix | c6f23ce | fix(lean-down): sol-loop round-1 nits (warnings gate, self-hosted heading font, parity details) | PASS — check 0/0 under --fail-on-warnings, 27/27, build green (see below) |

075 details: app.html gains legacy-parity font preconnects + the DM Serif Display italic / Space Grotesk / Space Mono stylesheet with display=swap and the cover-host preconnects. Superseded by the sol-loop fix: the cross-origin preload of the css2 Space Grotesk 700 file was reported "preloaded but not used" by Chromium, so the heading face is now self-hosted (apps/web/static/fonts/space-grotesk-700-latin.woff2, 12840 B, exact css2 latin file) with an @font-face rule (display=swap, same unicode-range) and the preload pointed at that same-origin path; css2 now requests 400/500/600 only so exactly one 700 face exists. Probe after the change: zero font warnings, 5 faces loaded. No font family/weight changed.

076 details: icon inventory from legacy imports (grep `from "lucide-react"`, 9 files): Hash, MessageCircle, BookOpen, Zap, ArrowUp, TrendingUp, TrendingDown, Layers, Crown, Newspaper, ArrowDown, Clock, Radio, ChevronDown, Download, Filter, LayoutDashboard, AlertTriangle, RefreshCw = 19 glyphs, all present in `src/lib/components/icon-paths.ts` as literal SVG nodes copied from the installed lucide-react 1.35.0 sources (filter maps to funnel; alert-triangle to triangle-alert). `Icon.svelte` renders one `<svg>` (24 viewBox, currentColor stroke, stroke-width 2, aria-hidden default like every legacy decorative icon, optional fill for the filled Zap) selecting by typed `IconName` key. No icon dependency added to apps/web (zero lucide imports there).

077 details: `trending-types.ts` mirrors the 005 fixture exactly: `TrendingBookPayload` = the 17 per-book fields (canonicalKey, title, author, coverUrl, coverStatus, publishedYear, mentions24h, trendScore, sourceCount, sources, lastSeenAtUtc, metadata.sourceBreakdown, rank, previousTrendScore, scoreChange, previousRank, rankChange), `TrendingEnvelope` = status/mode/generatedAtUtc/lastUpdatedPht/requiredSources/successfulSources/sourceFailures/books. `trending-api.ts` is the legacy normalizer line for line (id=canonicalKey, mentions via `Number(mentions24h || 0)`, platformCount `sourceCount || sources.length || 0`, isConvergent >=2, source display labels, 503 still parsed, non-ok throws payload.message). Test `trending-api.test.ts` reads the frozen fixture from its canonical path (walk-up resolution; no copy) and proves 6 things: envelope preserved, all 11 books keep the exact payload key set with equal values, derived fields per legacy rules (Fourth Wing 51700/2/true, exactly 1 convergent), board buckets tiktok [1,2,3,4] / reddit [8,9,10,11] / goodreads [1,5,6,7], empty payload degrades to error/[], unknown source passes through but joins no board. `@types/node` added (devDep) so svelte-check types the test's node:fs import.

078 details: `book-data.svelte.ts` `createBookData(deps)` is the runes port of legacy useBookData with semantics held identical: initial status `loading`/mode `production`, `start()` creates ONE AbortController for the effect lifetime plus a 60_000 ms interval, first fetch scheduled in a queueMicrotask, cleanup aborts the controller and clears the interval; a success adopts status/mode and clears error, but only a non-empty books array replaces data and lastUpdated (`new Date(generatedAtUtc)`); on error AbortError returns untouched, otherwise status becomes `stale` if it was `ok`/`stale` else `error` and the message is stored, keeping the last good snapshot. Boards filter by `activeVibeFilter === "convergent"` only (fullFeed never filtered). Fetch/interval are injectable seams so tests are deterministic (fake timers, no network). Unit tests 6/6: 60s cadence + stop, abort-on-unmount signal, stale-on-failure keeping data+timestamp, first-poll AbortError no-op then error, empty-books success keeps data while adopting status/mode, vibe filter narrows boards only. apps/web 12/12 tests, svelte-check 0 errors.

079 details: `reveal-action.ts` is the legacy Reveal.jsx contract as a Svelte action (used via `use:reveal`): markup visible by default, arms only when IntersectionObserver exists and prefers-reduced-motion does not match, first intersection adds reveal-revealed and disconnects, then drops all reveal classes/vars at delay+duration+120ms so hover transitions are never delayed; destroy disconnects and clears the timer. `Reveal.svelte` wraps `svelte:element` (as/class/style/pass-through props + snippet). Ported Reveal test 3/3 (no-IO visible via deleting the global, same `in window` guard as legacy; arm/reveal/disconnect/cleanup with a stub observer; never arms under reduced motion). Navbar ported 1:1: Reveal nav (y -80, 800ms, delay 300, rootMargin 0), scroll>60 swaps top 1.25rem to 0.75rem plus the black/offwhite pill shadow classes, Book/Pulse logo, LIVE SYNC pulse dot, and the dead PH control kept non-interactive (no handler) exactly as legacy after 022 deleted the toggle. Layout now renders Navbar after the noise overlay and skip link. vite.config gains `resolve.conditions = ["browser"]` under VITEST so Svelte 5 component tests mount the client runtime instead of the server stub (first component test failed with lifecycle_function_unavailable before this). apps/web 15/15 tests, check 0 errors, build green.

080 details: Hero ported 1:1 (dark hero band, hero-grid-bg at opacity-15, hero-gradient, nested overflow-hidden h1 "Book" + span "Pulse" with the legacy clamp(4rem,12vw,11rem), DM Serif subtitle, sources line, signal CTA with the bouncing arrow glyph, footer meta line) using the Phase-3 Reveal delays verbatim (400/650/1150/1600/2000/2500 ms, y 60/60/20/14/14/10, 800/800/600/600/600/600 ms, rootMargin 0). PHT clock is a `$derived` `toLocaleTimeString("en-PH", {timeZone:"Asia/Manila", hour12:true})` with the "Waiting for first snapshot" fallback, and the meta aria-label keeps the same sentence including the legacy em dash (ported string, not new copy). Page wires the store with `$effect` guarded by `browser` so prerender never opens the interval; hero gets `lastUpdated`. apps/web 15/15 tests, check 0 errors, build green (prerender completes).

081 details: BookCover ported with the same logic: fallback whenever there is no cover OR the image reports error OR loads at <=10px in either axis (Open Library 1x1 transparent pixel), poster class swap by `title.length % 2` (signal vs void gradient), stamp text STILL SEARCHING when a URL existed / MISSING DATA when empty, title font `max(10, size*0.2)`, box `size x round(size*1.5)`; the img keeps `loading="lazy"` + `referrerPolicy="no-referrer"` and gains explicit width/height equal to the box (no visual change, R-40). State reset moved to `$effect.pre` on cover change (kill the state_referenced_locally warning; still pre-paint). Navbar logo `href="#"` (invalid) became `href="/"`: same destination, SvelteKit client router keeps it from a full reload, and it is a real href (R-24/R-26). Ported BookCover test: fallback with no cover (title + MISSING DATA), image with alt/width/height/lazy/no-referrer. apps/web 17/17 tests, svelte-check 0 errors 0 warnings.

082 details: TrendingBoard split into TrendingBoard/PlatformBoard/BookRow/VibeFilterBar, all legacy markup and Tailwind classes carried over verbatim: section id `trending-board` with `tabindex="-1"` (skip-link target; string form avoids the Svelte numeric-tabindex a11y warning), demo/loading/warming/stale/error banner copy identical, header Reveal stagger 0/80/160ms, VibeFilterBar Reveal y12 rootMargin 0 with aria-pressed pills, three boards gap-16, board header + 7-column `.book-grid-v2` header row with columnheader roles, single-DOM BookRow (rank/title+cover/stat/previous/delta/score/status with `role="row"`+`role="cell"` and the legacy aria-label), per-board sort by trendScore||velocityScore, empty-board Reveal with the "No books match the current filter." line, CROSSOVER/PH badges and desktop-only cells kept as `hidden md:*`. Frontend sanitize ported verbatim into `lib/sanitize.ts` (still a display-only copy, divergent from backend; BLOCKERS 065 unchanged). Display-only optional fields (genre/vibe/trending/isPHAuthor/velocityScore/reviews) added as optional on TrendingBook so the board types without inventing payload fields. Tests: fixture-driven TrendingBoard smoke (3 tables + stat labels, 12 rows, CROSSOVER on both boards Fourth Wing appears on, demo/stale banner copy, error message, convergent filter leaving one empty board) plus a `testing/setup.ts` RTL cleanup hook so component renders never leak between tests. 22/22 tests, check 0 errors, build green.

083 details: platform config extracted from the board into one typed module `lib/platform-config.ts`: label/sublabel/icon/accentBg/statLabel/statKey/formatStat per platform (identical strings, `statKey` typed as `keyof TrendingBook`, icon names typed against the shared IconName union), one shared `formatStat` (K at 1000+, `String(value || 0)` otherwise) and `PLATFORM_ORDER` for the fixed board order. Tests pin every label/sublabel/stat column and the formatter table (51700 -> 51.7K, 1000 -> 1.0K, 999 -> 999, 0/undefined -> 0, string "1200" untouched). 24/24 tests, check 0 errors, build green.

084 details: BookOfTheWeek ported 1:1 (top book = fullFeed[0], null render when empty, `book-of-week-card` + bg gradient, cover at size 140, crown chip + "Book of the Week" eyebrow, title/author, Trend Score (`trendScore || velocityScore`)/100, Platforms, Mentions compact at 1000+, source badges with the TikTok/Reddit/Goodreads/NYT label+icon maps, Reveal y40 scale .98 800ms rootMargin -12%). No links anywhere: the legacy card is non-link and Phase 8 owns detail routes, so there are no dead hrefs. Ported copy keeps the legacy em dash in the convergence paragraph: R-02 governs copy the agent writes, and parity wins for strings carried over from the product (same reason the Hero aria-label keeps its em dash). Page now renders Hero → BookOfTheWeek → ConvergenceDetector (wired in the same commit since the detector has no separate state) → TrendingBoard. 24/24 tests, check 0 errors, build green.

085 details: ConvergenceDetector semantics hold as legacy: nothing renders without a convergent book; convergent books are sorted by platformCount then score and capped at 6; each card carries the source badges (display labels, `Layers` fallback icon for unknown labels), score/100 and the `N PLATFORMS` convergence badge, revealed one wrapper per card at delay index*80ms, y30, 600ms, rootMargin -15%. New tests 3: no-convergent renders no region, fixture renders one card for Fourth Wing with 2 PLATFORMS and BookTokPH/Goodreads badges, and an 8-book input yields exactly 6 cards with the 3-platform book first. 27/27 tests, check 0 errors, build green.

086 details: Features ported in the Phase-1 state: three cards (Platform Shuffler, Data Sources, Velocity Map) under the "Three lenses on what Filipinos read." header, card-brutal surfaces, Reveal stagger 0/80/160ms at y50 800ms rootMargin -25% with h-full equal heights. Platform Shuffler keeps the 3s rotation (advance book, wrap to the next platform after the third), the `.shuffler-in` keyframe replayed by the keyed block, platform indicators outside the keyed subtree (Phase-3 S4 fix), and reads the same display fields legacy did (`book.cover`, `book.velocity`, `book.trendScore`) so the demo path keeps the poster fallback and an empty velocity cell exactly as before. Data Sources is the static factual card (three real sources + the 60s snapshot sentence, BOOKPULSE://SOURCES footer), no fake telemetry. VelocityMap extracted to its own component with the same SVG geometry, generated curve, axis labels, area fill and the Phase-3 IntersectionObserver stroke draw (reduced-motion/no-IO paints the full path). `cover`/`velocity` optional display fields added to TrendingBook. 27/27 tests, check 0 errors, build green.

087 details: DataProtocol ported with the same three cards (01 Ingestion / 02 Filtering / 03 Display), header block, `role="list"` on the stack with the Reveal wrapper carrying `role="listitem"`, one Reveal per card at delay index*80ms, y20, 600ms, rootMargin -15%, and the Phase-3 end state preserved: `isolate` on the article so the `[z-index:-1]` 14rem step watermark still paints above the white card surface after Reveal drops transforms (f178e12), plus the hover shadow/translate transition-all untouched. Body copy carried over verbatim (em dashes included, ported strings). 27/27 tests, check 0 errors, build green.

088 details: Footer ported 1:1 (Book/Pulse wordmark, three-line data-source sentence, data-source column, 44px back-to-top button with the reduced-motion gate before smooth scroll, bottom bar copy, section-bp + border). Error handling ported in two layers: `SectionBoundary.svelte` wraps each section like the legacy ErrorBoundary (`<svelte:boundary>` with a `failed` snippet showing the same branded card and a Retry button wired to the boundary `reset`, plus the legacy TrendingBoard-specific title/message), and `+error.svelte` is the route-level boundary for 404/uncaught load failures: same surface/icon/CTA styling, heading switches between "This page does not exist" and "Something went wrong", message from `page.error.message` (no invented copy), CTA is a real `href="/"`. Page order now matches legacy App exactly (Hero, BookOfTheWeek, ConvergenceDetector, TrendingBoard, Features, DataProtocol, Footer). 27/27 tests, check 0 errors, build green.

089 details: state semantics mapped one for one. Loading: `SectionSkeleton.svelte` is the legacy Suspense fallback (min-h-96 centered signal spinner, role=status, aria-label "Loading section") and renders only while `status === "loading"` AND the feed is still empty, replacing exactly the sections legacy kept behind Suspense (BookOfTheWeek, ConvergenceDetector, TrendingBoard, Features); Hero and DataProtocol stay visible because legacy kept them eager/independent. Empty: BookOfTheWeek and ConvergenceDetector render nothing (legacy null returns), each board shows its "No books match the current filter." card, the convergent filter leaves only the boards that still have matches. Demo/stale/error: the board banner (082) is the single source of that copy. One documented divergence: the legacy PlatformShuffler threw on an empty feed (`book.cover` of undefined) and was caught by the Features ErrorBoundary, so an empty feed showed an error card there; the port guards `{#if book}` and shows the card with the shuffler area empty instead. That legacy throw was an unhandled empty-state bug, not a designed state, and no copy changed. 27/27 tests, check 0 errors, build green.

090 details: `scripts/screenshots-web.mjs` mirrors scripts/screenshots.mjs for apps/web (same frozen fixture route interception, preview-child banner gate, tree kill on Windows, 1440x900 + 390x844 full-page into gitignored artifacts/). Captures: artifacts/phase5-legacy-{1440x900,390x844}.png (legacy vite preview @4185) and artifacts/phase5-new-{1440x900,390x844}.png (apps/web vite preview @4186), both viewed. Measured parity (temporary probe, artifacts/parity-probe.mjs, not committed): desktop page height 7276/7276, nav 419x76 both, convergence h2 392x32 both, board h2 135 both, 12 book rows and 16 poster fallbacks both, no horizontal scroll at 390 (scrollWidth 390). One delta found and fixed before capture: on mobile the Book of the Week card measured 579px against the legacy 555px because Svelte's whitespace handling let the score group wrap (`98` and `/100` split onto two lines), which wrapped the stats row and added 24px; wrapping the score pair in `flex items-baseline whitespace-nowrap` restores the single-line group and both viewports now measure identical (mobile 8074/8074, book-of-the-week 683/683). Remaining visual deltas: none observed at full-page scale; the only intentional differences are the SvelteKit client router and the docs/ledger surfaces, not UI.

091 details: `handleMissingId` restored to `fail` and TrendingBoard moved OUT of the first-snapshot gate so `#trending-board` exists in the prerendered HTML: with the board behind the skeleton the strict check failed ("The following pages contain links to /#trending-board, but no element with id=trending-board exists"), and more importantly the skip link could not reach the section before hydration. The board's own banner covers the loading window (supersedes 089's mapping for that one section; legacy order is preserved: Hero, pending-skeleton-or(BookOfTheWeek, ConvergenceDetector), TrendingBoard, Features, DataProtocol, Footer). Probe (artifacts/a11y-probe.mjs, not committed; apps/web preview @4193 with the frozen fixture): first Tab lands on the skip link (44px tall, fixed, not clipped, href #trending-board) and Enter moves focus to the section (activeElement id trending-board, hash + scrollY 2001); Tab order is skip link, navbar-logo, navbar-country (PH), hero-cta, "All books", "Multi-source", footer back-to-top; one h1 ("Book", legacy heading structure), landmarks nav/main/footer present, lang en, 0 unlabelled buttons, 0 images without alt, 12 labelled rows / 84 cells, focus ring 2px rgb(230,59,46) offset 2px on the focused pill, Enter toggles the filter and aria-pressed flips with the same reset-to-all behaviour, reduced-motion context has 0 `.reveal-armed`, hero h1 and board h2 opacity 1. Only sub-44px target is the intentionally-sr-only skip link. check 0 errors, build green with strict prerender.

092 MEASUREMENT (honest, same gzip method both ends): `scripts/measure-web.mjs` walks `apps/web/.svelte-kit/output/client` (the only output shipped to the browser; server bundles excluded), gzips every built .js/.css with node:zlib gzipSync and sums — the identical method behind the React baseline (scripts/measure.mjs over dist/assets). Result: 16 client files, JS 158578 B raw / 61662 B gzip, CSS 46565 B raw / 9223 B gzip. Against the Phase-4 React baseline (JS 79829 gzip, CSS 9562 gzip): JS -18167 B (-22.8%), CSS -339 B (-3.5%). Largest chunks: page node 16259 gzip, shared chunk 13347, CSS 9223, SvelteKit entry 8861, router chunk 5497. Caveat stated for the record: the SvelteKit client pays for hydration/router runtime that the React SPA paid differently, so this compares shipped bytes, not runtime work; no budgets.json change is made because budgets.json still measures the legacy dist/ and the root build. New npm scripts: `measure:web`, `screenshots:web`.

093 details: root gets `check:web` (`npm --prefix apps/web run check`, i.e. svelte-kit sync + svelte-check strict), preflight gains an "apps/web typecheck" step right after lint (6 steps now: lint, apps/web typecheck, frontend tests, backend tests, build, measure + budgets), and ci.yml gains a `typecheck` job that installs root + apps/web lockfiles (cache-dependency-path lists both) and runs `npm run check:web`. Legacy gates stay in place unchanged. Two lint findings fixed on wiring: root eslint now ignores apps/web build output (.svelte-kit/.vercel/node_modules/build — it was linting SvelteKit's bundled server code and failing on its @typescript-eslint directives), and scripts/screenshots-web.mjs joins the browser-globals block with the same no-control-regex disable as the legacy script. Local preflight: PASSED, 6 steps, 58.3s (lint clean, check 0 errors, frontend 4/4, backend 74/74, legacy build OK, measure+budgets ok JS gzip 79829 / CSS gzip 9605 within slack).

094 details: root gets `test:web` (`npm --prefix apps/web run test`, vitest inside apps/web) and `build:web`; preflight is now 8 steps (lint, apps/web typecheck, frontend tests, apps/web tests, backend tests, build, apps/web build, measure + budgets) so the SvelteKit suite and its production build run before the legacy size gate; ci.yml `test-frontend` installs both lockfiles and runs legacy `test:frontend` then `test:web`, and the `build` job also installs apps/web and runs `build:web` (bundle-budget still measures the legacy dist/ only; timeout raised to 20 min). apps/web suite at this commit: 27 tests / 7 files (trending-api fixture 6, book-data store 6, reveal action 3, BookCover 2, TrendingBoard 5, ConvergenceDetector 3, platform-config 2). Local preflight PASSED, 8 steps, 90.0s.

095 details: `docs/phase5-parity-checklist.md` accounts for every legacy surface row by row (17 legacy files/areas → apps/web equivalents with the parity evidence that pins each), every UI state (loading, empty board, empty feed incl. the documented Features divergence, demo, stale, warming, error, section throw, route 404) and every control/link (skip link, logo `/`, hero CTA, vibe pills, dead PH control kept dead, back-to-top, section Retry, non-link rows because detail routes are Phase 8). Signed with the verification summary: 27/27 apps/web tests, strict check 0/0, legacy gates green, bundle deltas, equal layout metrics at both viewports. Follow-up commit ff84a5b appends the Web Interface Guidelines review (clean on labels/focus/motion/images/states; two intentional parity carries recorded: `transition-all` x7 and the legacy "Loading section" label).

096 details: Phase 5 end state. apps/web: 24 Svelte/TS source files (17 components + 4 lib modules + layout/page/error), tests 27 across 7 files. Legacy untouched: `git diff --stat 0feb655 -- src backend api` empty. Root wiring only: package.json scripts (check:web, test:web, build:web, measure:web, screenshots:web), scripts/preflight.mjs (8 steps), .github/workflows/ci.yml (new typecheck job, test-frontend + build also run apps/web with both lockfiles), eslint.config.js ignores. Bundle: JS 61662 B gzip (-22.8% vs React 79829), CSS 9223 (-3.5% vs 9562), method in 092. Preview: no live Vercel preview exists for this branch; every deployment record is ERROR before build with the inherited Hobby cron rejection (BLOCKERS.md entry added this phase, vercel.json and project settings untouched). Preview proof used instead: apps/web production build (adapter-vercel, strict prerender) served by `vite preview` and captured at 1440x900 + 390x844 with the frozen fixture (artifacts/phase5-new-*.png), metrics equal to the legacy captures. PR 5 opens against lean-down/phase-04-backend (not merged).

Sol-loop round 1 (session default model) APPROVE with 8 nits, all addressed in the fix commit: S1 Features book typed `TrendingBook | undefined` and the index clamped modulo the current board length (a shrinking filter no longer leaves an empty shuffler); S2 `check` now runs `svelte-check --fail-on-warnings`, so the typecheck step actually holds the 0/0 state (the 4 warnings this reviewer found had survived a check run without that flag); S3 the cross-origin heading-font preload was replaced by a self-hosted Space Grotesk 700 latin woff2 (`apps/web/static/fonts/space-grotesk-700-latin.woff2`, 12840 B) plus `@font-face` with display=swap and the preload pointed at that exact path (probe: no "preloaded but not used" warning, 5 font faces loaded, css2 request drops the 700 weight so exactly one 700 face exists); S4 the same security headers were added to `preview` so the local production proof runs behind them, with deployment headers left for Phase 6; S5 `PLATFORM_ORDER` now drives the board loop instead of dead-code; S6 BookRow passes the raw stat value to `formatStat` as legacy did (no extra Number coercion); S7 normalize keeps `payload.message || null` and the fetch error keeps the legacy passthrough; S8 this row plus the 096 hash backfill. No second round (nits only). Post-fix: check 0 errors 0 warnings under --fail-on-warnings, 27/27 tests, apps/web build green, full preflight re-run before push.

PR 5 proof: https://github.com/not-wowmagic/BookPulse/pull/20 (base lean-down/phase-04-backend, head lean-down/phase-05-sveltekit). Repo CI green on both runs (push 49041037167, pull_request 49041067705): lint, typecheck (new job), test-backend, test-frontend, build, bundle-budget all pass; re-verified green after the docs proof commit on runs 49041210887 / 49041215651 at head 1d194d4, and again at the final head 73c0ce7 on runs 49041395218 / 49041398682. Vercel fails as documented: deployment dpl_2v5pR2G8BJzUQxjDKehWYQxGVhP7 for commit c6f23ce is ERROR before build with the Hobby cron message, so no preview URL exists (BLOCKERS.md; vercel.json diff vs 0feb655 empty). Pre-push preflight exact: PASSED (8 steps) in 64.2s — check 0 errors 0 warnings, legacy frontend 4/4, apps/web 27/27, backend 74/74, legacy build, apps/web build, budgets ok (JS gzip 79829 / CSS gzip 9605). PR opened unmerged per phase instructions.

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

## PR 6 (Phase 6, commits 097-108)

Base: `lean-down/phase-05-sveltekit` <- `lean-down/phase-06-cutover`. This phase deletes the legacy
React app. Cutover exception 3.1 applies to 098 (flatten/delete), 099 (lockfile) and 100 (wiring); the
commit bodies say so. Same hash convention as earlier phases: filled in by the following commit.

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 097 | f357667 | build(lean-down): point Vercel build/root config at the SvelteKit app | PASS - adapter-vercel build green locally, 115-entry output tree recorded (see below). Vercel preview impossible (cron). |
| 098 | aeb010a | refactor(lean-down): flatten the SvelteKit app to the repo root, delete the React app (exception 3.1) | PASS - typecheck 0/0, frontend 28/28, backend 74/74, lint clean, build green, JS 61642 / CSS 9646 gzip |
| 099 | 4b835b8 | chore(lean-down): regenerate one clean root lockfile, drop the React/GSAP deps (exception 3.1) | PASS - fresh npm install + npm ci (304 packages), zero react/gsap/lucide/terser/plugin-react entries, preflight 6 steps 68.9s |
| 100 | 212ba41 | chore(lean-down): consolidate root scripts, CI jobs and preflight into the final gate set (exception 3.1) | PASS - preflight 6 steps 73.0s, no gate dropped (mapping below) |
| 101 | 6b5f696 | docs(lean-down): rewrite README architecture for the SvelteKit root app | PASS - names/commands match the tree; env names only |
| 102 | 748f268 | docs(lean-down): rewrite AGENTS.md architecture for SvelteKit, drop React/GSAP guidance | PASS - brand/palette/typography/radii/motion values kept verbatim |
| 103 | 13dd2c6 | docs(lean-down): verify demo mode end-to-end on a local production preview | PASS - real routes behind a fake Supabase REST, 3 boards / 12 rows / 4 covers / 10 posters, 0 console errors, no 390px overflow |
| 104 | 34c8265 | test(lean-down): add the e2e-smoke job, Playwright against the built preview | PASS - 2/2 local (18.6s), preflight 7 steps 70.7s, CI job uploads test-results always |
| 105 | 147a618 | ci(lean-down): add the security job (audit with per-advisory acceptance + gitleaks) | PASS - 0 unaccepted high/critical, 1 accepted by id (BLOCKERS), gitleaks 155 commits no leaks |
| 106 | 5222e33 | chore(lean-down): set bundle budgets at current + 15%, inside the section 8 ceilings | PASS - JS 61642 vs 70900, CSS 9639 vs 11100 |
| 107 | 433d8e9 | ci(lean-down): prove the cron route in the built output, not just in a preview | PASS - build asserts 4 API routes in .vercel/output, preview health 200 / cron 401/405, local-equivalent evidence |
| 108 | (this docs commit) | docs(lean-down): phase-6 measurement, cutover ledger, open PR 6 | PASS - final preflight 8 steps 67.8s (see below) |
| fix | 13fb48d | fix(lean-down): scope Tailwind sources to the app, tighten the CSS budget | PASS - CSS 9639 -> 9398 gzip, captures unchanged, budget 10810 |
| fix | 942b694 | fix(lean-down): sol-loop round-1 (blocker text, fail-closed audit, env ignores, route tests) | PASS - typecheck 0/0, frontend 33/33, backend 74/74, security fail-closed verified |
| fix | 2e5d618 | fix(lean-down): sol-loop round-2 nits (ledger record, delegate test depth) | PASS - typecheck 0/0, frontend 34/34, backend 74/74 |
| fix | e41aea1 | docs(lean-down): reconcile the backend LOC total in the phase ledger | PASS - numbers reconcile with measure.mjs |
| fix | cd8338c | docs(lean-down): record PR 6, CI runs and the inherited Vercel rejection | PASS - docs + artifact action bump; CI green on the same eight jobs |

097 details: root `vercel.json` pinned the build to the SvelteKit app before the flatten
(`installCommand: npm ci && npm --prefix apps/web ci`, `buildCommand: npm --prefix apps/web run build`,
`outputDirectory: apps/web/.vercel/output`), added the security headers that had been preview-only in
Phase 5, and left the `*/15` cron block and the schema untouched. Local proof: adapter-vercel build
green, output tree in `artifacts/phase6-097-vercel-output.txt` (115 entries: `functions/![-]/catchall.func`,
`static/`, `config.json`). Vercel cannot build any commit of this repo while the Hobby cron limit
rejects it (BLOCKERS entries 1 and 3), so 097 is proven locally and superseded at 098 by the root
config: `framework: sveltekit`, `installCommand: npm ci`, same cron, same headers.

098 details: tree move with `git mv` (apps/web/src -> src, static, svelte.config.js, vite.config.ts,
tsconfig.json), legacy React deleted (src/App.jsx + 13 components/hooks/services, index.html,
vite.config.js, vitest.config.js, the two JSX tests, public/ with its unreferenced icons sprite), apps/web
removed entirely. `api/` stays the single backend implementation and is now reached through four
SvelteKit routes (`src/routes/api/{health,trending,cron/ingest,admin/cover-override}/+server.ts`); the
two Web-Response handlers are called directly, the two Node-style handlers get a 20-line req/res shim
(`src/lib/server/node-handler.ts`). Runtime note: health/trending no longer declare `runtime: "edge"`,
because mixed runtimes make adapter-vercel emit symlinked function bundles and this checkout cannot
create symlinks (EPERM, no Developer Mode); they run on the app's `nodejs22.x` function, and restoring
edge is one `export const config` per route once deployments are unblocked. `scripts/build.mjs` is
`vite build` plus a Windows-only junction fallback for those per-route function links (no-op on Linux
and CI). `scripts/measure.mjs` now reads `.svelte-kit/output/client`, `scripts/screenshots.mjs` captures
the root app, eslint/.gitignore/CI point at the root toolchain. Backend tests no longer import the
deleted `src/services/trendingApi.js`: the frontend-normalization assertions moved to
`src/lib/trending-api.test.ts`, and a payload-level 4/4/4 source distribution test keeps the backend
suite at 74 while the frontend suite grows to 28. Gates: typecheck 0 errors 0 warnings, frontend 28/28,
backend 74/74, lint clean, build green, JS 61642 / CSS 9646 gzip.

099 details: `node_modules` and `package-lock.json` deleted, `npm install` (1m, 304 packages) wrote a
fresh lock, `npm ci` (21s, 304 packages) proved it installs clean. No react, react-dom, gsap,
lucide-react, terser, @vitejs/plugin-react, @types/react, @types/react-dom, @testing-library/react or
the React eslint plugins appear in package.json or the lock; a grep over shipped sources (src, scripts,
backend, api) only matches the historical "React baseline" constant name in `scripts/measure.mjs`.
Backend deps kept: @supabase/supabase-js, ioredis, zod; playwright/jsdom kept for tests and captures.
Top-level deps at this commit: 3 runtime + 17 dev = 20. Preflight 6 steps PASSED in 68.9s.

100 details: script names now match CI and preflight job names (`test-backend`, `test-frontend`), and
the workflow header and preflight header document the final gate list: lint, typecheck, test-backend,
test-frontend, build, bundle-budget, then e2e-smoke (104) and security (105). Nothing from the
pre-cutover gate set was dropped: legacy lint -> lint, apps/web typecheck -> typecheck, legacy frontend
4 tests -> superseded by test-frontend, apps/web 27 tests -> test-frontend (28), backend 74 ->
test-backend (74), legacy build + apps/web build -> one production build, measure+budgets ->
bundle-budget. Preflight PASSED 6 steps in 73.0s.

103 details: production build served by `vite preview` with the real SvelteKit routes in front of a
fake Supabase REST endpoint that returns the frozen demo snapshot (no page-level interception, so the
app fetched through the actual server route). Endpoints: `/api/trending` 200 `{status:"ok",mode:"demo",
books:11}`, `/api/health` 200 ok with the last completed run, `/api/cron/ingest` 401 without a secret
and with a wrong bearer. Rendered at 1440x900 and 390x844: 3 boards, 12 rows, 4 cover images and 10
poster fallbacks (three demo books given a local cover URL so both paths render), DEMO DATA banner,
0 console errors, 0 page errors, `scrollWidth == innerWidth` at both widths. Warming state (zero rows
from the fake REST) renders the warming banner plus three empty boards and no Book of the Week or
convergence section; the only console entry is the browser's own 503 log for the poll. Evidence:
`docs/phase6-demo-verification.md`, `artifacts/phase6-{demo,warming}-{1440x900,390x844}.png`.

104 details: `playwright.config.ts` (chromium, projects desktop 1440x900 and mobile 390x844, trace and
screenshot on failure, webServer = `npm run preview` on 4173) and `tests/e2e/smoke.spec.ts` (intercepts
`/api/trending` with the frozen fixture, asserts three `role="table"` boards with their platform
headings, 12 board rows, no horizontal overflow, and fails on any console or page error; attaches a
full-page screenshot per project). CI job `e2e-smoke`: npm ci, `npx playwright install --with-deps
chromium`, build, suite, `actions/upload-artifact` with `if: always()` so failures and UI PR runs keep
`test-results/`; 15-minute timeout, no secrets, no network beyond the fixture. Local: 2 passed (18.6s,
9.4s inside preflight). Preflight now 7 steps, PASSED in 70.7s.

105 details: `scripts/security.mjs` is the gate and the CI job runs the same command. Audit: parses
`npm audit --json`, fails on any high/critical advisory that is not accepted by GHSA id (acceptance is
per advisory, so a new advisory in an accepted package still fails). Findings handled without --force:
vitest 3.2.7 -> 5.1.2 (peers accept the installed vite 6.4.6 and jsdom) clears the two critical
tinypool advisories and @vitest/mocker, frontend suite still 28/28; `overrides: { tar: ^8.1.8 }`
clears the high transitive tar advisory coming through @vercel/nft, production build still green; one
high stays accepted by id with its reason (@sveltejs/kit <3 form-data DoS, fix requires kit 3 + Vite 8
+ TypeScript 6, BLOCKERS entry 4). Secrets: gitleaks v8.30.1, pinned download in CI with
`GITLEAKS_BIN`, locally PATH or `artifacts/bin`; `.gitleaks.toml` extends the default rules, excludes
generated/vendored paths and allowlists two test-double literals. Local output: 1 accepted advisory,
0 unaccepted, "155 commits scanned, no leaks found".

106 details: budgets set to the tighter of the section 8 ceiling and current + 15%. Section 8 ceilings
are JS <= 122880 B and CSS <= 20480 B gzip; measured 61642 and 9639, so JS 70900 and CSS 11100 (later
10810 after the Tailwind scope fix, see 13fb48d). Rationale recorded in the commit: Phases 7 to 9 add
detail, search and watchlist, so a 0% budget would fail on the first feature; measure.mjs keeps its own
+5% slack, which is the "fail on more than 5% regression over the phase-start budget" rule. The enforced
ceiling is therefore budget * 1.05, i.e. about +20.75% over the measured bytes (JS 74445 B, CSS 11351 B),
while the section 8 ceilings (122880 / 20480) stay the product targets a later phase must not cross.

107 details: the built output is the proof. `.vercel/output/config.json` routes
`^/api/cron/ingest/?(?:/__data.json)?$` to `/api/cron/ingest` (plus trending, health and the admin
route ahead of the catchall), `.vercel/output/functions/api/cron/ingest.func/.vc-config.json` declares
`nodejs22.x` + `Nodejs` launcher + `sveltekit 2.70.4`, the server manifest lists `api/cron/ingest`, and
`vercel.json` still declares the `*/15` schedule. `scripts/verify-vercel-output.mjs` asserts all of
that and runs at the end of `npm run build`, so CI and Vercel fail on a build that loses the cron
function; local run prints "vercel output OK: 4 API routes wired to real functions, server manifest
lists them, cron */15 unchanged". Preview responses from the unchanged handlers: health 200 with
snapshot and last run, cron 401 without a secret, 401 with a wrong bearer, 405 on PUT, trending 200
demo/11 books. Honest caveat: on this Windows checkout the per-route function directories are junctions,
so the handler path inside `.vc-config.json` is a Windows-formed relative path that does not resolve
(`cronHandlerResolves: false` in `artifacts/phase6-107-cron-proof.json`); Vercel and CI build on Linux,
where the relative form resolves, and the verify step runs there. Hosted proof is impossible this phase
(BLOCKERS entry 5). Docs: `docs/phase6-cron-health-proof.md`.

108 MEASUREMENT (honest, same methods both ends; LOC = split-line count as scripts/measure.mjs counts,
bundle = gzipSync over every shipped .js/.css of the client output):

- Frontend (`src/`, all files incl. tests): 45 files, 3338 LOC. Phase 0 baseline: 21 files, 3398 LOC.
  Delta -60 LOC (-1.8%). Production-only (no `*.test.ts`, no `lib/testing/`): 35 files, 2582 LOC
  against the legacy production surface of about 2118 LOC, i.e. +464 (+21.9%). TARGET >=35% below
  baseline (<=2208 LOC): MISSED, on both the total (3338) and the production measure (2582). Why:
  the SvelteKit port carries TypeScript types for the envelope and the store, the four API route
  delegates plus the req/res shim (`src/routes/api/*`, `src/lib/server/node-handler.ts`, ~110 LOC) that
  did not exist as app code before, Svelte 5 markup overhead in 18 components, and 10 test files / 756
  LOC instead of the legacy 2 test files. No formatting or test deletion was used to move the number.
- Backend (`api/` + `backend/`): 45 files, 3758 LOC (production 30 files / 2533 LOC, tests 15 files /
  1225 LOC). Phase 0: 30 files / 2884 LOC with ~350 test LOC, so production is 2533 vs 2534 (-1 LOC,
  unchanged) and the growth is tests (+874 LOC, the characterization/pinning suites Phase 4 added).
- Total code LOC: 7096 vs 6282 (+814, +13.0%), entirely from the frontend port and the added tests.
- Dependencies: 3 runtime + 18 dev = 21 direct, against the Phase 0 count of 19 (10 prod + 9 dev).
  Composition changed completely: react, react-dom, lucide-react, @vitejs/plugin-react, @types/react*,
  @testing-library/react, the React eslint plugins, vite 8 + vitest 3 are gone; @sveltejs/kit, svelte,
  svelte-check, adapter-vercel, vite-plugin-svelte, @tailwindcss/vite, @testing-library/svelte,
  typescript and @playwright/test are in. Lockfile: one at the root, 380 resolved packages.
- Bundle gzip: JS 61642 B vs React baseline 79829 B (-18187 B, -22.8%); CSS 9398 B vs 9562 B (-164 B,
  -1.7%; Phase 5 measured 9223 before the root move, the 175 B delta is Tailwind scanning src/ instead
  of apps/web/src/). Section 8 ceilings: JS 61642 / 122880 (50%), CSS 9398 / 20480 (46%). Budgets held:
  ../../budgets.json = JS 70900 / CSS 10810, both inside their ceilings. Builds vary by a few bytes
  between runs (hashes), so the same figures show up as 61642-61646 in different logs.

Final preflight at commit 108 (exact step list, run after the last code commit before the review):
PASSED (8 steps) in 67.8s - 1 lint clean; 2 typecheck 0 errors 0 warnings
(`svelte-check --fail-on-warnings`); 3 test-backend 74/74; 4 test-frontend 28/28; 5 build green incl.
"vercel output OK: 4 API routes ..."; 6 bundle-budget ok (JS 61646 vs 70900, CSS 9398 vs 10810, +5%
slack); 7 e2e-smoke 2 passed (9.4s); 8 security 1 accepted / 0 unaccepted, gitleaks clean.

Post-fix preflight (after the sol-loop fix commit, same 8 steps): PASSED in 91.9s - lint clean,
typecheck 0/0, backend 74/74, frontend 34/34 (28 UI/fixture tests plus 6 API-route delegate tests),
build with the cron-route verification, budgets JS 61650 / CSS 9398, e2e 2/2, security 1 accepted /
0 unaccepted + gitleaks clean.

Screenshots (local production preview, frozen fixture): `artifacts/phase6-after-{1440x900,390x844}.png`
against the Phase 5 legacy captures `artifacts/phase5-legacy-{1440x900,390x844}.png`; both viewed, same
sections, same banners, same poster fallbacks, no 390px overflow. Demo-mode state captures and endpoint
tables are in `docs/phase6-demo-verification.md`.

Sol-loop round 1 (session default model) CHANGES with 3 should and 6 nit findings; all nine addressed in the fix commit. S1 BLOCKERS.md Phase 6 entries were written through a PowerShell double-quoted here-string, so inline-code starting with n/v/t/a became control characters (`\n`, `\v`, `\t`, `\a`): both entries rewritten, and the file now scans with zero bytes below 0x20 outside tab/CR/LF. S2 the audit half of scripts/security.mjs could pass vacuously when `npm audit --json` exited 1 with parseable JSON (registry outage): it now fails unless the report has a vulnerabilities object and no error, verified with `npm_config_registry=http://127.0.0.1:1` -> "refusing to pass vacuously", exit 1. S3 the cutover .gitignore lost `*.local` and never ignored `.env`, while the README tells people to create one: `.env`, `.env.*`, `*.local` are ignored with `!.env.example` kept. S4 the 405 row in docs/phase6-cron-health-proof.md is now labelled as SvelteKit's method guard (routing only) and the `.vc-config.json` handler path is described as a Windows-formed relative path rather than "absolute". S5 README lists e2e-smoke/security/verify-output, drops the "once those jobs land" clause and documents the gitleaks prerequisite. S6 the cutover's only new server seam had no automated test: `src/routes/api/api-routes.test.ts` drives the four `+server` delegates directly and asserts the handler bodies and headers (cron 401 without and with a wrong bearer, admin 401, health/trending JSON + cache-control + x-bookpulse-runtime), frontend suite 28 -> 33. S7 the demo distribution test now derives from `buildDemoReadModel()` instead of re-reading the frozen fixture. S8 the ledger states the enforced ceiling (budget * 1.05, about +20.75% over today) next to the section 8 targets. S9 the route comments say the `x-bookpulse-runtime: edge` header is parity and not an ops signal, and that restoring the edge runtime belongs where the split output can be verified. No round 2 behaviour change beyond these; checks re-run before push.


PR 6 proof: https://github.com/not-wowmagic/BookPulse/pull/21 (base `lean-down/phase-05-sveltekit`, head
`lean-down/phase-06-cutover`). Repo CI green on both runs at head e41aea1: push 49050390170 and
pull_request 49050400663, each with all eight jobs passing (lint, typecheck, test-backend,
test-frontend, build, bundle-budget, e2e-smoke, security). The e2e-smoke job uploaded its
`test-results/` artifact on the same run, which is the reviewable visual evidence for this PR. Vercel
fails as documented and not for any new reason: deployments dpl_AveBdwnRva9NSh9rkRcES6s7n5hi and
dpl_74MFnp1CdausEJUJrPCXYe6kMcfu for e41aea1 are ERROR before any build step with "Hobby accounts are
limited to daily cron jobs. This cron expression (*/15 * * * *) would run more than once per day",
and `git diff 85bf3e3..e41aea1 -- vercel.json` shows only framework/installCommand/headers added around
the unchanged cron block, so no preview URL exists (BLOCKERS entry 5). Pre-push preflight at that exact
head: PASSED (8 steps) in 93.4s - lint clean, typecheck 0/0, backend 74/74, frontend 34/34, build with
"vercel output OK: 4 API routes ...", budgets JS 61637 / CSS 9398, e2e 2/2, security 1 accepted /
0 unaccepted + gitleaks clean. Sol-loop: 3 rounds on the session default model (round 1 CHANGES with 3
should + 6 nit, round 2 APPROVE with 2 nit, round 3 APPROVE), all findings fixed in 942b694, 2e5d618
and e41aea1. The PR head after the docs commits is cd8338c, where the same eight jobs are green again on
push 49050592465 and pull_request 49050596125. PR opened unmerged per phase instructions.

## PR 7 (Phase 7, commits 109-122)

Base: `lean-down/phase-06-cutover` <- `lean-down/phase-07-honest-fields`. Replace fake UI fields with real, traceable data (data-honesty law, section 7): every field traces to exactly one source, unknown hides. Same hash convention: filled in following commit.

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 109 | 0e60814 | feat(lean-down): migration books.is_ph_author + genre, additive and reversible | PASS — honestFields migration test green via heavy gate (see below) |
| 110 | 3510a84 | feat(lean-down): curated PH-author list with provenance + idempotent backfill | PASS — 3 honestFields tests green; dry-run prints 8-name plan, no DB contacted (see below) |
| 111 | a87d106 | feat(lean-down): persist OpenLibrary subjects as genre at ingest | PASS — honestFields+openLibrary+repositories+ingestPartial 32/32 via heavy gate (see below) |
| 112 | a5bd116 | feat(lean-down): read model publishes genre + isPHAuthor (fixture contract change) | PASS — 26/26 incl. amended fixture deep-equal via heavy gate (see below) |
| 113 | 6333809 | feat(lean-down): derive isTrending (score>=80 and scoreChange>0) | PASS — 11/11 incl. boundary tests (see below; heavy stdout lost, direct node) |
| 114 | ad06702 | feat(lean-down): firstSeenBySource from source_mentions earliest capture | PASS — 29/29 + ingest publish assertion (see below) |
| 115 | 1ad4480 | feat(lean-down): read-edge vibe from explicit genre map | PASS — 15/15 incl. read-edge no-mutation test (see below) |
| 116 | bc0c002 | feat(lean-down): read-edge buySearchUrls for Shopee/Lazada/Fully Booked search | PASS — 14/14 incl. encoding/order/no-# tests (see below) |
| 117 | aa6362a | test(lean-down): contract matrix one per honest field | PASS — backend 12/12 honestFields + frontend trending-api 7/7 (see below) |
| 118 | fdc2036 | feat(lean-down): PH + Trending badges only from real fields | PASS — TrendingBoard tests + typecheck 0/0 (see below) |
| 119 | a8fa1d8 | feat(lean-down): genre + vibe text only when non-null | PASS — TrendingBoard 8/8 (see below) |
| 120 | ab1bab7 | feat(lean-down): SpreadTimeline only with 2+ first-seen sources | PASS — board + spread-timeline tests 14/14 (see below) |
| 121 | 45cf9e4 | feat(lean-down): buy links only from buySearchUrls, 44px retailer search | PASS — TrendingBoard 10/10 + typecheck 0/0 (see below) |
| 122 | c966bb6 | docs(lean-down): honesty table, screenshots, open PR 7 | PASS — preflight green (see below); sol-loop before push |
| fix | b327f22 | fix(lean-down): sol-loop round-1 (firstSeen pagination, backfill normalized match, duplicate index) | PASS — preflight green post-fix (see below) |
| fix2 | 3c4de08 | fix(lean-down): sol-loop round-2 nits (backfill pagination, ledger 109 line) | PASS — honestFields green (see below) |
| fix3 | 99f26f3 | fix(lean-down): sol-loop round-3 nit (stable backfill pagination order) | PASS — final preflight green (see below) |

109 details: `supabase/migrations/202608270002_phase7_honest_fields.sql` adds `books.is_ph_author boolean not null default false` and `books.genre text` (null default). The 114 earliest-capture read is served by the existing `(canonical_key, source, captured_at)` unique index from 202608270001 (an index added here in the first cut was removed as a duplicate in the sol-loop fix). Reverse is documented in the migration header (drop both columns); the up migration contains no drop. No DB was contacted (no credentials in this checkout).

110 details: `backend/data/phAuthors.js` exports 8 curated entries (Budjette Tan, Patricia Evangelista, Miguel Syjuco, F. Sionil José, Nick Joaquin, Carlos Bulosan, Bienvenido N. Santos, N.V.M. Gonzalez), each with `source` and `citation` fields; `isPhilippineAuthor` matches on a normalized key and defaults false for absent names (Carl Cervantes and Rebecca Yarros pinned false). `backend/scripts/backfillPhAuthors.js` is idempotent (only sets true for curated names) and dry-runs without credentials: this checkout has no `.env` and no `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_ANON_KEY` in env (BLOCKERS.md Phase 7 entry), so dry-run evidence is the printed 8-name plan with `updated: 0`; the owner runs it for real after applying 109. One fix during 110: backfill plan dedupe kept the last-seen casing, now keeps first-seen.

111 details: search now requests `subject`; `extractGenre` (lookup.js) takes the first normalized subject from the search doc, falling back to work-payload subjects, else null. `genre` threads through verify (all resolution paths, including Google/Firecrawl fallbacks which keep the OpenLibrary subject), the resolve seam and its cache envelope (manual override and the unavailable shape carry `genre: null`), ingest enrichment, and `upsertBooks` (`books.genre`). Behavior-additive: cover resolution order unchanged. Tests: pure extraction (present/absent/work-fallback), resolve without subject yields null and the search URL contains `subject`, openLibrary miss asserts `genre: "Fantasy fiction"`, unavailable shape gains `genre: null`, repositories row gains `genre`. Heavy-claim stdout stopped reaching the shell mid-phase (blank output, exit 0); evidence from this commit on is captured to `artifacts/heavy-out.txt` by `artifacts/heavy-run.mjs` (gitignored) under the same claim.

112 details: ingest sets `isPHAuthor` from the curated list (verified author) and `upsertBooks` persists `is_ph_author`; `normalizeBookForReadModel` publishes `genre` (null when absent) and `isPHAuthor` (false when absent). Fixture decision: the 005 fixture is deliberately amended in place (not a v2 side-fixture) so one frozen response stays canonical; the change is additive only (22 inserted lines: `genre: null`, `isPHAuthor` per curated demo authors Trese/Some People Need Killing true, rest false), every 005 value unchanged, regenerated by a throwaway script (`artifacts/gen-fixture.mjs`, gitignored) driving the real pipeline seams. Frontend payload type gains required `genre`/`isPHAuthor`; its fixture field list updated to match. Both fixture tests (backend exact-key + deep-equal, frontend lossless parse) updated to the new key set and stay meaningful.

113 details: `deriveIsTrending` (backend/core/trendingFlag.js) is the single documented rule `trendScore >= 80 AND scoreChange > 0`, null/absent change never trending; `normalizeBookForReadModel` publishes `isTrending`. Fixture regenerated additively (`isTrending: false` on all 11 demo books, whose scoreChange is null). Boundary tests pin 80-exact/true, 80+0/false, 79/false, null/false. Heavy-queue deviation: from mid-113 the OpenChamber heavy helper's stdout stopped reaching the shell entirely (wait ticket lines, claim child output, even `status --json` redirected to a file all blank; queue clogged with orphaned reservations whose ticket IDs were in the lost output). Distinct attempts: direct claim, file-capturing runner, status polling, wait-to-file loop, blocking run. Per blocker protocol the nearest default was used for this light test run: direct `node --test` (11/11). Heavy is retried before preflight; if still broken, preflight evidence states so plainly.

114 details: `backend/core/firstSeen.js` shapes earliest-capture-per-source from `source_mentions` rows (invalid rows ignored); `getFirstSeenBySource` queries history (109 index supports it); ingest merges history with the just-written mention rows earliest-wins and publishes `firstSeenBySource` (null when a book has no captures). The read path stays snapshot-only (no per-request DB query). Tests: pure shaping at 0/1/2+ sources, repository query shape, ingest publish carries a firstSeen entry per book source; fixture regenerated additively. Fake-Supabase harnesses gained `.in`/`.order` (additive test-double change).

115 details: `backend/core/vibe.js` holds the explicit normalized genre-to-vibe map (22 keys: fantasy/sci-fi/romance/thriller/mystery/horror/historical/adventure/young-adult families); unmapped or absent genres give null. `buildTrendingResponse` (api/trending.js) applies it at the read edge over a spread copy, so the stored payload is never mutated and older snapshots without `genre` serve `vibe: null`. Fixture regenerated additively (`vibe: null` on all demo books, genre stub is null). Frontend payload type gains required `vibe: string | null`.

116 details: `backend/core/buySearchUrls.js` builds stable-ordered `{shopee, lazada, fullyBooked}` search URLs (`shopee.ph/search?keyword=`, `lazada.com.ph/catalog/?q=`, `fullybookedonline.com/search?q=`) from whitespace-collapsed title + author via `encodeURIComponent`; no affiliate params, no `#` anywhere. Applied at the same read edge as vibe in `buildTrendingResponse` (present whenever title/author exist, genre-independent). Fixture regenerated additively. Frontend payload type gains required `buySearchUrls`.

117 details: a single matrix test drives publish normalization plus the read edge for one present-when-real and one null/false-when-not book across genre, vibe, isPHAuthor, isTrending, firstSeenBySource and buySearchUrls (buy URLs present in both halves, since they derive from title+author which always exist). The frontend lossless-fixture test now also asserts the six new fields round-trip per book. Per-field unit tests from 109-116 remain as the finer pins.

118 details: BookRow PH badge renders only when `isPHAuthor` is true (flag glyph kept as content, with sr-only "Filipino author" text instead of an aria-label on a bare span); the mobile zap and desktop status pill now read `isTrending` instead of the never-set legacy `trending` optional, which is deleted from the type (all 12 fixture rows read Steady). Purpose (antislop R-31): the PH flag is a scan signal for the Philippines-first audience, shown only for curated authors; the Trending pill is a derived status, shown only when the 113 rule fires. Tests: fixture rows carry exactly 2 PH badges (Trese, Some People Need Killing) and zero Trending pills; a synthetic pair proves present/hidden both ways. `book-data.test.ts` factory gained the new required-field defaults (typecheck). Antislop during-mode with the existing Brutalist Signal direction; no palette/type/motion changes.

119 details: the author-line suffix is now one span rendered only when genre/vibe parts exist (`sanitize`d, empty filtered), joined with " · "; the old unconditional genre span left a dangling separator on every demo row, and vibe was previously unsanitized. Svelte trims leading whitespace in repeated inline spans, so the join is a single string (first attempt with `{#each}` lost a space before the second separator; test caught it). Tests: fixture rows have no `Author ·` remnant; synthetic genre+vibe renders `Budjette Tan · Fantasy fiction · Fantasy`.

120 details: `src/lib/spread-timeline.ts` derives Day-0-relative parts from `firstSeenBySource` (sorted, invalid timestamps dropped, fewer than 2 usable sources yields nothing); BookRow renders the `Spread:` line only when at least two parts exist. Purpose (R-31): the line answers "where did this break first, and how far behind was the next platform", which a single-source row cannot honestly show. Tests: pure module (0/1/2 sources, relative days, invalid dates) and board-level (exactly the 2 Fourth Wing rows carry it in the fixture, Trese does not).

121 details: each row renders a "Search on" group (Shopee / Lazada / Fully Booked) built only from `buySearchUrls`, filtered to `https://` destinations so a malformed payload cannot inject a non-https href; links open in a new tab with `noopener noreferrer`, carry per-retailer accessible names ("Search for X by Y on Shopee"), and are `min-h-11` (44px) with the global focus-visible rule. No `#` hrefs exist (test asserts per link). Purpose (R-31): the row's one outward action is finding the book for sale, labelled by retailer rather than a generic "buy" claim, since these are search pages, not product pages. Antislop delivery notes for 118-121: no em dashes in added copy, no new colors/motion (existing Brutalist Signal tokens and transitions), text labels accompany every badge/link (never color alone), links wrap on mobile.

122 details: honesty table (the section 7 law, field by field):

| Field | Source of truth | Test |
|---|---|---|
| genre | First normalized OpenLibrary subject, persisted to `books.genre` at ingest (111) | extraction + resolve-absent tests; 117 matrix |
| vibe | Deterministic genre-to-vibe map at the read edge (115); unknown gives null | deriveVibe + read-edge test; 117 matrix |
| isPHAuthor | Curated list with per-name provenance, persisted to `books.is_ph_author` (110, 112) | list/backfill tests; fixture flags; board badge test |
| isTrending | `trendScore >= 80 AND scoreChange > 0` at publish (113) | boundary tests; 117 matrix; board pill test |
| firstSeenBySource | Earliest `source_mentions` capture per source, merged at ingest (114) | shaping + repository + ingest-publish tests; 117 matrix |
| SpreadTimeline (UI) | `firstSeenBySource` with 2+ sources, Day-0 relative (120) | spread-timeline unit tests; board test |
| buySearchUrls | Title+author retailer search URLs at the read edge (116) | encoding/order/no-# tests; 117 matrix; board links test |

Screenshots (local production preview, port 4199; frozen fixture): `artifacts/phase7-after-{1440x900,390x844}.png` full pages plus board crops `artifacts/phase7-after-{1440x900,390x844}-board.png`; present-state variants (synthetic fixture with genre/vibe/isTrending set, labelled as such): `artifacts/phase7-present-{1440x900,390x844}.png` and `-board.png` crops. Viewed: after-1440 crop (Spread line, SEARCH ON pills, STEADY pills, no genre suffix on null-genre rows), present-1440 crop (genre/vibe suffix, TRENDING pill), present-390 crop (buy pills stack at 44px each in the narrow title cell; measured overflow 0 at both widths, 0 console/page errors in capture runs). Buy-link click-through is covered by unit assertions (href/target/rel/44px class per link); external navigation itself was not exercised from this sandbox.

Final preflight at this tree (exact, via heavy claim): PASSED (8 steps) in 96.3s - lint clean; typecheck 0/0; backend 87/87 (74 pre-existing + 13 new); frontend 44/44 (34 + 10); build green incl. vercel-output check; budgets JS gzip 62292 vs 70900, CSS 9440 vs 10810 (budgets.json untouched, inside section 8 ceilings); e2e-smoke 2/2; security 1 accepted / 0 unaccepted + gitleaks clean. Two environment notes: (1) the first preflight attempt failed only at e2e-smoke because port 4173 on this machine is held by an unrelated local app (the failure snapshot showed a different product entirely); rerun with `E2E_PORT=4199` passed all 8 steps, and CI runs on its own runner. (2) Heavy-claim stdout through PowerShell was intermittently lost mid-phase (113); from the preflight on, claims were driven by a Node orchestrator (`artifacts/heavy-do.mjs`, gitignored) spawning the official heavy CLI with captured pipes, so every build/preflight/screenshot run above was queue-gated; light test iterations in 113-121 ran as direct `node --test`/`vitest` between claims.

Measurement at 122 (same methods): frontend 47 files / 3583 LOC (Phase 6: 3338; +245 honest-fields UI, pure modules and tests), backend 52 files / 4415 LOC (Phase 6: 3758; +657 pipeline/core/scripts/tests). JS gzip 62292 (Phase 6: 61637, +655 for badges/timeline/buy-links), CSS 9440 (9398, +42).

Phase 8 risks: (1) Endpoint contract: vibe and buySearchUrls are derived in `api/trending.js` only; a detail route must reuse `deriveVibe`/`buildBuySearchUrls` from `backend/core/` or the derivations will drift between list and detail. (2) Series aggregates: `firstSeenBySource` stores only the earliest capture per source; the 7-day chart needs a `source_mentions` time-series read (the existing `(canonical_key, source, captured_at)` unique index from 202608270001 supports per-source series) plus a decision on bucketing in PHT vs UTC. (3) Cache headers: `/api/trending` serves `s-maxage=30, stale-while-revalidate=120`; detail/series endpoints need their own cache decision, and any per-book response must not cache a derived vibe against a genre that a later ingest replaces without revalidation.

Sol-loop round 1 (session default model) CHANGES with 1 blocker, 1 should, 3 nits; all fixed in the fix commit: S1 `getFirstSeenBySource` now paginates (1000-row pages, stable `(captured_at, id)` order) so a response cap can no longer truncate history and fabricate first-seen values; regression test simulates 1505 rows where the second source's earliest sits past page one. S2 backfill fetches distinct DB author strings, filters through the normalized predicate, and updates by DB-exact spellings (test pins unaccented/casing variants). S3 unused `firstSeenBySourceFor` deleted. S4 duplicate index removed from the 109 migration (202608270001 already indexes the same columns); ledger/Phase 8 risk text corrected accordingly. S5 BLOCKERS.md now states the deploy ordering (migration, then deploy, then backfill). Post-fix preflight: PASSED (8 steps) in 85.2s - backend 89/89 (87 + 2 sol-loop regression tests), frontend 44/44, JS gzip 62289, CSS 9440, e2e 2/2 on E2E_PORT=4199, security clean.

Sol-loop round 2 (session default model) APPROVE with 2 nits, both fixed in fix2: S6 backfill author fetch now paginates in 1000-row pages (same cap pattern as S1); S7 the 109-details ledger line amended to match the fixed migration.

Sol-loop round 3 (session default model) APPROVE with 1 nit (S8: backfill pagination lacked a stable order, fake ignored range bounds), fixed in fix3 without a further round per the loop budget (nit-only): page query orders by `canonical_key`, and the S2 test fake is range-aware over 1006 authors with curated spellings past page one. Final preflight after fix3: PASSED (8 steps) in 106.3s - lint clean, typecheck 0/0, backend 89/89, frontend 44/44, build with vercel-output check, budgets JS 62289 / CSS 9440, e2e 2/2 (E2E_PORT=4199), security clean.

PR 7 proof: https://github.com/not-wowmagic/BookPulse/pull/22 (base `lean-down/phase-06-cutover`, head `lean-down/phase-07-honest-fields`). Repo CI green on both runs at head 99f26f3: push 49056180653 and pull_request 49056204744, each with all eight jobs passing (lint, typecheck, test-backend, test-frontend, build, bundle-budget, e2e-smoke, security) at the new head as well. Vercel fails as documented and not for any new reason: `git diff eb00f37..99f26f3 -- vercel.json` is empty (0 lines), so the deployment rejection is the inherited Hobby cron limit (BLOCKERS entries 1/3/5) and no preview URL exists. Babysit note: `pr-wait` returns blank exit 0 on this Windows checkout (known fcntl issue from earlier phases), so CI was verified with `gh pr checks` per job instead. PR opened unmerged per phase instructions; deploy order remains migration, then deploy, then backfill (BLOCKERS Phase 7 entry).

