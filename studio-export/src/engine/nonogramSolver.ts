import { BlockLineSolver } from '../../../solver/src/block-line-solver.mjs';

/**
 * INK & GRID V10 — Deterministic Nonogram Line DP Solver, Uniqueness Verifier & Logic Lens 2.0
 * Zero dependency on ground-truth solutions; all deductions derive strictly from clues + current board.
 */

export type UniquenessStatus = 'UNIQUE' | 'MULTIPLE' | 'UNSAT' | 'TIMEOUT';

export interface UniquenessResult {
  status: UniquenessStatus;
  solutionCount: number;
  nodes: number;
  lineSolves: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
}

export interface LineSolveResult {
  feasible: boolean;
  forcedFilled: number[];
  forcedEmpty: number[];
}

export interface LogicHint {
  kind: 'contradiction' | 'forced-fill' | 'forced-empty' | 'complete' | 'none';
  axis?: 'row' | 'col';
  index?: number;
  cells: { r: number; c: number; value: 1 | 2 }[];
  headline: string;
  explanation: string;
}

/**
 * Uses the bounded-block line solver from the original solver engine.
 * lineState: -1 unknown, 0 empty, 1 filled; the engine uses 0/2/1.
 */
export function solveLineDP(lineState: Int8Array, clues: number[]): LineSolveResult {
  const n = lineState.length;
  const cleanClues = clues.filter((c) => c > 0);
  const input = new Int8Array(n);
  for (let i = 0; i < n; i++) input[i] = lineState[i] === -1 ? 0 : lineState[i] === 0 ? 2 : 1;
  const output = new Int8Array(n);
  const solver = new BlockLineSolver(n, cleanClues.length);
  if (!solver.solve(input, n, cleanClues, output)) {
    return { feasible: false, forcedFilled: [], forcedEmpty: [] };
  }
  const forcedFilled: number[] = [];
  const forcedEmpty: number[] = [];
  for (let i = 0; i < n; i++) {
    if (lineState[i] !== -1) continue;
    if (output[i] === 1) forcedFilled.push(i);
    else if (output[i] === 2) forcedEmpty.push(i);
  }
  return { feasible: true, forcedFilled, forcedEmpty };
}

/**
 * Exact bounded propagation + DFS uniqueness verifier.
 * Distinguishes UNIQUE, MULTIPLE, UNSAT, and TIMEOUT cleanly.
 */
export function verifyPuzzleUniqueness(
  rowClues: number[][],
  colClues: number[][],
  maxNodes = 15000
): UniquenessResult {
  const rows = rowClues.length;
  const cols = colClues.length;
  const initial = new Int8Array(rows * cols).fill(-1);
  let nodes = 0;
  let lineSolves = 0;
  let solutionCount = 0;
  let timedOut = false;

  const propagate = (grid: Int8Array): boolean => {
    const rowDirty = new Uint8Array(rows).fill(1);
    const colDirty = new Uint8Array(cols).fill(1);
    const rowBuf = new Int8Array(cols);
    const colBuf = new Int8Array(rows);
    let changed = true;

    while (changed) {
      changed = false;
      for (let r = 0; r < rows; r++) {
        if (!rowDirty[r]) continue;
        rowDirty[r] = 0;
        for (let c = 0; c < cols; c++) rowBuf[c] = grid[r * cols + c];
        const res = solveLineDP(rowBuf, rowClues[r]);
        lineSolves++;
        if (!res.feasible) return false;
        for (const c of res.forcedFilled) {
          grid[r * cols + c] = 1;
          colDirty[c] = 1;
          changed = true;
        }
        for (const c of res.forcedEmpty) {
          grid[r * cols + c] = 0;
          colDirty[c] = 1;
          changed = true;
        }
      }
      for (let c = 0; c < cols; c++) {
        if (!colDirty[c]) continue;
        colDirty[c] = 0;
        for (let r = 0; r < rows; r++) colBuf[r] = grid[r * cols + c];
        const res = solveLineDP(colBuf, colClues[c]);
        lineSolves++;
        if (!res.feasible) return false;
        for (const r of res.forcedFilled) {
          grid[r * cols + c] = 1;
          rowDirty[r] = 1;
          changed = true;
        }
        for (const r of res.forcedEmpty) {
          grid[r * cols + c] = 0;
          rowDirty[r] = 1;
          changed = true;
        }
      }
    }
    return true;
  };

  let rootBranchNeeded = false;

  const dfs = (grid: Int8Array) => {
    if (solutionCount >= 2 || timedOut) return;
    nodes++;
    if (nodes > maxNodes) {
      timedOut = true;
      return;
    }

    if (!propagate(grid)) return;

    // Find first unknown cell (prefer cell with most determined neighbors)
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] !== -1) continue;
      const r = Math.floor(i / cols);
      const c = i % cols;
      let score = 0;
      if (r > 0 && grid[i - cols] !== -1) score++;
      if (r + 1 < rows && grid[i + cols] !== -1) score++;
      if (c > 0 && grid[i - 1] !== -1) score++;
      if (c + 1 < cols && grid[i + 1] !== -1) score++;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) {
      solutionCount++;
      return;
    }

    rootBranchNeeded = true;
    for (const val of [1, 0] as const) {
      if (solutionCount >= 2 || timedOut) break;
      const next = new Int8Array(grid);
      next[bestIdx] = val;
      dfs(next);
    }
  };

  dfs(initial);

  if (timedOut) {
    return { status: 'TIMEOUT', solutionCount, nodes, lineSolves, difficulty: 'HARD' };
  }
  if (solutionCount === 0) {
    return { status: 'UNSAT', solutionCount: 0, nodes, lineSolves, difficulty: 'HARD' };
  }
  if (solutionCount >= 2) {
    return { status: 'MULTIPLE', solutionCount, nodes, lineSolves, difficulty: 'HARD' };
  }

  const difficulty: 'EASY' | 'MEDIUM' | 'HARD' = !rootBranchNeeded
    ? lineSolves <= rows * 3
      ? 'EASY'
      : 'MEDIUM'
    : 'HARD';

  return { status: 'UNIQUE', solutionCount: 1, nodes, lineSolves, difficulty };
}

