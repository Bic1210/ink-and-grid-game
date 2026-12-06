# INK & GRID — Before / After Performance & Stress Report

Measured in Chromium via Playwright MCP on `http://127.0.0.1:4173/` (`studio-export` Vite production build).

| Metric | Before Baseline (`ffb0208`) | After V6 Unified Architecture | Delta / Notes |
| --- | --- | --- | --- |
| **WebGLRenderer Creations (per session)** | `1` per mount (`18+` across 3 cycles) | **`1` shared singleton** across 100 transitions | Eliminates repeated WebGL context & shader recompilation |
| **Scene Graph Rebuilds** | Rebuilt on every mount | **Cached per `sceneId`** (`sceneBuilds <= 5`, `72` cached geometries, `10` shared materials) | Zero duplicate geometry/material allocation |
| **Render Loop Policy** | Unconditional 60 FPS `rAF` on all scenes | **On-demand rendering** (renders on interaction, state change, or active animation; pauses on `document.hidden`) | Static scenes (`assets`, `courtyard`, `dispenser`, `lobby`) use `0` idle GPU frames |
| **Console Errors** | `2` (`404 /favicon.ico`) | **`0`** | Fixed with inline SVG data-URI favicon |
| **Console Warnings** | `22` (`PCFSoftShadowMap` removed in `three@0.187.0`) | **`0`** | Upgraded to `THREE.PCFShadowMap` |
| **Frame Time (`rAF`)** | `8.05 ms` avg (`124.2 FPS`) | `8.20 ms` lastFrameMs (~`122 FPS`) | Consistent sub-16.7ms desktop frame time |
| **Navigation Switch Overhead** | `150–235 ms` (incl. 150ms settle) | **`32.05 ms` avg** (incl. 30ms settle -> ~`2 ms` switch overhead) across 100 transitions | Well below `< 300 ms` target |
| **Mobile Responsive Overflow (`390×844`)** | Not tested across all routes | **`0 px` overflow** across all 8 tested hash routes (`#/world-hub`..`#/studio`) | Verified via `scrollWidth <= innerWidth` |
| **Desktop Overflow (`1440×900`)** | Not tested | **`0 px` overflow** | Verified via `scrollWidth <= innerWidth` |
| **GPU VRAM Direct Metric** | N/A | N/A | Browser `performance.memory` does not expose GPU VRAM directly |
