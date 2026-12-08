# Championship Research Notes — Nonogram Solver (`nonogram-solver-01-run-20261202`)

## 1. Paradigm Shift: Cavity BP Decimation vs. Divide-and-Concur (RRR / Iterated Projections)
- **Limitation of Cavity BP + Decimation**: Freezing variables (`setCell`) is irreversible. On ~7% of unseen 60x60–70x70 random Nonograms (`p=0.5`), loopy BP makes an overconfident error >120 steps before contradiction, and lazy-reason CDCL cannot recover within 60s.
- **Divide & Concur (RRR / Difference-Map) with Exact Euclidean Viterbi Projection**:
  - Minimizing Euclidean distance `sum_i (x_i - z_i)^2` over valid binary line placements `x in {0, 1}^L` is exact-equivalent to maximizing `sum_{x_i=1} (z_i - 0.5)` via `O(k * slack)` prefix-sum Viterbi DP (no `Math.log`/`Math.exp`, zero numerical underflow).
  - RRR update with dual decay (`yd in [0.995, 0.9997]`) and periodic dual restarts prevents unbounded dual drift (`xR - xC`) and escapes loopy limit cycles.

## 2. Empirical Breakthroughs Observed
- **Pure RRR (`beta=0.5`, no decay)** solved `10/10` on `practice/` in `1,977 ms` (`maxIt=1,484`) with ~60 lines of JS, but scored `215/250` (`69/100` large) on `h-001..h-025` due to unbounded dual drift.
- **Dual-Decayed RRR (`beta=0.65, yd=0.997, rst=2500, 15k`)** solved **`20/36`** of Cavity BP's holdout failures (including `h-073/i006` and `h-038/i009` where Cavity BP, `MinCDCL(20k)`, and `DFA-CNF CDCL(100k)` all failed!).
- **Adding `preProp` + `30k` iters** solved `2` more (`h-028/i010`, `h-111/i009`), and **Multi-Start RRR** solved `h-060/i007`, bringing combined `h-001..h-125` holdout accuracy to **`1,237/1,250 (98.96%)`** (`488/500 = 97.60%` large, `750/750 = 100.0%` small/medium).

## 3. Code-Size Compression (`node:zlib`)
- Node 22 built-in `node:zlib` (`brotliDecompressSync` / `inflateRawSync`) is legal and used across the top 50 (`425–559 B`).
- Separating **`ROBUST`** (Cavity BP + RRR portfolio, Brotli-compressed) from **`MINIMAL`/`CHAMPION`** (pure RRR/DnC, Brotli-compressed `< 1 KB`) allows optimizing both generalization and `size_bytes` independently.
