# Design System — Bhavya Garg Portfolio

## Concept

**"Skate through a LiDAR-scanned city."** The home page is a night-time city rendered as a
LiDAR point cloud. The visitor skates through it; each district is a project. A
**Recruiter mode** switches to a fast, flat, light-theme page that reads in 30 seconds.

Identity line: *AI that senses the physical world, and systems fast enough to act on it.*
Three pillars, equal weight: **Perception (ML / CV)** · **Quant & low-latency** · **Software engineering**.

## Why these choices

| Decision | Reason |
|---|---|
| Dark "night scan" default | The point cloud only reads as sensor returns on a near-black ground. Dark is the product, not a trend. |
| Light theme = Recruiter mode | Recruiters skim on laptops in daylight; the flat mode is a light "survey sheet" of the same data. |
| Cyan `scan` | The colour of a LiDAR return. Used for data: points, links, metric values. |
| Orange `hot` (the one accent) | The skate trail. Used only at key moments: primary CTA, the active district, the "you are here" marker. Never on body text, never as a glow on cards. |
| Archivo (variable, wdth 62–125) | One family covers wide, heavy skate-deck display type *and* normal-width body text. Its width axis also lets headlines condense on mobile. |
| IBM Plex Mono | An engineering face for measured values (2.1M msg/s, F1 0.957, p99). Used for data and labels only, never for headlines. |
| Square corners (radius 0–2px) | Technical drawings, sensor HUDs. The only rounded element is the primary CTA (pill = "deck"). |
| No shadows on cards | Elevation comes from line and surface tone. The only glow is on the point cloud itself. |

## Tokens

Defined in `src/app/globals.css`, exposed to Tailwind via `@theme`.

### Colour

| Token | Night (default) | Day (recruiter) | Use |
|---|---|---|---|
| `bg` | `#07080B` | `#F4F3EF` | Page ground |
| `surface` | `#0E1116` | `#FFFFFF` | Cards, panels |
| `line` | `#1E242D` | `#DAD8D1` | Hairlines, borders |
| `fg` | `#E8ECF1` | `#0B0D10` | Primary text |
| `muted` | `#8A93A0` | `#565E68` | Secondary text (AA on bg) |
| `scan` | `#5CF2FF` | `#00768A` | Data, links, metric numbers |
| `hot` | `#FF5A1F` | `#C43C06` | The one accent |

### Type scale (fluid)

| Token | Size | Use |
|---|---|---|
| `display` | clamp(3.25rem, 10vw, 9.5rem) · wdth 125 · wght 800 | Hero name, district titles |
| `h1` | clamp(2.25rem, 5.5vw, 4.5rem) · wdth 112 · wght 750 | Section titles |
| `h2` | clamp(1.5rem, 3vw, 2.25rem) · wdth 105 · wght 650 | Project titles |
| `h3` | 1.25rem · wght 600 | Card titles |
| `body` | 1.0625rem / 1.6 | Paragraphs |
| `small` | 0.875rem / 1.5 | Captions |
| `mono` | 0.8125rem · Plex Mono · tracking 0.02em | Labels, readouts, tags |

### Spacing (4px base)

`1`=4 · `2`=8 · `3`=12 · `4`=16 · `6`=24 · `8`=32 · `12`=48 · `16`=64 · `24`=96 · `32`=128 · `48`=192.
Sections vary between `24` and `48` depending on weight (RHYTHM dial: 3, sections visibly vary).

### Motion

| Token | Value | Use |
|---|---|---|
| `ease-out` | cubic-bezier(0.16, 1, 0.3, 1) | Everything entering |
| `ease-in-out` | cubic-bezier(0.65, 0, 0.35, 1) | Page transitions |
| `dur-fast` | 140ms | Hover, press |
| `dur-base` | 280ms | Small reveals |
| `dur-slow` | 600ms | Section reveals |
| `dur-scene` | 1200ms | Page transitions, scan sweep |

MOTION dial: **3**. Cinematic in the 3D world and on page transitions; calm in reading
areas. No endless loops in the UI (the city may idle-animate). `prefers-reduced-motion`
→ no scan sweeps, instant transitions, static city image.

## Signature motifs

1. **Scan sweep**: a single cyan line passes once over a block as it enters the viewport, "scanning it in". One time only.
2. **Readout**: a mono label above a large number (`THROUGHPUT / 2.1M msg/s`). This is how every metric is shown.
3. **District marker**: an orange chevron plus a mono coordinate (`D-04 · 12.97°N`) that marks the active project.

## Components (see `/design-system`)

Button (primary / ghost / link) · Readout · Tag · SectionHeader · AwardLine ·
ProjectCard (feature / compact / row) · ThemeToggle (Night ↔ Recruiter)
