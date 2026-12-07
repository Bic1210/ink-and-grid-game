# INK & GRID V8 — Living Toy World, Spatial Motion & Visual QA Report

Branch: `living-toy-world-v8` (branched cleanly from V7 `e2ec208`; V7, V6, V4, and production remain intact).

## 1. Art Direction, Composition & Motion Upgrades Implemented
1. **Dominant Living Toy World (`WorldHubScreen.tsx`, `sceneBuilders.ts`, `sceneConfigs.ts`, `SceneManager.ts`)**:
   - Removed the cramped `340/440/500px` / `max-w-[1280px]` container caps; the 3D scene now occupies **71.8%–81.6%** of viewport height across all 6 tested resolutions (`1440×900`, `1920×1080`, `1280×720`, `768×1024`, `390×844`, `360×800`) with `0 px` horizontal overflow.
   - Connected the 5 pavilions with varied orientations, raised stepped terraces, winding cobblestone paths, central plaza, benches, mailbox, trees, and a gently rotating rooftop windmill.
   - Added **7 lightweight procedural toy residents** (postman carrying a parcel, waving neighbors, backpack traveler, studio artist with palette, seated reader) using shared cached geometries & materials (`raycast` disabled so clicks on pavilions are never blocked; scaled to `3` residents in `performance` tier and `0` in `fallback` tier; paused when tab is hidden).
   - **Mobile Focused Framing**: On narrow viewports (`width < 640px`), `SceneManager` focuses the camera directly on the active pavilion (`v8-after-worldhub-390x844.png`) rather than shrinking the entire town tiny.
2. **Spatial Entrance Transitions (`SceneManager.focusAndEnter` + `WorldHubScreen`)**:
   - Single-click / tap on any 3D pavilion or dock pill smoothly zooms and eases the camera target (`260ms`, interruptible, respects `prefers-reduced-motion`) before entering the pavilion.
3. **Architectural Drawing Board Unfolding (`GameplayScreen.tsx` + `index.css`)**:
   - Fresh puzzle launches open with a 3D perspective unfold (`rotateX(-64deg) scale(0.74)` -> `rotateX(0) scale(1)` over `480ms`); resumed boards & `prefers-reduced-motion` open immediately.
   - Fixed a real timer-dependency bug in `GameplayScreen.tsx` where `elapsedSeconds` ticking could cancel the `420ms` victory timeout after `100%` completion.
4. **Signature 2D Puzzle → 3D Voxel Sculpture Reveal (`VoxelSculptureStage.tsx` + `ExhibitionFolioScreen.tsx`)**:
   - Solved Nonograms rise block-by-block into a rotatable 3D voxel sculpture colored by player ownership or architectural accent, with a `Skip Reveal` button and `3D Sculpture` / `2D Grid` toggle.
5. **External Tool Verification**:
   - Checked `list_plugin_accounts`: only `gdrive` is connected (no Spline/Meshy account authenticated). Therefore, all 3D models & animations are built cleanly with our local zero-dependency Three.js pipeline rather than fabricating external tool calls.

## 2. Measured Performance & Regression Results (Playwright Chromium)
- **World Hub FPS with 7 Living Residents + Windmill**: `62.5 FPS` (`15.99 ms` avg rAF, `8.4 ms` lastFrameMs), `rendererCreations: 1`, `cachedGeometries: 78`, `cachedMaterials: 10`.
- **Responsive Viewport Matrix (`overflowPx === 0` on all 6)**:
  - `1440×900` (`77.9%` height), `1920×1080` (`81.6%`), `1280×720` (`72.4%`), `768×1024` (`76.5%`), `390×844` (`73.2%`), `360×800` (`71.8%`).
- **E2E & Multi-Client Regression**:
  - Spatial Entrance (`Solo Journey` -> `#/solo`): Passed.
  - Board Unfold (`Open Today` -> `#/play`): Passed.
  - Studio Clear -> 1-cell Draw -> `TEST PLAY` -> Solve -> 3D Voxel Sculpture (`#/folio`) -> `2D Grid` toggle: Passed.
  - Two-Client Live Co-op (`IGF38S`, `ctx1` + `ctx2`, Ready -> `#/play` -> live cell `(0,0)` sync): Passed.
- **Screenshots Captured**: `v8-worldhub-1440x900.png` (V7 Before), `v8-after-worldhub-1440x900.png`, `v8-after-worldhub-390x844.png`, `v8-after-gameplay-1440x900.png`, `v8-after-folio-1440x900.png`.
