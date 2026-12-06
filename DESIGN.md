# DESIGN.md — INK & GRID Design System

> **Every Grid Hides a World.**
> Original architectural puzzle UI system synthesizing tactile print editorialism, isometric architectural worlds, and crisp game-state clarity.

---

## 1. Visual Identity & Original Art Direction
Inspired by the tactile materiality and modular editorial rhythm observed in studio exhibition design (*SSEM FESTA*), translated into an original architectural puzzle world:
- **Materiality**: Warm stone-cream paper (`#EAE4D9` / `#F6F0E4`) paired with deep charcoal ink (`#1F2229`), matte terracotta (`#D85A32`), vivid cobalt (`#1844B8`), muted sage (`#6F9D95`), warm mustard (`#DFC662`), and espresso walnut (`#4A2E1B`).
- **Graphic Language**: Twin-peak architectural silhouettes, stepped isometric blocks, thin hairline rules (`1px solid`), crisp tabular numerals, and minimal geometric stamps.
- **Anti-Slop Guardrails**:
  - **The world itself is the interface**—no generic SaaS dashboards, no purple/blue neon gradients, no heavy glassmorphism cards, no bento-grid filler, and no emoji icons.
  - Every scene has **one clear visual focal point** surrounded by deliberate negative space.

---

## 2. Design Tokens (CSS Custom Properties)

```css
:root {
  /* Neutrals & Surfaces */
  --ig-canvas: #EAE4D9;         /* Warm stone-cream paper */
  --ig-surface: #FAF7F1;        /* Crisp editorial sheet */
  --ig-surface-alt: #DFD7C8;    /* Recessed tray / secondary */
  --ig-ink: #1F2229;            /* Primary ink & filled stone */
  --ig-ink-muted: #5C5B57;      /* Secondary labels & done clues */
  --ig-espresso: #4A2E1B;       /* Deep material grounding */
  --ig-rule: rgba(31, 34, 41, 0.14);

  /* Signature Architectural Accents */
  --ig-cobalt: #1844B8;         /* Primary interactive focal / Chapter beacon */
  --ig-terracotta: #D85A32;     /* Eureka Light / active highlight / alert */
  --ig-sage: #6F9D95;           /* Valid transition / water / safe state */
  --ig-mustard: #DFC662;        /* Discovered cipher / active DFA state */

  /* Typography */
  --ig-font-display: 'Iowan Old Style', Georgia, serif;
  --ig-font-sans: system-ui, -apple-system, 'Segoe UI', sans-serif;
  --ig-font-mono: ui-monospace, 'Cascadia Mono', Consolas, monospace;

  /* Radii & Motion */
  --ig-radius-sm: 4px;
  --ig-radius-md: 10px;
  --ig-radius-pill: 999px;
  --ig-ease-spring: cubic-bezier(0.2, 0.9, 0.3, 1.25);
  --ig-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}
```

### Accessibility & Contrast Rules
- Primary text (`#1F2229` on `#EAE4D9` or `#FAF7F1`): > 11:1 contrast ratio (WCAG AAA).
- Interactive Cobalt (`#1844B8` with `#FFFFFF` text): > 7.5:1 contrast ratio.
- Never rely on color alone: Cross (`×`), Filled (`#1F2229` solid block), and Unknown (`#FFFFFF` empty cell) are always distinct by shape + luminance.

---

## 3. Typography Hierarchy
- **Display Title**: Editorial serif (`2.4rem–3.6rem`, weight `500`, calm letter-spacing `0.06em`).
- **Chapter / Mode Kickers**: Compact sans/mono (`0.72rem–0.78rem`, weight `700`, `0.08em–0.12em` tracking).
- **Puzzle Clues & Room Codes**: `ui-monospace` with `font-variant-numeric: tabular-nums` so numbers align strictly with grid columns and rows.

---

## 4. Game UI & Multiplayer UX Specifications

