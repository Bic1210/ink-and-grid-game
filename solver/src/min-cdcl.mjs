// Lazy-Reason Block-DP CDCL Solver with Cached isFeasible Reason Minimization.
// Combines O(k*slack) Block DP, Zero-GC Line Cache, 2-Watched Literals, 1-UIP Conflict Analysis,
// VSIDS, Phase Saving, and deterministic Luby Restarts.
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';
import { BlockLineSolver } from './block-line-solver.mjs';
import { LineCache } from './line-cache.mjs';

function luby(x) {
  let size = 1, seq = 0;
  while (size < x + 1) { seq++; size = 2 * size + 1; }
  while (size - 1 !== x) { size = (size - 1) >>> 1; seq--; x = x % size; }
  return 1 << seq;
}

export function solveMinCDCL(puzzle, maxConflicts = 6000, minimizeReason = true, initialGrid = null, maxLineSolves = 250000) {
  const W = puzzle.width, H = puzzle.height, N = W * H;
  const { rows, cols } = puzzle;
  const maxLen = Math.max(W, H);
  let maxK = 0;
  for (let y = 0; y < H; y++) if (rows[y].length > maxK) maxK = rows[y].length;
  for (let x = 0; x < W; x++) if (cols[x].length > maxK) maxK = cols[x].length;

  const blockSolver = new BlockLineSolver(maxLen, maxK);
  const cache = new LineCache(17);
  const lineBuf = new Int8Array(maxLen);
  const lineOut = new Int8Array(maxLen);
  const minBuf = new Int8Array(maxLen);

  const grid = new Int8Array(N);
  if (initialGrid) grid.set(initialGrid);
  const level = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (grid[i] !== UNKNOWN) level[i] = 0;
  const trailPos = new Int32Array(N).fill(-1);
  const reasonLine = new Int32Array(N).fill(-1);
  const reasonClause = new Array(N).fill(null);
  const savedPhase = new Uint8Array(N);

  const rowSums = new Int32Array(H), colSums = new Int32Array(W);
  for (let y = 0; y < H; y++) for (const v of rows[y]) rowSums[y] += v;
  for (let x = 0; x < W; x++) for (const v of cols[x]) colSums[x] += v;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (rowSums[y] / W + colSums[x] / H) * 0.5;
      savedPhase[y * W + x] = p >= 0.5 ? 0 : 1;
    }
  }

  const trail = new Int32Array(N);
  let trailTop = 0, satQHead = 0;
  const trailLim = [];

  const clauses = [];
  const watches = Array.from({ length: N * 2 }, () => []);

  const activity = new Float64Array(N);
  let varInc = 1.0;
  const heap = new Int32Array(N);
  const heapPos = new Int32Array(N);
  let heapSize = N;
  for (let v = 0; v < N; v++) {
    heap[v] = v; heapPos[v] = v;
    const y = (v / W) | 0, x = v - y * W;
    activity[v] = (rowSums[y] / W + colSums[x] / H) * 0.01;
  }

  const heapSwap = (i, j) => {
    const vi = heap[i], vj = heap[j];
    heap[i] = vj; heap[j] = vi; heapPos[vj] = i; heapPos[vi] = j;
  };
  const heapUp = (i) => {
    while (i > 0) {
      const p = (i - 1) >>> 1;
      if (activity[heap[i]] > activity[heap[p]] || (activity[heap[i]] === activity[heap[p]] && heap[i] < heap[p])) {
        heapSwap(i, p); i = p;
      } else break;
    }
  };
  const heapDown = (i) => {
    while (true) {
      const l = (i << 1) + 1;
      if (l >= heapSize) break;
      const r = l + 1;
      let b = l;
      if (r < heapSize && (activity[heap[r]] > activity[heap[l]] || (activity[heap[r]] === activity[heap[l]] && heap[r] < heap[l]))) b = r;
      if (activity[heap[b]] > activity[heap[i]] || (activity[heap[b]] === activity[heap[i]] && heap[b] < heap[i])) {
        heapSwap(i, b); i = b;
      } else break;
    }
  };
  for (let i = (heapSize >>> 1) - 1; i >= 0; i--) heapDown(i);

  const insertVar = (v) => {
    if (heapPos[v] !== -1) return;
    const idx = heapSize++;
    heap[idx] = v; heapPos[v] = idx;
    heapUp(idx);
  };
  const popMaxVar = () => {
    while (heapSize > 0) {
      const v = heap[0];
      const last = heap[--heapSize];
      heapPos[v] = -1;
      if (heapSize > 0) { heap[0] = last; heapPos[last] = 0; heapDown(0); }
      if (grid[v] === UNKNOWN) return v;
    }
    return -1;
  };
  const bumpVar = (v) => {
    activity[v] += varInc;
    if (activity[v] > 1e100) {
      for (let i = 0; i < N; i++) activity[i] *= 1e-100;
      varInc *= 1e-100;
    }
    if (heapPos[v] !== -1) heapUp(heapPos[v]);
  };

  const totalLines = H + W;
  const lineQueue = new Int32Array(totalLines * 2 + 16);
  const inLineQueue = new Uint8Array(totalLines);
  let lqHead = 0, lqTail = 0;
  for (let i = 0; i < totalLines; i++) { lineQueue[lqTail++] = i; inLineQueue[i] = 1; }
  const clearLineQueue = () => {
    while (lqHead !== lqTail) { inLineQueue[lineQueue[lqHead]] = 0; lqHead = (lqHead + 1) % lineQueue.length; }
  };

  const litVal = (lit) => {
    const g = grid[lit >>> 1];
    return g === UNKNOWN ? -1 : ((g === FILLED ? 0 : 1) ^ (lit & 1) ^ 1);
  };

  const enqueue = (lit, lineId, clauseArr) => {
    const v = lit >>> 1;
    const target = (lit & 1) === 0 ? FILLED : EMPTY;
    if (grid[v] !== UNKNOWN) return grid[v] === target;
    grid[v] = target;
    level[v] = trailLim.length;
    trailPos[v] = trailTop;
    reasonLine[v] = lineId;
    reasonClause[v] = clauseArr;
    trail[trailTop++] = lit;
    const y = (v / W) | 0, x = v - y * W;
    if (!inLineQueue[y]) { inLineQueue[y] = 1; lineQueue[lqTail] = y; lqTail = (lqTail + 1) % lineQueue.length; }
    const ci = H + x;
    if (!inLineQueue[ci]) { inLineQueue[ci] = 1; lineQueue[lqTail] = ci; lqTail = (lqTail + 1) % lineQueue.length; }
    return true;
  };

  const cancelUntil = (targetLevel) => {
    while (trailLim.length > targetLevel) {
      const lim = trailLim.pop();
      while (trailTop > lim) {
        const lit = trail[--trailTop];
        const v = lit >>> 1;
        savedPhase[v] = grid[v] === FILLED ? 0 : 1;
        grid[v] = UNKNOWN;
        level[v] = -1;
        trailPos[v] = -1;
        reasonLine[v] = -1;
        reasonClause[v] = null;
        insertVar(v);
      }
    }
    satQHead = trailTop;
    clearLineQueue();
  };

  let lineSolves = 0;
  const solveLineCached = (lineId, len, clue) => {
    lineSolves++;
    const hit = cache.lookup(lineId, lineBuf, len, lineOut);
    if (hit === 0) return false;
    if (hit === 1) return true;
    const ok = blockSolver.solve(lineBuf, len, clue, lineOut);
    cache.storeFromTmp(lineId, len, ok, lineOut);
    return ok;
  };

  const propagate = () => {
    while (satQHead < trailTop || lqHead !== lqTail) {
      while (satQHead < trailTop) {
        const p = trail[satQHead++];
        const falseLit = p ^ 1;
        const ws = watches[falseLit];
        let i = 0, j = 0;
        const len = ws.length;
        let conflictClause = null;
        while (i < len) {
          const cid = ws[i++];
          const c = clauses[cid];
          if (c === null) continue;
          if (c[0] === falseLit) { c[0] = c[1]; c[1] = falseLit; }
          const first = c[0];
          if (litVal(first) === 1) { ws[j++] = cid; continue; }
          let found = false;
          for (let k = 2; k < c.length; k++) {
            if (litVal(c[k]) !== 0) {
              c[1] = c[k]; c[k] = falseLit;
              watches[c[1]].push(cid);
              found = true; break;
            }
          }
          if (found) continue;
          ws[j++] = cid;
          if (litVal(first) === 0) {
            conflictClause = c;
            while (i < len) ws[j++] = ws[i++];
            break;
          } else {
            enqueue(first, -1, c);
          }
        }
        ws.length = j;
        if (conflictClause !== null) return conflictClause;
      }

      if (lqHead !== lqTail) {
        const id = lineQueue[lqHead];
        lqHead = (lqHead + 1) % lineQueue.length;
        inLineQueue[id] = 0;
        const isRow = id < H;
        const idx = isRow ? id : id - H;
        const len = isRow ? W : H;
        const clue = isRow ? rows[idx] : cols[idx];
        let unk = 0;
        for (let i = 0; i < len; i++) {
          const v = isRow ? idx * W + i : i * W + idx;
          const g = grid[v];
          lineBuf[i] = g;
          if (g === UNKNOWN) unk++;
        }
        const posAtSolve = trailTop;
        if (!solveLineCached(id, len, clue)) {
          return { lineId: id, posLimit: posAtSolve };
        }
        if (unk > 0) {
          for (let i = 0; i < len; i++) {
            if (lineOut[i] !== lineBuf[i]) {
              const v = isRow ? idx * W + i : i * W + idx;
              const forcedLit = (v << 1) | (lineOut[i] === FILLED ? 0 : 1);
              if (!enqueue(forcedLit, trailLim.length === 0 ? -1 : id, null)) {
                return { lineId: id, posLimit: posAtSolve };
              }
            }
          }
        }
      }
    }
    return null;
  };

  const seen = new Uint8Array(N);
  const analyze = (confl) => {
    const curLevel = trailLim.length;
    const learnt = [0];
    let counter = 0;
    let p = -1;
    let idx = trailTop - 1;

    const processClause = (c, excludeVar = -1) => {
      for (let i = 0; i < c.length; i++) {
        const q = c[i];
        const qv = q >>> 1;
        if (qv !== excludeVar && !seen[qv] && level[qv] > 0) {
          seen[qv] = 1;
          bumpVar(qv);
          if (level[qv] === curLevel) counter++;
          else learnt.push(q);
        }
      }
    };

    const processLineReason = (lineId, posLimit, deducedCellIdx = -1, deducedTarget = 0, doMin = false, pvToCache = -1) => {
      const isRow = lineId < H;
      const lineIdx = isRow ? lineId : lineId - H;
      const len = isRow ? W : H;
      const clue = isRow ? rows[lineIdx] : cols[lineIdx];

      const assignedPos = [];
      for (let i = 0; i < len; i++) {
        const qv = isRow ? lineIdx * W + i : i * W + lineIdx;
        if (trailPos[qv] >= 0 && trailPos[qv] < posLimit) {
          minBuf[i] = grid[qv];
          if (level[qv] > 0) assignedPos.push(i);
        } else {
          minBuf[i] = UNKNOWN;
        }
      }

      if (doMin && assignedPos.length > 4) {
        if (deducedCellIdx >= 0) {
          minBuf[deducedCellIdx] = deducedTarget === FILLED ? EMPTY : FILLED;
        }
        assignedPos.sort((a, b) => {
          const va = isRow ? lineIdx * W + a : a * W + lineIdx;
          const vb = isRow ? lineIdx * W + b : b * W + lineIdx;
          return level[vb] - level[va];
        });
        const chunk = assignedPos.length > 16 ? 8 : 4;
        for (let start = 0; start < assignedPos.length; start += chunk) {
          const end = Math.min(start + chunk, assignedPos.length);
          const savedVals = [];
          for (let t = start; t < end; t++) {
            const ci = assignedPos[t];
            savedVals.push(minBuf[ci]);
            minBuf[ci] = UNKNOWN;
          }
          if (blockSolver.isFeasible(minBuf, len, clue)) {
            for (let t = start; t < end; t++) minBuf[assignedPos[t]] = savedVals[t - start];
            if (end - start > 1) {
              for (let t = start; t < end; t++) {
                const ci = assignedPos[t];
                const sv = minBuf[ci];
                minBuf[ci] = UNKNOWN;
                if (blockSolver.isFeasible(minBuf, len, clue)) minBuf[ci] = sv;
              }
            }
          }
        }
        if (deducedCellIdx >= 0) minBuf[deducedCellIdx] = UNKNOWN;
      }

      const cached = pvToCache >= 0 ? [(pvToCache << 1) | (grid[pvToCache] === FILLED ? 0 : 1)] : null;
      for (let i = 0; i < len; i++) {
        if (minBuf[i] === UNKNOWN) continue;
        const qv = isRow ? lineIdx * W + i : i * W + lineIdx;
        if (level[qv] > 0) {
          const lit = (qv << 1) | (grid[qv] === FILLED ? 1 : 0);
          if (cached) cached.push(lit);
          if (!seen[qv]) {
            seen[qv] = 1;
            bumpVar(qv);
            if (level[qv] === curLevel) counter++;
            else learnt.push(lit);
          }
        }
      }
      if (cached) reasonClause[pvToCache] = Int32Array.from(cached);
    };

    if (confl instanceof Int32Array) {
      processClause(confl, -1);
    } else {
      processLineReason(confl.lineId, confl.posLimit, -1, 0, minimizeReason, -1);
    }

    while (true) {
      while (!seen[trail[idx] >>> 1]) idx--;
      p = trail[idx];
      const pv = p >>> 1;
      seen[pv] = 0;
      counter--;
      idx--;
      if (counter <= 0) break;
      const rc = reasonClause[pv];
      if (rc !== null) processClause(rc, pv);
      else {
        const rl = reasonLine[pv];
        const isRow = rl < H;
        const lineIdx = isRow ? rl : rl - H;
        const cellInLine = isRow ? pv - lineIdx * W : (pv / W) | 0;
        processLineReason(rl, trailPos[pv], cellInLine, grid[pv], minimizeReason, pv);
      }
    }

    learnt[0] = p ^ 1;
    let btLevel = 0;
    if (learnt.length > 1) {
      let maxIdx = 1;
      btLevel = level[learnt[1] >>> 1];
      for (let i = 2; i < learnt.length; i++) {
        const lv = level[learnt[i] >>> 1];
        if (lv > btLevel) { btLevel = lv; maxIdx = i; }
      }
      if (maxIdx !== 1) { const tmp = learnt[1]; learnt[1] = learnt[maxIdx]; learnt[maxIdx] = tmp; }
    }
    for (let i = 1; i < learnt.length; i++) seen[learnt[i] >>> 1] = 0;
    return { learnt, btLevel };
  };

  let conflicts = 0, decisions = 0, restartCount = 0, conflictsSinceRestart = 0;
  let restartLimit = 200 * luby(0);

  while (true) {
    const confl = propagate();
    if (confl !== null) {
      conflicts++;
      conflictsSinceRestart++;
      if (trailLim.length === 0) return { solved: false, status: 'UNSAT', conflicts, lineSolves, hits: cache.hits };
      if (conflicts >= maxConflicts || lineSolves >= maxLineSolves) return { solved: false, status: 'BUDGET', conflicts, lineSolves, hits: cache.hits };

      const { learnt, btLevel } = analyze(confl);
      cancelUntil(btLevel);

      if (learnt.length === 1) {
        enqueue(learnt[0], -1, null);
      } else {
        const cid = clauses.length;
        const arr = Int32Array.from(learnt);
        clauses.push(arr);
        watches[arr[0]].push(cid);
        watches[arr[1]].push(cid);
        enqueue(arr[0], -1, arr);
      }
      varInc /= 0.95;

      if (conflicts % 4000 === 0 && clauses.length > 4000) {
        const active = new Set();
        for (let v = 0; v < N; v++) if (reasonClause[v]) active.add(reasonClause[v]);
        for (let cid = 0; cid < clauses.length; cid++) {
          const c = clauses[cid];
          if (c && c.length > 16 && !active.has(c)) clauses[cid] = null;
        }
      }
    } else {
      if (conflictsSinceRestart >= restartLimit) {
        cancelUntil(0);
        conflictsSinceRestart = 0;
        restartCount++;
        restartLimit = 200 * luby(restartCount);
        continue;
      }
      const v = popMaxVar();
      if (v === -1) return { solved: true, grid, conflicts, decisions, lineSolves, hits: cache.hits };
      decisions++;
      trailLim.push(trailTop);
      enqueue((v << 1) | savedPhase[v], -1, null);
    }
  }
}
