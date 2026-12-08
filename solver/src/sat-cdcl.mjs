// High-Speed Pure-JS CDCL SAT Solver:
// - Binary clause fast-path (zero clause-arena dereference)
// - Blocking literals in 2-watched literal lists
// - 1-UIP conflict analysis + VSIDS + Phase Saving + Luby Restarts + LBD clause pruning
// - 100% deterministic (budgeted by maxConflicts, never wall-clock)

export class CDCLSolver {
  constructor(numVars, numDecisionVars = numVars) {
    this.numVars = numVars;
    this.numDecisionVars = numDecisionVars;
    this.assign = new Int8Array(numVars).fill(-1); // -1: unassigned, 0: false, 1: true
    this.level = new Int32Array(numVars).fill(-1);
    // reasonCid[v]: >= 0 => clause id in clauses[], -1 => decision/unit, <= -2 => binary reason lit = -(reasonCid[v] + 2)
    this.reasonCid = new Int32Array(numVars).fill(-1);
    this.savedPhase = new Uint8Array(numVars);

    this.trail = new Int32Array(numVars);
    this.trailTop = 0;
    this.qHead = 0;
    this.trailLim = [];

    // Binary implications: when falseLit becomes FALSE, impliedLit must become TRUE
    this.binWatches = Array.from({ length: numVars * 2 }, () => []);
    // General clauses (>= 3 lits): stored as Int32Array
    this.clauses = [];
    this.clauseLbd = [];
    this.numOriginalClauses = 0;
    // watches[lit] stores pairs: [blocker0, cid0, blocker1, cid1, ...]
    this.watches = Array.from({ length: numVars * 2 }, () => []);

    // VSIDS max-heap over 0..numDecisionVars-1
    this.activity = new Float64Array(numVars);
    this.varInc = 1.0;
    this.heap = new Int32Array(numDecisionVars);
    this.heapPos = new Int32Array(numVars).fill(-1);
    this.heapSize = numDecisionVars;
    for (let v = 0; v < numDecisionVars; v++) {
      this.heap[v] = v;
      this.heapPos[v] = v;
    }

    this.seen = new Uint8Array(numVars);
    this.lbdSeen = new Int32Array(numVars);
    this.lbdTick = 0;
    this.ok = true;
    this.conflicts = 0;
    this.decisions = 0;
  }

  _val(lit) {
    const a = this.assign[lit >>> 1];
    return a === -1 ? -1 : a ^ (lit & 1);
  }

  _enqueue(lit, rCid) {
    const v = lit >>> 1;
    const expected = (lit & 1) ^ 1;
    const cur = this.assign[v];
    if (cur !== -1) return cur === expected;
    this.assign[v] = expected;
    this.level[v] = this.trailLim.length;
    this.reasonCid[v] = rCid;
    this.trail[this.trailTop++] = lit;
    return true;
  }

  addClause(lits) {
    if (!this.ok) return false;
    const clean = [];
    for (let i = 0; i < lits.length; i++) {
      const l = lits[i];
      const v = this._val(l);
      if (v === 1) return true;
      if (v === 0) continue;
      let dup = false;
      for (let j = 0; j < clean.length; j++) {
        if (clean[j] === l) { dup = true; break; }
        if (clean[j] === (l ^ 1)) return true;
      }
      if (!dup) clean.push(l);
    }
    if (clean.length === 0) { this.ok = false; return false; }
    if (clean.length === 1) {
      if (!this._enqueue(clean[0], -1)) { this.ok = false; return false; }
      return true;
    }
    if (clean.length === 2) {
      const a = clean[0], b = clean[1];
      this.binWatches[a].push(b);
      this.binWatches[b].push(a);
      return true;
    }
    const cid = this.clauses.length;
    const arr = Int32Array.from(clean);
    this.clauses.push(arr);
    this.clauseLbd.push(0);
    this.watches[arr[0]].push(arr[1], cid);
    this.watches[arr[1]].push(arr[0], cid);
    return true;
  }

  _heapSwap(i, j) {
    const h = this.heap, pos = this.heapPos;
    const vi = h[i], vj = h[j];
    h[i] = vj; h[j] = vi; pos[vj] = i; pos[vi] = j;
  }

  _heapUp(i) {
    const h = this.heap, act = this.activity;
    while (i > 0) {
      const p = (i - 1) >>> 1;
      if (act[h[i]] > act[h[p]] || (act[h[i]] === act[h[p]] && h[i] < h[p])) {
        this._heapSwap(i, p); i = p;
      } else break;
    }
  }

