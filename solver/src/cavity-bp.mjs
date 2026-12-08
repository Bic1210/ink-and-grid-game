// Exact O(k * slack) Weighted Forward-Backward Block DP + Cavity-Corrected Factor-to-Variable Messages.
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';

export class WeightedBlockLineSolver {
  constructor(maxLen, maxK) {
    const W1 = maxLen + 1;
    const W2 = maxLen + 2;
    this.emptyBefore = new Int32Array(W1);
    this.filledBefore = new Int32Array(W1);
    this.w0 = new Float64Array(maxLen);
    this.w1 = new Float64Array(maxLen);
    this.prefProd1 = new Float64Array(W1);
    this.fwd = new Float64Array((maxK + 1) * W1);
    this.bwd = new Float64Array((maxK + 1) * W2);
    this.fillDiff = new Float64Array(W1);
    this.minS = new Int32Array(maxK + 1);
    this.maxS = new Int32Array(maxK + 1);
  }

  /**
   * Computes exact cavity-corrected factor-to-variable probabilities cavOut[0..len-1] in [0, 1]
   * given cell states line[0..len-1] and incoming variable-to-factor probabilities pIn[0..len-1].
   * Returns false if no valid placement exists (exact contradiction), true otherwise.
   */
  solveCavity(line, len, clue, pIn, cavOut, eps = 1e-5) {
    const k = clue.length;
    const emptyBefore = this.emptyBefore;
    const filledBefore = this.filledBefore;
    const w0 = this.w0;
    const w1 = this.w1;
    const prefProd1 = this.prefProd1;

    emptyBefore[0] = 0;
    filledBefore[0] = 0;
    prefProd1[0] = 1.0;

    for (let i = 0; i < len; i++) {
      const c = line[i];
      emptyBefore[i + 1] = emptyBefore[i] + (c === EMPTY ? 1 : 0);
      filledBefore[i + 1] = filledBefore[i] + (c === FILLED ? 1 : 0);
      if (c === FILLED) {
        w0[i] = 0.0;
        w1[i] = 1.0;
        prefProd1[i + 1] = prefProd1[i];
      } else if (c === EMPTY) {
        w0[i] = 1.0;
        w1[i] = 0.0;
        prefProd1[i + 1] = 1.0; // reset on EMPTY; never queried across EMPTY
      } else {
        let p = pIn[i];
        if (p < eps) p = eps;
        else if (p > 1.0 - eps) p = 1.0 - eps;
        w0[i] = 2.0 * (1.0 - p);
        w1[i] = 2.0 * p;
        prefProd1[i + 1] = prefProd1[i] * w1[i];
      }
    }

    if (k === 0) {
      if (filledBefore[len] > 0) return false;
      for (let i = 0; i < len; i++) cavOut[i] = 0.0;
      return true;
    }

    const minS = this.minS;
    const maxS = this.maxS;
    let cur = 0;
    for (let j = 0; j < k; j++) { minS[j] = cur; cur += clue[j] + 1; }
    if (cur - 1 > len) return false;
    cur = len;
    for (let j = k - 1; j >= 0; j--) { cur -= clue[j]; maxS[j] = cur; cur -= 1; }

    const W1 = len + 1;
    const fwd = this.fwd;
    const max0 = maxS[0];
    fwd[0] = 1.0;
    for (let i = 1; i <= max0; i++) {
      fwd[i] = filledBefore[i] === 0 ? fwd[i - 1] * w0[i - 1] : 0.0;
    }

    for (let j = 1; j <= k; j++) {
      const blen = clue[j - 1];
      const rowOff = j * W1;
      const prevOff = (j - 1) * W1;
      const lo = minS[j - 1] + blen;
      const hi = j === k ? len : maxS[j] - 1;
      if (lo > 0) fwd[rowOff + lo - 1] = 0.0;
      for (let i = lo; i <= hi; i++) {
        let sum = fwd[rowOff + i - 1] * w0[i - 1];
        const s = i - blen;
        if (emptyBefore[i] - emptyBefore[s] === 0) {
          const left = j === 1 ? fwd[s] : fwd[prevOff + s - 1] * w0[s - 1];
          if (left > 0.0) {
            sum += left * (prefProd1[i] / prefProd1[s]);
          }
        }
        fwd[rowOff + i] = sum;
      }
    }

    const Z = fwd[k * W1 + len];
    if (!(Z > 0.0) || !Number.isFinite(Z)) return false;

    const W2 = len + 2;
    const bwd = this.bwd;
    const minLast = minS[k - 1] + clue[k - 1];
    bwd[k * W2 + len] = 1.0;
    for (let i = len - 1; i >= minLast; i--) {
      bwd[k * W2 + i] = line[i] !== FILLED ? w0[i] * bwd[k * W2 + i + 1] : 0.0;
    }

    for (let j = k - 1; j >= 0; j--) {
      const blen = clue[j];
      const rowOff = j * W2;
      const nextOff = (j + 1) * W2;
      const lo = minS[j];
      const hi = maxS[j];
      bwd[rowOff + hi + 1] = 0.0;
      for (let i = hi; i >= lo; i--) {
        let sum = w0[i] * bwd[rowOff + i + 1];
        const e = i + blen;
        if (emptyBefore[e] - emptyBefore[i] === 0) {
          const right = j === k - 1 ? bwd[k * W2 + e] : w0[e] * bwd[nextOff + e + 1];
          if (right > 0.0) {
            sum += (prefProd1[e] / prefProd1[i]) * right;
          }
        }
        bwd[rowOff + i] = sum;
      }
    }

    const invZ = 1.0 / Z;
    const fillDiff = this.fillDiff;
    fillDiff.fill(0.0, 0, len + 1);

    for (let j = 0; j < k; j++) {
      const blen = clue[j];
      const prevOff = j * W1;
      const nextOff = (j + 1) * W2;
      const lo = minS[j];
      const hi = maxS[j];
      for (let s = lo; s <= hi; s++) {
        const e = s + blen;
        if (emptyBefore[e] - emptyBefore[s] !== 0) continue;
        const left = j === 0 ? fwd[s] : fwd[prevOff + s - 1] * w0[s - 1];
        if (left === 0.0) continue;
        const right = j === k - 1 ? bwd[k * W2 + e] : w0[e] * bwd[nextOff + e + 1];
        if (right === 0.0) continue;
        const w = left * (prefProd1[e] / prefProd1[s]) * right * invZ;
        fillDiff[s] += w;
        fillDiff[e] -= w;
      }
    }

    let runS1 = 0.0;
    for (let c = 0; c < len; c++) {
      runS1 += fillDiff[c];
      if (line[c] === FILLED) {
        cavOut[c] = 1.0;
        continue;
      }
      if (line[c] === EMPTY) {
        cavOut[c] = 0.0;
        continue;
      }
      let m0 = 0.0;
      for (let j = 0; j <= k; j++) {
        const cLo = j === 0 ? 0 : minS[j - 1] + clue[j - 1];
        const cHi = j === k ? len : maxS[j];
        if (c >= cLo && c < cHi) {
          m0 += fwd[j * W1 + c] * bwd[j * W2 + c + 1];
        }
      }
      m0 *= invZ;
      const m1 = (runS1 > 0.0 ? runS1 : 0.0) / w1[c];
      const tot = m0 + m1;
      cavOut[c] = tot > 0.0 ? m1 / tot : 0.5;
    }

    return true;
  }
}
