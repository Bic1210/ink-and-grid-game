import {
  CellState,
  CommunityExhibit,
  DailyDayEntry,
  LobbyExhibit,
  PlayerId,
  SoloChapter,
  SoloLevel,
} from '../types/game';

/** 15x15 Sunlit Archway (Co-op Pavilion Edition & Exhibition Folio) */
export const SUNLIT_ARCHWAY_SOLUTION: number[][] = [
  [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,1,1,1,1,1,1,1,1,1,0,0,0],
  [0,0,1,1,1,0,0,1,0,0,1,1,1,0,0],
  [0,1,1,1,0,0,0,1,0,0,0,1,1,1,0],
  [0,1,1,0,0,0,1,1,1,0,0,0,1,1,0],
  [1,1,1,0,0,1,1,0,1,1,0,0,1,1,1],
  [1,1,0,0,1,1,0,0,0,1,1,0,0,1,1],
  [1,1,0,0,1,0,0,1,0,0,1,0,0,1,1],
  [1,1,0,0,1,0,0,1,0,0,1,0,0,1,1],
  [1,1,0,0,1,0,0,0,0,0,1,0,0,1,1],
  [1,1,0,0,1,0,0,0,0,0,1,0,0,1,1],
  [1,1,0,0,1,0,0,0,0,0,1,0,0,1,1],
  [1,1,1,1,1,0,0,0,0,0,1,1,1,1,1],
  [1,1,1,1,1,0,0,0,0,0,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

export const SUNLIT_ARCHWAY_OWNERS_TEMPLATE: Record<string, PlayerId> = (() => {
  const pattern = [
    [0,0,0,0,0,1,1,1,2,2,0,0,0,0,0],
    [0,0,0,1,1,1,1,2,2,2,2,2,0,0,0],
    [0,0,1,1,1,0,0,2,0,0,2,2,2,0,0],
    [0,1,1,1,0,0,0,2,0,0,0,2,2,2,0],
    [0,1,1,0,0,0,1,1,2,0,0,0,2,2,0],
    [1,1,1,0,0,1,1,0,2,2,0,0,2,2,2],
    [3,3,0,0,3,3,0,0,0,2,2,0,0,4,4],
    [3,3,0,0,3,0,0,1,0,0,2,0,0,4,4],
    [3,3,0,0,3,0,0,1,0,0,4,0,0,4,4],
    [3,3,0,0,3,0,0,0,0,0,4,0,0,4,4],
    [3,3,0,0,3,0,0,0,0,0,4,0,0,4,4],
    [3,3,0,0,3,0,0,0,0,0,4,0,0,4,4],
    [3,3,3,3,3,0,0,0,0,0,4,4,4,4,4],
    [1,1,3,3,3,0,0,0,0,0,4,4,4,2,2],
    [1,1,1,1,1,1,3,3,3,4,4,4,2,2,2],
  ];
  const map: Record<string, PlayerId> = {};
  pattern.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v >= 1 && v <= 4) map[`${r},${c}`] = v as PlayerId;
    })
  );
  return map;
})();

export function buildCoopPavilionInitialBoard(solution: number[][]): CellState[][] {
  return solution.map((row, r) =>
    row.map((val, c) => {
      if (r < 6 || r >= 13) return val === 1 ? 1 : 2;
      if (c < 3 || c > 11) return val === 1 ? 1 : 2;
      if (r === 7 && c === 7) return 1;
      return 0;
    })
  );
}

