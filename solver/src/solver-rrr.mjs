// Slack-Bounded Exact Euclidean Viterbi Line Projection + Dual-Decayed RRR (Divide & Concur)
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';
import { BlockLineSolver } from './block-line-solver.mjs';

export function projectLine(w, len, clue, out, dp, prev, pref) {
  const k = clue.length;
  if (k === 0) { out.fill(0, 0, len); return; }
  pref[0] = 0;
  for (let i = 0; i < len; i++) pref[i + 1] = pref[i] + w[i];

  let minTot = k - 1;
  for (let j = 0; j < k; j++) minTot += clue[j];
  const slack = len - minTot, W1 = len + 1;
  dp.fill(-1e18, 0, (k + 1) * W1);
  for (let i = 0; i <= slack; i++) { dp[i] = 0; prev[i] = -1; }

  let minE = 0;
  for (let j = 1; j <= k; j++) {
    const blen = clue[j - 1];
    minE += (j === 1 ? blen : blen + 1);
    const maxE = minE + slack, rowOff = j * W1, prevOff = (j - 1) * W1;
    for (let i = minE; i <= maxE; i++) {
      let best = i > minE ? dp[rowOff + i - 1] : -1e18, p = -1;
      const s = i - blen;
      const cand = j === 1 ? (pref[i] - pref[s]) : (dp[prevOff + s - 1] + pref[i] - pref[s]);
      if (cand > best) { best = cand; p = s; }
      dp[rowOff + i] = best; prev[rowOff + i] = p;
    }
  }
  out.fill(0, 0, len);
  let i = len;
  for (let j = k; j >= 1; j--) {
    const rowOff = j * W1;
    while (prev[rowOff + i] === -1) i--;
    const s = prev[rowOff + i];
    for (let t = s; t < i; t++) out[t] = 1;
    i = s - 1;
  }
}

export function solveRRR(puzzle, opts = {}) {
  const { maxIters = 10000, beta = 0.65, yd = 0.997, rst = 2500, preProp = true } = opts;
  const W = puzzle.width, H = puzzle.height, N = W * H, { rows, cols } = puzzle, maxLen = Math.max(W, H);
  let maxK = 0;
  for (let y = 0; y < H; y++) if (rows[y].length > maxK) maxK = rows[y].length;
  for (let x = 0; x < W; x++) if (cols[x].length > maxK) maxK = cols[x].length;

  const fixed = new Int8Array(N);
  let unk = N;
  if (preProp) {
    const bs = new BlockLineSolver(maxLen, maxK);
    const lb = new Int8Array(maxLen), lo = new Int8Array(maxLen);
    let ch = true;
    while (ch) {
      ch = false;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) lb[x] = fixed[y * W + x];
        if (!bs.solve(lb, W, rows[y], lo)) return { solved: false, iters: 0 };
        for (let x = 0; x < W; x++) if (lo[x] && !fixed[y * W + x]) { fixed[y * W + x] = lo[x]; unk--; ch = true; }
      }
      for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) lb[y] = fixed[y * W + x];
        if (!bs.solve(lb, H, cols[x], lo)) return { solved: false, iters: 0 };
        for (let y = 0; y < H; y++) if (lo[y] && !fixed[y * W + x]) { fixed[y * W + x] = lo[y]; unk--; ch = true; }
      }
    }
    if (unk === 0) return { solved: true, grid: fixed, iters: 0, method: 'rrr-root' };
  }

  const dp = new Float64Array((maxK + 1) * (maxLen + 1));
  const prev = new Int32Array((maxK + 1) * (maxLen + 1));
  const pref = new Float64Array(maxLen + 1), wBuf = new Float64Array(maxLen), outBuf = new Uint8Array(maxLen);
  const z = new Float64Array(N).fill(0.5), u = new Float64Array(N);
  const dR = new Uint8Array(N), dC = new Uint8Array(N);

  let rng = 987654321 | 0;
  for (let it = 0; it < maxIters; it++) {
    if (rst > 0 && it > 0 && it % rst === 0) {
      for (let i = 0; i < N; i++) {
        if (fixed[i]) continue;
        u[i] = 0;
        if (dR[i] !== dC[i]) {
          rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
          z[i] = 0.5 + ((rng >>> 0) / 4294967296 - 0.5) * 0.5;
        }
      }
    }
    for (let y = 0; y < H; y++) {
      const b = y * W;
      for (let x = 0; x < W; x++) {
        const idx = b + x;
        wBuf[x] = fixed[idx] === FILLED ? 1e4 : (fixed[idx] === EMPTY ? -1e4 : ((z[idx] + 0.5 * u[idx]) - 0.5));
      }
      projectLine(wBuf, W, rows[y], outBuf, dp, prev, pref);
      for (let x = 0; x < W; x++) dR[b + x] = outBuf[x];
    }
    let diff = 0;
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        const idx = y * W + x;
        wBuf[y] = fixed[idx] === FILLED ? 1e4 : (fixed[idx] === EMPTY ? -1e4 : ((z[idx] - 0.5 * u[idx]) - 0.5));
      }
      projectLine(wBuf, H, cols[x], outBuf, dp, prev, pref);
      for (let y = 0; y < H; y++) {
        const idx = y * W + x, nw = outBuf[y];
        dC[idx] = nw;
        if (dR[idx] !== nw) diff++;
      }
    }
    if (diff === 0) {
      const g = new Int8Array(N);
      for (let i = 0; i < N; i++) g[i] = dR[i] ? FILLED : EMPTY;
      return { solved: true, grid: g, iters: it + 1, method: `rrr(it=${it + 1})` };
    }
    for (let i = 0; i < N; i++) {
      if (fixed[i]) continue;
      z[i] += beta * (0.5 * (dR[i] + dC[i]) - z[i]);
      u[i] = yd * u[i] + beta * (dC[i] - dR[i]);
    }
  }
  return { solved: false, iters: maxIters, method: 'rrr-fail' };
}
