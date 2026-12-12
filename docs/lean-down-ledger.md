# Lean-down ledger — PR 1 (Phase 0+1, commits 001–026)

Epic base: `lean-down/svelte-rewrite` ← `main`. One line per commit.
Hash column is filled in the following commit's ledger update (see commit rules).

| # | Hash | Commit | Gate |
|---|------|--------|------|
| 001 | 5f28320 | chore(lean-down): create epic branch, ledger and blockers skeletons | docs-only; no deps installed yet (002 installs); lint/test/build n/a |
| 002 | pending | chore(lean-down): npm ci, record versions and clean-tree gate | PASS — see below |

002 details: `npm ci` added 187 packages (31s). Local toolchain node v24.19.0 / npm 11.17.0 (CI pins node 22, ci.yml:24); installed vite 8.2.2, react ^19.2.4 per package-lock. Clean-tree gate on `lean-down/svelte-rewrite` @5f28320: `npm run lint` clean (no errors); `npm run test:backend` 16 pass / 0 fail; `npm run build` OK (1834 modules, CSS 49.43 kB / gzip 9.55 kB; JS incl. vendor 189.02 kB / gzip 59.90 kB, gsap chunk 112.55 kB / gzip 44.07 kB). npm audit at install: 6 vulnerabilities (1 moderate, 4 high, 1 critical) — pre-existing lockfile state, not introduced here; no audit fix in this phase (behavior frozen).
