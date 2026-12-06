# INK & GRID — Performance Baseline (`PERFORMANCE_BASELINE.md`)

Measured on `http://127.0.0.1:4173/` (Vite production preview of `studio-export`) in Chromium via Playwright MCP at `1280×800`.

## 1. Initial Load & Bundle Baseline
- **DOMContentLoaded**: `197 ms`
- **Load Event End**: `198 ms`
- **HTML Document Transfer**: `1,009 B`
- **JS Bundle (`index-Cs5Opmal.js`)**: `244,286 B` transferred (`947.14 kB` raw / `245.82 kB` gzip from Vite build)
- **CSS Bundle (`index-Bh98zDXZ.css`)**: `7,915 B` transferred (`40.34 kB` raw / `7.65 kB` gzip)
- **External Font CSS**: Google Fonts `Playfair Display`, `Raleway`, `Red Hat Mono` (`1,104 B`, `132.8 ms`), `Material Symbols Outlined` (`709 B`, `132.8 ms`)

## 2. Frame Timing (`World Hub`, 30-frame `requestAnimationFrame` sample)
- **Average Frame Time**: `8.05 ms` (~`124.2 FPS`)
- **Median Frame Time**: `8.30 ms`
- **P95 Frame Time**: `8.50 ms`
- **Active `<canvas>` Count**: `1`

## 3. Navigation Stress Baseline (3 cycles × 3 screens = 18 transitions)
Executed `World Hub -> Daily Atelier -> World Hub -> Solo Courtyard -> World Hub -> Multiplayer Lobby -> World Hub` × 3:
- **JS Heap Before**: `12.86 MB` (`totalJSHeapSize: 20.38 MB` at initial load)
- **JS Heap After 3 Cycles**: `21.23 MB` (**`+8.37 MB` growth** across just 3 cycles)
- **Per-Switch Observed Sample Times** (including 150ms settle): `234.6 ms`, `158.3 ms`, `158.0 ms`, `151.4 ms`, `151.4 ms`, `150.6 ms`, `158.0 ms`, `150.6 ms`, `153.8 ms`
- **Console Errors**: `2` (`404 /favicon.ico`)
- **Console Warnings**: `22` (`THREE.WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.` repeated on each new `WebGLRenderer` mount)

## 4. Honest Measurement Notes
- **GPU Memory**: Direct VRAM usage is not exposed by browser `performance.memory`; only JS heap (`usedJSHeapSize`) and WebGL renderer/resource lifecycle counts are directly measurable in Chromium.
- **Root Cause of `+8.37 MB` Heap Growth & Warnings**: Every screen switch destroys and recreates a brand-new `THREE.WebGLRenderer`, `THREE.Scene`, `OrbitControls`, `MeshStandardMaterial`s, and geometries without geometry/material disposal, and runs an unconditional `requestAnimationFrame` loop even on static scenes.
