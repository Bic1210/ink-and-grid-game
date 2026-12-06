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

/**
 * Deterministic Nonogram line-solver for Architect's Studio verification.
 * Checks if a grid's row & column clues uniquely determine every cell via line deduction.
 */
export function verifyUniqueSolution(grid: number[][]): {
  unique: boolean;
  deducedCount: number;
  totalCells: number;
  ambiguousCount: number;
  emptyGrid: boolean;
} {
  const size = grid.length;
  const totalCells = size * size;
  const inkCount = grid.flat().filter((v) => v === 1).length;

  if (inkCount === 0) {
    return {
      unique: false,
      deducedCount: 0,
      totalCells,
      ambiguousCount: totalCells,
      emptyGrid: true,
    };
  }

  const rowClues = getRowClues(grid);
  const colClues = getColClues(grid);

  // -1 = unknown, 0 = empty, 1 = ink
  const state: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));

  function solveLine(current: number[], clues: number[]): number[] | null {
    const n = current.length;
    if (clues.length === 1 && clues[0] === 0) {
      for (const v of current) {
        if (v === 1) return null;
      }
      return Array(n).fill(0);
    }

    const validMask = Array(n).fill(0); // bit 1 = can be 0, bit 2 = can be 1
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
        // Fill [pos, start) with 0
        let ok = true;
        for (let k = pos; k < start; k++) {
          if (current[k] === 1) {
            ok = false;
            break;
          }
          work[k] = 0;
        }
        if (!ok) break; // Since current[k] === 1 can't be skipped past start

        // Fill [start, start + len) with 1
        for (let k = start; k < start + len; k++) {
          if (current[k] === 0) {
            ok = false;
            break;
          }
          work[k] = 1;
        }
        if (!ok) continue;

        // Gap after block if more clues remain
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
      // Fallback: if line has too many permutations, leave undecided
      return [...current];
    }
    if (!foundAny) return null;

    return validMask.map((m, idx) => {
      if (m === 2) return 1;
      if (m === 1) return 0;
      return current[idx];
    });
  }

  let changed = true;
  let pass = 0;
  while (changed && pass < 24) {
    changed = false;
    pass++;
    for (let r = 0; r < size; r++) {
      if (state[r].every((v) => v !== -1)) continue;
      const deduced = solveLine(state[r], rowClues[r]);
      if (deduced) {
        for (let c = 0; c < size; c++) {
          if (state[r][c] === -1 && deduced[c] !== -1) {
            state[r][c] = deduced[c];
            changed = true;
          }
        }
      }
    }
    for (let c = 0; c < size; c++) {
      const col = state.map((row) => row[c]);
      if (col.every((v) => v !== -1)) continue;
      const deduced = solveLine(col, colClues[c]);
      if (deduced) {
        for (let r = 0; r < size; r++) {
          if (state[r][c] === -1 && deduced[r] !== -1) {
            state[r][c] = deduced[r];
            changed = true;
          }
        }
      }
    }
  }

  const deducedCount = state.flat().filter((v) => v !== -1).length;
  const ambiguousCount = totalCells - deducedCount;

  return {
    unique: ambiguousCount === 0,
    deducedCount,
    totalCells,
    ambiguousCount,
    emptyGrid: false,
  };
}
