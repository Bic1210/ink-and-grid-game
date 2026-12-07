import {
  analyzeBoardForHint,
  LogicHint,
  UniquenessResult,
  verifyPuzzleUniqueness,
} from './nonogramSolver';

let worker: Worker | null = null;
let reqId = 1;
const pending = new Map<number, { resolve: (val: unknown) => void; reject: (err: unknown) => void }>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!worker) {
    try {
      worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent) => {
        const { id, ok, result, error } = e.data || {};
        const entry = pending.get(id);
        if (!entry) return;
        pending.delete(id);
        if (ok) entry.resolve(result);
        else entry.reject(new Error(error || 'Worker solver failed'));
      };
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
      };
    } catch {
      worker = null;
    }
  }
  return worker;
}

export function verifyUniquenessAsync(
  rowClues: number[][],
  colClues: number[][],
  maxNodes = 15000
): Promise<UniquenessResult> {
  const w = getWorker();
  if (!w) {
    return Promise.resolve(verifyPuzzleUniqueness(rowClues, colClues, maxNodes));
  }
  const id = reqId++;
  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve: (v) => resolve(v as UniquenessResult),
      reject,
    });
    w.postMessage({ id, type: 'verify', payload: { rowClues, colClues, maxNodes } });
  });
}

export function analyzeHintAsync(
  board: number[][],
  rowClues: number[][],
  colClues: number[][]
): Promise<LogicHint> {
  const w = getWorker();
  if (!w) {
    return Promise.resolve(analyzeBoardForHint(board, rowClues, colClues));
  }
  const id = reqId++;
  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve: (v) => resolve(v as LogicHint),
      reject,
    });
    w.postMessage({ id, type: 'hint', payload: { board, rowClues, colClues } });
  });
}
