import fs from 'node:fs';
import path from 'node:path';
import { verifyPuzzleUniqueness } from '../studio-export/src/engine/nonogramSolver.ts';

const puzzlesSrc = fs.readFileSync(
  'C:\\Users\\aybk0\\Documents\\ChatGPT\\做小玩具\\nonogram-daily-studio\\studio-export\\src\\data\\puzzles.ts',
  'utf8'
);
function extractConst(name: string): number[][] {
  const i = puzzlesSrc.indexOf(name);
  const sl = puzzlesSrc.slice(i, i + 3500);
  const b = sl.slice(sl.indexOf('= [') + 2, sl.indexOf('];') + 1);
  return new Function(`return ${b}`)();
}
const ATRIUM_TOWER_15 = extractConst('ATRIUM_TOWER_15');
const AWNING_KIOSK_10 = extractConst('AWNING_KIOSK_10');
const BERRY_HOUSE_10 = extractConst('BERRY_HOUSE_10');
const BERRY_ROOF_COTTAGE_15 = extractConst('BERRY_ROOF_COTTAGE_15');
const COBALT_BELL_TOWER_15 = extractConst('COBALT_BELL_TOWER_15');
const MUSHROOM_BAKERY_10 = extractConst('MUSHROOM_BAKERY_10');
const MUSTARD_AWNING_SHOP_15 = extractConst('MUSTARD_AWNING_SHOP_15');
const STEPPED_MONOLITH_SOLUTION = extractConst('STEPPED_MONOLITH_SOLUTION');
const SUNLIT_ARCHWAY_SOLUTION = extractConst('SUNLIT_ARCHWAY_SOLUTION');
const TERRACED_ZIGGURAT_10 = extractConst('TERRACED_ZIGGURAT_10');
const TOADSTOOL_10 = extractConst('TOADSTOOL_10');
const TWIN_GABLE_15_SOLUTION = extractConst('TWIN_GABLE_15_SOLUTION');

function computeClues(grid: number[][]) {
  const rows = grid.length;
  const cols = grid[0].length;
  const rowClues = grid.map((row) => {
    const out: number[] = [];
    let run = 0;
    for (const v of row) {
      if (v === 1) run++;
      else if (run > 0) { out.push(run); run = 0; }
    }
    if (run > 0) out.push(run);
    return out.length ? out : [0];
  });
  const colClues: number[][] = [];
  for (let c = 0; c < cols; c++) {
    const out: number[] = [];
    let run = 0;
    for (let r = 0; r < rows; r++) {
      if (grid[r][c] === 1) run++;
      else if (run > 0) { out.push(run); run = 0; }
    }
    if (run > 0) out.push(run);
    colClues.push(out.length ? out : [0]);
  }
  return { rowClues, colClues };
}

