# INK & GRID V10 — Devvit SDK Feedback (Actionable Notes)

1. **Monorepo Client Sync & `dist/client` Discovery**:
   - When integrating an existing Vite + React + Three.js app (`studio-export/`) into `reddit-devvit/`, keeping `sync-client.mjs` aligned with the active Vite `dist/` directory is critical; `devvit.json` could benefit from a built-in `prebuild` hook or clearer warning when `post.dir` contains stale multi-entry HTML files.
2. **Inline WebView CSP & External Fonts**:
   - External `<link>` tags to `fonts.googleapis.com` can be blocked or delayed inside Reddit's mobile WebView CSP. Providing an official `@devvit/web` asset/font bundling recipe (or local `@fontsource` guidance in the starter template) prevents fallback font flashes.
3. **Node/Windows `fs.cpSync` & Web Workers in `dist/client`**:
   - Vite module Web Workers (`solver.worker-*.js`) require relative asset resolution inside Devvit's inline WebView. Documenting `base: './'` + Worker CSP compatibility in `@devvit/web` saves significant debugging time.
4. **Realtime + Polling Resilience**:
   - Combining `realtime.send` on the server with lightweight `GET /api/room/state` polling on the client gave us deterministic multi-client sync locally and a safe fallback when WebSockets/SSE channels have no active listeners.
5. **Non-Interactive Auth Check**:
   - `npx devvit whoami` cleanly surfaces `Not currently logged in`, making CI/automated readiness checks unambiguous before attempting `devvit upload`.
