// Reachable-DFA CNF Compiler + CDCL SAT Solver for Nonograms.
import { UNKNOWN, FILLED, EMPTY } from './validator.mjs';
import { compileClueDFA } from './dfa-line-solver.mjs';
import { CDCLSolver } from './sat-cdcl.mjs';

export function solveWithSAT(puzzle, grid, maxConflicts = 200000) {
  const W = puzzle.width;
  const H = puzzle.height;
  const N = W * H;
  const { rows, cols } = puzzle;

  // Variables 0..N-1 are grid cells (1 = FILLED, 0 = EMPTY)
  let nextVar = N;

  const lineSpecs = [];
  for (let y = 0; y < H; y++) {
    const base = y * W;
    let unk = 0;
    for (let x = 0; x < W; x++) if (grid[base + x] === UNKNOWN) unk++;
    if (unk === 0) continue; // already completely fixed & valid
    const line = new Int8Array(W);
    for (let x = 0; x < W; x++) line[x] = grid[base + x];
    lineSpecs.push({ isRow: true, idx: y, len: W, line, dfa: compileClueDFA(rows[y]) });
  }
  for (let x = 0; x < W; x++) {
    let unk = 0;
    for (let y = 0; y < H; y++) if (grid[y * W + x] === UNKNOWN) unk++;
    if (unk === 0) continue;
    const line = new Int8Array(H);
    for (let y = 0; y < H; y++) line[y] = grid[y * W + x];
    lineSpecs.push({ isRow: false, idx: x, len: H, line, dfa: compileClueDFA(cols[x]) });
  }

  // Compute F & B reachability for each active line and allocate state variables
  const compiledLines = [];
  for (const spec of lineSpecs) {
    const { len, line, dfa } = spec;
    const { Q, d0, d1 } = dfa;
    const F = new Uint8Array((len + 1) * Q);
    const B = new Uint8Array((len + 1) * Q);
    F[0] = 1;
    for (let i = 0; i < len; i++) {
      const cell = line[i];
      const allow0 = cell !== FILLED;
      const allow1 = cell !== EMPTY;
      const base = i * Q;
      const nextBase = base + Q;
      for (let q = 0; q < Q; q++) {
        if (!F[base + q]) continue;
        if (allow0 && d0[q] >= 0) F[nextBase + d0[q]] = 1;
        if (allow1 && d1[q] >= 0) F[nextBase + d1[q]] = 1;
      }
    }
    if (!F[len * Q + Q - 1]) return { solved: false, status: 'UNSAT', conflicts: 0 };

    B[len * Q + Q - 1] = 1;
    for (let i = len - 1; i >= 0; i--) {
      const cell = line[i];
      const allow0 = cell !== FILLED;
      const allow1 = cell !== EMPTY;
      const base = i * Q;
      const nextBase = base + Q;
      for (let q = 0; q < Q; q++) {
        if ((allow0 && d0[q] >= 0 && B[nextBase + d0[q]]) ||
            (allow1 && d1[q] >= 0 && B[nextBase + d1[q]])) {
          B[base + q] = 1;
        }
      }
    }

    // Allocate var ids for reachable (i, q) with 0 < i < len
    const stateVar = new Int32Array((len + 1) * Q).fill(-1);
    for (let i = 1; i < len; i++) {
      const base = i * Q;
      for (let q = 0; q < Q; q++) {
        if (F[base + q] && B[base + q]) {
          stateVar[base + q] = nextVar++;
        }
      }
    }
    compiledLines.push({ ...spec, F, B, stateVar });
  }

  const sat = new CDCLSolver(nextVar, N);

  // Add unit clauses for already-known grid cells
  for (let i = 0; i < N; i++) {
    if (grid[i] === FILLED) sat.addClause([i << 1]);
    else if (grid[i] === EMPTY) sat.addClause([(i << 1) | 1]);
  }

  // Emit forward & backward DFA transition clauses
  for (const cl of compiledLines) {
    const { isRow, idx, len, line, dfa, F, B, stateVar } = cl;
    const { Q, d0, d1 } = dfa;

    for (let i = 0; i < len; i++) {
      const cellVar = isRow ? idx * W + i : i * W + idx;
      const lit1 = cellVar << 1;       // cell is FILLED
      const lit0 = (cellVar << 1) | 1; // cell is EMPTY
      const allow0 = line[i] !== FILLED;
      const allow1 = line[i] !== EMPTY;

      const base = i * Q;
      const nextBase = base + Q;

      for (let q = 0; q < Q; q++) {
        if (!F[base + q] || !B[base + q]) continue;
        const n0 = allow0 ? d0[q] : -1;
        const n1 = allow1 ? d1[q] : -1;
        const r0 = n0 >= 0 && F[nextBase + n0] && B[nextBase + n0];
        const r1 = n1 >= 0 && F[nextBase + n1] && B[nextBase + n1];

        const sv = i === 0 ? -1 : stateVar[base + q]; // if i===0, q=0 is implicitly TRUE

        if (!r0 && !r1) {
          if (sv >= 0) sat.addClause([(sv << 1) | 1]);
          else return { solved: false, status: 'UNSAT', conflicts: 0 };
        } else if (r0 && !r1) {
          // state[i,q] -> cell=0 AND state[i+1, n0]
          if (sv >= 0) {
            const notSv = (sv << 1) | 1;
            sat.addClause([notSv, lit0]);
            if (i + 1 < len) sat.addClause([notSv, stateVar[nextBase + n0] << 1]);
          } else {
            sat.addClause([lit0]);
            if (i + 1 < len) sat.addClause([stateVar[nextBase + n0] << 1]);
          }
        } else if (!r0 && r1) {
          // state[i,q] -> cell=1 AND state[i+1, n1]
          if (sv >= 0) {
            const notSv = (sv << 1) | 1;
            sat.addClause([notSv, lit1]);
            if (i + 1 < len) sat.addClause([notSv, stateVar[nextBase + n1] << 1]);
          } else {
            sat.addClause([lit1]);
            if (i + 1 < len) sat.addClause([stateVar[nextBase + n1] << 1]);
          }
        } else {
          // Both reachable:
          // state[i,q] & cell=0 -> state[i+1, n0]  ===  ~sv | lit1 | state[i+1, n0]
          // state[i,q] & cell=1 -> state[i+1, n1]  ===  ~sv | lit0 | state[i+1, n1]
          if (sv >= 0) {
            const notSv = (sv << 1) | 1;
            if (i + 1 < len) {
              sat.addClause([notSv, lit1, stateVar[nextBase + n0] << 1]);
              sat.addClause([notSv, lit0, stateVar[nextBase + n1] << 1]);
            }
          } else if (i + 1 < len) {
            sat.addClause([lit1, stateVar[nextBase + n0] << 1]);
            sat.addClause([lit0, stateVar[nextBase + n1] << 1]);
          }
        }
      }
    }

    // Backward clauses for arc consistency: state[i+1, q'] -> OR_{q: d(q)=q'} state[i, q]
    for (let i = 1; i < len; i++) {
      const base = i * Q;
      const prevBase = (i - 1) * Q;
      const preds = Array.from({ length: Q }, () => []);
      const allow0 = line[i - 1] !== FILLED;
      const allow1 = line[i - 1] !== EMPTY;
      for (let q = 0; q < Q; q++) {
        if (!F[prevBase + q] || !B[prevBase + q]) continue;
        if (allow0 && d0[q] >= 0 && F[base + d0[q]] && B[base + d0[q]]) preds[d0[q]].push(q);
        if (allow1 && d1[q] >= 0 && F[base + d1[q]] && B[base + d1[q]]) preds[d1[q]].push(q);
      }
      for (let qp = 0; qp < Q; qp++) {
        const sv = stateVar[base + qp];
        if (sv < 0) continue;
        const ps = preds[qp];
        if (i - 1 === 0) {
          // if 0 is in preds, already satisfied by state[0,0]=TRUE; if not, sv is impossible
          if (!ps.includes(0)) sat.addClause([(sv << 1) | 1]);
        } else {
          const cl = [(sv << 1) | 1];
          for (const pq of ps) cl.push(stateVar[prevBase + pq] << 1);
          sat.addClause(cl);
        }
      }
    }
  }

  const res = sat.solve(maxConflicts);
  if (res !== 'SAT') {
    return { solved: false, status: res, conflicts: sat.conflicts, vars: nextVar, clauses: sat.numOriginalClauses };
  }

  const outGrid = new Int8Array(N);
  for (let i = 0; i < N; i++) {
    outGrid[i] = sat.assign[i] === 1 ? FILLED : EMPTY;
  }
  return { solved: true, grid: outGrid, status: 'SAT', conflicts: sat.conflicts, vars: nextVar, clauses: sat.numOriginalClauses };
}