/** 15x15 Stepped Monolith (Architect's Studio Default) */
export const STEPPED_MONOLITH_SOLUTION: number[][] = [
  [0,0,0,0,0,0,1,1,1,0,0,0,0,0,0],
  [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,0,1,1,0,1,0,1,1,0,0,0,0],
  [0,0,0,1,1,1,0,1,0,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,1,1,1,1,1,1,0,0],
  [0,0,1,1,0,0,1,1,1,0,0,1,1,0,0],
  [0,1,1,1,0,0,1,0,1,0,0,1,1,1,0],
  [0,1,1,1,1,1,1,0,1,1,1,1,1,1,0],
  [1,1,1,0,0,1,1,0,1,1,0,0,1,1,1],
  [1,1,1,0,0,1,1,1,1,1,0,0,1,1,1],
  [1,1,1,1,1,1,0,0,0,1,1,1,1,1,1],
  [1,1,0,0,1,1,0,0,0,1,1,0,0,1,1],
  [1,1,0,0,1,1,0,0,0,1,1,0,0,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 15x15 Twin Gable Pavilion */
export const TWIN_GABLE_15_SOLUTION: number[][] = [
  [0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
  [0,0,1,1,1,0,0,0,0,0,1,1,1,0,0],
  [0,1,1,1,1,1,0,0,0,1,1,1,1,1,0],
  [1,1,1,0,1,1,1,0,1,1,1,0,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,0,1,0,1,1,1,1,1,0],
  [0,1,0,0,0,1,0,1,0,1,0,0,0,1,0],
  [0,1,0,1,0,1,1,1,1,1,0,1,0,1,0],
  [0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
  [0,1,1,1,1,1,0,1,0,1,1,1,1,1,0],
  [0,1,1,0,1,1,1,1,1,1,1,0,1,1,0],
  [0,1,1,0,1,1,0,0,0,1,1,0,1,1,0],
  [0,1,1,0,1,1,0,0,0,1,1,0,1,1,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 10x10 Terraced Ziggurat */
export const TERRACED_ZIGGURAT_10: number[][] = [
  [0,0,0,1,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,1,0,0],
  [0,0,1,0,1,1,0,1,0,0],
  [0,1,1,1,1,1,1,1,1,0],
  [0,1,1,0,0,0,0,1,1,0],
  [1,1,1,1,0,0,1,1,1,1],
  [1,1,0,1,1,1,1,0,1,1],
  [1,1,0,0,1,1,0,0,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
];

/** 10x10 Cobalt Berry House */
export const BERRY_HOUSE_10: number[][] = [
  [0,0,0,0,1,1,0,0,0,0],
  [0,0,0,1,1,1,1,0,0,0],
  [0,0,1,1,0,0,1,1,0,0],
  [0,1,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1],
  [0,1,1,0,0,0,0,1,1,0],
  [0,1,1,0,1,1,0,1,1,0],
  [0,1,1,0,1,1,0,1,1,0],
  [0,1,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1],
];

/** 10x10 Terracotta Toadstool */
export const TOADSTOOL_10: number[][] = [
  [0,0,1,1,1,1,1,1,0,0],
  [0,1,1,0,1,1,0,1,1,0],
  [1,1,0,0,1,1,0,0,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [0,0,1,1,1,1,1,1,0,0],
  [0,0,1,1,0,0,1,1,0,0],
  [0,0,1,1,0,0,1,1,0,0],
  [0,1,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1],
];

/** 10x10 Mint Mushroom Bakery */
export const MUSHROOM_BAKERY_10: number[][] = [
  [0,0,0,1,1,1,1,0,0,0],
  [0,1,1,1,0,0,1,1,1,0],
  [1,1,0,1,1,1,1,0,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,1,1,0,0],
  [0,0,1,0,1,1,0,1,0,0],
  [0,0,1,1,0,0,1,1,0,0],
  [0,1,1,1,0,0,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1],
];

/** 10x10 Striped Awning Kiosk */
export const AWNING_KIOSK_10: number[][] = [
  [0,1,1,1,1,1,1,1,1,0],
  [1,1,0,1,1,1,1,0,1,1],
  [1,0,1,1,0,0,1,1,0,1],
  [1,1,1,1,1,1,1,1,1,1],
  [0,1,0,0,0,0,0,0,1,0],
  [0,1,0,1,1,1,1,0,1,0],
  [0,1,0,1,0,0,1,0,1,0],
  [0,1,1,1,0,0,1,1,1,0],
  [0,1,1,1,0,0,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1],
];

/** 15x15 Sage Atrium Tower */
export const ATRIUM_TOWER_15: number[][] = [
  [0,0,0,0,0,0,1,1,1,0,0,0,0,0,0],
  [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,0,1,1,1,0,1,1,1,0,0,0,0],
  [0,0,0,0,1,1,1,1,1,1,1,0,0,0,0],
  [0,0,0,1,1,0,0,1,0,0,1,1,0,0,0],
  [0,0,0,1,1,0,0,1,0,0,1,1,0,0,0],
  [0,0,0,1,1,1,1,1,1,1,1,1,0,0,0],
  [0,0,0,1,1,0,1,1,1,0,1,1,0,0,0],
  [0,0,0,1,1,0,1,1,1,0,1,1,0,0,0],
  [0,0,1,1,1,1,1,0,1,1,1,1,1,0,0],
  [0,0,1,1,0,0,1,0,1,0,0,1,1,0,0],
  [0,0,1,1,0,0,0,0,0,0,0,1,1,0,0],
  [0,1,1,1,1,0,0,0,0,0,1,1,1,1,0],
  [1,1,1,1,1,1,0,0,0,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 15x15 Berry Roof Cottage (Today's Daily No. 142) */
export const BERRY_ROOF_COTTAGE_15: number[][] = [
  [0,0,0,0,0,0,1,1,1,0,0,1,1,0,0],
  [0,0,0,0,1,1,1,1,1,1,0,1,1,0,0],
  [0,0,0,1,1,0,1,1,0,1,1,1,1,0,0],
  [0,0,1,1,1,1,1,1,1,1,1,1,1,0,0],
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  [1,1,1,0,1,1,1,1,1,1,1,0,1,1,1],
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  [0,0,1,1,0,0,1,1,1,0,0,1,1,0,0],
  [0,0,1,1,0,0,1,1,1,0,0,1,1,0,0],
  [0,0,1,1,1,1,0,0,0,1,1,1,1,0,0],
  [0,0,1,1,1,1,0,1,0,1,1,1,1,0,0],
  [0,1,1,1,1,1,0,1,0,1,1,1,1,1,0],
  [1,1,1,0,1,1,0,0,0,1,1,0,1,1,1],
  [1,1,1,1,1,1,0,0,0,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 15x15 Mustard Awning Shop */
export const MUSTARD_AWNING_SHOP_15: number[][] = [
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,0,1,1,0,1,1,0,1,1,0,1,1,1],
  [1,1,0,1,1,0,1,1,0,1,1,0,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [0,1,1,0,0,0,1,1,1,0,0,0,1,1,0],
  [0,1,1,0,1,0,1,1,1,0,1,0,1,1,0],
  [0,1,1,0,0,0,1,1,1,0,0,0,1,1,0],
  [0,1,1,1,1,1,0,0,0,1,1,1,1,1,0],
  [0,1,1,1,1,1,0,1,0,1,1,1,1,1,0],
  [0,1,1,1,1,1,0,1,0,1,1,1,1,1,0],
  [0,1,1,1,1,1,0,0,0,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 15x15 Cobalt Bell Tower */
export const COBALT_BELL_TOWER_15: number[][] = [
  [0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
  [0,0,0,0,0,0,1,1,1,0,0,0,0,0,0],
  [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,0,0,1,1,0,1,1,0,0,0,0,0],
  [0,0,0,0,1,1,1,1,1,1,1,0,0,0,0],
  [0,0,0,0,1,1,0,0,0,1,1,0,0,0,0],
  [0,0,0,0,1,1,0,1,0,1,1,0,0,0,0],
  [0,0,0,0,1,1,1,1,1,1,1,0,0,0,0],
  [0,0,0,0,1,1,1,0,1,1,1,0,0,0,0],
  [0,0,0,0,1,1,1,0,1,1,1,0,0,0,0],
  [0,0,0,1,1,1,1,1,1,1,1,1,0,0,0],
  [0,0,0,1,1,0,0,0,0,0,1,1,0,0,0],
  [0,0,1,1,1,0,0,0,0,0,1,1,1,0,0],
  [0,1,1,1,1,0,0,0,0,0,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 20x20 Twin Gable Pavilion */
export const TWIN_GABLE_20: number[][] = [
  [0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0],
  [0,0,0,1,1,1,0,0,0,0,0,0,0,0,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,0,0],
  [0,1,1,1,0,1,1,1,0,0,0,0,1,1,1,0,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,0],
  [0,1,1,0,0,0,1,1,0,1,1,0,1,1,0,0,0,1,1,0],
  [0,1,1,0,1,0,1,1,1,1,1,1,1,1,0,1,0,1,1,0],
  [0,1,1,0,0,0,1,1,0,0,0,0,1,1,0,0,0,1,1,0],
  [0,1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,0],
  [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  [0,1,1,0,0,1,1,0,0,0,0,0,0,1,1,0,0,1,1,0],
  [0,1,1,0,0,1,1,0,1,1,1,1,0,1,1,0,0,1,1,0],
  [0,1,1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1,1,0],
  [0,1,1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1,1,0],
  [0,1,1,1,1,1,1,0,1,0,0,1,0,1,1,1,1,1,1,0],
  [0,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

/** 20x20 Sunlit Courtyard Arch */
export const SUNLIT_COURTYARD_20: number[][] = [
  [0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0],
  [0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0],
  [0,0,0,1,1,1,1,0,0,1,1,0,0,1,1,1,1,0,0,0],
  [0,0,1,1,1,0,0,0,0,1,1,0,0,0,0,1,1,1,0,0],
  [0,1,1,1,0,0,0,1,1,1,1,1,1,0,0,0,1,1,1,0],
  [0,1,1,0,0,1,1,1,0,0,0,0,1,1,1,0,0,1,1,0],
  [1,1,1,0,1,1,0,0,0,1,1,0,0,0,1,1,0,1,1,1],
  [1,1,0,0,1,0,0,1,1,1,1,1,1,0,0,1,0,0,1,1],
  [1,1,0,1,1,0,1,1,0,0,0,0,1,1,0,1,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,1,1],
  [1,1,1,1,0,0,1,0,0,0,0,0,0,1,0,0,1,1,1,1],
  [1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

export const INITIAL_DAILY_DECEMBER: Record<number, DailyDayEntry> = {
  1: { day: 1, parcelNumber: 137, status: 'completed', name: 'Cobalt Berry House', sizeLabel: '10 × 10', size: 10, diff: 'EASY', icon: 'cottage', solution: BERRY_HOUSE_10 },
  2: { day: 2, parcelNumber: 138, status: 'completed', name: 'Terracotta Toadstool', sizeLabel: '10 × 10', size: 10, diff: 'EASY', icon: 'mushroom', solution: TOADSTOOL_10 },
  3: { day: 3, parcelNumber: 139, status: 'completed', name: 'Sage Atrium Tower', sizeLabel: '15 × 15', size: 15, diff: 'MEDIUM', icon: 'tower', solution: ATRIUM_TOWER_15 },
  4: { day: 4, parcelNumber: 140, status: 'progress', name: 'Parcel No. 140 · 60%', sizeLabel: '15 × 15', size: 15, diff: 'MEDIUM', icon: 'progress', progressPct: 60, solution: COBALT_BELL_TOWER_15 },
  5: { day: 5, parcelNumber: 141, status: 'completed', name: 'Mustard Awning Shop', sizeLabel: '15 × 15', size: 15, diff: 'MEDIUM', icon: 'awning', solution: MUSTARD_AWNING_SHOP_15 },
  6: { day: 6, parcelNumber: 142, status: 'today', name: 'Mystery Parcel No. 142', sizeLabel: '15 × 15', size: 15, diff: 'MEDIUM', icon: 'sealed', solution: BERRY_ROOF_COTTAGE_15 },
};

export const INITIAL_SOLO_CHAPTERS: SoloChapter[] = [
  { id: 'ch1', indexLabel: '01 · 8/8 ★', tag: 'CHAPTER 01 · 8 / 8 CLEARED', size: '10 × 10', title: 'The Striped Gable', desc: 'Playful striped facades and circular gable windows.', cleared: 8, total: 8, locked: false },
  { id: 'ch2', indexLabel: '02 · 8/8 ★', tag: 'CHAPTER 02 · 8 / 8 CLEARED', size: '10 × 10', title: 'The Barrel Vault', desc: 'Curved sage roofs over arched terracotta halls.', cleared: 8, total: 8, locked: false },
  { id: 'ch3', indexLabel: '03 · 6/8 LIVE', tag: 'CHAPTER 03 · 6 / 8 SOLVED', size: '15 × 15', title: 'The Two-Tone Block', desc: 'Warm terracotta roofs over cobalt portals.', cleared: 5, total: 8, locked: false },
  { id: 'ch4', indexLabel: '04 · 0/8', tag: 'CHAPTER 04 · 0 / 8 NEW', size: '15 × 15', title: 'The Tiny Row', desc: 'Three compact pitched-roof courtyard cottages.', cleared: 0, total: 8, locked: false },
  { id: 'ch5', indexLabel: '05 · LOCKED', tag: 'CHAPTER 05 · LOCKED', size: '20 × 20', title: 'The Grand Atrium', desc: 'Clear Chapter 04 to unlock the tall cobalt tower.', cleared: 0, total: 8, locked: true },
];

export const INITIAL_TOYTOWN_LEVELS: SoloLevel[] = [
  { level: 1, x: 210, y: 330, status: 'cleared', tag: 'LEVEL 01 · CLEARED ★', size: 10, sizeLabel: '10 × 10', title: 'Berry Gatehouse', desc: 'A cozy cobalt-roofed cottage at the village entrance.', solution: BERRY_HOUSE_10 },
  { level: 2, x: 325, y: 362, status: 'cleared', tag: 'LEVEL 02 · CLEARED ★', size: 10, sizeLabel: '10 × 10', title: 'Cobble Crossing', desc: 'Stepping stones beside the mint-green grove.', solution: TERRACED_ZIGGURAT_10 },
  { level: 3, x: 440, y: 332, status: 'cleared', tag: 'LEVEL 03 · CLEARED ★', size: 10, sizeLabel: '10 × 10', title: 'Floating Steps', desc: 'Impossible mustard stairs rising to the upper terrace.', solution: AWNING_KIOSK_10 },
  { level: 4, x: 535, y: 272, status: 'cleared', tag: 'LEVEL 04 · CLEARED ★', size: 15, sizeLabel: '15 × 15', title: 'Dotted Mushroom Dome', desc: 'A whimsical terracotta cap house with warm lanterns.', solution: STEPPED_MONOLITH_SOLUTION },
  { level: 5, x: 655, y: 246, status: 'cleared', tag: 'LEVEL 05 · CLEARED ★', size: 15, sizeLabel: '15 × 15', title: 'Sunlit Courtyard', desc: 'Central square framed by striped awnings.', solution: SUNLIT_ARCHWAY_SOLUTION },
  { level: 6, x: 785, y: 278, status: 'active', tag: 'LEVEL 06 · ACTIVE', size: 15, sizeLabel: '15 × 15', title: 'The Striped Awning Shop', desc: 'Solve the village bakery cipher to unlock the bridge.', solution: MUSTARD_AWNING_SHOP_15 },
  { level: 7, x: 910, y: 314, status: 'next', tag: 'LEVEL 07 · NEXT', size: 15, sizeLabel: '15 × 15', title: 'Lily Pond Bridge', desc: 'Cross the cobalt water toward the lookout tower.', solution: TWIN_GABLE_15_SOLUTION },
  { level: 8, x: 1065, y: 286, status: 'finale', tag: 'LEVEL 08 · FINALE', size: 15, sizeLabel: '15 × 15', title: 'The Atrium Watchtower', desc: 'District finale overlooking the entire toy town.', solution: ATRIUM_TOWER_15 },
];

export const LOBBY_EXHIBITS: LobbyExhibit[] = [
  { id: 'archway', title: 'Sunlit Archway', size: 15, sizeLabel: '15 × 15', diffLabel: 'Architect · 3/5', tag: 'SELECTED · 15 × 15', solution: SUNLIT_ARCHWAY_SOLUTION },
  { id: 'gable', title: 'Twin Gable Pavilion', size: 15, sizeLabel: '15 × 15', diffLabel: 'Master · 4/5', tag: 'SELECTED · 15 × 15', solution: TWIN_GABLE_15_SOLUTION },
  { id: 'ziggurat', title: 'Terraced Ziggurat', size: 10, sizeLabel: '10 × 10', diffLabel: 'Warm-Up · 2/5', tag: 'SELECTED · 10 × 10', solution: TERRACED_ZIGGURAT_10 },
];

export const INITIAL_COMMUNITY_EXHIBITS: CommunityExhibit[] = [
  { id: 'ex1', title: 'The Terracotta Conservatory', author: 'Official Seed', originType: 'official', size: '15x15', gridSize: 15, sizeLabel: '15 × 15', diff: 'MEDIUM', solves: 0, likes: 0, bg: 'bg-light-mustard-container/45', svgType: 'conservatory', solution: STEPPED_MONOLITH_SOLUTION },
  { id: 'ex2', title: 'Cobalt Bell Tower', author: 'Official Seed', originType: 'official', size: '15x15', gridSize: 15, sizeLabel: '15 × 15', diff: 'HARD', solves: 0, likes: 0, bg: 'bg-light-tertiary-container/45', svgType: 'belltower', solution: COBALT_BELL_TOWER_15 },
  { id: 'ex3', title: 'Mint Mushroom Bakery', author: 'Official Seed', originType: 'official', size: '10x10', gridSize: 10, sizeLabel: '10 × 10', diff: 'EASY', solves: 0, likes: 0, bg: 'bg-light-secondary-container/45', svgType: 'mushroom', solution: MUSHROOM_BAKERY_10 },
  { id: 'ex4', title: 'Striped Awning Kiosk', author: 'Official Seed', originType: 'official', size: '10x10', gridSize: 10, sizeLabel: '10 × 10', diff: 'EASY', solves: 0, likes: 0, bg: 'bg-light-surface-container-high', svgType: 'kiosk', solution: AWNING_KIOSK_10 },
  { id: 'ex5', title: 'Twin Gable Pavilion', author: 'Official Seed', originType: 'official', size: '20x20', gridSize: 20, sizeLabel: '20 × 20', diff: 'MASTER', solves: 0, likes: 0, bg: 'bg-light-mustard-container/45', svgType: 'twingable', solution: TWIN_GABLE_20 },
  { id: 'ex6', title: 'Sunlit Courtyard Arch', author: 'Official Seed', originType: 'official', size: '20x20', gridSize: 20, sizeLabel: '20 × 20', diff: 'MASTER', solves: 0, likes: 0, bg: 'bg-light-tertiary-container/45', svgType: 'sunlitarch', solution: SUNLIT_COURTYARD_20 },
];