  _heapDown(i) {
    const h = this.heap, act = this.activity, n = this.heapSize;
    while (true) {
      const l = (i << 1) + 1;
      if (l >= n) break;
      const r = l + 1;
      let best = l;
      if (r < n && (act[h[r]] > act[h[l]] || (act[h[r]] === act[h[l]] && h[r] < h[l]))) best = r;
      if (act[h[best]] > act[h[i]] || (act[h[best]] === act[h[i]] && h[best] < h[i])) {
        this._heapSwap(i, best); i = best;
      } else break;
    }
  }

  _insertVar(v) {
    if (v >= this.numDecisionVars || this.heapPos[v] !== -1) return;
    const idx = this.heapSize++;
    this.heap[idx] = v; this.heapPos[v] = idx;
    this._heapUp(idx);
  }

  _popMaxVar() {
    while (this.heapSize > 0) {
      const v = this.heap[0];
      const last = this.heap[--this.heapSize];
      this.heapPos[v] = -1;
      if (this.heapSize > 0) { this.heap[0] = last; this.heapPos[last] = 0; this._heapDown(0); }
      if (this.assign[v] === -1) return v;
    }
    return -1;
  }

  _bumpVar(v) {
    this.activity[v] += this.varInc;
    if (this.activity[v] > 1e100) {
      for (let i = 0; i < this.numVars; i++) this.activity[i] *= 1e-100;
      this.varInc *= 1e-100;
    }
    if (this.heapPos[v] !== -1) this._heapUp(this.heapPos[v]);
  }

  _propagate() {
    const assign = this.assign;
    const clauses = this.clauses;
    const watches = this.watches;
    const binWatches = this.binWatches;

    while (this.qHead < this.trailTop) {
      const p = this.trail[this.qHead++];
      const falseLit = p ^ 1;

      // 1. Binary clauses fast-path
      const bw = binWatches[falseLit];
      for (let i = 0; i < bw.length; i++) {
        const imp = bw[i];
        const v = assign[imp >>> 1];
        const expected = (imp & 1) ^ 1;
        if (v === -1) {
          this.assign[imp >>> 1] = expected;
          this.level[imp >>> 1] = this.trailLim.length;
          this.reasonCid[imp >>> 1] = -(falseLit + 3);
          this.trail[this.trailTop++] = imp;
        } else if (v !== expected) {
          this._binConflictA = imp;
          this._binConflictB = falseLit;
          return -2; // binary conflict
        }
      }

      // 2. General clauses with blocking literals
      const ws = watches[falseLit];
      let i = 0, j = 0;
      const len = ws.length;
      let conflict = -1;

      while (i < len) {
        const blocker = ws[i++];
        const cid = ws[i++];
        const vb = assign[blocker >>> 1];
        if (vb !== -1 && (vb ^ (blocker & 1)) === 1) {
          ws[j++] = blocker;
          ws[j++] = cid;
          continue;
        }
        const c = clauses[cid];
        if (c === null) continue; // deleted learnt clause
        if (c[0] === falseLit) { c[0] = c[1]; c[1] = falseLit; }
        const first = c[0];
        const v0 = assign[first >>> 1];
        if (v0 !== -1 && (v0 ^ (first & 1)) === 1) {
          ws[j++] = first;
          ws[j++] = cid;
          continue;
        }
        let found = false;
        for (let k = 2; k < c.length; k++) {
          const lk = c[k];
          const vk = assign[lk >>> 1];
          if (vk === -1 || (vk ^ (lk & 1)) === 1) {
            c[1] = lk; c[k] = falseLit;
            watches[lk].push(first, cid);
            found = true;
            break;
          }
        }
        if (found) continue;

        ws[j++] = first;
        ws[j++] = cid;
        if (v0 !== -1) {
          conflict = cid;
          while (i < len) { ws[j++] = ws[i++]; ws[j++] = ws[i++]; }
          break;
        } else {
          this._enqueue(first, cid);
        }
      }
      ws.length = j;
      if (conflict !== -1) return conflict;
    }
    return -1;
  }

  _cancelUntil(targetLevel) {
    while (this.trailLim.length > targetLevel) {
      const lim = this.trailLim.pop();
      while (this.trailTop > lim) {
        const lit = this.trail[--this.trailTop];
        const v = lit >>> 1;
        this.savedPhase[v] = this.assign[v];
        this.assign[v] = -1;
        this.level[v] = -1;
        this.reasonCid[v] = -1;
        this._insertVar(v);
      }
    }
    this.qHead = this.trailTop;
  }

