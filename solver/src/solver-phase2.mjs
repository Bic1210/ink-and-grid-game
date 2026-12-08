// Phase 2 Solver: Block DP + Dirty Queue + Undo Trail + Line Cache + Priority-Ordered Probing + Heuristic DFS
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';
import { BlockLineSolver } from './block-line-solver.mjs';
import { LineCache } from './line-cache.mjs';

export function createPhase2Solver(opts = {}) {
  const {
    useCache = true,
    useOrderedProbing = true,
    maxProbeCandidates = 120,
    maxProbePasses = 2,
    maxLineSolves = 150000,
  } = opts;

  return function solvePuzzle(puzzle) {
    const W = puzzle.width;
    const H = puzzle.height;
    const N = W * H;
    const { rows, cols } = puzzle;

    const maxLen = Math.max(W, H);
    let maxK = 0;
    for (let y = 0; y < H; y++) if (rows[y].length > maxK) maxK = rows[y].length;
    for (let x = 0; x < W; x++) if (cols[x].length > maxK) maxK = cols[x].length;

    const blockSolver = new BlockLineSolver(maxLen, maxK);
    const cache = useCache ? new LineCache(16) : null;

    // Precompute line slacks (smaller slack = tighter constraint)
    const rowSlack = new Int32Array(H);
    const colSlack = new Int32Array(W);
    for (let y = 0; y < H; y++) {
      let s = rows[y].length > 0 ? rows[y].length - 1 : 0;
      for (let b = 0; b < rows[y].length; b++) s += rows[y][b];
      rowSlack[y] = W - s;
    }
    for (let x = 0; x < W; x++) {
      let s = cols[x].length > 0 ? cols[x].length - 1 : 0;
      for (let b = 0; b < cols[x].length; b++) s += cols[x][b];
      colSlack[x] = H - s;
    }

    const lineBuf = new Int8Array(maxLen);
    const lineOut = new Int8Array(maxLen);

    const grid = new Int8Array(N);
    let unknownCount = N;

    const trail = new Int32Array(N);
    let trailTop = 0;

    const totalLines = H + W;
    const queue = new Int32Array(totalLines * 2 + 16);
    const inQueue = new Uint8Array(totalLines);
    let qHead = 0;
    let qTail = 0;

    for (let i = 0; i < totalLines; i++) {
      queue[qTail++] = i;
      inQueue[i] = 1;
    }

    let lineSolves = 0;
    let nodes = 0;

    const setCell = (idx, val) => {
      if (grid[idx] === val) return true;
      if (grid[idx] !== UNKNOWN) return false;
      grid[idx] = val;
      unknownCount--;
      trail[trailTop++] = idx;
      const y = (idx / W) | 0;
      const x = idx - y * W;
      if (!inQueue[y]) {
        inQueue[y] = 1;
        queue[qTail] = y;
        qTail = (qTail + 1) % queue.length;
      }
      const ci = H + x;
      if (!inQueue[ci]) {
        inQueue[ci] = 1;
        queue[qTail] = ci;
        qTail = (qTail + 1) % queue.length;
      }
      return true;
    };

    const undoTo = (mark) => {
      while (trailTop > mark) {
        const idx = trail[--trailTop];
        grid[idx] = UNKNOWN;
        unknownCount++;
      }
    };

    const clearDirty = () => {
      while (qHead !== qTail) {
        inQueue[queue[qHead]] = 0;
        qHead = (qHead + 1) % queue.length;
      }
    };

    const solveLineCached = (lineId, len, clue) => {
      lineSolves++;
      if (cache) {
        const hit = cache.lookup(lineId, lineBuf, len, lineOut);
        if (hit === 0) return false;
        if (hit === 1) return true;
        const ok = blockSolver.solve(lineBuf, len, clue, lineOut);
        cache.storeFromTmp(lineId, len, ok, lineOut);
        return ok;
      }
      return blockSolver.solve(lineBuf, len, clue, lineOut);
    };

    const solveOneRow = (y) => {
      const base = y * W;
      let unk = 0;
      for (let x = 0; x < W; x++) {
        const v = grid[base + x];
        lineBuf[x] = v;
        if (v === UNKNOWN) unk++;
      }
      if (unk === 0) return 0;
      if (lineSolves >= maxLineSolves) return 2;
      if (!solveLineCached(y, W, rows[y])) return -1;
      for (let x = 0; x < W; x++) {
        if (lineOut[x] !== lineBuf[x]) {
          if (!setCell(base + x, lineOut[x])) return -1;
        }
      }
      return 0;
    };

    const solveOneCol = (x) => {
      let unk = 0;
      for (let y = 0; y < H; y++) {
        const v = grid[y * W + x];
        lineBuf[y] = v;
        if (v === UNKNOWN) unk++;
      }
      if (unk === 0) return 0;
      if (lineSolves >= maxLineSolves) return 2;
      if (!solveLineCached(H + x, H, cols[x])) return -1;
      for (let y = 0; y < H; y++) {
        if (lineOut[y] !== lineBuf[y]) {
          if (!setCell(y * W + x, lineOut[y])) return -1;
        }
      }
      return 0;
    };

    const propagate = () => {
      while (qHead !== qTail) {
        const id = queue[qHead];
        qHead = (qHead + 1) % queue.length;
        inQueue[id] = 0;
        const rc = id < H ? solveOneRow(id) : solveOneCol(id - H);
        if (rc === -1) {
          clearDirty();
          return 'contradiction';
        }
        if (rc === 2) {
          clearDirty();
          return 'budget';
        }
      }
      if (unknownCount === 0) {
        for (let y = 0; y < H; y++) {
          const base = y * W;
          for (let x = 0; x < W; x++) lineBuf[x] = grid[base + x];
          if (!solveLineCached(y, W, rows[y])) return 'contradiction';
        }
        for (let x = 0; x < W; x++) {
          for (let y = 0; y < H; y++) lineBuf[y] = grid[y * W + x];
          if (!solveLineCached(H + x, H, cols[x])) return 'contradiction';
        }
        return 'solved';
      }
      return 'stuck';
    };

    const getProbeCandidates = () => {
      if (!useOrderedProbing) {
        const arr = [];
        for (let i = 0; i < N; i++) if (grid[i] === UNKNOWN) arr.push(i);
        return arr;
      }
      // Score unknown cells by known neighbors + tight row/col slack
      const rowUnk = new Int32Array(H);
      const colUnk = new Int32Array(W);
      for (let y = 0; y < H; y++) {
        let u = 0;
        const base = y * W;
        for (let x = 0; x < W; x++) if (grid[base + x] === UNKNOWN) u++;
        rowUnk[y] = u;
      }
      for (let x = 0; x < W; x++) {
        let u = 0;
        for (let y = 0; y < H; y++) if (grid[y * W + x] === UNKNOWN) u++;
        colUnk[x] = u;
      }
      const cands = [];
      for (let y = 0; y < H; y++) {
        const base = y * W;
        for (let x = 0; x < W; x++) {
          const idx = base + x;
          if (grid[idx] !== UNKNOWN) continue;
          let nbrs = 0;
          if (x > 0 && grid[idx - 1] !== UNKNOWN) nbrs++;
          if (x + 1 < W && grid[idx + 1] !== UNKNOWN) nbrs++;
          if (y > 0 && grid[idx - W] !== UNKNOWN) nbrs++;
          if (y + 1 < H && grid[idx + W] !== UNKNOWN) nbrs++;
          const score =
            nbrs * 1000 +
            Math.floor(10000 / (rowUnk[y] + 1)) +
            Math.floor(10000 / (colUnk[x] + 1)) +
            Math.floor(5000 / (rowSlack[y] + 1)) +
            Math.floor(5000 / (colSlack[x] + 1));
          cands.push({ idx, score });
        }
      }
      cands.sort((a, b) => b.score - a.score || a.idx - b.idx);
      const lim = Math.min(cands.length, maxProbeCandidates);
      const out = new Int32Array(lim);
      for (let i = 0; i < lim; i++) out[i] = cands[i].idx;
      return out;
    };

    const runProbing = () => {
      for (let pass = 0; pass < maxProbePasses; pass++) {
        let moved = false;
        const cands = getProbeCandidates();
        for (let ci = 0; ci < cands.length; ci++) {
          const c = cands[ci];
          if (grid[c] !== UNKNOWN) continue;
          if (lineSolves >= maxLineSolves) return 'budget';

          const markA = trailTop;
          setCell(c, FILLED);
          const statusA = propagate();
          if (statusA === 'solved') return 'solved';
          if (statusA === 'budget') { undoTo(markA); return 'budget'; }

          if (statusA === 'contradiction') {
            undoTo(markA);
            setCell(c, EMPTY);
            const st = propagate();
            if (st !== 'stuck') return st;
            moved = true;
            continue;
          }

          const countA = trailTop - markA;
          const cellsA = new Int32Array(countA);
          const valsA = new Int8Array(countA);
          for (let i = 0; i < countA; i++) {
            const idx = trail[markA + i];
            cellsA[i] = idx;
            valsA[i] = grid[idx];
          }
          undoTo(markA);

          const markB = trailTop;
          setCell(c, EMPTY);
          const statusB = propagate();
          if (statusB === 'solved') return 'solved';
          if (statusB === 'budget') { undoTo(markB); return 'budget'; }

          if (statusB === 'contradiction') {
            undoTo(markB);
            setCell(c, FILLED);
            const st = propagate();
            if (st !== 'stuck') return st;
            moved = true;
            continue;
          }

          const toSetIdx = [];
          const toSetVal = [];
          for (let i = 0; i < countA; i++) {
            const idx = cellsA[i];
            if (grid[idx] === valsA[i]) {
              toSetIdx.push(idx);
              toSetVal.push(valsA[i]);
            }
          }
          undoTo(markB);

          if (toSetIdx.length > 0) {
            for (let i = 0; i < toSetIdx.length; i++) {
              if (!setCell(toSetIdx[i], toSetVal[i])) return 'contradiction';
            }
            const st = propagate();
            if (st !== 'stuck') return st;
            moved = true;
          }
        }
        if (!moved) break;
      }
      return 'stuck';
    };

    const pickBranchCell = () => {
      const rowUnk = new Int32Array(H);
      const colUnk = new Int32Array(W);
      for (let y = 0; y < H; y++) {
        let u = 0;
        const base = y * W;
        for (let x = 0; x < W; x++) if (grid[base + x] === UNKNOWN) u++;
        rowUnk[y] = u;
      }
      for (let x = 0; x < W; x++) {
        let u = 0;
        for (let y = 0; y < H; y++) if (grid[y * W + x] === UNKNOWN) u++;
        colUnk[x] = u;
      }
      let best = -1;
      let bestScore = -1;
      for (let y = 0; y < H; y++) {
        if (rowUnk[y] === 0) continue;
        const base = y * W;
        for (let x = 0; x < W; x++) {
          const idx = base + x;
          if (grid[idx] !== UNKNOWN) continue;
          let nbrs = 0;
          if (x > 0 && grid[idx - 1] !== UNKNOWN) nbrs++;
          if (x + 1 < W && grid[idx + 1] !== UNKNOWN) nbrs++;
          if (y > 0 && grid[idx - W] !== UNKNOWN) nbrs++;
          if (y + 1 < H && grid[idx + W] !== UNKNOWN) nbrs++;
          const score =
            nbrs * 500 +
            Math.floor(10000 / rowUnk[y]) +
            Math.floor(10000 / colUnk[x]) +
            Math.floor(2000 / (rowSlack[y] + 1)) +
            Math.floor(2000 / (colSlack[x] + 1));
          if (score > bestScore) {
            bestScore = score;
            best = idx;
          }
        }
      }
      return best;
    };

    let solvedGrid = null;

    const dfs = (depth) => {
      if (solvedGrid || lineSolves >= maxLineSolves) return;
      nodes++;

      let st = propagate();
      if (st === 'solved') {
        solvedGrid = grid.slice();
        return;
      }
      if (st === 'contradiction' || st === 'budget') return;

      if (depth === 0) {
        st = runProbing();
        if (st === 'solved') {
          solvedGrid = grid.slice();
          return;
        }
        if (st === 'contradiction' || st === 'budget') return;
      }

      const cell = pickBranchCell();
      if (cell < 0) return;

      for (const val of [FILLED, EMPTY]) {
        if (solvedGrid || lineSolves >= maxLineSolves) return;
        const mark = trailTop;
        setCell(cell, val);
        dfs(depth + 1);
        if (solvedGrid) return;
        undoTo(mark);
        clearDirty();
      }
    };

    dfs(0);

    return {
      grid: solvedGrid ?? grid,
      solved: solvedGrid !== null,
      stats: {
        nodes,
        lineSolves,
        cacheHits: cache ? cache.hits : 0,
        method: `p2${useCache ? '-cache' : ''}${useOrderedProbing ? '-oprobe' : ''}`,
      },
    };
  };
}
