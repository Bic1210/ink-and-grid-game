import { CellState } from '../types/game';

export function computeClues(line: number[]): number[] {
  const res: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) {
      run++;
    } else if (run > 0) {
      res.push(run);
      run = 0;
    }
  }
  if (run > 0) res.push(run);
  return res.length > 0 ? res : [0];
}

export function getRowClues(solution: number[][]): number[][] {
  return solution.map((row) => computeClues(row));
}

export function getColClues(solution: number[][]): number[][] {
  const size = solution.length;
  return Array.from({ length: size }, (_, c) =>
    computeClues(solution.map((row) => row[c]))
  );
}

export function isLineClueSatisfied(lineCells: CellState[], targetClues: number[]): boolean {
  const binary = lineCells.map((c) => (c === 1 ? 1 : 0));
  const actual = computeClues(binary);
  if (actual.length !== targetClues.length) return false;
  return actual.every((v, i) => v === targetClues[i]);
}

export function isBoardSolved(board: CellState[][], solution: number[][]): boolean {
  const size = solution.length;
  const rowClues = getRowClues(solution);
  const colClues = getColClues(solution);

  for (let r = 0; r < size; r++) {
    if (!isLineClueSatisfied(board[r], rowClues[r])) return false;
  }
  for (let c = 0; c < size; c++) {
    const col = board.map((row) => row[c]);
    if (!isLineClueSatisfied(col, colClues[c])) return false;
  }
  return true;
}

export function calculateProgress(board: CellState[][], solution: number[][]): number {
  const size = solution.length;
  let totalInk = 0;
  let correctInk = 0;
  let wrongInk = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (solution[r][c] === 1) {
        totalInk++;
        if (board[r][c] === 1) correctInk++;
      } else if (board[r][c] === 1) {
        wrongInk++;
      }
    }
  }

  if (totalInk === 0) return 0;
  if (isBoardSolved(board, solution)) return 100;

  // Progress tracks accurate ink fills toward completion (capped at 99% until fully solved)
  const net = Math.max(0, correctInk - wrongInk * 0.5);
  const pct = Math.round((net / totalInk) * 100);
  return Math.min(99, Math.max(0, pct));
}

export function calculateBoardAndCrossProgress(board: CellState[][], solution: number[][]): number {
  const size = solution.length;
  if (isBoardSolved(board, solution)) return 100;

  let total = 0;
  let matched = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      total++;
      if (
        (solution[r][c] === 1 && board[r][c] === 1) ||
        (solution[r][c] === 0 && board[r][c] === 2)
      ) {
        matched++;
      }
    }
  }
  const pct = Math.round((matched / total) * 100);
  return Math.min(99, pct);
}

export function findHintRow(board: CellState[][], solution: number[][]): number {
  const size = solution.length;
  const rowClues = getRowClues(solution);
  let bestRow = -1;
  let bestScore = -1;

  for (let r = 0; r < size; r++) {
    if (isLineClueSatisfied(board[r], rowClues[r])) continue;
    let missingInk = 0;
    for (let c = 0; c < size; c++) {
      if (solution[r][c] === 1 && board[r][c] !== 1) missingInk++;
    }
    if (missingInk > 0) {
      // Prefer rows that are nearly complete or have strong clues
      const score = 100 - missingInk;
      if (score > bestScore) {
        bestScore = score;
        bestRow = r;
      }
    }
  }

  return bestRow;
}

export type VerificationStatus =
  | 'empty'
  | 'unique'
  | 'multiple'
  | 'timeout'
  | 'contradiction';

export interface VerificationResult {
  status: VerificationStatus;
  unique: boolean;
  deducedCount: number;
  totalCells: number;
  ambiguousCount: number;
  emptyGrid: boolean;
  solutionCountFound: number;
  ambiguousRows: number[];
  ambiguousCols: number[];
  reason: string;
  suggestion: string;
}

/**
 * Deterministic 2-stage Nonogram uniqueness solver for Architect's Studio:
 * Stage 1: Iterative line deduction to fixed point.
 * Stage 2: Bounded backtracking search counting solutions up to 2.
 * Never marks 'timeout' or 'multiple' as unique.
 */
