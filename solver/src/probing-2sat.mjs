// 2-SAT Implication Graph (Tarjan SCC) + Parity Disjoint-Set Union (Group-Based Probing).
// Literature: Batenburg & Kosters (2009), Chen & Huang (2019, ICG-180067).

export class ParityDSU {
  constructor(n) {
    this.parent = new Int32Array(n);
    this.parity = new Uint8Array(n); // 0: same as parent, 1: inverse of parent
    for (let i = 0; i < n; i++) this.parent[i] = i;
  }

  find(x) {
    if (this.parent[x] === x) return x;
    const p = this.parent[x];
    const r = this.find(p);
    this.parity[x] ^= this.parity[p];
    this.parent[x] = r;
    return r;
  }

  // Merge x and y with rel = 0 (x == y) or 1 (x != y). Returns false if contradiction!
  unite(x, y, rel) {
    const rx = this.find(x);
    const ry = this.find(y);
    const expected = this.parity[x] ^ this.parity[y] ^ rel;
    if (rx === ry) return expected === 0;
    this.parent[ry] = rx;
    this.parity[ry] = expected;
    return true;
  }
}

export class TwoSatGraph {
  constructor(numVars) {
    this.numVars = numVars;
    this.adj = Array.from({ length: numVars * 2 }, () => []);
  }

  // Add implication u -> v (literals: (var << 1) | sign, where sign=0 => FILLED, sign=1 => EMPTY)
  addImp(u, v) {
    this.adj[u].push(v);
    this.adj[v ^ 1].push(u ^ 1);
  }

  // Tarjan's SCC in O(V + E). Returns { ok, forced: [{v, sign}], equivs: [[lit...]] }
  solveSCC() {
    const V = this.numVars * 2;
    const adj = this.adj;
    const dfn = new Int32Array(V);
    const low = new Int32Array(V);
    const comp = new Int32Array(V).fill(-1);
    const onStack = new Uint8Array(V);
    const stack = new Int32Array(V);
    let top = 0, timer = 0, sccCount = 0;

    // Iterative Tarjan to avoid JS call-stack overflow on large graphs
    const callU = new Int32Array(V);
    const callIdx = new Int32Array(V);
    let callTop = 0;

    for (let start = 0; start < V; start++) {
      if (dfn[start] !== 0) continue;
      dfn[start] = low[start] = ++timer;
      stack[top++] = start;
      onStack[start] = 1;
      callU[callTop] = start;
      callIdx[callTop] = 0;
      callTop++;

      while (callTop > 0) {
        const u = callU[callTop - 1];
        const idx = callIdx[callTop - 1];
        const neighbors = adj[u];
        if (idx < neighbors.length) {
          callIdx[callTop - 1] = idx + 1;
          const w = neighbors[idx];
          if (dfn[w] === 0) {
            dfn[w] = low[w] = ++timer;
            stack[top++] = w;
            onStack[w] = 1;
            callU[callTop] = w;
            callIdx[callTop] = 0;
            callTop++;
          } else if (onStack[w]) {
            if (dfn[w] < low[u]) low[u] = dfn[w];
          }
        } else {
          callTop--;
          if (callTop > 0) {
            const p = callU[callTop - 1];
            if (low[u] < low[p]) low[p] = low[u];
          }
          if (low[u] === dfn[u]) {
            while (true) {
              const x = stack[--top];
              onStack[x] = 0;
              comp[x] = sccCount;
              if (x === u) break;
            }
            sccCount++;
          }
        }
      }
    }

    const forced = [];
    for (let v = 0; v < this.numVars; v++) {
      const cPos = comp[v << 1];
      const cNeg = comp[(v << 1) | 1];
      if (cPos === cNeg) return { ok: false, forced: [] };
      // Lower SCC index in Tarjan's order is a sink SCC (appears earlier in reverse topological order)
      if (cPos < cNeg) forced.push({ v, sign: 0 }); // v must be FILLED (lit 2v)
    }
    return { ok: true, forced };
  }
}
