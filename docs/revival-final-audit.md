# BookPulse revival audit

**Audit date:** 2026-08-27
**Overall status:** All credential-independent product phases and local quality gates are complete. Database migration/application, genuine production ingestion, provider authorization, deployed verification, and remote publication remain externally blocked and are not claimed complete.

## Implemented and verified locally

- Non-destructive duplicate-observation migration preflight and RLS/grant boundaries.
- Frozen observation, trending, history, and source-health contracts with fixtures.
- OAuth Reddit adapter for bounded `r/PHBookClub/new` collection, explicit `discussion_count` semantics, stable IDs, provider timestamps, pagination, retries, timeout propagation, and production/demo isolation.
- Bounded persisted book-history endpoint with sparse series, deterministic snapshot movement, first-seen and peak calculations, and a supporting history index.
- Persisted-run-derived public source health with sanitized failures.
- Official-provider feasibility record: Goodreads is not currently viable; TikTok requires provider approval or an approved compliant supplier.
- A public methodology component that explains source scope, signal meaning, deterministic processing, missing data, confidence, outage behavior, and explicit demo mode.
- An implementation-specific portfolio README with architecture and data-flow diagrams, source availability, operational setup, security boundaries, and limitations.
- Explicit observation persistence, explainable historical scoring/classification, an accessible persisted-history drawer, operational source health, and Breakout Radar.

## Migration state

Migrations are uniquely named and ordered from `202604050001` through `202608270004`. Four revival migrations are pending because this environment has no linked Supabase project. The duplicate preflight makes no changes and deliberately aborts before the identity index if conflicts exist. No historical rows were deleted. Migration `202608270004` stores explicit signal/provider semantics and a stable observation replay key.

## Source availability

| Source | State | Limitation |
| --- | --- | --- |
| Reddit | Implemented, credentials required | Production execution requires an OAuth access token and compliant user agent; external provider/deployment verification was unavailable. |
| Goodreads | Unavailable | Goodreads does not provide a supported new-key route for this use case. |
| TikTok | Not configured | Research access requires provider approval and purpose eligibility; scraping was not added. |

## Verification

- Full backend suite: 46 tests passed.
- `git diff --check`: passed during each integrated workstream.
- ESLint: passed.
- Vite production build: passed (1,752 modules transformed).
- Local desktop and 390 px mobile browser inspection: passed with no console errors after fixing empty-data and malformed local API-response handling. Current screenshots were captured on 2026-08-27.
- Production deployment and ingestion: not verified. GitHub push and official provider page access were blocked by the outbound proxy (HTTP 403); Supabase/Vercel credentials and project links are absent.

## Security and integrity findings

No browser code receives service-role or provider credentials. Reddit tokens are sent only to the allowlisted OAuth hostname. Public source-health failures are generic. Production Reddit ingestion cannot use demo observations. Persisted history does not generate gap points. Missing history and provider timestamps remain missing. Partial ingestion continues to skip publication, preserving `trending:latest`.

## Deferred phases and limitations

Deployed screenshots and viable additional providers were not completed. Local Vite does not emulate Vercel API functions, so local browser checks verify graceful unavailable states rather than live persisted data. Genuine production history was unavailable, so deterministic thresholds are conservative and no empirical calibration or statistical significance is claimed.

## Commit integrity

The prior execution record named phase commit hashes that are absent from all refs and reflogs in the recovered checkout. The implementation was recovered as working-tree changes on `main`; those nonexistent hashes are not treated as evidence. The recovered work is committed together on the local `work` branch.

## Required operator actions

1. Review duplicate identities in Supabase, obtain approval for any cleanup, and apply pending migrations.
2. Configure Reddit OAuth and Vercel server-only secrets, run controlled ingestion/replay/partial-failure checks, and verify deployed APIs.
3. Capture deployed screenshots with genuine persisted data.
4. Push the `work` branch and create the pull request from an authenticated network.
