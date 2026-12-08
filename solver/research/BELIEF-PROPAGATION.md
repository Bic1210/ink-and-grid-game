# Belief Propagation & Statistical Physics for Nonogram (`BELIEF-PROPAGATION.md`)

## 1. Motivation: Why Cavity BP Cracks Phase-Transition Nonograms
Random Nonograms at fill density $p \in [0.49, 0.53]$ (`60x60`–`70x70`) sit squarely in the inference phase-transition regime (`arXiv:2507.07283`):
- Boolean line propagation (`BlockLineSolver`) fixes only $1$–$14$ cells out of $\sim 4,400$ at root.
- Probing 300 cells at root forces $\sim 1$ cell.
- Pure CDCL learns long clauses because Boolean DP gives no guidance on *which* of the two feasible values (`FILLED` vs `EMPTY`) is overwhelmingly more likely in the solution ensemble.

By upgrading Boolean Automata / Block DP from $\{0, 1\}$ reachability to **Weighted Sum-Product DP** over a **bipartite Factor Graph** (row factors $\leftrightarrow$ cell variables $\leftrightarrow$ column factors), we compute approximate marginal probabilities $b_i(v)$ for every cell $i$, enabling **BP-Guided Decimation** (`arXiv:0709.1667`) and **BP-Guided Backtracking** (`Nature Comms 7:12996`).

---

## 2. Factor Graph & Cavity Message Passing
Each cell $i = (y, x)$ is a binary variable $x_i \in \{0, 1\}$ (`0 = EMPTY`, `1 = FILLED`) connected to exactly two factors: row $r_y$ and column $c_x$.

- **Row-to-Cell Cavity Message**:
  $$m_{r_y \to i}(v) \propto \sum_{\mathbf{x}_{r_y} \in \mathcal{L}(r_y),\, x_i = v} \prod_{j \ne i} m_{c_j \to (y, j)}(x_j)$$
- **Column-to-Cell Cavity Message**:
  $$m_{c_x \to i}(v) \propto \sum_{\mathbf{x}_{c_x} \in \mathcal{L}(c_x),\, x_i = v} \prod_{j \ne i} m_{r_j \to (j, x)}(x_j)$$
- Because the bipartite graph is 2-regular on variables (degree 2!), the incoming variable-to-factor message from cell $i$ to row $r_y$ is simply $m_{c_x \to i}(v)$, and to column $c_x$ is simply $m_{r_y \to i}(v)$!
- **Full Marginal Belief**:
  $$b_i(1) = \frac{m_{r_y \to i}(1) \cdot m_{c_x \to i}(1)}{m_{r_y \to i}(0) m_{c_x \to i}(0) + m_{r_y \to i}(1) m_{c_x \to i}(1)}$$

---

## 3. Exact $O(kn)$ Reverse-AD / Forward-Backward Cavity DP
Given incoming weights $w_0(i) = 2(1 - p_i)$, $w_1(i) = 2 p_i$ (for `UNKNOWN` cells, clamped $p_i \in [\epsilon, 1-\epsilon]$; for fixed cells $(1, 0)$ or $(0, 1)$):
1. **Forward DP** (`fwd[j][i]`): weighted sum of valid placements of blocks $0..j-1$ in $[0, i)$.
2. **Backward DP** (`bwd[j][i]`): weighted sum of valid placements of blocks $j..k-1$ in $[i, L)$.
3. **Total Partition Function**: $Z = \text{fwd}[k][L]$.
4. **Exact Cavity Weights** (excluding cell $c$'s own weight!):
   - $M_0^{\text{cav}}(c) = \frac{1}{Z} \sum_{j=0}^{k} \text{fwd}[j][c] \cdot \text{bwd}[j][c+1]$
   - $S_1(c) = \frac{1}{Z} \sum_{j=0}^{k-1} \sum_{s \le c < s + c_j} \text{left}(j, s) \cdot \left(\prod_{t=s}^{s+c_j-1} w_1(t)\right) \cdot \text{right}(j, s+c_j)$
   - $M_1^{\text{cav}}(c) = \frac{S_1(c)}{w_1(c)}$
   - Normalized cavity message: $m_{\text{line} \to c}(1) = \frac{M_1^{\text{cav}}(c)}{M_0^{\text{cav}}(c) + M_1^{\text{cav}}(c)}$.

Accumulating $S_1(c)$ directly (without difference-array subtraction) after dividing by $Z$ eliminates floating-point cancellation error.

---

## 4. Damping, Decimation & Hybrid Exactness
- **Damping** (`Ravanbakhsh et al. 2015`): To suppress loopy oscillations on the 2D grid, update messages with damping factor $\alpha \in [0.3, 0.7]$:
  $$m^{\text{new}} \leftarrow \alpha \, m^{\text{DP}} + (1 - \alpha) \, m^{\text{old}}$$
- **BP-Guided Decimation + Exact Propagation**:
  1. Run exact `BlockLineSolver` propagation to a fixed point.
  2. Run $T$ sweeps of Cavity BP (or until $\max_i |\Delta m_i| < \tau$).
  3. Select the unknown cell(s) with highest polarization $|b_i(1) - 0.5|$ (or lowest entropy), set to the higher-belief value, and immediately run **exact `BlockLineSolver` propagation**!
  4. If a contradiction occurs, **backtrack** via `Undo Trail` and flip to the opposite value (BP-guided DFS / Backtracking Survey Propagation).
