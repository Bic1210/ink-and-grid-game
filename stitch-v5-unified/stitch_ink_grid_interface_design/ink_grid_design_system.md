---
name: "INK & GRID Design System"
description: "Architectural graphic art-installation design system for INK & GRID, blending SSEM FESTA-inspired bold cobalt, terracotta, sage, mustard, and warm ivory with precision Nonogram gameplay."
---

## Overview

INK & GRID is an artistic multiplayer logic puzzle game staged inside an interactive contemporary art installation. Its visual language marries the bold, flat-meets-spatial graphic geometry of SSEM FESTA architectural pavilions with the tactile calm of warm ivory paper and precision ink. Every UI element feels like a deliberate architectural fragment or gallery placard—never a generic web dashboard, spreadsheet, or fantasy HUD.

The system balances two distinct experiential modes:
1. **The Spatial World Hub**: Expressive, sculptural, and playful. Bold cobalt blue skies meet warm ivory platforms, terracotta portals, sage pavilions, and mustard wayfinding paths.
2. **The Cooperative Nonogram Board**: Serene, high-contrast, and fatigue-free for extended logic sessions. Warm ivory surfaces support crisp ink cells, tabular clues, and selective player-color accents around the perimeter.

## Colors

The palette pairs high-chroma architectural primaries with warm, paper-like ivory surfaces so extended puzzle play remains comfortable on the eyes.

- **Primary (Cobalt Blue):** Anchors primary actions, active tools, and the iconic SSEM FESTA sky/architectural planes.
- **Secondary (Terracotta Orange):** Marks high-energy modes, Player 2 identity, and cross/warning accents.
- **Tertiary (Sage Green):** Grounds environmental planes, Player 3 identity, and completed/verified logic states.
- **Mustard Yellow:** Highlights wayfinding paths, Player 4 identity, and Logic Lens hints.
- **Warm Ivory Surfaces:** Replaces sterile `#FFFFFF` with `#FFF9EE` and `#F6F0E5` tonal steps for gallery-paper warmth.

```yaml
colors:
  cobalt-blue: "#0B57C2"
  terracotta-orange: "#D95932"
  sage-green: "#4E8C6F"
  mustard-yellow: "#F0B429"
  warm-ivory: "#F6F1E7"
  ink-charcoal: "#1E1B15"
  player-1: "#0B57C2"
  player-2: "#D95932"
  player-3: "#2A694F"
  player-4: "#BA8800"
  light:
    primary: "#004096"
    on-primary: "#FFFFFF"
    primary-container: "#0B57C2"
    on-primary-container: "#FFFFFF"
    secondary: "#A93712"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFDBD1"
    on-secondary-container: "#671800"
    tertiary: "#064F36"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#BEFFDC"
    on-tertiary-container: "#003825"
    mustard: "#7B5900"
    on-mustard: "#FFFFFF"
    mustard-container: "#FFDEA4"
    on-mustard-container: "#261900"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF9EE"
    on-background: "#1E1B15"
    surface: "#FFF9EE"
    surface-dim: "#DFD9CE"
    surface-bright: "#FFF9EE"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F9F3E8"
    surface-container: "#F3EDE2"
    surface-container-high: "#EEE7DC"
    surface-container-highest: "#E8E2D7"
    on-surface: "#1E1B15"
    surface-variant: "#DFE2F2"
    on-surface-variant: "#424653"
    outline: "#737784"
    outline-variant: "#C2C6D5"
    inverse-surface: "#333029"
    inverse-on-surface: "#F6F0E5"
    inverse-primary: "#AFC6FF"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-voice typographic system pairs **Playfair Display** for expressive architectural headlines integrated into the world, **Raleway** for clean geometric UI controls and labels, and **Red Hat Mono** for Nonogram clues, room codes, timers, and tabular coordinates.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 60px
    letterSpacing: -1.0px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Raleway"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "Raleway"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.6px
  clue-num:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop screens target a `1440 × 900` full-viewport stage with zero wasted chrome. Mobile gameplay targets `390 × 844`, keeping the 15 × 15 Nonogram board centered and thumb-ergonomic with bottom-anchored tool controls. Spacing follows a strict 4px/8px architectural grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through **flat graphic planes, crisp 2px ink-charcoal structural borders, and hard-edged architectural offset shadows** (never soft blurry drop shadows or glassmorphism). Interactive tiles and placards sit on warm ivory with a crisp 2px `#1E1B15` outline and a solid 3px–4px offset shadow, evoking physical screen-printed architectural blocks.

## Shapes

Geometry is crisp and architectural: tight 4px–8px corners on puzzle cells and tool buttons, 12px–16px on gallery placards, and full pill (`9999px`) for player identity badges and floating tool docks.

```yaml
rounded:
  none: 0px
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel tactile and decisive—like snapping a wooden block or stamping ink onto drafting paper. Transitions are fast (`100ms–180ms`) with crisp deceleration.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is concise, museum-placard crisp, and playful without fluff.
- **Mode & Action Labels:** Short, direct, title-cased for architectural landmarks (`Daily Puzzle`, `Architect's Studio`), verb-first for tools (`Fill`, `Cross`, `Erase`, `Suggest`, `Logic Lens`).
- **Numbers:** Always `tabular-nums` in `Red Hat Mono` for clues, timers, and completion percentages.
- **Restraint:** Avoid explanatory paragraphs, decorative badges, or spreadsheet labels.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
