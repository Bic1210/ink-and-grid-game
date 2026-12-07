import assert from 'node:assert/strict';
import { analyzeBoardForHint, solveLineDP, verifyPuzzleUniqueness } from '../studio-export/src/engine/nonogramSolver.ts';

function computeClues(grid: number[][]) {
  const rows = grid.length;
  const cols = grid[0].length;
  const rowClues = grid.map((row) => {
    const out: number[] = [];
    let run = 0;
    for (const v of row) {
      if (v === 1) run++;
      else if (run > 0) { out.push(run); run = 0; }
    }
    if (run > 0) out.push(run);
    return out.length ? out : [0];
  });
  const colClues: number[][] = [];
  for (let c = 0; c < cols; c++) {
    const out: number[] = [];
    let run = 0;
    for (let r = 0; r < rows; r++) {
      if (grid[r][c] === 1) run++;
      else if (run > 0) { out.push(run); run = 0; }
    }
    if (run > 0) out.push(run);
    colClues.push(out.length ? out : [0]);
  }
  return { rowClues, colClues };
}

// 1. UNIQUE puzzle (5x5 cross)
const uniqueGrid = [
  [0, 0, 1, 0, 0],
  [0, 1, 1, 1, 0],
  [1, 1, 1, 1, 1],
  [0, 1, 1, 1, 0],
  [0, 0, 1, 0, 0],
];
const uClues = computeClues(uniqueGrid);
const uRes = verifyPuzzleUniqueness(uClues.rowClues, uClues.colClues);
assert.equal(uRes.status, 'UNIQUE');
assert.equal(uRes.solutionCount, 1);

// 2. MULTIPLE puzzle (2x2 diagonal ambiguity)
const mRes = verifyPuzzleUniqueness([[1], [1]], [[1], [1]]);
assert.equal(mRes.status, 'MULTIPLE');
assert.equal(mRes.solutionCount, 2);

// 3. UNSAT puzzle (impossible row sum vs col sum)
const unsatRes = verifyPuzzleUniqueness([[2], [0]], [[1], [0]]);
assert.equal(unsatRes.status, 'UNSAT');
assert.equal(unsatRes.solutionCount, 0);

// 4. TIMEOUT puzzle (tight node budget on ambiguous 6x6)
const ambig6 = Array.from({ length: 6 }, () => [1, 1]);
const tRes = verifyPuzzleUniqueness(ambig6, ambig6, 2);
assert.equal(tRes.status, 'TIMEOUT');

// 5. Logic Lens 2.0: Forced fill overlap on empty 5x5 row clue [4]
const board1 = Array.from({ length: 5 }, () => Array(5).fill(0));
const h1 = analyzeBoardForHint(board1, [[4], [1], [1], [1], [1]], [[1], [1], [5], [1], [1]]);
assert.equal(h1.kind, 'forced-fill');
assert.ok(h1.cells.length >= 3);

// 6. Logic Lens 2.0: Contradiction detection when player fills too many cells
const badBoard = Array.from({ length: 5 }, () => Array(5).fill(0));
badBoard[0] = [1, 1, 1, 1, 1];
const hBad = analyzeBoardForHint(badBoard, [[2], [1], [1], [1], [1]], [[1], [1], [1], [1], [1]]);
assert.equal(hBad.kind, 'contradiction');

// 7. Line DP exactness check
const dpLine = solveLineDP(new Int8Array([-1, -1, -1, -1, -1]), [3]);
assert.equal(dpLine.feasible, true);
assert.deepEqual(dpLine.forcedFilled, [2]);

console.log('ALL V10 SOLVER TESTS PASSED:', {
  unique: uRes,
  multiple: mRes,
  unsat: unsatRes,
  timeout: tRes,
  hintKind: h1.kind,
  contradictionKind: hBad.kind,
});
