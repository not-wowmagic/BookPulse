# BookPulse - Project Instructions

## Brand
- **Name**: BookPulse
- **Tagline**: Real-Time Book Trends from the Filipino Reading Pulse
- **Market**: Philippines-first. All data sources prioritize PH communities.

## Commands

```bash
npm ci                   # install (one lockfile, repo root)
npm run dev              # Vite dev server, SvelteKit app + /api routes
npm run build            # adapter-vercel production build
npm run preview          # serve the production build locally
npm run lint             # ESLint (backend, api, scripts, plain JS)
npm run typecheck        # svelte-kit sync + svelte-check --fail-on-warnings
npm run test-backend     # node --test backend/tests/*.test.js
npm run test-frontend    # vitest run
npm run bundle-budget    # gzip budgets for the client build
npm run screenshots      # production captures against the frozen demo fixture
npm run preflight        # every gate, in CI order
```

## Architecture

One app at the repository root. SvelteKit 2, Svelte 5 runes, TypeScript strict, Tailwind CSS 4.

- `src/routes/` - routes. `+page.svelte` composes the page; `+layout.svelte` holds the shell (noise overlay, skip link, navbar); `+error.svelte` is the route boundary; `+layout.ts` prerenders the page.
- `src/routes/api/` - server routes for `/api/trending`, `/api/book`, `/api/health`, `/api/cron/ingest`, `/api/admin/cover-override`. Each one imports the unchanged handler from `api/`; no endpoint logic lives here.
- `src/lib/components/` - Navbar, Hero, TrendingBoard (+ PlatformBoard, BookRow, VibeFilterBar), BookOfTheWeek, ConvergenceDetector, Features, DataProtocol, Footer, BookCover, Icon, Reveal, SectionBoundary, SectionSkeleton, VelocityMap.
- `src/lib/` - `book-data.svelte.ts` (60s polling store), `trending-api.ts` (envelope normalization), `trending-types.ts`, `platform-config.ts`, `reveal-action.ts`, `sanitize.ts`, `server/node-handler.ts`.
- `src/app.css` - global styles: Tailwind theme tokens, noise overlay, typography, layout rules.
- `api/` - Node ESM handlers for the five endpoints. `backend/` - pipeline, repositories, gateways, env, security. `scripts/` - build, measure, screenshots, preflight. `docs/` - ledgers and audit notes.

The page is prerendered; the browser polls the read model and keeps the last good snapshot on failure. `api/` and `backend/` never import from `src/`.

## Data Sources & APIs

- **Open Library Covers API**: `covers.openlibrary.org/b/isbn/{ISBN}-M.jpg` - primary cover source (no rate limits on img tags)
- **Google Books API**: `googleapis.com/books/v1/volumes?q={query}` - fallback covers (queued with 300ms throttle)
- **Book Data**: real trending titles sourced from BookTokPH hashtags, r/phbookclub threads, and Goodreads Philippines shelves
- **Trending Board**: three platform sections, each with platform-specific stats (Mentions/Discussions/Reviews)
- **Read model**: `GET /api/trending` returns `status` (`ok` / `stale` / `warming`), `mode` (`demo` / `production`), per-source coverage and the book payload; `GET /api/book?key=<canonicalKey>&days=<7..30>` returns one book (same fields plus read-edge `vibe`/`buySearchUrls`), its dense daily per-source series and snapshot `sourceBreakdown` (frozen contract in `api/book.js`; Phase 8); `GET /api/health` reports the snapshot and last ingest run
- **Cron**: `/api/cron/ingest` once daily at `0 22 * * *` UTC (06:00 Asia/Manila, `vercel.json`), shared-secret protected; the cadence is a product decision, do not change it casually
- **Demo mode**: `BOOKPULSE_MODE=demo` with `ALLOW_DEMO_SOURCES=true` serves `backend/data/demoSourceBooks.js`; the frozen response used by tests and screenshots is `backend/tests/fixtures/trendingDemoResponse.json`

## Design System - Brutalist Signal (Preset C)

### Palette
- Paper: `#E8E4DD` - Primary background
- Signal Red: `#E63B2E` - Accents, CTAs, active states
- Off-white: `#F5F3EE` - Card surfaces
- Black: `#111111` - Primary text
- Mid-gray: `#6B6B6B` - Secondary text

### Typography (Google Fonts)
- **Headings**: Space Grotesk 700
- **Drama/Editorial**: DM Serif Display 400 Italic
- **Data/Monospace**: Space Mono 400

### Animation Doctrine
- Ease: `power3.out` (default), `power2.inOut` (scroll); implemented as the matching cubic-bezier (`cubic-bezier(.215, .61, .355, 1)`) in `src/app.css`
- No bounce. No elastic. Weighted, intentional motion only.
- Stagger: `0.08s`. Duration: `0.6s`-`1.4s`.
- IntersectionObserver (`use:reveal`) for all below-fold content.
- Noise overlay at `0.05` opacity, `position: fixed`, `pointer-events: none`.

### Component Radii & Spacing
- All containers: `border-radius: 2rem`
- Card padding: `2rem`
- Section gaps: `8rem`

## Platforms Tracked
1. BookTokPH (TikTok)
2. r/phbookclub (Reddit)
3. Goodreads

## Key Decisions
- Read model polling every 60s from a Svelte 5 runes store, with AbortController cleanup and stale-on-error snapshots.
- IntersectionObserver + CSS for entrance reveals; markup renders visible without JS and under reduced motion.
- Mobile-first responsive: all card grids stack vertically on small screens.
- Icons are inline SVG in `src/lib/components/icon-paths.ts`; no icon or chart library.
- One lockfile, npm only.
- No ads, no clutter. Brutalist clarity.

## Don'ts
- No generic color schemes. Use only the Brutalist Signal palette.
- No bounce/elastic easing. Ever.
- No placeholder images - generate or use real covers.
- No filler text. Every word must be intentional.
- No cron expression or Vercel/Supabase project settings changes without an explicit owner decision.
- No backend behaviour changes disguised as refactors; `api/` and `backend/` stay behavior-identical and their tests (74) stay green.
