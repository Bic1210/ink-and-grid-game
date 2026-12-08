# Literature & Reference Solver Research (`RESEARCH.md`)

## 1. Core Academic Literature (S01–S08)

### S01. LalaFrogKK — *An Efficient Approach to Solving Nonograms*
- **Authors / Venue**: I-Chen Wu, Der-Johng Sun, Lung-Pin Chen, Kang-Yi Chen (IEEE TCIAIG, 2013; DOI: `10.1109/TCIAIG.2012.2233737`).
- **Repository**: `https://github.com/CGI-LAB/Nonogram` (TAAI / TCGA / Computer Olympiad champion).
- **Core Algorithms**:
  1. **$O(kn)$ Line-Solving DP** ($k$ = clue count, $n$ = line length): Computes reachability of prefix blocks $0..j$ in prefix $[0, i)$ (`Fix` / forward) and suffix blocks in $[i, n)$ (`bwd`), then merges in $O(kn)$ using prefix sums / difference arrays to determine which cells must be black, must be white, or can be either.
  2. **Fully Probing (FP)**: Before branching, tests unknown cells both ways (`FILLED` / `EMPTY`), runs line propagation, detects contradictions, and takes intersections of both branches (`A.grid[i] === B.grid[i]`).
  3. **Chronological Backtracking + Heuristic Ordering**: Selects cells that maximize propagation / reduce search tree size.
- **Complexity & Limitations**: Line solving is $O(kn)$ per line; FP0/FP1/FP2 can be $O(n^2 \cdot \text{prop})$ per pass if applied naively to all unknown cells. Public repo notes some hardest puzzles remain unsolved without stronger probing/SAT.
- **Transferable Techniques**: $O(kn)$ forward-backward DP with difference-array block painting, FP intersection & contradiction deduction.
- **Code Reuse**: Study algorithm only; write clean original JS/TS implementation.

### S02. Automata — *A Regular Language Membership Constraint for Finite Sequences of Variables*
- **Author / Venue**: Gilles Pesant (CP 2004; DOI: `10.1007/978-3-540-30201-8_36`).
- **Core Algorithm**: Compiles a line clue $c = [c_1, \dots, c_k]$ into a minimal DFA for $0^* 1^{c_1} 0^+ \dots 0^+ 1^{c_k} 0^*$ with $Q \approx \sum c_j + k + 1$ states. Runs Forward reachability $F(i, q)$ and Backward reachability $B(i, q)$ over $i \in [0, n]$. Cell $i$ can take value $v \in \{0, 1\}$ iff $\exists q: F(i, q) \land B(i+1, \delta(q, v))$.
- **Complexity & Limitations**: $O(n \cdot |Q|)$ where $|Q| = O(n)$ (since $\sum c_j \le n$). In the worst case $|Q| \approx n$, making DFA DP $O(n^2)$ per line compared to Block DP's $O(kn)$ (and $k \le n/2$). However, DFA DP is completely general and provides an exact benchmark for automata-based propagation.
- **Transferable Techniques**: DFA compiler + Forward-Backward DP propagator (Phase 1 `V1` baseline comparison against Block DP `V2`).
- **Code Reuse**: Original implementation from theory.

### S03. Fully Probing Sequence Optimization
- **Authors / Venue**: Kuo-Chan Huang, Jia-Jun Yeh, Wei-Chiao Huang, Yan-Rong Guo, Lung-Pin Chen (*ICGA Journal* 40(4), 2019; DOI: `10.3233/ICG-180069`).
- **Core Findings**: Probing order dramatically impacts FP runtime (>2x speedup). Probing cells in constrained/high-impact lines first, skipping cells whose neighborhood didn't change, and prioritizing cells likely to trigger cascades avoids redundant 2-pass sweeps over all unknown cells.
- **Transferable Techniques**: Incremental/prioritized FP queue (probe cells in lines with fewest unknowns / highest clue density / recently updated lines; skip cells already implied or unchanged since last pass).

### S04. Group-Based Fully Probing
- **Authors / Venue**: Lung-Pin Chen, Kuo-Chan Huang (*ICGA Journal* 40(4), 2019; DOI: `10.3233/ICG-180067`).
- **Core Idea**: During probing $x_i = 1$ and $x_i = 0$, if $x_i = 1 \implies x_j = 1$ and $x_i = 0 \implies x_j = 0$, then $x_i = x_j$ (consistent). If $x_i = 1 \implies x_j = 0$ and $x_i = 0 \implies x_j = 1$, then $x_i \ne x_j$ (inverse). Using a **Parity Disjoint-Set Union (Weighted DSU)**, we compress equivalent/negated variables and propagate $x_1 = x_2, x_2 \ne x_3 \implies x_1 \ne x_3$, shrinking the search tree and feeding 2-SAT implications.
- **Transferable Techniques**: Parity DSU + 2-literal implication extraction from probing.

