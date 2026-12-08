# INK & GRID — Solver Engine

The puzzle engine underneath INK & GRID, evolved from a championship-grade
deterministic Nonogram solver research codebase (pure Node.js / TypeScript,
zero external dependencies, fully deterministic — no wall-clock branching).

INK & GRID's web runtime adapts this engine for two live roles:

- **Logic Lens 2.0** — the `O(k·n)` forward/backward bounded-block DP line
  solver (`block-line-solver.mjs`, adapted in
  `studio-export/src/engine/nonogramSolver.ts` + `solver.worker.ts`) derives
  forced fills, forced empties, overlaps and contradictions strictly from
  clues and the player's current board — it never reads the answer.
- **Daily bank certification** — every puzzle in the 120-day UTC daily bank
  was verified `UNIQUE` by bounded DP + DFS search before shipping, so every
  player worldwide gets one fair, single-solution grid per day.

## Engines (all original implementations)

| Module | Technique |
| --- | --- |
| `block-line-solver.mjs` | Bounded block DP line solver, `O(k·slack)`, reusable typed-array scratch buffers |
| `dfa-line-solver.mjs` | Automata/DFA DP line solver alternative |
| `line-cache.mjs` | Bitset/hash line-solution cache |
| `probing-2sat.mjs` | Ordered + conflict-driven probing, 2-SAT implication graph (SCC) |
| `cavity-bp.mjs` | Cavity-method belief propagation with dynamic programming |
| `solver-bp.mjs` | BP-driven full-board solver (the breakthrough configuration) |
| `nonogram-cnf.mjs` | Nonogram → CNF encodings (regular / DP) |
| `sat-cdcl.mjs`, `min-cdcl.mjs` | Pure-JS CDCL SAT fallback |
| `solver-rrr.mjs` | RRR-style randomized restarts with deterministic work budgets |
| `portfolio.mjs` | Portfolio controller routing between engines |
| `validator.mjs` | Independent solution validator |

## Running

All modules are plain ESM JavaScript — no build step, no dependencies:

```bash
node solver/tests/test-cavity-dp.mjs
```

## License

MIT (see repository root `LICENSE`).
