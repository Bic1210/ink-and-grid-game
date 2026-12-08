// Portfolio Controller:
// 1. Fast Phase 2 (Bounded Block DP + Line Cache + Dirty Queue + Undo Trail + Ordered Probing + Heuristic DFS)
//    -> solves Q1-Q4 and easy Q5-Q6 in ~10-50 ms.
// 2. Lazy-Reason Block-DP CDCL (with Cached isFeasible Reason Minimization)
//    -> solves hard Q5-Q6 (like 44x43) in ~300 ms, and attempts Q7-Q10 within deterministic conflict budget.
import { createPhase2Solver } from './solver-phase2.mjs';
import { solveMinCDCL } from './min-cdcl.mjs';

const fastPhase2 = createPhase2Solver({
  useCache: true,
  useOrderedProbing: true,
  maxProbeCandidates: 60,
  maxProbePasses: 1,
  maxLineSolves: 12000,
});

export function solvePuzzle(puzzle) {
  const r2 = fastPhase2(puzzle);
  if (r2.solved) return r2;

  const N = puzzle.width * puzzle.height;
  // Deterministic budget: higher conflict budget for medium grids (<= 2600 cells), capped for 60-70x70
  const maxConflicts = N <= 2600 ? 6000 : 1200;
  const r3 = solveMinCDCL(puzzle, maxConflicts, true);

  return {
    grid: r3.grid ?? r2.grid,
    solved: r3.solved,
    stats: {
      nodes: r3.conflicts ?? 0,
      lineSolves: (r2.stats.lineSolves ?? 0) + (r3.lineSolves ?? 0),
      cacheHits: (r2.stats.cacheHits ?? 0) + (r3.hits ?? 0),
      method: r3.solved ? `mincdcl(c=${r3.conflicts})` : `mincdcl-fail(c=${r3.conflicts})`,
    },
  };
}
