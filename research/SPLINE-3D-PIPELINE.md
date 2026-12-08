# INK & GRID — Spline 3D Game Art & Three.js Integration Pipeline (Option B + C)

## 1. Strategic Architecture (Option B + C)
- **3D Scene & Asset Authoring**: **Spline** (`https://mcp.spline.design/mcp` / Spline Desktop / Spline Hana) + **Meshy** (Image-to-3D from `research/references/`) + **Three.js** runtime.
- **Why Option B + C (Local `.glb` + Pre-rendered Fallback)**:
  - Reddit Devvit enforces strict CSP / external network restrictions on client bundles.
  - All `.glb` / `.gltf` models, textures, and fallback `.png`/`.webp` renders MUST be bundled locally inside the app instead of referencing live `prod.spline.design` CDN URLs.
- **Separation of Concerns**:
  1. **3D World First**: Author 5 cohesive SSEM FESTA-inspired architectural designer toys and 5 interactive worlds (`Solo Journey`, `Daily Puzzle`, `Daily Archive`, `Community World`, `Multiplayer Lobby`).
  2. **UI Around 3D**: Keep HUD/clues/room controls lightweight so the 3D world and the playable Nonogram board always command visual priority.

---

## 2. Antigravity MCP Setup Status
- **Config File**: `C:\Users\aybk0\.gemini\config\mcp_config.json`
- **Configured Server**:
  ```json
  "spline": {
    "url": "https://mcp.spline.design/mcp"
  }
  ```
- **Activation Required by User**:
  1. Open **Additional Options (`...`) > MCP Servers** in Antigravity.
  2. Reload MCP servers and complete **Spline OAuth sign-in**.
  3. (Optional) Install the official **Meshy** plugin (`antigravity-plugins-partners/plugin/meshy`) for direct Image-to-3D `.glb` generation from `research/references/`.

---

## 3. SSEM FESTA 3D Art & Material Specification
- **Proportions**: Chubby, compact, organically rounded designer-toy silhouettes; sculptural roofs; oversized doors & windows; soft geometric bevels.
- **Materials**: Matte clay / architectural ceramic (`roughness: 0.78–0.88`, `metalness: 0.0–0.05`), zero glossy plastic or harsh gradients.
- **Brand Palette**:
  - Primary Cobalt: `#1844B8`
  - Secondary Terracotta: `#D85A32`
  - Accent Ochre: `#DFC662`
  - Accent Sage: `#6F9D95`
  - Stone-Cream Paper / Terrain: `#EAE4D9` / `#FAF7F2`
  - Deep Ink Outline / Framing: `#141414`

---

## 4. Three.js Object Naming & Animation Contract
To bind raycasting, hover, bounce, door-opening, and camera focus cleanly when `.glb` files are exported from Spline/Meshy:

| Scene | Required Named Nodes in `.glb` | Interactive States |
| :--- | :--- | :--- |
| **Asset Library (Prompt 01)** | `House_StripedGable`, `Pavilion_RoundedArch`, `House_ModularBlock`, `Village_Connected`, `Tower_Whimsical` | Shared material & scale normalization |
| **Solo Journey (Prompt 02)** | `Chapter_01` .. `Chapter_05` (with optional `*_Door` child) | Idle, Hover (scale 1.06), Selected (bounce + camera focus), Unlocked (door open), Completed (badge glow), Locked (muted) |
| **Daily Puzzle (Prompt 03)** | `Dispenser_Body`, `Dispenser_Dial`, `Dispenser_Hatch`, `Collectible_Slot` | Idle, Hover, Selected, Opening, Revealing (swappable `Collectible_Slot`), Completed |
| **Daily Archive** | `Cabinet_Frame`, `Shelf_01` .. `Shelf_04`, `Specimen_*` | Rotate / inspect solved architectural collectibles |
| **Community World (Prompt 04)** | `Exhibit_Daily`, `Exhibit_Architect`, `Exhibit_Pixel`, `Exhibit_Featured` | Expandable modular village plots, hover + focus |
| **Multiplayer Lobby** | `Table_Center`, `Figure_P1` .. `Figure_P4` | Figures appear & wave as players join slots `01`–`04` |

---

## 5. Three.js Runtime Requirements (Reddit Devvit Compatible)
- Orthographic camera with responsive framing (desktop & mobile).
- Raycasting click/tap + subtle hover + reduced-motion (`prefers-reduced-motion`) support.
- Lightweight baked/soft shadow plane, lazy-loaded `.glb` chunks, and static pre-rendered `.png`/`.webp` fallback if WebGL is unavailable.
- Zero modifications to existing puzzle logic, multiplayer sync, `dist/`, Vercel deployment, or existing GitHub branches until 3D assets are approved.
