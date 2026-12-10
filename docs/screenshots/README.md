# Screenshots — honest-usable PR

Captured locally on 2026-12-10 against the Vite dev server on `127.0.0.1:5173`
with API responses stubbed **in the browser only** (Playwright route
interception). No stub code exists in `src/`, nothing here ships to production.

| State | Files |
| --- | --- |
| BEFORE (base `7c06b86`) | `before-1440-hero.png`, `before-1440-fullpage-demo.png`, `before-390-hero.png` |
| AFTER — data, demo-labeled | `after-1440-hero-demo.png`, `after-390-hero-demo.png`, `after-360-hero-demo.png`, `after-1440-board-demo.png`, `after-1440-drawer.png` |
| AFTER — loading skeleton | `after-skeleton-1440.png` |
| AFTER — warming 503 | `after-warming-1440.png` |
| AFTER — stale snapshot | `after-stale-1440.png` |
| AFTER — error + retry | `after-error-1440.png` |
| AFTER — filter (multi-source) | `after-1440-filter-multisource.png` |
| AFTER — reduced motion | `after-reduced-motion-1440.png`, `after-reduced-motion.png` |
| AFTER — keyboard focus | `after-keyboard-focus-1440.png` |
| AFTER — widths | `after-768.png`, `after-1024.png`, `after-1440-hero.png`, `after-390-hero.png`, `after-360-hero.png` |

Known limitation, stated rather than papered over: blocking the `gsap` chunk
outright breaks the whole SPA, because this is a client-rendered Vite app with a
static `gsap` import — the same outcome as any JS bundle failure. There is no SSR
fallback. The honest guarantee that *is* proven: no content depends on an
animation to become visible (no `opacity: 0` initial styles remain; probes P4 and
P11 enforce it), and reduced-motion renders everything visible with
`transform: none`.
