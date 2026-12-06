# Reddit's Game of the Day Hackathon — INK & GRID (V4 Multiplayer Edition)

**Deadline**: Dec 9, 2026 at 10:00 UTC+8 (Dec 8, 18:00 PT)
**Event Page**: https://redditgameofday2026.devpost.com/rules

## What Is Built & Verified (`reddit-multiplayer-v4`)
1. **Multiplayer First (1–4 Players)**:
   - Supports **1P Solo**, **2P Co-op**, **3P Trio**, and **4P Quartet** with Room Code (`IGxxxx`), Copy Invite Link (`?room=...`), Ready Check, Auto-Start / Host Start, Reconnection recovery, and Host Migration (`dist/core/room-engine.mjs`).
2. **Two Co-op Mechanics**:
   - **Shared Canvas**: All players share the full board in real time with player-colored cell ticks, teammate cursor outlines, `Fill` / `Cross (×)` / `Clear` / `Suggest (?)` collaborative deduction marks, operation deduplication, and server-side solution validation.
   - **Hidden Clues (Asymmetric Co-op)**: Automatically splits Row Clues vs Column Clues across teammates so players must coordinate deductions together.
3. **SSEM FESTA-Inspired Unified Design (`DESIGN.md`)**:
   - Unifies Concept 01 (Exhibition Poster Launch Screen), Concept 02 (Architectural Folio Lobby), and Concept 03 (Spatial World, Logic Lens DFA + `F ∩ B` DP, 2D-to-3D Isometric City, QR Reveal, Community City).
4. **Devvit Web Server (`reddit-devvit/src/server/index.mjs`)**:
   - Uses `@devvit/web/server` (`redis` + `realtime.send` + `reddit.getCurrentUsername` + `reddit.submitCustomPost`) for persistent daily community city solve counts, multiplayer room sync, and Interactive Posts.

## Verified Test Results
- `node verify.mjs`: **25/25 puzzles** solved & validated (`failed=0`).
- `room-engine.mjs` unit test: Passed 1–4P join, full-room rejection, duplicate re-entry, `opId` deduplication, `suggest`, host migration, and server-side completion check.
- **Real 4-Client Playwright E2E (`1440×900` & `390×844`)**: Passed simultaneous 4-browser-context lobby join, real-time cell fill & `Suggest (?)` sync, reload reconnection, collective completion sync, 2P Hidden Clues clue-split, and mobile zero horizontal overflow (**0 console/page errors**).

## Remaining User Actions (Requires Reddit Auth before Dec 9, 10:00 UTC+8)
1. Log in to Reddit Developer CLI (browser OAuth required):
   ```powershell
   cd reddit-devvit
   npx devvit login
   ```
2. Playtest inside a public test subreddit (<200 members or with `devvit-dev-bot`) on both desktop and mobile Reddit:
   ```powershell
   npx devvit playtest <your-test-subreddit>
   ```
3. Upload app (`npx devvit upload`), verify app listing at `https://developers.reddit.com/apps/ink-and-grid-nonogram`, and submit on Devpost (`https://redditgameofday2026.devpost.com/`).
