# BookPulse — Agent Instructions

Root instructions keep only what automated checks cannot catch. Everything
enforceable lives in probes (`npm run check:honesty`), tests
(`npm run test:backend`), or types/code. Operator runbooks live in
`README.md` + `docs/` — link, do not restate.

## Commands

```bash
npm run dev              # Vite dev server (no /api emulation)
npm run build            # Production build
npm run lint             # ESLint
npm run test:backend     # Node test runner (46+ tests)
npm run check:honesty    # Frontend honesty/structure probes P1-P10
```

## Truth rules (pointers — contracts win conflicts)

- Frozen semantics: `docs/contracts.md` + `backend/tests/fixtures/contracts.v1.json`, then backend code (`api/`, `backend/`), then `README.md` + `docs/revival-final-audit.md`, then `src/services/` + `src/hooks/`.
- Production shows only persisted backend data. Never invent mentions, scores, histories, or telemetry in frontend code; missing field → hide that UI. Enforced by probe P1/P7.
- Only Reddit `r/phbookclub` is implemented in production. TikTok is not configured; Goodreads has no supported API route. Boards say so per-cause; see `docs/source-feasibility.md`.
- Cadence vocabulary (only these words): **scheduled collection** = the every-15-minute scheduled ingestion job (`.github/workflows/collection.yml` → `/api/cron/ingest`); **latest published snapshot**; **snapshot age**; display times in **Asia/Manila**.
- Client polling is a freshness-check only (5 min, hidden-tab pause, backoff) — never describe it as publishing or "real-time". Probe P2.
- Signal semantics stay distinct (discussions ≠ mentions ≠ reviews ≠ cumulative counters). Labels must match the contract.
- Demo mode visibly labeled everywhere; production never silently falls back to demo/mock.
- Secrets stay server-only. Never `VITE_`-prefix secrets. Probe P8.

## Stop rules

- STOP before: API contract/schema/migration/cron/env changes, new dependencies/test frameworks, keep-vs-cut ambiguities beyond decided items (theme removed, no buy links, SKILL.md deleted, EmailDigest honest-disabled).
- Backend contracts and all backend tests must stay green. No unauthorized scraping, no new provider integrations.

## Checking work

- Run `npm run check:honesty`, `npm run lint`, `npm run build`, `npm run test:backend` before claiming done. Probes must be red-on-base / green-on-head.
- Every guard/test needs empty + populated witnesses (vacuously-true hunt).
- Design tokens live in `src/index.css` `@theme` (Paper/Signal names only here). Fonts load once from `index.html`.
- No bounce/elastic easing. Motion enhances visible-by-default content (`src/utils/motion.js`); reduced-motion disables GSAP movement.
- Judgment that cannot be probed: no filler text; every word intentional. (Kept — the one line probes cannot replace.)