### 4.1 Main Menu (Sanctuary)
- Full-viewport isometric architectural backdrop (`<canvas>` / `<svg>`) occupying the center.
- Quiet top-center title lockup (`INK & GRID` + *Every Grid Hides a World.*).
- Bottom-center anchored action strip: Primary CTA (**Begin Journey** / **Continue**), secondary links (**Daily Challenge**, **Multiplayer**, **Gallery**, **Studio**, **Free Play**, **60s Judge Demo**).

### 4.2 Multiplayer Lobby & Matchmaking (Design Spec)
- **Mode / Player Count**: Segmented selector (`2 Players Co-op` · `4 Players` · `Solo`), never buried in deep settings.
- **Room Creation & Invite**:
  - Large tabular **Room Code** (`e.g., IG-4829`) with 1-click **Copy Invite Link** and optional **QR Invite** (reusing `qr.mjs`).
  - **Player Presence Slots**: Compact horizontal strip of player badges (avatar silhouette + handle + `Ready` / `Selecting` state dot), clearly distinguishing Host vs Guest.
- **Matchmaking Search**: Quiet morphing status inside the top Dynamic Capsule (`Searching for architects… · Cancel`) without blocking the world backdrop.

### 4.3 Shared Puzzle Board & Player Presence
- **Board Dominance**: The Nonogram matrix + clues occupy 65%+ of the viewport; controls sit quietly along the lower edge or morphing top capsule.
- **Presence Indicators**: Remote players' active cells/cursors appear as subtle colored corner ticks or thin outlines (`--ig-cobalt`, `--ig-terracotta`, `--ig-sage`) that never obscure clue numbers or filled cells.
- **Clue Inspection**: Clicking any row/col clue morphs the top capsule into **Logic Lens** (`Beginner` overlap vs `Advanced` Minimal DFA + `F ∩ B` DP).

### 4.4 Completion, Daily Challenges & Community
- **Completion**: Smooth spatial reveal (Architectural Postcard / 2D-to-3D Extrusion / QR Reveal) + real stats (`Time`, `Actions`, `Hints`, `Hardest Clue`).
- **Daily Challenge**: Deterministic UTC date badge + `Gentle` / `Curious` / `Architect` tier + local streak.

---

## 5. Motion Design System
- **Tactile Press**: `90–150ms`, `scale(0.95)` on cell press with spring overshoot release.
- **Capsule Morph**: `300–450ms` `--ig-ease-out` on `border-radius`, `padding`, and content crossfade.
- **2D-to-3D Transformation**: Continuous `Freeze (0.3s) → Tilt (1.3s) → Extrude (1.7s)` without breaking spatial continuity.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` collapses transitions to `0.01ms`.

---

## 6. Reddit Devvit Constraints
- Zero external CDN dependencies (fonts, Three.js, icons must work offline or inline).
- Respect `inline: true` tall post viewport heights and mobile Reddit app touch targets (`touch-action: none` on the grid).
- Guard any `/api/*` calls behind `.devvit.net` / `?devvit=1` host checks so static GitHub Pages / Vercel builds never emit 404 errors.

---

## 7. Skill Orchestration & Visual QA Workflow
1. **Reference Research** → Ground decisions in `research/VISUAL-REFERENCE.md`.
2. **Art Direction** (`frontend-design`) → Enforce `DESIGN.md` palette, materiality, and anti-slop rules.
3. **Interaction & Spec** (`ui-ux-pro-max`) → Apply component states, accessibility, and responsive breakpoints.
4. **Composition** (`taste-skill`) → Check whitespace, focal hierarchy, and visual rhythm.
5. **Motion** (`emil-design-eng`, `animate`, `choreograph`) → Refine micro-interactions and transitions.
6. **Critique** (`impeccable`) → Audit contrast, alignment, typography, and clutter.
7. **Real Browser QA** (`playwright` MCP) → Verify `1440×900` desktop & `390×844` mobile with 0 console errors, 0 network errors, and 0 horizontal overflow before shipping.

**Conflict Rule**: No individual skill may override `DESIGN.md` brand tokens or replace the world-first spatial layout with a generic card dashboard.
