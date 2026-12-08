---
name: ink-grid-game-design
description: Project-specific Game Design & Design Engineering skill for INK & GRID (and reusable architectural puzzle/game products). Enforces DESIGN.md, SSEM FESTA-inspired tactile art direction, multiplayer game UI patterns, Reddit Devvit constraints, and the 10-step design-to-code QA workflow without letting sub-skills override brand identity.
---

# INK & GRID — Game Design Engineering Skill

Use this skill whenever designing, prototyping, critiquing, or implementing UI/UX for **INK & GRID** (or inheriting its architectural design language in companion projects).

## 1. Non-Negotiable Brand & Design Rules
1. **Read `DESIGN.md` first**: All colors, typography, radii, motion timings, and anti-slop rules live in `DESIGN.md`. Never invent competing palettes or generic dark/neon themes.
2. **The World Is the Interface**: Keep the architectural canvas or puzzle grid as the single focal center. Controls belong in the morphing top capsule or quiet edge pills—never a 3-column SaaS dashboard.
3. **Respect Existing Code**: Never break `dist/solver/`, `verify.mjs`, or existing Mystery Room / Free Play flows when iterating on UI.

## 2. Sub-Skill Responsibility Matrix (No Overlaps!)
When multiple design skills are active, assign each a strict lane:
- **`frontend-design`**: Art direction, materiality, and atmospheric world framing.
- **`ui-ux-pro-max`**: Component ergonomics, keyboard/touch accessibility, multiplayer lobby & HUD patterns.
- **`taste-skill`**: Composition balance, negative space, and anti-AI-slop enforcement.
- **`emil-design-eng` / `animate` / `choreograph`**: Micro-interactions (`90–150ms`), capsule morphs, and `prefers-reduced-motion`.
- **`impeccable`**: Post-implementation design critique and polish pass.
- **`playwright` (MCP)**: Real browser & mobile (`1440×900` & `390×844`) visual + functional verification.

## 3. Mandatory 10-Step Design-to-Code Workflow
Never jump straight from a single prompt to production code. Follow this sequence:
1. **Reference Research**: Check `research/VISUAL-REFERENCE.md`.
2. **Art Direction**: Lock chapter palette & focal composition per `DESIGN.md`.
3. **Design Tokens**: Verify CSS variables (`--ig-*`) and contrast ratios.
4. **Visual Concepts**: Sketch 2–3 distinct HTML/SVG or Stitch/Figma concepts before editing live game code.
5. **Interactive Prototype**: Validate states (hover, press, focus, error, empty, loading, mobile).
6. **Implementation**: Integrate cleanly with zero external runtime dependencies (Devvit-safe).
7. **Browser Screenshots**: Capture desktop (`1440×900`) and mobile (`390×844`) via Playwright.
8. **Design Critique**: Audit using `impeccable` checklist (hierarchy, spacing, clue legibility).
9. **Revision**: Fix any clipping, overflow, or contrast issues.
10. **Final Visual QA**: Re-verify 0 console errors, 0 failed requests, 0 horizontal overflow.

## 4. Multiplayer & Community UX Checklist
- Keep room codes in `tabular-nums` monospace with 1-click Copy + optional QR invite.
- Show player presence with minimal corner ticks/badges that never obscure Nonogram clues.
- Separate pre-game lobby (player count, ready state, invite) from active board play.
- Enforce Reddit Devvit offline/static constraints (no external CDNs; guard `/api/*` behind `.devvit.net`).
