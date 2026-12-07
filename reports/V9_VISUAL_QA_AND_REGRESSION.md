# INK & GRID V9 — Visual QA & Regression Report

All checks were executed against the built production bundle (`npx tsc --noEmit; npm run build`, served via `vite preview --port 4173` with `/api` proxy to `local-dev-server.mjs` on port `8789`) using Playwright MCP (`browser.newContext()`).

## 1. Responsive 6-Viewport Verification (`#/world-hub`)
| Viewport | Horizontal Overflow | Projected Width % | Projected Height % | Status | Screenshot |
| --- | --- | --- | --- | --- | --- |
| `1920 × 1080` | `false` | `88.3%` | `85.3%` | Pass | `reports/v9-worldhub-1920x1080.png` |
| `1440 × 900` | `false` | `92.2%` | `83.3%` | Pass | `reports/v9-light-soft-studio.png` |
| `1280 × 720` | `false` | `79.3%` | `85.3%` | Pass | `reports/v9-worldhub-1280x720.png` |
| `768 × 1024` | `false` | `92.2%` | `38.6%` | Pass | `reports/v9-worldhub-768x1024.png` |
| `390 × 844` | `false` | `247.6%` (scroll/snap pan) | `65.4%` | Pass | `reports/v9-worldhub-390x844-fixed.png`, `reports/v9-worldhub-390x844-step2.png` |
| `360 × 800` | `false` | `237.6%` (scroll/snap pan) | `56.1%` | Pass | `reports/v9-worldhub-360x800-fixed.png` |

## 2. Victory Collectible Reveal (Real Complete Non-Trivial Puzzles)
Every puzzle below was solved cell-by-cell on the real gameplay board, waited `1600ms` for the `1100ms` rising animation to complete, and visually inspected:
- **10 × 10 Non-Architectural (`Mint Mushroom Bakery`, `ex3`)**: `100%` solved, auto-framed cleanly (`reports/v9-folio-mushroom-10x10.png`).
- **15 × 15 Custom Non-Architectural (`Toy Heart Emblem` via Studio)**: `100%` solved, `Replay Reveal` verified, `2D Grid` toggle verified (`reports/v9-folio-custom-heart.png`, `reports/v9-folio-custom-2d.png`).
- **20 × 20 Architectural (`Twin Gable Pavilion`, `ex5`)**: `100%` solved, auto-framed cleanly (`reports/v9-folio-twingable-20x20.png`).

## 3. Gameplay Board & Two-Client Multiplayer Regression
- **Gameplay Board (`1440 × 900`)**: Crisp clue alignment, 5×5 major grid lines, clean tool dock (`reports/v9-board-1440x900.png`).
- **Two-Client Multiplayer (`ctxA` + `ctxB`)**:
  - Host (`ctxA`) created room `IGHP9P`, guest (`ctxB`) joined via `#coop-join-code`, host clicked `START CO-OP SESSION →`, both navigated to `#/play`.
  - Host filled `Row 1 Column 1` -> Guest observed `bg-ink-charcoal` live sync (`cellSynced: true`).
- **Console / Page Errors**: `0` (`errors: []`).
