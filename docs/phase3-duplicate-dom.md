# Phase 3 audit: duplicate-DOM cost in BookRow (commit 043)

Scope: `src/components/TrendingBoard.jsx` `BookRow` (lines 63-212 at
`lean-down/phase-02-tokens-alignment` @5c74cf1). Evidence gathered by grep and
static JSX counts, cross-checked by two read-only inventory subagents.

## Both branches always render

`BookRow` returns a fragment containing two complete row subtrees for every
book. Neither is conditionally mounted; visibility is CSS only.

| Branch | Root | Hiding classes |
|---|---|---|
| Desktop grid | `TrendingBoard.jsx:73-172` | `hidden md:grid book-grid-v2 px-8 py-6` (:74), `display:none` below `md` |
| Mobile card | `TrendingBoard.jsx:175-209` | `flex md:hidden p-5` (:175), `display:none` at `md` and up |

At any viewport, one full branch is mounted, styled out, and still in the DOM
with its own React state and effects. Each `BookCover` instance owns state and
a ref (`src/components/BookCover.jsx:9-10`) plus independent load/error
fallback state (`BookCover.jsx:15-26`), so the hidden branch carries real
runtime cost, not just markup weight.

## Element counts per book

Method: opening JSX tags per branch, lucide icons counted as one SVG node,
text nodes excluded, `BookCover` expanded to its real output. `BookCover`
output: fallback placeholder is 4 nodes (poster div, noise div, stamp div,
title span, `BookCover.jsx:33-48`); with a cover it is 2 nodes (wrapper div
plus img, `BookCover.jsx:55-68`).

| Branch | Static JSX tags (min-max) | DOM nodes, fallback cover | DOM nodes, real cover |
|---|---|---|---|
| Desktop (:73-172) | 23-28 | 26-31 | 24-29 |
| Mobile (:175-209) | 10-14 | 13-17 | 11-15 |
| Combined per book | 33-42 | 39-48 | 35-44 |

Max assumes all conditionals fire: convergent badge (desktop :94-98 span plus
icon, mobile :187 icon only), PH flag (:100-103 / :188), vibe span
(:108-110), momentum icon (:133 / :138), mobile Zap (:201) and delta span
(:203-207).

## Duplication totals

- `BookCover` instances: 2 per book, desktop `size={52}` (:87) and mobile
  `size={44}` (:181). With a cover that is 2 img elements per book pointing
  at the same URL; in demo data every `coverUrl` is null, so the cost is 2
  fallback trees instead.
- `role="row"`: 2 per book (desktop :75, mobile :176). `role="cell"`: 7
  desktop (:79, 86, 116, 123, 130, 147, 157) plus 3 mobile (:178, 182, 194),
  10 per book, all simultaneously inside the board `role="table"` and
  `role="rowgroup"` (:251-252, 287).
- Hidden-branch waste per viewport: on desktop the 13-17 node mobile subtree
  is dead weight; on mobile the 26-31 node desktop subtree is dead weight.

## Demo-page multiplication

`backend/tests/fixtures/trendingDemoResponse.json` holds 11 unique books.
Bucketed by source (`src/services/trendingApi.js:23-25`) each board gets 4
books (BookTokPH 4, r/phbookclub 4, Goodreads 4, asserted in
`backend/tests/trendingDemoFixture.test.js:87-92`). Fourth Wing has sources
tiktok and goodreads, so it renders on 2 boards: 12 `BookRow` renders from 11
unique books.

Page-wide in demo: 12 rows times 2 branches is 24 `role="row"` elements and
24 `BookCover` instances (4 for Fourth Wing alone). With the actual demo
conditionals (only Fourth Wing convergent; scoreChange, previousTrendScore,
genre, vibe, trending and isPHAuthor absent from the published shape per
`trendingDemoFixture.test.js:28-32`) the rows total roughly 474 DOM nodes,
of which the CSS-hidden branch contributes 13-28 nodes per book depending on
viewport.

## aria-label and field differences

|  | Desktop | Mobile |
|---|---|---|
| Row label | `Rank N: Title by Author, score S` (:76) | `Rank N: Title, score S` (:177), author omitted |
| Convergent badge | `aria-label="Trending on multiple platforms"` (:94) | icon `aria-hidden` only (:187) |
| PH-author flag | `aria-label="Filipino author"` (:100) | no label (:188) |

Desktop-only fields with no mobile equivalent: stat value
(Mentions/Discussions/Reviews, :116-120), previous score (:123-127), genre
suffix (:107, always mounted even when empty), vibe suffix (:108-110),
status pill with Trending/Steady text (:158-170, mobile gets only a bare Zap
icon at :201 and nothing when steady), `/100` suffix (:153), CROSSOVER text
badge (mobile: icon only, :187). Shared fields rendered differently: rank,
cover, title, author, score (colour thresholds differ: desktop 85 signal /
70 white / else white-40 at :148-150, mobile 85 signal / else white-50 at
:196-198), delta (desktop icon pill that always renders including flat at
:131-143, mobile arrow-glyph text only when delta is non-null and non-zero
at :203-207). No field is mobile-only.

## Conclusion for commit 044

One responsive DOM per row removes the duplicated `BookCover` instance, the
second `role="row"`, and the hidden 13-31 node subtree per book. The single
row must keep the desktop 7-column grid source (`.book-grid-v2`,
`src/index.css:117-124`, shared with the column headers at
`TrendingBoard.jsx:274`), keep the richer desktop `aria-label` (author
included), and present the mobile-only deltas that matter on small screens
(score and delta) through responsive classes and a mobile grid-template
instead of a second subtree. Cover size converges to one value (52 desktop
vs 44 mobile becomes a single size; see commit 044 ledger note).