function hashGrid(grid: number[][]): string {
  let h = 2166136261;
  for (const row of grid) {
    for (const v of row) {
      h ^= v + 1;
      h = Math.imul(h, 16777619);
    }
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ARCHETYPES_10 = [
  { theme: 'Gabled Cottage', icon: 'cottage' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 10 }, () => Array(10).fill(0));
    const roofH = rng() > 0.5 ? 4 : 3;
    for (let r = 0; r < roofH; r++) {
      for (let c = 4 - r; c <= 5 + r; c++) if (c >= 0 && c < 10) g[r][c] = 1;
    }
    const bodyL = 1 + (rng() > 0.6 ? 1 : 0);
    const bodyR = 9 - bodyL;
    for (let r = roofH; r < 10; r++) {
      for (let c = bodyL; c <= bodyR; c++) g[r][c] = 1;
    }
    // Doorway & windows
    const doorW = rng() > 0.5 ? 2 : 1;
    for (let r = 7; r < 10; r++) {
      for (let c = 4; c < 4 + doorW; c++) g[r][c] = 0;
    }
    if (bodyR - bodyL >= 6) {
      g[5][bodyL + 1] = 0;
      g[5][bodyR - 1] = 0;
    }
    if (rng() > 0.4) { g[0][2] = 1; g[1][2] = 1; }
    return g;
  }},
  { theme: 'Toy Lantern', icon: 'tower' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 10 }, () => Array(10).fill(0));
    g[0][4] = 1; g[0][5] = 1;
    const capW = rng() > 0.5 ? 6 : 8;
    const start = (10 - capW) / 2;
    for (let c = start; c < start + capW; c++) g[1][c] = 1;
    for (let r = 2; r < 8; r++) {
      for (let c = 2; c <= 7; c++) g[r][c] = 1;
    }
    const winStart = rng() > 0.5 ? 3 : 4;
    for (let r = 3; r <= 5; r++) {
      g[r][winStart] = 0;
      g[r][9 - winStart] = 0;
    }
    for (let c = 2; c <= 7; c++) g[8][c] = 1;
    for (let c = 3; c <= 6; c++) g[9][c] = 1;
    return g;
  }},
  { theme: 'Toadstool Kiosk', icon: 'mushroom' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 10 }, () => Array(10).fill(0));
    for (let r = 1; r <= 4; r++) {
      const span = r === 1 ? 4 : r === 4 ? 8 : 10;
      const l = (10 - span) / 2;
      for (let c = l; c < l + span; c++) g[r][c] = 1;
    }
    if (rng() > 0.3) { g[2][2] = 0; g[2][7] = 0; }
    if (rng() > 0.5) { g[3][4] = 0; g[3][5] = 0; }
    const stemW = rng() > 0.5 ? 4 : 6;
    const sl = (10 - stemW) / 2;
    for (let r = 5; r < 9; r++) {
      for (let c = sl; c < sl + stemW; c++) g[r][c] = 1;
    }
    if (stemW >= 4) { g[7][4] = 0; g[8][4] = 0; }
    for (let c = 1; c < 9; c++) g[9][c] = 1;
    return g;
  }},
  { theme: 'Harbor Archway', icon: 'awning' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 10 }, () => Array(10).fill(0));
    for (let r = 0; r < 3; r++) {
      for (let c = 1; c < 9; c++) g[r][c] = (r === 0 && (c === 1 || c === 8)) ? 0 : 1;
    }
    for (let r = 3; r < 10; r++) {
      for (let c = 1; c < 9; c++) g[r][c] = 1;
    }
    const archTop = rng() > 0.5 ? 4 : 5;
    for (let r = archTop; r < 10; r++) {
      for (let c = 3; c <= 6; c++) g[r][c] = 0;
    }
    g[archTop][3] = 1; g[archTop][6] = 1;
    if (rng() > 0.5) { g[1][4] = 0; g[1][5] = 0; }
    return g;
  }},
];

