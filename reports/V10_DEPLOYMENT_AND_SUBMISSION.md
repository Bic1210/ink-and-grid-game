# INK & GRID V10 — Reddit Deployment Audit & Hackathon Submission Package

## 1. Status Classification Matrix
| Area / Deliverable | Status | Concrete Evidence |
| --- | --- | --- |
| Branch `hackathon-release-v10` from V9 `6922f27` | **IMPLEMENTED & TESTED LOCALLY** | `git checkout -b hackathon-release-v10` |
| Fix `reddit-devvit/scripts/sync-client.mjs` (`studio-export/dist` + `room-engine.mjs`) | **IMPLEMENTED & TESTED LOCALLY** | `npm run build` in `reddit-devvit/` copies V10 Vite client + server into `reddit-devvit/dist/` |
| Devvit Server (`/api/init` UTC date, idempotent `/api/complete`, `/api/room/*`, Redis, Realtime) | **IMPLEMENTED & TESTED LOCALLY** | `reddit-devvit/src/server/index.mjs` + `local-dev-server.mjs` (`deduplicated: false` -> `true`, `totalSolves` stays `1`) |
| 120-Day Pre-Verified UTC Daily Puzzle Bank (`DAILY_BANK_120`) | **IMPLEMENTED & TESTED LOCALLY** | `scripts/generate-daily-bank.ts` -> `studio-export/src/data/dailyBank120.ts` (120 `UNIQUE` puzzles, UTC countdown) |
| Exact Nonogram DP Solver & Uniqueness Verifier (`UNIQUE`/`MULTIPLE`/`UNSAT`/`TIMEOUT`) | **IMPLEMENTED & TESTED LOCALLY** | `tests/test-v10-solver.ts` passed (`0` failures) + Web Worker `solver.worker.ts` |
| Logic Lens 2.0 (Clue + Board DP deductions, Apply/Dismiss, zero answer peeking) | **IMPLEMENTED & TESTED LOCALLY** | `reports/v10-logic-lens-2.png` (`ROW 4 OVERLAP (10 CELLS)`) |
| 2–4 Player Co-op Regression & WebGL Fallback | **IMPLEMENTED & TESTED LOCALLY** | Room `IGPHL6` synced (`synced: true`), WebGL-blocked `#/world-hub` rendered cleanly |
| **Live Reddit Upload, Subreddit Install, Interactive Post & Reddit Web/Mobile Test** | **UPLOADED — PLAYTEST PENDING** | `npm run upload` succeeded as `u/bickypicky`; app live at https://developers.reddit.com/apps/picky-bicky and auto-installed to playtest sub `r/picky_bicky_dev` (private) |

## 2. Remaining Live Playtest Steps (login & upload DONE 2026-12-08)
`npx devvit whoami` -> `Logged in as u/bickypicky`; `npm run upload` succeeded and auto-installed the app to the auto-created playtest subreddit `r/picky_bicky_dev`. Remaining steps, in a browser logged in as `u/bickypicky`:
1. Open https://www.reddit.com/r/picky_bicky_dev — check whether the install trigger already created the "INK & GRID — Daily Co-op Nonogram" post; if not, use the moderator menu -> **Create INK & GRID Daily Post** (`/internal/menu/post-create`).
2. Open the post, playtest on Reddit web (and mobile WebView), verify the daily puzzle, Logic Lens 2.0, co-op rooms, and the `COMMUNITY SOLVED` counter all work live.
3. (Recommended for judging) In subreddit settings, switch `r/picky_bicky_dev` from private to public, or create a public test sub and `npx devvit playtest <your-public-test-subreddit>`.
4. Copy the **Public Reddit Demo Post URL** into Section 3 below before submitting on Devpost.

---

## 3. Devpost Hackathon Submission Copy (English)

- **Project Name**: INK & GRID
- **Tagline**: A living 3D designer-toy town where every daily Nonogram solved becomes a collectible sculpture — solo or live co-op on Reddit.
- **App Listing URL**: https://developers.reddit.com/apps/picky-bicky
- **Public Reddit Demo Post URL**: https://www.reddit.com/r/picky_bicky_dev/comments/1yfux8p/ink_grid_daily_coop_nonogram/
- **Test Subreddit URL**: https://www.reddit.com/r/picky_bicky_dev *(public since 2026-12-09 after Reddit's settings review; <200 members)*
- **Backup Test Subreddit** (app also installed, post auto-created): https://www.reddit.com/r/InkGridDaily/ — post: https://www.reddit.com/r/InkGridDaily/comments/1yg3vsi/ink_grid_daily_coop_nonogram/

