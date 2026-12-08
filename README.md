# INK & GRID — Architectural Nonogram & Living 3D Toy Town

A collectible Nonogram puzzle game built with **React, TypeScript, Three.js, and Devvit Web** (`@devvit/web`), featuring a living 3D designer-toy town hub, a **120-day uniqueness-verified UTC daily puzzle bank**, **Logic Lens 2.0** (zero-spoiler DP hint engine), **2–4 player real-time co-op rooms**, and **rotatable 3D voxel collectible reveals**.

## Key Features
- **Living 3D Toy Town (`#/world-hub`)**: 5 sculpted pavilions (`Daily Puzzle`, `Play Together`, `Solo Journey`, `Community`, `Studio`) with 3-point studio lighting, contact shadows, 7 animated toy citizens, and mobile swipe / snap-camera navigation.
- **120-Day UTC Daily Atelier (`#/daily`)**: Pre-verified `UNIQUE` puzzle bank (`2026-12-01` to `2027-03-30` UTC), server-authoritative UTC date sync (`/api/init`), UTC countdown, and idempotent per-user daily completion tracking (`/api/complete`).
- **Logic Lens 2.0**: Web Worker $O(k \cdot n)$ forward/backward DP solver (`studio-export/src/engine/nonogramSolver.ts`) that derives forced fills, forced empties, overlaps, contradictions, and lookahead deductions strictly from clues and current board state.
- **2–4 Player Co-op (`#/multiplayer`)**: Room creation/join by code, ready states, authoritative server board (`room-engine.mjs`), Redis persistence, and Realtime/polling sync.
- **3D Collectible Reveal & Studio (`#/studio`)**: Solved grids extrude into auto-framed, rotatable 3D voxel sculptures (`Replay Reveal`, `Skip Reveal`, `2D Grid` toggle).
- **Championship-Grade Solver Engine (`solver/`)**: deterministic pure-JS Nonogram engines — bounded block DP (`O(k·slack)`), DFA DP, probing + 2-SAT SCC, cavity belief propagation, CNF encodings, pure-JS CDCL, RRR restarts, and a portfolio controller (`solver/README.md`). The daily bank's `UNIQUE` certification and Logic Lens 2.0's spoiler-free deductions both run on this lineage (web adaptation: `studio-export/src/engine/nonogramSolver.ts`).

## Local Development & Verification
```powershell
# 1. Run solver unit tests
node tests/test-v10-solver.ts

# 2. Typecheck & build React + Three.js client
cd studio-export
npx tsc --noEmit
npm run build

# 3. Sync client + server bundle into reddit-devvit/dist
cd ../reddit-devvit
npm run build

# 4. Run local Devvit-compatible server (port 8789) + Vite preview (port 4173)
node scripts/local-dev-server.mjs
```

## Reddit Devvit Deployment
```powershell
cd reddit-devvit
npx devvit login
npm run upload
npx devvit playtest <your-test-subreddit>
```

## License
MIT (`LICENSE`)
