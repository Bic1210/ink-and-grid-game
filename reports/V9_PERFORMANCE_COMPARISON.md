# INK & GRID V9 — Performance & Build Comparison

## 1. Build & Typecheck Verification
- `npx tsc --noEmit`: Exited `0`
- `npm run build` (`vite v8.4.1`): Exited `0` in `331ms`
  - `dist/index.html`: `2.47 kB`
  - `dist/assets/index-CX6OgsoT.css`: `46.03 kB`
  - `dist/assets/index-CtFu78wn.js`: `184.74 kB`
  - `dist/assets/react-vendor-H-BmfvRi.js`: `218.22 kB`
  - `dist/assets/three-vendor-DpuynnE-.js`: `586.26 kB`

## 2. Runtime WebGL & Frame Timing (`1440 × 900`, `#/world-hub`)
Measured via `window.__INK_GRID_PERF__` and a 45-frame `requestAnimationFrame` loop in Playwright:
- **WebGL Renderer Creations (`rendererCreations`)**: `1` (persisted across World Hub -> Daily Atelier -> World Hub navigation; zero context leaks)
- **Scene Builds (`sceneBuilds`)**: `1` on World Hub, `2` after entering Daily Atelier (cached in `sceneCache`)
- **Cached Geometries**: `76` (World Hub) / `86` (after Daily Atelier)
- **Cached Materials**: `13`
- **Frame Rate (`rAF`)**: `121.2 FPS` (`avgMs: 8.25ms`, `p95Ms: 8.4ms`, `lastFrameMs: 8.4ms`)
- **Quality Tier**: `balanced` (no adaptive quality downgrade triggered)
