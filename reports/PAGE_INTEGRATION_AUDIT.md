# INK & GRID — Page Integration & Navigation Audit (`PAGE_INTEGRATION_AUDIT.md`)

Audited against `studio-export/src/App.tsx`, `studio-export/src/components/ArchitecturalHeader.tsx`, and all 10 screens in `studio-export/src/screens/`.

## 1. Screen Inventory (10 Unified Screens + Settings Modal)
1. `world-hub` (`WorldHubScreen.tsx`) — 3D `assets` scene, 5 pavilion pills, Enter CTA, sound toggle, settings trigger.
2. `daily-atelier` (`DailyAtelierScreen.tsx`) — 3D `dispenser` scene, today's parcel launch/restart, link to `daily-archive`.
3. `daily-archive` (`DailyArchiveScreen.tsx`) — December calendar grid, parcel preview card, play/replay selected day.
4. `solo-courtyard` (`SoloCourtyardScreen.tsx`) — 3D `courtyard` scene, 5 chapter selector, enter `solo-toytown`.
5. `solo-toytown` (`SoloToyTownScreen.tsx`) — 3D `village` scene with hopping pawn, 8-level selector, launch level.
6. `multiplayer-lobby` (`MultiplayerLobbyScreen.tsx`) — 3D `lobby` scene with floating `READY`/`JOINED` + player name badges, exhibit selector, co-op ruleset, Start Co-op / Leave Room.
7. `community-world` (`CommunityWorldScreen.tsx`) — Searchable/filterable community exhibit gallery, like toggle, play exhibit, link to `architect-studio`.
8. `architect-studio` (`ArchitectStudioScreen.tsx`) — 15×15 Nonogram editor, templates, symmetry/clear tools, Test Play, Publish to Community.
9. `gameplay` (`GameplayScreen.tsx`) — 10×10 / 15×15 / 20×20 Nonogram board, Fill/Cross/Erase/Pin tools, Logic Lens solver hint, undo/reset, auto-cross, co-op teammate attribution.
10. `exhibition-folio` (`ExhibitionFolioScreen.tsx`) — Victory reveal, ink-density postcard stats, PNG postcard export, Replay / Back / Next destination.
11. `SettingsModal` (`SettingsModal.tsx`) — Sound, Auto-Cross, Highlight Active Line, Show Timer (+ upcoming Adaptive Quality selector).

## 2. Identified Integration & UX Gaps
1. **No URL Hash / Browser History Integration**:
   - `App.tsx` stores `screen` only in React `useState`. Browser Back/Forward buttons do not navigate between screens, page refresh always resets to `world-hub`, and deep links (e.g. `#/lobby?room=ARCH-482` or `#/daily/6`) are not parsed.
2. **Abrupt Screen Transitions**:
   - Switching `screen` unmounts the previous screen and mounts the next screen with no transition coordination, causing a brief flash as a brand-new WebGL context initializes.
3. **3D Canvas Not Managed Centrally**:
   - Each of the 5 3D screens mounts an isolated `<Ssem3DStage>` that creates a separate `THREE.WebGLRenderer`, runs an unconditional 60 FPS `requestAnimationFrame` loop even when idle or hidden, and does not dispose geometries/materials.
4. **No Adaptive Quality or WebGL Context-Loss Fallback**:
   - Missing `High` / `Balanced` / `Performance` / `Fallback` quality tiers and `webglcontextlost` recovery.
5. **Devvit Client Sync Path**:
   - `reddit-devvit/scripts/sync-client.mjs` currently copies from root `dist/` (legacy V4 build) instead of supporting `studio-export/dist` when syncing the unified V6 build.