export function verifyUniqueSolution(grid: number[][]): VerificationResult {
  const size = grid.length;
  const totalCells = size * size;
  const inkCount = grid.flat().filter((v) => v === 1).length;

  if (inkCount === 0) {
    return {
      status: 'empty',
      unique: false,
      deducedCount: 0,
      totalCells,
      ambiguousCount: totalCells,
      emptyGrid: true,
      solutionCountFound: 0,
      ambiguousRows: [],
      ambiguousCols: [],
      reason: 'Grid has no ink cells.',
      suggestion: 'Draw at least a few architectural ink blocks before verifying.',
    };
  }

  const rowClues = getRowClues(grid);
  const colClues = getColClues(grid);

  function solveLine(current: number[], clues: number[]): { next: number[] | null; timedOut: boolean } {
    const n = current.length;
    if (clues.length === 1 && clues[0] === 0) {
      for (const v of current) {
        if (v === 1) return { next: null, timedOut: false };
      }
      return { next: Array(n).fill(0), timedOut: false };
    }

    const validMask = Array(n).fill(0);
    let foundAny = false;
    const minRemaining: number[] = Array(clues.length + 1).fill(0);
    for (let i = clues.length - 1; i >= 0; i--) {
      minRemaining[i] = clues[i] + (i < clues.length - 1 ? 1 + minRemaining[i + 1] : 0);
    }

    const work = Array(n).fill(0);
    let iterations = 0;
    const MAX_ITERS = 25000;

    function backtrack(pos: number, clueIdx: number) {
      if (iterations > MAX_ITERS) return;
      iterations++;

      if (clueIdx === clues.length) {
        for (let k = pos; k < n; k++) {
          if (current[k] === 1) return;
          work[k] = 0;
        }
        foundAny = true;
        for (let k = 0; k < n; k++) {
          validMask[k] |= work[k] === 1 ? 2 : 1;
        }
        return;
      }

      const len = clues[clueIdx];
      const maxStart = n - minRemaining[clueIdx];

      for (let start = pos; start <= maxStart; start++) {
        let ok = true;
        for (let k = pos; k < start; k++) {
          if (current[k] === 1) {
            ok = false;
            break;
          }
          work[k] = 0;
        }
        if (!ok) break;

        for (let k = start; k < start + len; k++) {
          if (current[k] === 0) {
            ok = false;
            break;
          }
          work[k] = 1;
        }
        if (!ok) continue;

        let nextPos = start + len;
        if (clueIdx < clues.length - 1) {
          if (nextPos >= n || current[nextPos] === 1) continue;
          work[nextPos] = 0;
          nextPos++;
        }

        backtrack(nextPos, clueIdx + 1);
        if (iterations > MAX_ITERS) return;
      }
    }

    backtrack(0, 0);
    if (iterations > MAX_ITERS) {
      return { next: [...current], timedOut: true };
    }
    if (!foundAny) return { next: null, timedOut: false };

    return {
      next: validMask.map((m, idx) => {
        if (m === 2) return 1;
        if (m === 1) return 0;
        return current[idx];
      }),
      timedOut: false,
    };
  }

  function propagate(board: number[][]): { ok: boolean; timedOut: boolean } {
    let changed = true;
    let pass = 0;
    let anyTimeout = false;
    while (changed && pass < 30) {
      changed = false;
      pass++;
      for (let r = 0; r < size; r++) {
        if (board[r].every((v) => v !== -1)) continue;
        const res = solveLine(board[r], rowClues[r]);
        if (res.timedOut) anyTimeout = true;
        if (!res.next) return { ok: false, timedOut: anyTimeout };
        for (let c = 0; c < size; c++) {
          if (board[r][c] === -1 && res.next[c] !== -1) {
            board[r][c] = res.next[c];
            changed = true;
          }
        }
      }
      for (let c = 0; c < size; c++) {
        const col = board.map((row) => row[c]);
        if (col.every((v) => v !== -1)) continue;
        const res = solveLine(col, colClues[c]);
        if (res.timedOut) anyTimeout = true;
        if (!res.next) return { ok: false, timedOut: anyTimeout };
        for (let r = 0; r < size; r++) {
          if (board[r][c] === -1 && res.next[r] !== -1) {
            board[r][c] = res.next[r];
            changed = true;
          }
        }
      }
    }
    return { ok: true, timedOut: anyTimeout };
  }

  const state: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const prop = propagate(state);

  const deducedCount = state.flat().filter((v) => v !== -1).length;
  const ambiguousCount = totalCells - deducedCount;
  const ambiguousRows: number[] = [];
  const ambiguousCols: number[] = [];
  for (let r = 0; r < size; r++) {
    if (state[r].some((v) => v === -1)) ambiguousRows.push(r + 1);
  }
  for (let c = 0; c < size; c++) {
    if (state.some((row) => row[c] === -1)) ambiguousCols.push(c + 1);
  }

  if (!prop.ok) {
    return {
      status: 'contradiction',
      unique: false,
      deducedCount,
      totalCells,
      ambiguousCount,
      emptyGrid: false,
      solutionCountFound: 0,
      ambiguousRows,
      ambiguousCols,
      reason: 'Solver encountered an internal clue contradiction.',
      suggestion: 'Check rows/columns for invalid blocks and re-run verification.',
    };
  }

  if (ambiguousCount === 0 && !prop.timedOut) {
    return {
      status: 'unique',
      unique: true,
      deducedCount,
      totalCells,
      ambiguousCount: 0,
      emptyGrid: false,
      solutionCountFound: 1,
      ambiguousRows: [],
      ambiguousCols: [],
      reason: 'Line-deduction proves 1 exact unique solution.',
      suggestion: 'Ready to Test Play and Publish.',
    };
  }

  // Stage 2: Bounded backtracking to distinguish multiple solutions vs solver timeout
  let solutionsFound = 0;
  let nodes = 0;
  const MAX_NODES = 12000;
  let searchTimedOut = prop.timedOut;

  function searchSolutions(cur: number[][]) {
    if (solutionsFound >= 2 || nodes >= MAX_NODES) {
      if (nodes >= MAX_NODES) searchTimedOut = true;
      return;
    }
    nodes++;

    // Find first unknown cell in row/col with fewest unknowns
    let bestR = -1;
    let bestC = -1;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (cur[r][c] === -1) {
          bestR = r;
          bestC = c;
          break;
        }
      }
      if (bestR !== -1) break;
    }

    if (bestR === -1) {
      solutionsFound++;
      return;
    }

    // Try player's drawn value first to find multiple solutions faster
    const firstVal = grid[bestR][bestC] === 1 ? 1 : 0;
    for (const val of [firstVal, 1 - firstVal]) {
      const clone = cur.map((row) => [...row]);
      clone[bestR][bestC] = val;
      const p = propagate(clone);
      if (p.timedOut) searchTimedOut = true;
      if (p.ok) {
        searchSolutions(clone);
      }
      if (solutionsFound >= 2 || searchTimedOut) return;
    }
  }

  searchSolutions(state);

  if (solutionsFound >= 2) {
    return {
      status: 'multiple',
      unique: false,
      deducedCount,
      totalCells,
      ambiguousCount,
      emptyGrid: false,
      solutionCountFound: solutionsFound,
      ambiguousRows,
      ambiguousCols,
      reason: `Ambiguous puzzle: at least ${solutionsFound} valid solutions satisfy these clues.`,
      suggestion: `Break symmetry in Rows ${ambiguousRows.slice(0, 4).join(', ')} or Cols ${ambiguousCols.slice(0, 4).join(', ')} by adding an asymmetric ink cell.`,
    };
  }

  if (searchTimedOut) {
    return {
      status: 'timeout',
      unique: false,
      deducedCount,
      totalCells,
      ambiguousCount,
      emptyGrid: false,
      solutionCountFound: solutionsFound,
      ambiguousRows,
      ambiguousCols,
      reason: `Solver timeout (${MAX_NODES.toLocaleString()} branch limit reached). Uniqueness is NOT proven.`,
      suggestion: 'Simplify isolated 1-cell speckles or add longer contiguous ink runs so clues constrain the grid.',
    };
  }

  return {
    status: 'unique',
    unique: true,
    deducedCount: totalCells,
    totalCells,
    ambiguousCount: 0,
    emptyGrid: false,
    solutionCountFound: 1,
    ambiguousRows: [],
    ambiguousCols: [],
    reason: 'Proven unique solution via line deduction + bounded branch check.',
    suggestion: 'Ready to Test Play and Publish.',
  };
}