const ARCHETYPES_15 = [
  { theme: 'Bell Tower Pavilion', icon: 'tower' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 15 }, () => Array(15).fill(0));
    const spireH = rng() > 0.5 ? 4 : 3;
    for (let r = 0; r < spireH; r++) {
      for (let c = 7 - r; c <= 7 + r; c++) g[r][c] = 1;
    }
    for (let r = spireH; r < 10; r++) {
      for (let c = 4; c <= 10; c++) g[r][c] = 1;
    }
    // Belfry opening
    g[spireH + 1][7] = 0;
    g[spireH + 2][6] = 0; g[spireH + 2][7] = 0; g[spireH + 2][8] = 0;
    for (let r = 10; r < 15; r++) {
      for (let c = 2; c <= 12; c++) g[r][c] = 1;
    }
    for (let r = 11; r < 15; r++) {
      for (let c = 6; c <= 8; c++) g[r][c] = 0;
    }
    if (rng() > 0.4) { g[12][3] = 0; g[12][11] = 0; }
    if (rng() > 0.5) { g[14][0] = 1; g[14][1] = 1; g[14][13] = 1; g[14][14] = 1; }
    return g;
  }},
  { theme: 'Twin Gable Manor', icon: 'cottage' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 15 }, () => Array(15).fill(0));
    for (let r = 1; r <= 4; r++) {
      for (let c = 3 - (r - 1); c <= 3 + (r - 1); c++) if (c >= 0) g[r][c] = 1;
      for (let c = 11 - (r - 1); c <= 11 + (r - 1); c++) if (c < 15) g[r][c] = 1;
    }
    for (let r = 5; r < 15; r++) {
      for (let c = 1; c <= 13; c++) g[r][c] = 1;
    }
    for (let r = 6; r <= 8; r++) {
      g[r][3] = 0; g[r][11] = 0;
      if (rng() > 0.4) { g[r][7] = 0; }
    }
    for (let r = 10; r < 15; r++) {
      g[r][6] = 0; g[r][7] = 0; g[r][8] = 0;
    }
    if (rng() > 0.5) { g[10][6] = 1; g[10][8] = 1; }
    return g;
  }},
  { theme: 'Terracotta Conservatory', icon: 'awning' as const, build: (rng: () => number) => {
    const g = Array.from({ length: 15 }, () => Array(15).fill(0));
    for (let r = 2; r <= 5; r++) {
      const span = 5 + (r - 2) * 2;
      const l = Math.floor((15 - span) / 2);
      for (let c = l; c < l + span; c++) g[r][c] = 1;
    }
    for (let r = 6; r < 14; r++) {
      for (let c = 2; c <= 12; c++) g[r][c] = 1;
    }
    for (let r = 7; r <= 12; r++) {
      g[r][4] = 0; g[r][7] = 0; g[r][10] = 0;
      if (rng() > 0.5 && r >= 9) { g[r][5] = 0; g[r][9] = 0; }
    }
    for (let c = 0; c < 15; c++) g[14][c] = 1;
    return g;
  }},
];

const CURATED_SEEDS = [
  { name: 'The Berry Roof Cottage', size: 15 as const, icon: 'cottage' as const, solution: BERRY_ROOF_COTTAGE_15 },
  { name: 'Cobalt Berry House', size: 10 as const, icon: 'cottage' as const, solution: BERRY_HOUSE_10 },
  { name: 'Terracotta Toadstool', size: 10 as const, icon: 'mushroom' as const, solution: TOADSTOOL_10 },
  { name: 'Sage Atrium Tower', size: 15 as const, icon: 'tower' as const, solution: ATRIUM_TOWER_15 },
  { name: 'Cobalt Bell Tower', size: 15 as const, icon: 'tower' as const, solution: COBALT_BELL_TOWER_15 },
  { name: 'Mustard Awning Shop', size: 15 as const, icon: 'awning' as const, solution: MUSTARD_AWNING_SHOP_15 },
  { name: 'Mint Mushroom Bakery', size: 10 as const, icon: 'mushroom' as const, solution: MUSHROOM_BAKERY_10 },
  { name: 'Striped Awning Kiosk', size: 10 as const, icon: 'awning' as const, solution: AWNING_KIOSK_10 },
  { name: 'Terraced Ziggurat', size: 10 as const, icon: 'tower' as const, solution: TERRACED_ZIGGURAT_10 },
  { name: 'Stepped Monolith', size: 15 as const, icon: 'tower' as const, solution: STEPPED_MONOLITH_SOLUTION },
  { name: 'Twin Gable Pavilion', size: 15 as const, icon: 'cottage' as const, solution: TWIN_GABLE_15_SOLUTION },
  { name: 'Sunlit Archway', size: 15 as const, icon: 'awning' as const, solution: SUNLIT_ARCHWAY_SOLUTION },
];

