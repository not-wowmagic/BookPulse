# Phase 6 demo-mode verification (103)

Local proof for the cutover, because Vercel cannot build this repo while the
Hobby cron limit rejects every deployment (see `BLOCKERS.md`). Everything below
ran against the production build (`npm run build`, adapter-vercel) served by
`vite preview`, with the real `/api/trending` and `/api/health` SvelteKit routes
in front of a fake Supabase REST endpoint that returns the frozen demo snapshot.
No request interception at the page level: the app fetched its data through the
actual server route.

Probe: `artifacts/phase6-demo-probe.mjs` (gitignored, one fake REST server, one
preview child, Playwright). Command shape:

```bash
node artifacts/phase6-demo-probe.mjs --scenario demo --label phase6-demo
node artifacts/phase6-demo-probe.mjs --scenario warming --label phase6-warming --port 4183 --api-port 4184
```

Preview environment: `BOOKPULSE_MODE=demo`, `ALLOW_DEMO_SOURCES=true`,
`SUPABASE_URL=http://127.0.0.1:<api-port>`, `SWR_FRESH_SECONDS=15552000`,
`SWR_STALE_SECONDS=31104000` (keeps the frozen August snapshot fresh so the
`ok` branch is the one rendered), plus placeholder `CRON_SECRET` and
`ADMIN_EDIT_TOKEN`.

## Endpoint responses (demo scenario)

| Request | Status | Body |
| --- | --- | --- |
| `GET /api/trending` | 200 | `{"status":"ok","mode":"demo","books":11}` |
| `GET /api/health` | 200 | `status:"ok"`, `snapshotAvailable:true`, `latestSnapshotPht:"Aug 27, 2026, 8:00:00 AM GMT+8"`, `latestRun.status:"completed"` with three successful sources |
| `GET /api/cron/ingest` (no secret) | 401 | `{"error":"Unauthorized"}` |
| `POST /api/cron/ingest` (bad bearer) | 401 | `{"error":"Unauthorized"}` |

The 401s come from the unchanged handler in `api/cron/ingest.js`, which proves
the cron path resolves to real code rather than a 404.

## Rendered states

| Check | 1440x900 | 390x844 |
| --- | --- | --- |
| Platform boards (`role="table"`) | 3 | 3 |
| Board headings | 3 | 3 |
| Book rows | 12 | 12 |
| Cover images | 4 | 4 |
| Poster fallbacks | 10 | 10 |
| Demo banner | `DEMO DATA` | `DEMO DATA` |
| Book of the Week card | 1 | 1 |
| Convergence cards | 3 | 3 |
| Page `scrollWidth` vs `innerWidth` | 1440 / 1440 | 390 / 390 (no horizontal scroll) |
| Console errors | 0 | 0 |
| Page errors | 0 | 0 |

Captures: `artifacts/phase6-demo-1440x900.png`,
`artifacts/phase6-demo-390x844.png`. Three demo books were given a cover URL
served by the fake API, so one capture proves both the image path and the
poster fallback (remaining books have no cover, which is how the frozen demo
snapshot is shaped).

## Warming state (empty read model)

Fake REST returns zero rows, so `buildTrendingResponse` takes its 503 branch.
The app renders `DEMO DATA The pipeline has not published its first snapshot
yet.`, three empty board cards with `No books match the current filter.`, and
no Book of the Week or convergence section, matching the empty-feed semantics
ported in Phase 5. `scrollWidth` equals `innerWidth` at both viewports, and the
only console entry is the browser's own `503 (Service Unavailable)` log for the
poll, which is the expected state signal, not an app error.
Captures: `artifacts/phase6-warming-1440x900.png`,
`artifacts/phase6-warming-390x844.png`.

## What is not proven here

- No hosted preview URL exists for this branch; the Vercel deployment record
  fails before build on the cron limit. `BLOCKERS.md` carries the attempts and
  the decision that is outstanding.
- Real Supabase read models, Redis locks and live sources are out of scope for a
  demo-mode check; the endpoint table above exercises the same handlers with a
  substituted REST endpoint.