/**
 * Logic Lens 2.0: Computes an explainable, step-by-step logical deduction from the current board.
 * Board cell encoding: 0 = empty/unknown, 1 = filled, 2 = crossed (X), 3 = dot/pencil.
 */
export function analyzeBoardForHint(
  board: number[][],
  rowClues: number[][],
  colClues: number[][]
): LogicHint {
  const rows = rowClues.length;
  const cols = colClues.length;
  const toSolverVal = (v: number): number => (v === 1 ? 1 : v === 2 ? 0 : -1);

  const grid = new Int8Array(rows * cols);
  let unknownCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sv = toSolverVal(board[r]?.[c] ?? 0);
      grid[r * cols + c] = sv;
      if (sv === -1) unknownCount++;
    }
  }

  if (unknownCount === 0) {
    return {
      kind: 'complete',
      cells: [],
      headline: 'Grid Complete',
      explanation: 'Every cell on the board is already filled or marked.',
    };
  }

  const rowBuf = new Int8Array(cols);
  const colBuf = new Int8Array(rows);

  // 1. Contradiction scan across all rows & columns
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) rowBuf[c] = grid[r * cols + c];
    const res = solveLineDP(rowBuf, rowClues[r]);
    if (!res.feasible) {
      const wrongCells: { r: number; c: number; value: 1 | 2 }[] = [];
      for (let c = 0; c < cols; c++) {
        if (grid[r * cols + c] !== -1) wrongCells.push({ r, c, value: 1 });
      }
      return {
        kind: 'contradiction',
        axis: 'row',
        index: r,
        cells: wrongCells,
        headline: `Conflict on Row ${r + 1}`,
        explanation: `Row ${r + 1} (clues [${rowClues[r].join(', ')}]) cannot be satisfied with the current marks. Erase or undo a recent cell in Row ${r + 1}.`,
      };
    }
  }

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) colBuf[r] = grid[r * cols + c];
    const res = solveLineDP(colBuf, colClues[c]);
    if (!res.feasible) {
      const wrongCells: { r: number; c: number; value: 1 | 2 }[] = [];
      for (let r = 0; r < rows; r++) {
        if (grid[r * cols + c] !== -1) wrongCells.push({ r, c, value: 1 });
      }
      return {
        kind: 'contradiction',
        axis: 'col',
        index: c,
        cells: wrongCells,
        headline: `Conflict on Column ${c + 1}`,
        explanation: `Column ${c + 1} (clues [${colClues[c].join(', ')}]) cannot be satisfied with the current marks. Check or undo cells in Column ${c + 1}.`,
      };
    }
  }

  // 2. Single-line logical deduction (preferring forced-fills first, then forced-empties)
  let bestFillHint: LogicHint | null = null;
  let bestEmptyHint: LogicHint | null = null;

  const formatRange = (indices: number[], prefix: string) => {
    if (indices.length === 1) return `${prefix} ${indices[0] + 1}`;
    return `${prefix}s ${indices[0] + 1}–${indices[indices.length - 1] + 1}`;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) rowBuf[c] = grid[r * cols + c];
    const res = solveLineDP(rowBuf, rowClues[r]);
    const clueText = rowClues[r].join(' · ');
    if (res.forcedFilled.length > 0 && (!bestFillHint || res.forcedFilled.length > bestFillHint.cells.length)) {
      bestFillHint = {
        kind: 'forced-fill',
        axis: 'row',
        index: r,
        cells: res.forcedFilled.map((c) => ({ r, c, value: 1 as const })),
        headline: `Row ${r + 1} Overlap (${res.forcedFilled.length} cell${res.forcedFilled.length > 1 ? 's' : ''})`,
        explanation: `Clue [${clueText}] on Row ${r + 1} must cover ${formatRange(res.forcedFilled, 'Col')} in every valid placement.`,
      };
    }
    if (res.forcedEmpty.length > 0 && (!bestEmptyHint || res.forcedEmpty.length > bestEmptyHint.cells.length)) {
      bestEmptyHint = {
        kind: 'forced-empty',
        axis: 'row',
        index: r,
        cells: res.forcedEmpty.map((c) => ({ r, c, value: 2 as const })),
        headline: `Row ${r + 1} Exclusion (${res.forcedEmpty.length} ×)`,
        explanation: `Given clues [${clueText}] and current marks on Row ${r + 1}, ${formatRange(res.forcedEmpty, 'Col')} cannot hold ink.`,
      };
    }
  }

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) colBuf[r] = grid[r * cols + c];
    const res = solveLineDP(colBuf, colClues[c]);
    const clueText = colClues[c].join(' · ');
    if (res.forcedFilled.length > 0 && (!bestFillHint || res.forcedFilled.length > bestFillHint.cells.length)) {
      bestFillHint = {
        kind: 'forced-fill',
        axis: 'col',
        index: c,
        cells: res.forcedFilled.map((r) => ({ r, c, value: 1 as const })),
        headline: `Column ${c + 1} Overlap (${res.forcedFilled.length} cell${res.forcedFilled.length > 1 ? 's' : ''})`,
        explanation: `Clue [${clueText}] on Column ${c + 1} must cover ${formatRange(res.forcedFilled, 'Row')} in every valid placement.`,
      };
    }
    if (res.forcedEmpty.length > 0 && (!bestEmptyHint || res.forcedEmpty.length > bestEmptyHint.cells.length)) {
      bestEmptyHint = {
        kind: 'forced-empty',
        axis: 'col',
        index: c,
        cells: res.forcedEmpty.map((r) => ({ r, c, value: 2 as const })),
        headline: `Column ${c + 1} Exclusion (${res.forcedEmpty.length} ×)`,
        explanation: `Given clues [${clueText}] and current marks on Column ${c + 1}, ${formatRange(res.forcedEmpty, 'Row')} cannot hold ink.`,
      };
    }
  }

  if (bestFillHint) return bestFillHint;
  if (bestEmptyHint) return bestEmptyHint;

  // 3. Bounded 1-step contradiction lookahead when no single-line overlap exists
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r * cols + c] !== -1) continue;
      for (const assumption of [1, 0] as const) {
        const probe = new Int8Array(grid);
        probe[r * cols + c] = assumption;
        const ok = verifyProbe(probe, rowClues, colClues);
        if (!ok) {
          const forcedVal = assumption === 1 ? 2 : 1;
          return {
            kind: forcedVal === 1 ? 'forced-fill' : 'forced-empty',
            axis: 'row',
            index: r,
            cells: [{ r, c, value: forcedVal }],
            headline: `Lookahead Deduction at R${r + 1}·C${c + 1}`,
            explanation: `Assuming R${r + 1}·C${c + 1} is ${assumption === 1 ? 'filled' : 'empty'} leads to a clue contradiction after line propagation, so it must be ${forcedVal === 1 ? 'filled' : 'crossed (×)'}.`,
          };
        }
      }
    }
  }

  return {
    kind: 'none',
    cells: [],
    headline: 'No Forced Move Found',
    explanation: 'This board state requires multi-cell branching. Try marking a tentative dot or crossing known gaps.',
  };
}

function verifyProbe(grid: Int8Array, rowClues: number[][], colClues: number[][]): boolean {
  const rows = rowClues.length;
  const cols = colClues.length;
  const rowBuf = new Int8Array(cols);
  const colBuf = new Int8Array(rows);
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) rowBuf[c] = grid[r * cols + c];
      const res = solveLineDP(rowBuf, rowClues[r]);
      if (!res.feasible) return false;
      for (const c of res.forcedFilled) { grid[r * cols + c] = 1; changed = true; }
      for (const c of res.forcedEmpty) { grid[r * cols + c] = 0; changed = true; }
    }
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) colBuf[r] = grid[r * cols + c];
      const res = solveLineDP(colBuf, colClues[c]);
      if (!res.feasible) return false;
      for (const r of res.forcedFilled) { grid[r * cols + c] = 1; changed = true; }
      for (const r of res.forcedEmpty) { grid[r * cols + c] = 0; changed = true; }
    }
    if (!changed) break;
  }
  return true;
}
