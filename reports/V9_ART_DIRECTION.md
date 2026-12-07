# INK & GRID V9 — Art Direction & Visual Upgrades Report

## 1. Home Composition Fix (Projected Building Bounds vs Canvas Area)
In V8, the `<canvas>` occupied ~78% of viewport height, but the 5 pavilions were spread across a `1320`-unit straight line (`-470` to `+475`), causing the actual projected buildings to occupy only ~26% of viewport height with excessive empty blue sky and flat sage ground.

In V9, the 5 pavilions are arranged in a **compact staggered crescent town** (`-342` to `+342` on a `960 × 470` rounded stone plaza) with `baseFrustum: 235` and `paddingRatio: 0.96`.

### Measured Desktop Composition (`1440 × 900`, `#/world-hub`)
- **Canvas Rect**: `x: 24, y: 122, w: 1392, h: 701` (`77.9%` of viewport height)
- **Header Height**: `56px` | **Footer Height**: `78px` | **Horizontal Overflow**: `false`
- **Projected Building Bounding Box** (via `THREE.Box3` corner projection in `SceneManager.ts`):
  - `minXPct`: `3.0%` to `maxXPct`: `95.2%` -> **Actual Visible Width: `92.2%`**
  - `minYPct`: `-5.4%` to `maxYPct`: `77.9%` -> **Actual Visible Height: `83.3%`** (buildings visually fill the central stage with clean sky margin above the Studio spire finial)
- **Visual Comparison**: `reports/v8-after-worldhub-1440x900.png` (before) vs `reports/v9-light-soft-studio.png` (after).

## 2. Three-Point Soft Toy Lighting Comparison
Extended `LightingPreset` in `studio-export/src/engine/sceneConfigs.ts` and `UnifiedSceneManager` in `studio-export/src/engine/SceneManager.ts` with hemisphere + warm key + cool-warm fill + rim lighting (`fillLight`, `rimLight`):
1. **`soft-studio` (Selected Default)** (`reports/v9-light-soft-studio.png`):
   - Hemisphere `#FFFBF4` / `#DDD3C4` (`1.55`), Key `#FFF6EA` (`1.25`), Fill `#EAF2FF` (`0.55`), Rim `#FFF0D6` (`0.45`).
   - Eliminates crushed black shadows while preserving matte toy saturation across cobalt, terracotta, ochre, sage, and cream.
2. **`courtyard-daylight`** (`reports/v9-light-courtyard-daylight.png`):
   - Brighter daylight key (`1.35`) with cooler sky fill (`#DCEBFF`, `0.58`); crisp outdoor feel, slightly higher specular contrast.
3. **`warm-golden`** (`reports/v9-light-warm-golden.png`):
   - Golden hour key (`#FFE5B8`, `1.35`) and warm rim (`#FFD699`, `0.55`); cozy evening tone, slightly deeper shade on recessed doorways.

## 3. Sculptural Craftsmanship & Grounding (`sceneBuilders.ts`)
- Replaced heavy black `M.ink` plinths under all 5 buildings with **warm rounded stone foundations** (`M.stone`, bevelled `makeRoundedBox` / `makeCyl`) + **soft radial `CanvasTexture` contact shadow discs** (`makeContactShadow`).
- Upgraded geometry silhouettes:
  - Softly curved gable prisms (`makeGablePrism` with quadratic curves & 4-segment bevels).
  - `LatheGeometry` bell dome on Play Together (`makeLatheDome`) and tapered curved spire on Studio (`makeLatheSpire`).
  - Warm glowing windows (`M.windowGlow` with `#FFD27D` emissive) and warm espresso doorways (`M.doorway` `#3B322C`) with thresholds and brass knobs.

## 4. Tiny Residents & Mobile Navigation
- **Residents**: Enlarged to `1.38×` scale with contact shadow discs, carried props (`parcel`, `backpack`, `palette`), stride/arm swing, head turns, and smooth doorway enter/exit scale animation at Daily (`doorwayPauseIdx: 1`).
- **Mobile World Hub (`390×844`, `360×800`)**: Added horizontal swipe gestures and `‹` / `›` snap-camera buttons (`WorldHubScreen.tsx`) with `frustum = Math.max(275, size.y * 1.15)` (`SceneManager.ts`) so neighboring pavilions peek cleanly without bottom-edge or side-edge hard clipping (`reports/v9-worldhub-390x844-fixed.png`, `reports/v9-worldhub-390x844-step2.png`).

## 5. Victory Collectible Reveal & Copy Cleanup
- Redesigned `ExhibitionFolioScreen.tsx` into a **`66.7%` (8-col) Hero 3D Collectible Stage + `33.3%` (4-col) Compact Summary**.
- Added automatic `THREE.Box3` camera framing and `Replay Reveal` + `Skip Reveal` + `3D Model | 2D Grid` toggle in `VoxelSculptureStage.tsx` with 3-point soft lighting and ACES Filmic tone mapping.
- Removed technical exhibition jargon (`EXHIBITION FOLIO // DRAFT`, `VERIFIED SOLVE`, `ARCHITECT · ARIA`, `COURTYARD`, `SPECIMEN INDEX`) and replaced invented player names with `Player 1`–`Player 4`.

## 6. Art Direction Quality Gates & Honest Critique
| Gate | Assessment & Evidence | What Can Still Improve |
| --- | --- | --- |
| **Composition** | `92.2%` width × `83.3%` height projected buildings on `1440×900` (`reports/v9-light-soft-studio.png`). | On `768×1024` tablet portrait, vertical height ratio is `38.6%`; a slightly tighter portrait frustum would fill more vertical space. |
| **Sculptural Quality** | `LatheGeometry` domes/spires, bevelled curved gables, warm stone bases, no black plinths. | Roof tiles and window mullions could use custom sculpted trim meshes from Blender once local Blender is installed. |
| **Cuteness & Residents** | `1.38×` toy residents with parcels/backpacks/palettes + doorway enter/exit (`reports/v9-worldhub-390x844-step2.png`). | Adding a subtle doorway open/shut flap or tiny dust puff on arrival would elevate the doorway transition further. |
| **Material & Lighting** | 3-point soft studio lighting eliminates crushed black shadows while preserving brand colors. | Subtle baked ambient occlusion maps on plaza corners would add even richer nook depth. |
| **Mobile Usability** | Swipe + `‹`/`›` snap-camera buttons with visible neighboring buildings (`reports/v9-worldhub-390x844-fixed.png`). | Adding a compact `"Play"` CTA pill inside the mobile footer would reduce one tap when entering the focused pavilion. |
| **Reward Satisfaction** | `66.7%` 3D Collectible Reveal verified on `10×10`, `15×15`, `20×20`, and custom puzzles (`reports/v9-folio-belltower-15x15.png`). | Adding a soft confetti/chime burst at `globalT === 1` would heighten the final snap-in moment. |

## 7. Animation Recordings & Known Limitations
- **Real Browser `.webm` Recordings**: Saved in `reports/videos/` (`worldhub-entrance-focus-return` and `board-unfold-and-reveal`).
- **Known Limitations**: Blender CLI, Spline, and Meshy external accounts are not connected in this environment, so all 3D geometry is procedural Three.js (`BufferGeometry` + `LatheGeometry` + bevelled `ExtrudeGeometry`).