### Inspiration
Most web Nonograms are flat black-and-white spreadsheets. We wanted solving a logic puzzle to feel like opening a blind-box toy capsule in a sunlit miniature town: each pavilion opens a mode, tiny toy citizens stroll past doorways, and finishing a grid extrudes your solved pixels into a rotatable 3D collectible.

### What It Does
- **Living 3D Toy Town Hub**: 5 sculpted pavilions (`Daily Puzzle`, `Play Together`, `Solo Journey`, `Community`, `Studio`) with 3-point studio lighting, contact shadows, and 7 animated toy citizens.
- **120-Day UTC Daily Atelier**: Every player worldwide gets the same uniqueness-verified puzzle each UTC day, with a live UTC countdown, server-authoritative date sync (`/api/init`), and idempotent per-user completion tracking (`/api/complete`).
- **Logic Lens 2.0**: Runs an $O(k \cdot n)$ forward/backward DP line solver in a Web Worker against the player's current board and clues (never reading the answer) to explain forced overlaps, exclusions, and contradictions with one-click Apply/Dismiss.
- **Real-Time Co-op Rooms**: 2–4 players create/join rooms by 6-character code, ready up, and solve on a shared authoritative board with conflict-safe cell ownership and live sync.
- **3D Collectible Reveal & Studio**: Solved puzzles reveal as an auto-framed, rotatable 3D voxel sculpture; Studio lets players design and verify their own unique-solution puzzles.

### How We Built It
- **Frontend**: React 19, TypeScript, Tailwind CSS, Three.js (`UnifiedSceneManager` with shared WebGLRenderer, cached `BufferGeometry`/`LatheGeometry`/`ExtrudeGeometry`, `VoxelSculptureStage` with `Box3` auto-framing), and a dedicated Web Worker (`solver.worker.ts`) for non-blocking DP line solving.
- **Backend (Devvit Web)**: `@devvit/web/server` (`index.mjs` + `room-engine.mjs`) using Redis for room state, idempotent UTC daily completion sets, and best-time leaderboards, plus `realtime.send` with HTTP polling fallback.

### Challenges & Accomplishments
- **Eliminating Modulo Repeats**: Replaced the 12-puzzle loop with a 120-day pre-generated bank where every grid was exhaustively verified `UNIQUE` by bounded DP + DFS.
- **True Logical Hints**: Built a clean $O(k \cdot n)$ DP line solver so Logic Lens explains *why* a move is forced from current marks and clues rather than peeking at the solution.
- **Visual Craftsmanship**: Upgraded from procedural primitives to bevelled curved gables, `LatheGeometry` domes/spires, 3-point soft lighting, and mobile snap-camera navigation.

### Technical Innovation
- **Zero-Spoiler DP Hint Engine**: Explains row/column overlaps, remaining-cell exclusions, and 1-step lookahead contradictions off the main thread.
- **Single-Renderer 3D Lifecycle**: `UnifiedSceneManager` reuses one WebGL context across Hub, Daily Atelier, Solo Toy Town, and Co-op Lobby while cleanly disposing `VoxelSculptureStage` on exit.

### What's Next
- Run the live Reddit playtest on `r/picky_bicky_dev` (web + mobile WebView), expand the daily bank to 365 days, and grow the community leaderboard.

### Third-Party Assets & Licenses
- **Code & 3D Models**: 100% original procedural Three.js geometry and TypeScript code under **MIT License** (`LICENSE`).
- **Runtime Libraries**: React, Three.js (`OrbitControls`), `@devvit/web`.
- **Fonts/Icons**: Google Fonts (`Playfair Display`, `Raleway`, `Red Hat Mono`, `Material Symbols Outlined`) with system font fallbacks; note that strict Devvit WebView CSP environments fall back to local system serif/sans/mono stacks.