// Mutate motifs subtly with structured architectural details until 120 UNIQUE grids are found
function addStructuredVariation(base: number[][], rng: () => number): number[][] {
  const n = base.length;
  const g = base.map((r) => [...r]);
  const edits = 2 + Math.floor(rng() * 5);
  for (let i = 0; i < edits; i++) {
    const r = 1 + Math.floor(rng() * (n - 2));
    const c = 1 + Math.floor(rng() * Math.floor(n / 2));
    const val = rng() > 0.45 ? 1 : 0;
    g[r][c] = val;
    if (rng() > 0.25) g[r][n - 1 - c] = val; // preserve pleasing architectural symmetry most of the time
  }
  return g;
}

const entries: {
  id: string;
  parcelNumber: number;
  dateKey: string;
  seed: number;
  name: string;
  theme: string;
  collectibleId: string;
  size: 10 | 15;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  icon: 'cottage' | 'mushroom' | 'tower' | 'awning';
  uniqueness: 'UNIQUE';
  solutionHash: string;
  rowClues: number[][];
  colClues: number[][];
  solution: number[][];
}[] = [];

const seenHashes = new Set<string>();
const startUtc = Date.UTC(2026, 11, 1); // 2026-12-01 UTC

const addVerified = (
  name: string,
  theme: string,
  icon: 'cottage' | 'mushroom' | 'tower' | 'awning',
  solution: number[][],
  seed: number
): boolean => {
  const h = hashGrid(solution);
  if (seenHashes.has(h)) return false;
  const { rowClues, colClues } = computeClues(solution);
  const v = verifyPuzzleUniqueness(rowClues, colClues, 20000);
  if (v.status !== 'UNIQUE') return false;
  seenHashes.add(h);
  const idx = entries.length;
  const d = new Date(startUtc + idx * 86400000);
  const dateKey = d.toISOString().slice(0, 10);
  entries.push({
    id: `daily-${dateKey}`,
    parcelNumber: idx + 1,
    dateKey,
    seed,
    name,
    theme,
    collectibleId: `collectible-${String(idx + 1).padStart(3, '0')}`,
    size: solution.length as 10 | 15,
    difficulty: v.difficulty,
    icon,
    uniqueness: 'UNIQUE',
    solutionHash: h,
    rowClues,
    colClues,
    solution,
  });
  return true;
};

for (let i = 0; i < CURATED_SEEDS.length; i++) {
  const c = CURATED_SEEDS[i];
  addVerified(c.name, c.name, c.icon, c.solution, 1000 + i);
}

let seedCounter = 2000;
while (entries.length < 120 && seedCounter < 50000) {
  seedCounter++;
  const rng = makeRng(seedCounter);
  const use15 = entries.length % 2 === 0;
  const arch = use15
    ? ARCHETYPES_15[seedCounter % ARCHETYPES_15.length]
    : ARCHETYPES_10[seedCounter % ARCHETYPES_10.length];
  const base = arch.build(rng);
  const candidate = addStructuredVariation(base, rng);
  const num = entries.length + 1;
  addVerified(`${arch.theme} #${num}`, arch.theme, arch.icon, candidate, seedCounter);
}

const outPath = path.resolve(
  'C:\\Users\\aybk0\\Documents\\ChatGPT\\做小玩具\\nonogram-daily-studio\\studio-export\\src\\data\\dailyBank120.ts'
);

const header = `// Auto-generated by scripts/generate-daily-bank.ts
// Every entry is exhaustively verified UNIQUE by nonogramSolver.ts (no MULTIPLE/UNSAT/TIMEOUT).
import { DailyDayEntry } from '../types/game';

export interface DailyBankEntry {
  id: string;
  parcelNumber: number;
  dateKey: string;
  seed: number;
  name: string;
  theme: string;
  collectibleId: string;
  size: 10 | 15;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  icon: DailyDayEntry['icon'];
  uniqueness: 'UNIQUE';
  solutionHash: string;
  rowClues: number[][];
  colClues: number[][];
  solution: number[][];
}

export const DAILY_BANK_120: DailyBankEntry[] = ${JSON.stringify(entries, null, 2)};
`;

fs.writeFileSync(outPath, header, 'utf8');
console.log(`Generated ${entries.length} UNIQUE verified daily puzzles -> ${outPath}`);
