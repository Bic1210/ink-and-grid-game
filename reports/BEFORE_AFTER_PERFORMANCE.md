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
| **JS Bundle Split & Build** | `947.14 kB` single JS (`245.82 kB` gzip) + `> 500 kB` chunk warning | **`155.81 kB` app JS (`34.67 kB` gzip)** + `three-vendor` (`146.15 kB` gzip) + `react-vendor` (`68.15 kB` gzip), `0` warnings | Vite 8 Rolldown vendor chunking + `emptyOutDir: true` |
| **Responsive Overflow (All 6 Viewports × 8 Routes)** | `768×1024` overflowed `254–304 px`; `1280×720` Lobby overflowed `364 px` | **`0 px` overflow** on `360×800`, `390×844`, `768×1024`, `1280×720`, `1440×900`, `1920×1080` | Fixed `ArchitecturalHeader` (`hidden lg:flex`) & Lobby (`minmax(0,1fr)`) |
| **3D Scene Framing (Solo Toy Town)** | Front corner of stone plinth clipped at bottom | **100% unclipped** (`bounds.expandByObject(root)`, `baseFrustum: 345`) | Verified via `final_step_70.png` |
| **Adaptive Quality Live Toggle** | N/A | **Verified** (`fallback` shows static view; `balanced` restores `<canvas>`) | Verified live on World Hub |
| **GPU VRAM Direct Metric** | N/A | N/A | Browser `performance.memory` does not expose GPU VRAM directly |