### S05. pbnsolve
- **Author / URL**: Jan Wolter (`https://webpbn.com/pbnsolve.html`, Apache-2.0).
- **Caching Study**: `https://webpbn.com/survey/caching.html`. On hard puzzle *"Forever"*, line-solver calls reached 986M with 974M cache hits (**98.78% hit rate**).
- **Transferable Techniques**: Line-solution memoization/cache keyed by `(lineId, packedLineState)` or `(clueHash, lineState)` using fast FNV-1a/64-bit or BigInt/Uint32Array hashing. Crucial during probing & DFS where the same lines are re-evaluated thousands of times.
- **Code Reuse**: Apache-2.0; we will implement our own compact JS TypedArray/Uint32 line cache.

### S06. Combining Relaxations & 2-SAT
- **Authors / Venue**: K. Joost Batenburg, Walter A. Kosters (*Pattern Recognition*, 2009; ScienceDirect `S0031320308005153`).
- **Core Algorithm**: Translates partial deductions / pairwise implications ($x_a = v_a \implies x_b = v_b$) into a 2-SAT implication graph. Tarjan's Strongly Connected Components (SCC) in $O(V + E)$ detects:
  - Contradictions ($x$ and $\neg x$ in same SCC),
  - Forced variables ($x$ reachable from $\neg x$ or vice versa),
  - Equivalence classes ($x$ and $y$ in same SCC).
- **Transferable Techniques**: Polynomial-time 2-SAT implication graph + Tarjan SCC closure integrated with probing.

### S07. SAT / CDCL & Reference Solvers
- **FastNonogramSolver (`nonosolve`)**: `https://github.com/hyouv/FastNonogramSolver` (MIT). Solves 43/44 webpbn survey puzzles in 600s. Combines fast bit-parallel/DP line solving, probing, and backtracking.
- **Official House Baseline (`line-guess 1.0.0`)**: MIT, derived from `thomasr/nonogram-solver` (Apache-2.0). Uses $O(kn)$ DP `solveLine`, dirty-array `lineSolve`, and shallow 1-level `guessAndConquer` (max 100 guesses, no nested DFS). Scores **200,000** (`i001`, `i003` solved) in ~2.2s on practice set.
- **Pure JS SAT/CDCL**: `JSMiniSolvers` / `logic-solver` exist, but for Node 22 with 1 MiB repo cap and tie-breaking by `size_bytes`, a **purpose-built, ultra-compact pure-JS CDCL SAT solver** (~150–250 lines with 2-watched literals, 1-UIP conflict learning, VSIDS, deterministic Luby restarts) + compact block-position CNF encoding is far smaller, faster, and 100% original.

### S08. Complexity & Phase Transition Behavior (2025)
- **Paper**: *Nonogram: Complexity of Inference and Phase Transition Behavior* (`arXiv:2507.07283`).
- **Key Insight**: Inference difficulty peaks sharply at intermediate fill densities (~0.48–0.65). The official competition generator (`program/generator/subject/generate.mjs`) samples densities `[0.58, 0.66]` (15–25), `[0.58, 0.64]` (20–30), `[0.50, 0.56]` (40–50), `[0.49, 0.53]` (60–70) — **directly targeting the phase transition regime** where line solving alone stalls!
- **CNF Encoding**: Regular/block-placement CNF encoding allows a CDCL solver to crack hard instances where local line solving + shallow probing stalls.

---

## 2. Architecture Comparison: Engine A vs Engine B vs Hybrid Portfolio
| Engine | Line Solver | Strength | Weakness |
|---|---|---|---|
| **Engine A (Automata)** | Minimal DFA + Forward-Backward DP | Clean general regular constraint theory; $O(n \cdot |Q|)$ | $|Q| \approx \sum c_j + k + 1 \le n+1$, so $O(n^2)$ worst-case |
| **Engine B (Block DP)** | $O(kn)$ Forward-Backward DP + diff array | $k \le n/2$, typically $k \approx 0.25n$, much smaller inner loop | Slightly more index logic for block gaps |
| **Hybrid Portfolio (Target)** | $O(kn)$ Block DP + Line Cache + Dirty Queue + Undo Trail + Ordered/Group Probing + 2-SAT SCC + Heuristic DFS + CDCL SAT Fallback | Fast on easy/medium (<50ms), deep logical closure on hard, CDCL fallback guarantees 10/10 even on phase-transition 70x70 | Must carefully budget deterministic work units |
