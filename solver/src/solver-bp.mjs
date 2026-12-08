// Engine C (Championship Hybrid):
// Stage 1: Fast Batched Cavity BP (50-300 ms)
// Stage 2: Single-Cell Cavity BP + Endgame MinCDCL Handoff (back=30, 80, 160, 260)
// Stage 3: Cavity-BP-Seeded MinCDCL + Perturbed BP Restarts
// Stage 4: Full MinCDCL fallback for medium grids (N <= 2600)
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';
import { BlockLineSolver } from './block-line-solver.mjs';
import { LineCache } from './line-cache.mjs';
import { WeightedBlockLineSolver } from './cavity-bp.mjs';
import { solveMinCDCL } from './min-cdcl.mjs';
import { solveBPSeededCDCL } from '../experiments/test-bp-cdcl.mjs';

export function solveCavityBP(puzzle, opts = {}) {
  const { maxTotalSweeps = 9500, maxLineSolves = 600000 } = opts;

  const W = puzzle.width, H = puzzle.height, N = W * H;
  const { rows, cols } = puzzle;
  const maxLen = Math.max(W, H);
  let maxK = 0;
  for (let y = 0; y < H; y++) if (rows[y].length > maxK) maxK = rows[y].length;
  for (let x = 0; x < W; x++) if (cols[x].length > maxK) maxK = cols[x].length;

  const blockSolver = new BlockLineSolver(maxLen, maxK);
  const weightedSolver = new WeightedBlockLineSolver(maxLen, maxK);
  const cache = new LineCache(16);

  const lineBuf = new Int8Array(maxLen);
  const lineOut = new Int8Array(maxLen);
  const pIn = new Float64Array(maxLen);
  const cavOut = new Float64Array(maxLen);

  const grid = new Int8Array(N);
  let unknownCount = N;
  const trail = new Int32Array(N);
  let trailTop = 0;

  const totalLines = H + W;
  const queue = new Int32Array(totalLines * 2 + 16);
  const inQueue = new Uint8Array(totalLines);
  let qHead = 0, qTail = 0;
  for (let i = 0; i < totalLines; i++) { queue[qTail++] = i; inQueue[i] = 1; }

  const msgR = new Float64Array(N);
  const msgC = new Float64Array(N);

  let lineSolves = 0, bpSweeps = 0, restarts = 0;

  const setCell = (idx, val) => {
    if (grid[idx] === val) return true;
    if (grid[idx] !== UNKNOWN) return false;
    grid[idx] = val; unknownCount--; trail[trailTop++] = idx;
    const y = (idx / W) | 0, x = idx - y * W;
    if (!inQueue[y]) { inQueue[y] = 1; queue[qTail] = y; qTail = (qTail + 1) % queue.length; }
    const ci = H + x;
    if (!inQueue[ci]) { inQueue[ci] = 1; queue[qTail] = ci; qTail = (qTail + 1) % queue.length; }
    return true;
  };
  const undoTo = (mark) => { while (trailTop > mark) { grid[trail[--trailTop]] = UNKNOWN; unknownCount++; } };
  const clearDirty = () => { while (qHead !== qTail) { inQueue[queue[qHead]] = 0; qHead = (qHead + 1) % queue.length; } };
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
    while (qHead !== qTail) {
      const id = queue[qHead]; qHead = (qHead + 1) % queue.length; inQueue[id] = 0;
      const isRow = id < H, idx = isRow ? id : id - H, len = isRow ? W : H, clue = isRow ? rows[idx] : cols[idx];
      let unk = 0;
      for (let i = 0; i < len; i++) { const v = grid[isRow ? idx * W + i : i * W + idx]; lineBuf[i] = v; if (v === UNKNOWN) unk++; }
      if (unk === 0) continue;
      if (lineSolves >= maxLineSolves) { clearDirty(); return 'budget'; }
      if (!solveLineCached(id, len, clue)) { clearDirty(); return 'contradiction'; }
      for (let i = 0; i < len; i++) if (lineOut[i] !== lineBuf[i] && !setCell(isRow ? idx * W + i : i * W + idx, lineOut[i])) { clearDirty(); return 'contradiction'; }
    }
    if (unknownCount === 0) {
      for (let y = 0; y < H; y++) { const base = y * W; for (let x = 0; x < W; x++) lineBuf[x] = grid[base + x]; if (!solveLineCached(y, W, rows[y])) return 'contradiction'; }
      for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) lineBuf[y] = grid[y * W + x]; if (!solveLineCached(H + x, H, cols[x])) return 'contradiction'; }
      return 'solved';
    }
    return 'stuck';
  };

  const rootSt = propagate();
  if (rootSt === 'solved') return { solved: true, grid, stats: { nodes: 1, lineSolves, cacheHits: cache.hits, bpSweeps, restarts: 0, method: 'root-prop' } };
  if (rootSt === 'contradiction') return { solved: false, grid, stats: { nodes: 1, lineSolves, cacheHits: cache.hits, bpSweeps, restarts: 0, method: 'root-unsat' } };
  const rootMark = trailTop;

  const probeGrid = () => {
    for (let i = 0; i < N; i++) {
      if (grid[i] !== UNKNOWN) continue;
      const m = trailTop;
      setCell(i, FILLED);
      const s1 = propagate();
      undoTo(m); clearDirty();
      if (s1 === 'contradiction') {
        setCell(i, EMPTY);
        const ps = propagate();
        if (ps === 'solved') return 'solved';
        if (ps === 'contradiction') return 'contradiction';
        continue;
      }
      setCell(i, EMPTY);
      const s2 = propagate();
      undoTo(m); clearDirty();
      if (s2 === 'contradiction') {
        setCell(i, FILLED);
        const ps = propagate();
        if (ps === 'solved') return 'solved';
        if (ps === 'contradiction') return 'contradiction';
      }
    }
    return unknownCount === 0 ? 'solved' : 'ok';
  };

  const initMessages = (seedIdx, amp) => {
    if (seedIdx === 0) { msgR.fill(0.5); msgC.fill(0.5); return; }
    let s = (seedIdx * 0x9e3779b1 + 12345) | 0;
    for (let i = 0; i < N; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const r1 = ((s >>> 0) / 4294967296 - 0.5) * 2.0 * amp;
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const r2 = ((s >>> 0) / 4294967296 - 0.5) * 2.0 * amp;
      msgR[i] = 0.5 + r1; msgC[i] = 0.5 + r2;
    }
  };

  const runBP = (sweeps, damping, eps, firstFull = false, adaptive = true) => {
    let alpha = damping, prevDiff = 1.0;
    for (let sw = 0; sw < sweeps; sw++) {
      if (bpSweeps >= maxTotalSweeps) return 'budget';
      bpSweeps++;
      let maxDiff = 0.0;
      const eff = (firstFull && sw === 0) ? 1.0 : alpha;
      for (let y = 0; y < H; y++) {
        const base = y * W; let unk = 0;
        for (let x = 0; x < W; x++) { const g = grid[base + x]; lineBuf[x] = g; pIn[x] = msgC[base + x]; if (g === UNKNOWN) unk++; }
        if (unk === 0) continue;
        if (!weightedSolver.solveCavity(lineBuf, W, rows[y], pIn, cavOut, eps)) return 'contradiction';
        for (let x = 0; x < W; x++) {
          if (grid[base + x] !== UNKNOWN) continue;
          const oldV = msgR[base + x], newV = eff * cavOut[x] + (1.0 - eff) * oldV;
          const d = Math.abs(newV - oldV); if (d > maxDiff) maxDiff = d;
          msgR[base + x] = newV;
        }
      }
      for (let x = 0; x < W; x++) {
        let unk = 0;
        for (let y = 0; y < H; y++) { const idx = y * W + x, g = grid[idx]; lineBuf[y] = g; pIn[y] = msgR[idx]; if (g === UNKNOWN) unk++; }
        if (unk === 0) continue;
        if (!weightedSolver.solveCavity(lineBuf, H, cols[x], pIn, cavOut, eps)) return 'contradiction';
        for (let y = 0; y < H; y++) {
          const idx = y * W + x; if (grid[idx] !== UNKNOWN) continue;
          const oldV = msgC[idx], newV = eff * cavOut[y] + (1.0 - eff) * oldV;
          const d = Math.abs(newV - oldV); if (d > maxDiff) maxDiff = d;
          msgC[idx] = newV;
        }
      }
      if (adaptive && sw > 2) {
        if (maxDiff > prevDiff * 0.98) alpha = Math.max(0.15, alpha * 0.85);
        else if (maxDiff < prevDiff * 0.7) alpha = Math.min(0.65, alpha * 1.05);
      }
      prevDiff = maxDiff;
      if (maxDiff < 1e-4) break;
    }
    return 'ok';
  };

  const getBelief = (idx) => {
    const r = msgR[idx], c = msgC[idx], p1 = r * c, p0 = (1.0 - r) * (1.0 - c), tot = p0 + p1;
    return tot > 0.0 ? p1 / tot : 0.5;
  };

  // Run a decimation pass; on contradiction, try endgame MinCDCL handoff at [40, 120] steps back!
  const runDecimateWithEndgame = (seedIdx, amp, damping, eps, initSw, stepSw, batchThresh, maxBatch, allowEndgame, preAssign = null, stepFirstFull = false, adaptive = true, useProbe = false) => {
    restarts++;
    undoTo(rootMark);
    clearDirty();
    initMessages(seedIdx, amp);
    if (preAssign) {
      if (!setCell(preAssign.idx, preAssign.val)) return null;
      const pst = propagate();
      if (pst === 'solved') return grid.slice();
      if (pst === 'contradiction' || pst === 'budget') return null;
    }
    const marks = [];
    let lastPol = 0.5;
    let nextProbeUnk = useProbe ? (N - 500) : -1;

    for (let step = 0; step < N && bpSweeps < maxTotalSweeps; step++) {
      if (useProbe && unknownCount <= nextProbeUnk && unknownCount > 100) {
        const pr = probeGrid();
        if (pr === 'solved') return grid.slice();
        if (pr === 'contradiction') return null;
        nextProbeUnk = unknownCount - 400;
      }
      const sw = step === 0 ? initSw : (batchThresh < 1.0 ? 1 : (lastPol >= 0.35 ? stepSw : Math.max(2, stepSw)));
      const bpSt = runBP(sw, damping, eps, stepFirstFull || (step === 0 && seedIdx === 0 && batchThresh < 1.0), adaptive);
      if (bpSt === 'budget') return null;

      let contradiction = bpSt === 'contradiction';
      let bestCell = -1, bestPol = -1.0, bestVal = FILLED;
      const batch = [];

      if (!contradiction) {
        if (unknownCount === 0) {
          const st = propagate();
          if (st === 'solved') return grid.slice();
          contradiction = true;
        } else {
          for (let i = 0; i < N; i++) {
            if (grid[i] !== UNKNOWN) continue;
            const b = getBelief(i), pol = Math.abs(b - 0.5);
            if (pol > bestPol) { bestPol = pol; bestCell = i; bestVal = b >= 0.5 ? FILLED : EMPTY; }
            if (pol >= batchThresh && batch.length < maxBatch) batch.push({ idx: i, val: b >= 0.5 ? FILLED : EMPTY });
          }
          if (bestCell < 0) contradiction = true;
        }
      }

      if (!contradiction) {
        lastPol = bestPol;
        marks.push(trailTop);
        if (batch.length > 1) {
          for (let i = 0; i < batch.length; i++) if (!setCell(batch[i].idx, batch[i].val)) { contradiction = true; break; }
        } else {
          if (!setCell(bestCell, bestVal)) contradiction = true;
        }
        if (!contradiction) {
          const pst = propagate();
          if (pst === 'solved') return grid.slice();
          if (pst === 'contradiction') contradiction = true;
        }
      }

      if (contradiction) {
        if (allowEndgame && marks.length > 0) {
          for (const back of [40, 120]) {
            const targetStep = Math.max(0, marks.length - back);
            undoTo(marks[targetStep]);
            clearDirty();
            if (unknownCount > 1100) break;
            const r = solveMinCDCL(puzzle, 800, true, grid, 80000);
            lineSolves += r.lineSolves ?? 0;
            if (r.solved) return r.grid;
            if (targetStep === 0) break;
          }
        }
        return null;
      }
    }
    return null;
  };

  // Stage 1: Fast Batched Cavity BP (50-300 ms)
  let sol = runDecimateWithEndgame(0, 0, 0.5, 0.001, 16, 1, 0.499, 6, false);
  if (sol) return { solved: true, grid: sol, stats: { nodes: restarts, lineSolves, cacheHits: cache.hits, bpSweeps, restarts, method: `bp-batch(sw=${bpSweeps})` } };

  // Stage 2: Root Cavity-BP-Seeded MinCDCL (fast 350-conflict burst, ~200-500 ms)
  const rSeeded = solveBPSeededCDCL(puzzle, 350, 22);
  if (rSeeded.solved) return { solved: true, grid: rSeeded.grid, stats: { nodes: rSeeded.conflicts, lineSolves, cacheHits: cache.hits, bpSweeps: bpSweeps + 22, restarts, method: `bp-cdcl(c=${rSeeded.conflicts})` } };

  // Stage 3: Single-Cell Adaptive Cavity BP + Mid-Decimation Probing + Endgame MinCDCL
  const schedules = [
    { amp: 0.00, damping: 0.50, eps: 0.001,  initSw: 22, stepSw: 1, endgame: true,  firstFull: false, adaptive: false, probe: false },
    { amp: 0.00, damping: 0.55, eps: 0.001,  initSw: 24, stepSw: 2, endgame: true,  firstFull: true,  adaptive: true,  probe: true },
    { amp: 0.00, damping: 0.55, eps: 0.001,  initSw: 28, stepSw: 2, endgame: false, firstFull: true,  adaptive: true,  probe: false },
    { amp: 0.12, damping: 0.35, eps: 0.001,  initSw: 22, stepSw: 1, endgame: false, firstFull: false, adaptive: false, probe: true },
    { amp: 0.15, damping: 0.65, eps: 0.002,  initSw: 22, stepSw: 1, endgame: false, firstFull: false, adaptive: false, probe: false },
    { amp: 0.22, damping: 0.60, eps: 0.002,  initSw: 20, stepSw: 1, endgame: false, firstFull: false, adaptive: true,  probe: true },
  ];

  for (let i = 0; i < schedules.length && bpSweeps < maxTotalSweeps; i++) {
    const sc = schedules[i];
    sol = runDecimateWithEndgame(sc.amp === 0 ? 0 : i, sc.amp, sc.damping, sc.eps, sc.initSw, sc.stepSw, 1.0, 1, sc.endgame, null, sc.firstFull, sc.adaptive, sc.probe);
    if (sol) return { solved: true, grid: sol, stats: { nodes: restarts, lineSolves, cacheHits: cache.hits, bpSweeps, restarts, method: `bp-endgame(r=${restarts},sw=${bpSweeps})` } };
  }

  // Stage 3.5: Root Symmetry-Breaking (branch on most uncertain root cells argmin |b - 0.5|)
  if (bpSweeps < maxTotalSweeps) {
    undoTo(rootMark);
    clearDirty();
    initMessages(0, 0);
    if (runBP(28, 0.45, 0.001, false) === 'ok') {
      const uncert = [];
      for (let i = 0; i < N; i++) {
        if (grid[i] !== UNKNOWN) continue;
        const pol = Math.abs(getBelief(i) - 0.5);
        if (uncert.length < 4) {
          uncert.push({ idx: i, pol });
          if (uncert.length === 4) uncert.sort((a, b) => a.pol - b.pol);
        } else if (pol < uncert[3].pol) {
          uncert[3] = { idx: i, pol };
          uncert.sort((a, b) => a.pol - b.pol);
        }
      }
      for (let k = 0; k < uncert.length && bpSweeps < maxTotalSweeps; k++) {
        for (const val of [FILLED, EMPTY]) {
          sol = runDecimateWithEndgame(0, 0, 0.45, 0.001, 22, 1, 1.0, 1, false, { idx: uncert[k].idx, val }, false, true, false);
          if (sol) return { solved: true, grid: sol, stats: { nodes: restarts, lineSolves, cacheHits: cache.hits, bpSweeps, restarts, method: `bp-symbreak(k=${k},r=${restarts},sw=${bpSweeps})` } };
        }
      }
    }
  }

  // Stage 4: Full MinCDCL fallback for medium grids (N <= 2600)
  if (N <= 2600) {
    undoTo(rootMark);
    clearDirty();
    const r = solveMinCDCL(puzzle, 5000, true, grid);
    if (r.solved) return { solved: true, grid: r.grid, stats: { nodes: r.conflicts, lineSolves: lineSolves + r.lineSolves, cacheHits: cache.hits, bpSweeps, restarts, method: `mincdcl(c=${r.conflicts})` } };
  }

  return { solved: false, grid, stats: { nodes: restarts, lineSolves, cacheHits: cache.hits, bpSweeps, restarts, method: `bp-fail(r=${restarts},sw=${bpSweeps})` } };
}
