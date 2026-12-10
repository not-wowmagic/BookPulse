# BookPulse

## Commands
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run test:backend`
- `npm run check:honesty`

## Stop rules
- STOP before API contract, schema, migration, cron, or env changes.
- STOP before new dependencies, test frameworks, or provider integrations; no scraping.
- STOP on keep-vs-cut ambiguities.
- Backend contracts and all backend tests stay green.

Truth semantics live in `docs/contracts.md` and are enforced by `npm run check:honesty`.
