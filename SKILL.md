---
name: BookPulse Cinematic Engine
description: Senior Creative Technologist skill for building high-fidelity, cinematic web applications with SvelteKit 5, CSS-driven motion, and brutalist design systems.
---

# BookPulse Cinematic Engine

## Expertise

- **Svelte 5 (runes)**: `$state`/`$derived`/`$effect` data flows, actions for DOM behaviour, component composition for cinematic UI, cleanup through effect return functions.
- **CSS motion**: IntersectionObserver-armed entrance reveals (`use:reveal` in `src/lib/reveal-action.ts`), CSS transitions with weighted cubic-beziers, keyframes for one-shot effects, reduced-motion gates.
- **Cinematic UI Patterns**: Full-bleed hero sections with gradient overlays, floating navbar islands, scroll-triggered stacking cards, monospace telemetry feeds, noise texture overlays, weighted scroll physics.

## Design System - Brutalist Signal (Preset C)

### Palette
| Token         | Hex       | Usage                          |
|---------------|-----------|--------------------------------|
| Paper         | `#E8E4DD` | Primary background             |
| Signal Red    | `#E63B2E` | Accents, CTAs, active states   |
| Off-white     | `#F5F3EE` | Card backgrounds, surfaces     |
| Black         | `#111111` | Primary text, overlays         |
| Mid-gray      | `#6B6B6B` | Secondary text, borders        |

### Typography
| Role      | Font Family             | Weight | Usage                    |
|-----------|-------------------------|--------|--------------------------|
| Heading   | Space Grotesk           | 700    | All headings, nav        |
| Drama     | DM Serif Display Italic | 400i   | Hero statements, quotes  |
| Data      | Space Mono              | 400    | Telemetry, stats, code   |

### Spacing & Radii
- Container radius: `2rem` (32px)
- Card padding: `2rem`
- Section vertical spacing: `8rem`
- Noise overlay: `0.05` opacity, fixed position, pointer-events none

### Animation Rules
- Default ease: `power3.out` (`cubic-bezier(.215, .61, .355, 1)`)
- Scroll-triggered reveals: `power2.inOut`
- Stagger delay: `0.08s` per element
- Duration range: `0.6s` (micro) to `1.4s` (hero)
- No bounce easing. No elastic. Every motion must feel weighted and intentional.

## Platforms Tracked
1. **BookTokPH** - TikTok Philippines book community
2. **r/phbookclub** - Reddit Philippines book club
3. **Goodreads** - Global reading community

## Brand
- **Name**: BookPulse
- **CTA**: "Explore Trending Books"
- **Market**: Philippines-first
