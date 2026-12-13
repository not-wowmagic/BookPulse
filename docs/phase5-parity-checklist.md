# Phase 5 parity checklist (commit 095)

Every legacy surface in the React app is accounted for in `apps/web`. Legacy `src/` is
untouched by this phase; this file records row-by-row where each thing landed.

Fixture used for every visual/behavioral check: `backend/tests/fixtures/trendingDemoResponse.json`
(commit 005). Screenshots: `artifacts/phase5-legacy-{1440x900,390x844}.png` (legacy preview)
and `artifacts/phase5-new-{1440x900,390x844}.png` (apps/web preview), both viewed.

## Sections

| Legacy | New file | Parity evidence |
| --- | --- | --- |
| `src/App.jsx` shell, noise overlay, skip link, section order, ErrorBoundary wrappers | `apps/web/src/routes/+layout.svelte`, `+page.svelte`, `lib/components/SectionBoundary.svelte` | Same order (Hero, BookOfTheWeek, ConvergenceDetector, TrendingBoard, Features, DataProtocol, Footer); boundary fallback copy identical incl. TrendingBoard title/message; skeleton fallback 1:1 |
| `src/components/Navbar.jsx` | `lib/components/Navbar.svelte` | Reveal nav (y -80/800ms/delay 300/0px), scroll>60 swaps top 1.25rem→0.75rem + pill colors, LIVE SYNC dot, PH control dead with no handler (theme toggle deleted at 022, not reintroduced) |
| `src/components/Hero.jsx` | `lib/components/Hero.svelte` | Reveal delays 400/650/1150/1600/2000/2500, PHT-locked clock, "Waiting for first snapshot" fallback, CTA → `#trending-board`, meta line copy |
| `src/components/BookOfTheWeek.jsx` | `lib/components/BookOfTheWeek.svelte` | top-book null state, stats row, source badges, no links (detail routes are Phase 8) |
| `src/components/ConvergenceDetector.jsx` | `lib/components/ConvergenceDetector.svelte` | convergent filter, platformCount→score sort, 6-card cap, per-card Reveal stagger |
| `src/components/TrendingBoard.jsx` (board, rows, headers, banners) | `lib/components/TrendingBoard.svelte`, `PlatformBoard.svelte`, `BookRow.svelte` | single-DOM row (Phase 3), 7-column grid, 12 rows / 84 cells on the fixture, banner copy for demo/loading/warming/stale/error, empty-board card |
| `src/components/TrendingBoard.jsx` `PLATFORM_CONFIG` + `sanitize()` | `lib/platform-config.ts`, `lib/sanitize.ts` | labels/sublabels/stat keys/formatter pinned by tests; display sanitizer ported verbatim (still divergent from backend, BLOCKERS 065) |
| `src/components/VibeFilterBar.jsx` | `lib/components/VibeFilterBar.svelte` | aria-pressed pills, toggle-back-to-all behaviour, Reveal y12/0px |
| `src/components/Features.jsx` (3 cards) | `lib/components/Features.svelte`, `VelocityMap.svelte` | Shuffler 3s rotation + keyed `shuffler-in`, static Data Sources copy, velocity curve + IO stroke draw |
| `src/components/DataProtocol.jsx` | `lib/components/DataProtocol.svelte` | 3 stacked cards, list/listitem roles, `isolate` watermark paint order (Phase 3 f178e12) |
| `src/components/Footer.jsx` | `lib/components/Footer.svelte` | copy, 44px back-to-top with reduced-motion gate |
| `src/components/ErrorBoundary.jsx` | `lib/components/SectionBoundary.svelte`, `routes/+error.svelte` | branded fallback + Retry (boundary reset); route error page with real `href="/"` |
| `src/components/Reveal.jsx` | `lib/reveal-action.ts`, `lib/components/Reveal.svelte` | same arm/reveal/cleanup contract, 3 ported tests |
| `src/hooks/useBookData.js` | `lib/book-data.svelte.ts` | 60s interval, abort-on-unmount, stale-on-error, empty-books keeps data, filter narrows boards only, 6 tests |
| `src/services/trendingApi.js` | `lib/trending-api.ts`, `lib/trending-types.ts` | normalizer line-for-line, types mirror the fixture, 6 fixture tests |
| `src/data/books.js` (deleted Phase 1), `src/components/BookCover.jsx` | `lib/components/BookCover.svelte` | 1x1 pixel detection, poster fallback, lazy + alt + explicit size |
| `src/index.css` tokens | `apps/web/src/app.css` | verbatim token port (074) + fonts (075) |
| `src/components/BookCover.test.jsx`, `Reveal.test.jsx` (legacy tests) | `lib/components/BookCover.test.ts`, `lib/reveal-action.test.ts` | same assertions, ported |

