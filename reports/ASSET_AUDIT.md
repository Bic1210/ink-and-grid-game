# INK & GRID — 3D Asset & Scene Inventory (`ASSET_AUDIT.md`)

Generated from actual repository inspection of `C:\Users\aybk0\Documents\ChatGPT\做小玩具\nonogram-daily-studio` on branch `performance-3d-integration-v6` (checkpoint `ffb0208`).

## 1. Repository 3D Format Reality Check
- **External 3DGS / Mesh Files (`.ply`, `.splat`, `.spz`, `.sog`, `.glb`, `.gltf`)**: **0 files** in the repository.
- **Actual 3D Implementation**: Procedural Three.js (`three@^0.187.0` + `OrbitControls` + `RoundedBoxGeometry`) architectural art-toy scenes defined in `studio-export/src/components/Ssem3DStage.tsx` (`27,323` bytes), paired with high-resolution static Stitch/Gemini concept & fallback images in `design-concepts/` and `stitch-v5-unified/`.

## 2. Procedural 3D Scene Inventory (`Ssem3DStage.tsx`)

| Scene ID | Screen(s) | Procedural Builders / Objects | Approx. World Bounds / Target | Default Orthographic Frustum & Camera | Interaction & Animation | Static Fallback / Reference |
| --- | --- | --- | --- | --- | --- | --- |
| `assets` | `WorldHubScreen` | 5 modular pavilions (`Building_Daily` / `House_StripedGable`, `Building_Multiplayer` / `Hall_Dome`, `Building_Solo` / `Tower_Stepped`, `Building_Community` / `House_ModularBlock`, `Building_Studio` / `Village_Connected`) + stone plinth + 3 trees | Radius ~`360` around `(0, 80, 0)` | `frustum=285`, `camPos=[-380, 290, 420]`, `target=[0, 80, 0]` | Raycast hover (`1.06×`), selection (`1.10×`), click-to-select mode; static idle | `design-concepts/3d-sandbox/fallback-assets.jpg` (`18,653 B`) |
| `courtyard` | `SoloCourtyardScreen` | 5 stepped chapter pavilions (`Chapter_01`..`Chapter_05`) on stepped stone courtyard + 4 trees | Center `(0, 75, 0)` | `frustum=310`, `camPos=[-340, 310, 440]`, `target=[0, 75, 0]` | Raycast hover & selection (`1.10×`), click-to-select chapter; static idle | `design-concepts/stitch-exported/courtyard-fallback.jpg` (`32,170 B`) |
| `village` | `SoloToyTownScreen` | Stepped village boardwalk with 8 level pads (`Level_01`..`Level_08`), trees, and animated cobalt `Pawn` | Center `(0, 75, 0)` | `frustum=290`, `camPos=[-310, 330, 410]`, `target=[0, 75, 0]` | Hopping pawn (`Math.abs(Math.sin(clock)) * 4`) interpolating between level coords | `design-concepts/stitch-exported/solo-journey-stitch-raw.png` (`163,606 B`) |
| `dispenser` | `DailyAtelierScreen` | Gachapon/parcel dispenser (`Dispenser_Body`, `Dispenser_Dial`, `Dispenser_Hatch`, `Collectible_Slot`) + translucent dome (`dome`) | Center `(10, 125, 0)` | `frustum=230`, `camPos=[-210, 210, 420]`, `target=[10, 125, 0]` | Interactive dial/hatch/collectible; dome lifts (`y=228`) on `progress`, slot scales (`0.55`) on `completed` | `design-concepts/stitch-exported/daily-puzzle-stitch-raw.png` (`222,530 B`) |
| `lobby` | `MultiplayerLobbyScreen` | Circular stone base, drafting table with 5×5 Nonogram board, 4 blushing SSEM art-toy characters (`Figure_P1`..`Figure_P4`) + floating 2D projected head labels (`status` + `badge` + `text`) | Radius `305` around `(0, 85, 0)` | `frustum=225`, `camPos=[0, 220, 430]`, `target=[0, 85, 0]` | Raycast hover/click (toggles Leo `READY`/`JOINED`), OrbitControls drag/zoom, 2D DOM label projection | `design-concepts/stitch-exported/multiplayer-lobby-stitch-raw.png` (`280,261 B`) |

## 3. Identified Asset & Pipeline Gaps
1. **No shared geometry/material cache**: Every mount of `Ssem3DStage` creates a fresh set of `MeshStandardMaterial`s and primitive geometries without disposing geometries/materials on unmount.
2. **No automatic Box3 camera framing / composition modes**: Frustum and camera positions are hardcoded per `sceneId` rather than adapting to container aspect ratio (`Contain`, `Hero`, `Diorama`, `Detail`) or safe-area padding.
3. **No static image fallback on WebGL failure**: `webglcontextlost` or WebGL creation failure leaves a blank container instead of falling back to the approved Stitch/reference images.
4. **Deprecated Three.js shadow map**: `THREE.PCFSoftShadowMap` was removed in `three@0.187.0`, emitting console warnings on every renderer creation.
