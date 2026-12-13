# Blockers — lean-down run

Format per entry: blocker, phase/commit, attempts (3 distinct approaches),
workaround chosen, remainder for user. Entries are appended, never rewritten.

## Open

### Vercel preview deployments blocked by Hobby cron limit (Phase 0+1, PR 1)

- Blocker: Vercel deployment fails before build with "Hobby accounts are limited to daily cron jobs. This cron expression (*/15 * * * *) would run more than once per day." (`vercel.json` /api/cron/ingest). No preview URL is produced for PR 1 (deployment dpl_6GHq7AczrcbJGskUjVE9157U7jtP, state ERROR, zero build log events).
- Attempts: (1) confirmed local + CI `vite build` green; (2) `vercel inspect --logs` via CLI hung on auth, switched to Vercel MCP `get_deployment`/`ui_get_build_log_excerpt` — error is cron validation, not code; (3) verified `vercel.json` diff vs main is empty (cron predates PR, added 062e4a9) and recent deployments on multiple commits show the same ERROR.
- Workaround chosen: none in code (changing ingest cadence = backend behavior, Phase 4; plan upgrade = owner decision). Diagnosed and commented on PR 1 (#issuecomment-7658890370).
- Remainder for user/lead: upgrade Vercel plan, or change the cron to a daily schedule (accepting slower ingest), or move cron off Vercel. Until then no Vercel previews for any branch.