  _analyze(conflictCid) {
    const curLevel = this.trailLim.length;
    const seen = this.seen;
    const level = this.level;
    const reasonCid = this.reasonCid;
    const clauses = this.clauses;
    const trail = this.trail;

    const learnt = [0];
    let counter = 0;
    let p = -1;
    let idx = this.trailTop - 1;
    let cid = conflictCid;

    const processLit = (q) => {
      const qv = q >>> 1;
      if (!seen[qv] && level[qv] > 0) {
        seen[qv] = 1;
        this._bumpVar(qv);
        if (level[qv] === curLevel) counter++;
        else learnt.push(q);
      }
    };

    do {
      if (cid === -2) {
        processLit(this._binConflictA);
        processLit(this._binConflictB);
      } else if (cid < -2) {
        processLit(-(cid + 3));
      } else {
        const c = clauses[cid];
        for (let i = p === -1 ? 0 : 1; i < c.length; i++) processLit(c[i]);
      }
      while (!seen[trail[idx] >>> 1]) idx--;
      p = trail[idx];
      cid = reasonCid[p >>> 1];
      seen[p >>> 1] = 0;
      counter--;
      idx--;
    } while (counter > 0);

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

    // Compute LBD
    const tick = ++this.lbdTick;
    let lbd = 1;
    for (let i = 1; i < learnt.length; i++) {
      const l = learnt[i];
      seen[l >>> 1] = 0;
      const lv = level[l >>> 1];
      if (this.lbdSeen[lv] !== tick) {
        this.lbdSeen[lv] = tick;
        lbd++;
      }
    }

    return { learnt, btLevel, lbd };
  }

  _reduceDB() {
    const locked = new Set();
    for (let v = 0; v < this.numVars; v++) {
      if (this.reasonCid[v] >= this.numOriginalClauses) locked.add(this.reasonCid[v]);
    }
    const cands = [];
    for (let cid = this.numOriginalClauses; cid < this.clauses.length; cid++) {
      const c = this.clauses[cid];
      if (c !== null && this.clauseLbd[cid] > 3 && !locked.has(cid)) {
        cands.push(cid);
      }
    }
    cands.sort((a, b) => this.clauseLbd[b] - this.clauseLbd[a]);
    const delCount = cands.length >>> 1;
    for (let i = 0; i < delCount; i++) this.clauses[cands[i]] = null;
  }

  static _luby(x) {
    let size = 1, seq = 0;
    while (size < x + 1) { seq++; size = 2 * size + 1; }
    while (size - 1 !== x) { size = (size - 1) >>> 1; seq--; x = x % size; }
    return 1 << seq;
  }

  solve(maxConflicts = 200000) {
    if (!this.ok) return 'UNSAT';
    this.numOriginalClauses = this.clauses.length;

    let restartCount = 0;
    let conflictsSinceRestart = 0;
    let restartLimit = 100 * CDCLSolver._luby(0);
    let nextReduce = 2000;

    while (true) {
      const conflict = this._propagate();
      if (conflict !== -1) {
        this.conflicts++;
        conflictsSinceRestart++;
        if (this.trailLim.length === 0) return 'UNSAT';
        if (this.conflicts >= maxConflicts) return 'BUDGET';

        const { learnt, btLevel, lbd } = this._analyze(conflict);
        this._cancelUntil(btLevel);

        if (learnt.length === 1) {
          this._enqueue(learnt[0], -1);
        } else if (learnt.length === 2) {
          const a = learnt[0], b = learnt[1];
          this.binWatches[a].push(b);
          this.binWatches[b].push(a);
          this._enqueue(a, -(b + 3));
        } else {
          const cid = this.clauses.length;
          const arr = Int32Array.from(learnt);
          this.clauses.push(arr);
          this.clauseLbd.push(lbd);
          this.watches[arr[0]].push(arr[1], cid);
          this.watches[arr[1]].push(arr[0], cid);
          this._enqueue(arr[0], cid);
        }
        this.varInc /= 0.95;

        if (this.conflicts >= nextReduce) {
          this._reduceDB();
          nextReduce += 2000;
        }
      } else {
        if (conflictsSinceRestart >= restartLimit) {
          this._cancelUntil(0);
          conflictsSinceRestart = 0;
          restartCount++;
          restartLimit = 100 * CDCLSolver._luby(restartCount);
          continue;
        }
        const nextVar = this._popMaxVar();
        if (nextVar === -1) return 'SAT';
        this.decisions++;
        this.trailLim.push(this.trailTop);
        const lit = (nextVar << 1) | (this.savedPhase[nextVar] === 1 ? 0 : 1);
        this._enqueue(lit, -1);
      }
    }
  }
}
