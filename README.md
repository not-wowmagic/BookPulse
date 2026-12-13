# BookPulse

BookPulse is a trend-discovery app for books. It combines signals from multiple sources, normalizes book metadata, and presents a fast, filterable view of titles gaining attention in the Filipino reading community.

## Features

- Trending board with vibe filters and freshness-aware scoring
- Book-of-the-week and convergence signals across sources
- Open Library and Google Books metadata enrichment
- Demo mode for local development without external services
- Retry-safe ingestion with Supabase persistence
- Redis-backed caching and ingestion locks
- Admin cover overrides and metadata repair tools

## Architecture

One app at the repository root:

- **Frontend:** SvelteKit 2 with Svelte 5 runes, TypeScript in strict mode and Tailwind CSS 4 (`src/routes`, `src/lib`). The home route is prerendered; the browser polls the read model every 60 seconds and keeps the last good snapshot on failure.
- **API:** SvelteKit server routes under `src/routes/api/` that call the unchanged handlers in `api/`:
  - `GET /api/trending` — current read model envelope (`ok` / `stale` / `warming`)
  - `GET /api/health` — operator health snapshot
  - `GET|POST /api/cron/ingest` — cron-triggered ingestion, shared-secret protected
  - `GET|POST /api/admin/cover-override` — admin cover overrides, token protected
- **Pipeline:** source adapters, metadata enrichment, normalization and trend scoring under `backend/`.
- **Storage:** Supabase (read models, ingest history, metadata repair).
- **Cache and locks:** Redis or a compatible REST service.
- **Validation:** Zod.
- **Tests:** Node's built-in test runner for the backend, Vitest for the frontend, Playwright for the end-to-end smoke test.

`api/` and `backend/` are plain Node ESM; the SvelteKit routes import them rather than reimplementing anything. Source adapters stay isolated under `backend/pipeline/sourceAdapters/` so one integration can be replaced without touching the read model.

## Demo mode

Demo mode serves the bundled demo source books instead of live sources, with no external credentials needed:

```bash
BOOKPULSE_MODE=demo
ALLOW_DEMO_SOURCES=true
```

`GET /api/trending` then reports `mode: "demo"` and the board renders the demo snapshot. The frozen demo response used by tests and screenshots lives at `backend/tests/fixtures/trendingDemoResponse.json`.

## Local development

Requires a current Node.js LTS release.

```bash
npm ci
npm run dev
```

Copy `.env.example` to `.env` for local configuration. The example uses demo mode. Never commit real service-role keys, API tokens, or admin tokens.

## Scripts

```bash
npm run dev            # Vite dev server (SvelteKit app, /api routes included)
npm run build          # adapter-vercel production build
npm run preview        # serve the production build locally
npm run lint           # ESLint (backend, api, scripts, plain JS)
npm run typecheck      # svelte-kit sync + svelte-check --fail-on-warnings
npm run test-backend   # node --test backend/tests/*.test.js
npm run test-frontend  # vitest run
npm run bundle-budget  # gzip budgets for the client build
npm run measure        # LOC / dependency / bundle report
npm run e2e-smoke      # Playwright against the built preview (build first)
npm run security       # npm audit gate + gitleaks (see below)
npm run verify-output  # assert the build still routes /api/* and the cron
npm run screenshots    # production captures against the frozen demo fixture
npm run ingest:once    # one ingestion cycle against the configured services
npm run preflight      # every gate above, in CI order
```

`npm run security` scans secrets with gitleaks, which is not a dependency. CI downloads the pinned release and passes `GITLEAKS_BIN`; locally either put `gitleaks` on `PATH` or drop the binary in `artifacts/bin`.

## Quality checks

`npm run preflight` runs the same set as `.github/workflows/ci.yml`: lint, typecheck, backend tests, frontend tests, production build (including the build-output check for the `/api/*` routes and the cron), bundle budgets, the Playwright smoke suite, and the security scan. It exits on the first failure.

## Environment

See [`.env.example`](.env.example) for the complete list. Grouped by purpose:

- Runtime: `BOOKPULSE_ENV`, `BOOKPULSE_MODE`
- Supabase: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`
- Cache and locks: `REDIS_URL`, `REDIS_REST_URL`, `REDIS_REST_TOKEN`, `LOCK_TTL_SECONDS`
- Ingest secrets: `CRON_SECRET`, `ADMIN_EDIT_TOKEN`
- Read model freshness: `SWR_FRESH_SECONDS`, `SWR_STALE_SECONDS`, `PHT_TIMEZONE`, `INGEST_REQUIRED_SOURCES`, `ALLOW_DEMO_SOURCES`
- Metadata enrichment: `OPEN_LIBRARY_BASE_URL`, `OPEN_LIBRARY_TIMEOUT_MS`, `OPENLIBRARY_MIN_CALL_INTERVAL_MS`, `GOOGLE_BOOKS_BASE_URL`, `GOOGLE_BOOKS_API_KEY`, `FIRECRAWL_SEARCH_ENDPOINT`, `FIRECRAWL_SCRAPE_ENDPOINT`, `FIRECRAWL_API_KEY`
- Source adapters: `SOURCE_TIMEOUT_MS`, `SOURCE_RETRY_ATTEMPTS`, `TIKTOK_TRENDS_ENDPOINT`, `TIKTOK_API_TOKEN`, `REDDIT_TRENDS_ENDPOINT`, `REDDIT_API_TOKEN`, `GOODREADS_TRENDS_ENDPOINT`, `GOODREADS_API_TOKEN`
- Metadata repair: `AUTHOR_SIMILARITY_THRESHOLD`, `METADATA_FAILURE_THRESHOLD`

Values belong in the deployment platform or a local `.env`, never in the repository.

## Deployment

The root `vercel.json` sets the SvelteKit framework preset, installs with `npm ci`, declares security headers and keeps the ingestion cron at `*/15 * * * *` for `/api/cron/ingest`. The app builds with `@sveltejs/adapter-vercel` (`nodejs22.x`).

Deployments currently fail before building on plans that cap cron jobs at once per day, because of that 15-minute schedule; `BLOCKERS.md` records the evidence and the options. Apply the migrations in `supabase/migrations/` before enabling persistent ingestion.

## Data notes

Trend signals are estimates derived from configured sources and may be incomplete, delayed, or unavailable. BookPulse keeps source adapters separate so individual integrations can be replaced without changing the read model.

## License

No reuse license has been selected yet.
