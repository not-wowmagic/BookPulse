# Cron and health proof, local equivalent (107)

The requirement is `/api/cron/ingest` resolving to a real function in the built
output and `/api/health` answering in a local preview. A hosted proof is
impossible this phase: every Vercel deployment for this repo fails before the
build starts, on the Hobby cron limit for the unchanged `*/15` schedule (see
`BLOCKERS.md` entries 1 and 3). Nothing about the cron expression, the Vercel
project or the Supabase project was touched.

## 1. Built function manifest

`npm run build` (adapter-vercel, `nodejs22.x`) writes the Build Output API tree
to `.vercel/output`. Evidence file: `artifacts/phase6-107-cron-proof.json`,
section `manifest`, produced by `artifacts/phase6-107-proof.mjs`.

- `.vercel/output/config.json` routes:

  ```json
  { "src": "^/api/cron/ingest/?(?:/__data.json)?$", "dest": "/api/cron/ingest" }
  ```

  The same file carries `/api/trending`, `/api/health` and
  `/api/admin/cover-override` routes ahead of the catchall.
- `.vercel/output/functions/api/cron/ingest.func` exists and its
  `.vc-config.json` declares `runtime: nodejs22.x`, `launcherType: Nodejs`,
  `framework: { slug: sveltekit, version: 2.70.4 }` and a handler that resolves
  to a real file in the function directory.
- `.svelte-kit/output/server/manifest.js` lists the `api/cron/ingest` route, so
  the server bundle dispatching it is the one the adapter shipped.
- `vercel.json` still declares `{ "path": "/api/cron/ingest", "schedule": "*/15 * * * *" }`.

Caveat recorded honestly: on this Windows checkout the per-route function
directories are junctions rather than symlinks (`scripts/build.mjs`), so the
handler path written into `.vc-config.json` is a Windows-formed relative path
that does not resolve from the alias directory (`cronHandlerResolves: false` in
the artifact). Vercel builds on Linux and writes the relative form, where the
alias resolves to the same bundle. The local artifact therefore proves route
wiring, function presence and the bundled entry, not the Windows handler path
string.

`npm run build` now ends with `scripts/verify-vercel-output.mjs`, which fails
the build when any of the four API routes has no route entry, no function
directory, no `.vc-config.json`, no listing in the server manifest, or when the
cron schedule stops being `*/15 * * * *`. CI and Vercel run the same check, so
the Linux-built manifest is asserted on every push rather than inspected by
hand. Local run: `vercel output OK: 4 API routes wired to real functions,
server manifest lists them, cron */15 unchanged`.

## 2. Local preview: health and cron responses

Production build served by `vite preview`, with the real server routes and a
fake Supabase REST endpoint (frozen demo snapshot). Commands and responses are
in the same JSON artifact, section `endpoints`:

| Request | Status | Body |
| --- | --- | --- |
| `GET /api/health` | 200 | `status:"ok"`, `snapshotAvailable:true`, `latestSnapshotUtc:"2026-08-27T00:00:00.000Z"`, `latestSnapshotPht:"Aug 27, 2026, 8:00:00 AM GMT+8"`, `latestRun.status:"completed"` with three successful sources |
| `GET /api/cron/ingest` (no secret) | 401 | `{"error":"Unauthorized"}` |
| `POST /api/cron/ingest` (wrong bearer) | 401 | `{"error":"Unauthorized"}` |
| `PUT /api/cron/ingest` | 405 | `PUT method not allowed` (SvelteKit's method guard, proves the path is routed, not that the handler ran) |
| `GET /api/trending` | 200 | `status:"ok"`, `mode:"demo"`, 11 books |

The 401 bodies come from the unchanged handler in `api/cron/ingest.js`, so the
cron URL resolves to the real ingestion handler and not to a 404 or the
catchall page. A full ingestion run is not part of this proof: it needs Supabase
writes, Redis locks and source endpoints.

## 3. Page check in the same run

`pageChecks` in the artifact: title is the BookPulse title, `h1` is `Book`,
three platform boards, banner `DEMO DATA`. The page and the API were served by
the same production build.

## Remainder

A hosted cron trigger and a hosted `/api/health` response stay unproven until
deployments stop failing on the cron limit. That is an owner decision (plan
upgrade, move the schedule off Vercel, or accept a daily cadence), and
`BLOCKERS.md` records it with the attempts made here.
