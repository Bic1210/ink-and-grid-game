// Unit test: Verify WeightedBlockLineSolver.solveCavity() against brute-force enumeration of all valid line patterns!
import assert from 'node:assert/strict';
import { WeightedBlockLineSolver } from '../src/cavity-bp.mjs';
import { UNKNOWN, FILLED, EMPTY } from '../src/validator.mjs';

function clueOf(bits) {
  const out = [];
  let run = 0;
  for (const b of bits) {
    if (b === 1) run++;
    else if (run > 0) { out.push(run); run = 0; }
  }
  if (run > 0) out.push(run);
  return out;
}

function bruteForceCavity(line, clue, pIn, eps = 1e-5) {
  const L = line.length;
  const w0 = new Float64Array(L);
  const w1 = new Float64Array(L);
  for (let i = 0; i < L; i++) {
    if (line[i] === FILLED) { w0[i] = 0; w1[i] = 1; }
    else if (line[i] === EMPTY) { w0[i] = 1; w1[i] = 0; }
    else {
      const p = Math.min(1 - eps, Math.max(eps, pIn[i]));
      w0[i] = 2 * (1 - p);
      w1[i] = 2 * p;
    }
  }

  const m0 = new Float64Array(L);
  const m1 = new Float64Array(L);
  let validCount = 0;

  for (let mask = 0; mask < (1 << L); mask++) {
    const bits = new Array(L);
    let ok = true;
    for (let i = 0; i < L; i++) {
      const b = (mask >>> i) & 1;
      bits[i] = b;
      if (line[i] === FILLED && b === 0) { ok = false; break; }
      if (line[i] === EMPTY && b === 1) { ok = false; break; }
    }
    if (!ok) continue;
    const c = clueOf(bits);
    if (c.length !== clue.length || !c.every((v, i) => v === clue[i])) continue;
    validCount++;

    let fullW = 1.0;
    for (let i = 0; i < L; i++) fullW *= bits[i] ? w1[i] : w0[i];

    for (let i = 0; i < L; i++) {
      if (line[i] !== UNKNOWN) continue;
      const cavW = fullW / (bits[i] ? w1[i] : w0[i]);
      if (bits[i]) m1[i] += cavW;
      else m0[i] += cavW;
    }
  }

  if (validCount === 0) return null;
  const out = new Float64Array(L);
  for (let i = 0; i < L; i++) {
    if (line[i] === FILLED) out[i] = 1;
    else if (line[i] === EMPTY) out[i] = 0;
    else out[i] = m1[i] / (m0[i] + m1[i]);
  }
  return out;
}

const solver = new WeightedBlockLineSolver(16, 8);
const cases = [
  { L: 8, clue: [2, 1], line: [0, 0, 0, 0, 0, 0, 0, 0], p: [0.2, 0.8, 0.7, 0.3, 0.1, 0.9, 0.4, 0.6] },
  { L: 8, clue: [2, 1], line: [0, 1, 0, 0, 2, 0, 0, 0], p: [0.3, 0.5, 0.8, 0.2, 0.5, 0.6, 0.7, 0.1] },
  { L: 10, clue: [3, 2, 1], line: [0, 0, 1, 0, 0, 0, 2, 0, 0, 0], p: [0.1, 0.2, 0.5, 0.9, 0.4, 0.7, 0.5, 0.8, 0.3, 0.6] },
  { L: 7, clue: [], line: [0, 0, 2, 0, 0, 0, 0], p: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5] },
  { L: 6, clue: [4, 2], line: [0, 0, 0, 0, 0, 0], p: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5] }, // impossible
];

let maxErr = 0;
for (const tc of cases) {
  const lineArr = Int8Array.from(tc.line);
  const pArr = Float64Array.from(tc.p);
  const cavOut = new Float64Array(tc.L);
  const ok = solver.solveCavity(lineArr, tc.L, tc.clue, pArr, cavOut);
  const ref = bruteForceCavity(tc.line, tc.clue, tc.p);
  if (ref === null) {
    assert.equal(ok, false, 'Expected contradiction');
  } else {
    assert.equal(ok, true, 'Expected feasible');
    for (let i = 0; i < tc.L; i++) {
      const err = Math.abs(cavOut[i] - ref[i]);
      if (err > maxErr) maxErr = err;
      assert.ok(err < 1e-12, `Mismatch at ${i}: got ${cavOut[i]}, ref ${ref[i]}`);
    }
  }
}

console.log(`ALL CAVITY-DP TESTS PASSED! maxErr=${maxErr.toExponential(3)}`);