## States

| State | Legacy behaviour | apps/web behaviour |
| --- | --- | --- |
| loading (first snapshot) | Suspense skeleton per lazy section | `SectionSkeleton` (role=status, "Loading section") for the data sections; board always renders with its loading banner so the skip target exists pre-hydration (091) |
| empty board | "No books match the current filter." | identical |
| empty feed | BookOfTheWeek/Convergence render null; Features threw into its ErrorBoundary (unhandled-data bug) | null/null; Features guards `{#if book}` and renders an empty shuffler card (documented divergence, 089) |
| demo | `DEMO DATA` + status copy | identical |
| stale | latest-known-good copy, data kept | identical |
| warming | "pipeline has not published its first snapshot yet" | identical |
| error | payload message or "Trend data is currently unavailable." | identical |
| section throw | branded ErrorBoundary card + Retry | `SectionBoundary` + Retry (boundary reset) |
| route 404 / uncaught | no route-level page existed (SPA) | branded `+error.svelte`, message from the router |

## Links and controls (all real, no dead hrefs)

| Control | Destination / behaviour |
| --- | --- |
| Skip link | `#trending-board` (section, `tabindex="-1"`, focused on activation; probe 091) |
| Navbar logo | `/` (was `#`, invalid; same destination via the client router) |
| Hero CTA | `#trending-board` |
| Vibe pills | in-page filter state, aria-pressed |
| PH control | dead in legacy (no handler) and kept dead, labelled, non-interactive behaviour unchanged |
| Footer back-to-top | `window.scrollTo`, reduced-motion aware |
| Section Retry | boundary reset |
| Book rows / badges | not links, as legacy (detail routes are Phase 8) |

## Verification summary

- apps/web: 27 tests / 7 files green; svelte-check strict 0 errors 0 warnings.
- Legacy gates unchanged and green: lint, 4/4 frontend tests, 74/74 backend tests, legacy build,
  bundle budget (JS gzip 79829 / CSS gzip 9605 within the +5% slack).
- Bundle: apps/web client JS 61662 B gzip vs React 79829 (-22.8%); CSS 9223 vs 9562 (-3.5%).
- Layout metrics equal to legacy at 1440x900 (7276px) and 390x844 (8074px), no horizontal scroll.

Signed: Phase 5 implementation session (worker), 2026-12-13.

## Web Interface Guidelines review (before PR)

Reviewed every apps/web Svelte/TS file against vercel-labs/web-interface-guidelines.
Clean on: icon-only buttons labelled (aria-label on back-to-top and section Retry), no div-onClick,
`<button>` for actions and `<a href>` for navigation, every img has alt + width/height + lazy,
decorative icons aria-hidden via the Icon component default, headings hierarchical (single h1),
skip link present and working (091 probe), visible `:focus-visible` ring, reduced motion honored
(probe: 0 armed reveals, opacity 1), preconnect + font preload with display=swap, no zoom blocking,
no paste blocking, tabular-nums on every numeric column, empty/loading/error states present.

Two intentional parity carries, not fixed in this phase:
- `transition-all` in 7 spots (Hero CTA, Navbar pill, footer button, DataProtocol card, vibe
  indicators, error/retry CTAs). Legacy used the same utility and the Phase 3 motion doctrine was
  tuned against it; rewriting to explicit properties would change the ported timing, which belongs
  to a deliberate design change, not a port. Recorded for Phase 6/7.
- `aria-label="Loading section"` keeps the legacy string (no trailing ellipsis); visible copy is
  unchanged by the rule and the label is assistive-text only.

