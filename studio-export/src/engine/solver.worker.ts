import { analyzeBoardForHint, verifyPuzzleUniqueness } from './nonogramSolver';

self.onmessage = (e: MessageEvent) => {
  const { id, type, payload } = e.data || {};
  try {
    if (type === 'verify') {
      const result = verifyPuzzleUniqueness(payload.rowClues, payload.colClues, payload.maxNodes ?? 15000);
      self.postMessage({ id, ok: true, result });
    } else if (type === 'hint') {
      const result = analyzeBoardForHint(payload.board, payload.rowClues, payload.colClues);
      self.postMessage({ id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: err instanceof Error ? err.message : 'Solver error' });
  }
};
