# Phase 2 token audit (commit 027)

Three read-only subagent audits (token/spacing, a11y, inline-style/container/grid)
plus first-hand contrast computation. Base: `lean-down/svelte-rewrite` @ f9c8ea9.
No files changed by the audits. This artifact is the map for commits 028-041.

## Token inventory today

`src/index.css:9-20` `@theme`: paper, signal, offwhite, black, midgray,
signal-dark, fonts heading/drama/data/poster. No radius, shadow, text or
tracking tokens exist. Usage: signal var() x12 in CSS, text-signal x32;
signal-dark var() x0 (utilities only, Hero + ErrorBoundary hover);
font-poster var() x2, utilities x0. index.css is 510 lines.

## Hardcoded values to tokenize or delete

Colors outside vars (67 lines): signal hex duplicates (index.css:192,
Navbar:35, Features SVG:237-240), black/offwhite hex duplicates in poster
CSS (:186,196,215,226,227), signal alpha 8 distinct values (.05-.25),
white alpha x11 in CSS, surface variants #131313/#141414/#151515/#171717
(4 surfaces for one job), up greens x3 (#22c55e pulse, bg-green-500 Navbar,
#4ade80 momentum), down red #f87171, platform accents #FF4500/#372213
(TrendingBoard:31,40), `text-white` utilities x82 in JSX (Tailwind palette,
kept; only failing alphas bumped at 034).

Radius 47 occurrences: locked 2rem x2 and 1.5rem x2 only. Off-lock:
rounded-2xl x7, 1.25rem x2, rounded-xl/0.75rem x12, rounded-lg x3,
momentum-tag 0.35rem x1. Micro radii (scrollbar 3px, focus 4px, flag 2px)
are functional exceptions.

Spacing: zero arbitrary spacing utilities. Inline style spacing is the
one-off set: section paddings 4rem x2 and 6rem x2, card paddings 3rem x3,
letterSpacing 0.2em x10, 0.05em x2. See inline-style audit below.

Font sizes: arbitrary micro type x42 (text-[10px] x21, [9px] x14, [11px] x7)
plus 7 CSS micro sizes 0.45-0.65rem. Headings already converge on
text-4xl/md:5xl/lg:6xl in 3 sections; Features uses a 3xl variant.

Shadows: brutal offset appears as 3px, 4px, 5px, 6px across 4 files.
One-off glows in Hero. `shadow-md` once (BookCover).

## Inline styles (51 in components + 1 in App)

Keep dynamic: BookCover width/height/fontSize (3, prop-derived).
GSAP initial opacity: 9 spots (Hero x6 incl. 2 clamp sizes, Navbar,
VibeFilterBar, BookOfTheWeek). Phase 3 owns GSAP, so these stay.
Tokenize/delete: 39 static spots. Worst repeats: letterSpacing 0.2em x10
(TrendingBoard:282-288,344; DataProtocol:72,112), row padding
1.5rem/2rem x2, status pill padding 0.35rem/0.75rem x2.

## Containers and grid

`.container-bp` (80rem, padding 2rem/3rem/4rem at 768/1280) already serves
6 sections. Drift: Hero content is bare `w-full px-8` (no max-width, no
steps), Navbar is a fixed pill (documented exception), ErrorBoundary
fallback has no container. Vertical section padding differs per section:
4rem, 6rem, py-16/md:py-24, py-16/md:py-20 (commit 039 unifies).

Board grid already has ONE definition `.book-grid-v2`
(index.css:117-124) shared by header and rows. Real drift: stale
"sparkline" comment (column 4 is Previous), Title header cell has pl-1
with no row counterpart, `display:grid !important` fights the md:grid
utility, breakpoint declared twice. Commit 037 fixes those four.

## Dead and duplicate CSS (commit 035)

Dead, zero JSX usage: genre-bar-row/label/track/fill, forecast-card/delta,
ph-spotlight-card/flag (8 classes, index.css:395-484).
Duplicates of Tailwind: .font-data (theme-generated), .tabular-nums (core
utility), .sr-only (core utility; the hand copy is unlayered and can beat
the layered focus:not-sr-only, which puts the skip-link reveal at risk).
.font-drama stays: it adds italic + weight 400 on top of the family token.
Single-use utility duplicates to inline: .vibe-filter-bar,
.convergence-icon-wrap, .ph-badge.

## A11y findings (commit 034)

Focus: two duplicative :focus-visible rules (offset 2px vs 3px only).
Skip link exists and is first in order; target #trending-board has no
tabIndex -1, and the .sr-only layer conflict above risks the reveal.
Tap targets under 44px: vibe pills (~35px), skip link (~36px), navbar
logo (~28px), PH button (~16px tall, also a dead button with no handler).
Footer "links" are cursor-pointer spans with no href or handler.

Contrast (computed, WCAG luminance): midgray/paper 4.21 fails normal text
(pass on offwhite 4.81); white on signal 4.18 fails normal (hover
signal-dark passes at 5.54); worst text is white/12 copyright at 1.39,
midgray/50 genre at 1.98, black/45 intro at 2.91. Momentum green/red pass
(9.32, 6.07 effective). Signal small text on tinted dark surfaces sits at
4.02-4.19: brand-lock exceptions to document, not fix by recoloring.
Fixable by alpha bumps to white/50+ or black/60+: all white/12-/35 text,
midgray/50, black/45 and black/35 (commit 034).

Other: header row is aria-hidden with no columnheader roles; velocity SVG
has no role/label; 11 decorative icons lack aria-hidden; Hero CTA
aria-label does not contain its visible label; headings split h2 + span
in 3 sections; GSAP ignores prefers-reduced-motion (Phase 3 scope);
Footer JS smooth scroll ignores it too (fixed at 034).
