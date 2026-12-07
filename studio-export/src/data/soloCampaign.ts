import {
  ATRIUM_TOWER_15,
  AWNING_KIOSK_10,
  BERRY_HOUSE_10,
  BERRY_ROOF_COTTAGE_15,
  COBALT_BELL_TOWER_15,
  MUSHROOM_BAKERY_10,
  MUSTARD_AWNING_SHOP_15,
  STEPPED_MONOLITH_SOLUTION,
  SUNLIT_ARCHWAY_SOLUTION,
  SUNLIT_COURTYARD_20,
  TERRACED_ZIGGURAT_10,
  TOADSTOOL_10,
  TWIN_GABLE_15_SOLUTION,
  TWIN_GABLE_20,
} from './puzzles';
import { SoloChapter } from '../types/game';

export interface CampaignLevelDef {
  id: string;
  chapterId: SoloChapter['id'];
  level: number; // 1..4 within chapter
  title: string;
  desc: string;
  size: 10 | 15 | 20;
  sizeLabel: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'MASTER';
  solution: number[][];
}

export interface CampaignChapterDef {
  id: SoloChapter['id'];
  numberLabel: string;
  districtTitle: string;
  size: string;
  title: string;
  desc: string;
  levels: CampaignLevelDef[];
}

export const CAMPAIGN_CHAPTERS: CampaignChapterDef[] = [
  {
    id: 'ch1',
    numberLabel: '01',
    districtTitle: 'Gable Gatehouse District',
    size: '10 × 10',
    title: 'The Striped Gable',
    desc: 'Warm-up cottages and terraced steps introducing core Nonogram line deduction.',
    levels: [
      { id: 'solo-ch1-1', chapterId: 'ch1', level: 1, title: 'Berry Gatehouse', desc: 'A cozy cobalt-roofed cottage at the courtyard entrance.', size: 10, sizeLabel: '10 × 10', difficulty: 'EASY', solution: BERRY_HOUSE_10 },
      { id: 'solo-ch1-2', chapterId: 'ch1', level: 2, title: 'Terraced Steps', desc: 'Stepped ziggurat blocks rising beside the gate.', size: 10, sizeLabel: '10 × 10', difficulty: 'EASY', solution: TERRACED_ZIGGURAT_10 },
      { id: 'solo-ch1-3', chapterId: 'ch1', level: 3, title: 'Toadstool Corner', desc: 'Rounded terracotta cap roof overlooking the square.', size: 10, sizeLabel: '10 × 10', difficulty: 'EASY', solution: TOADSTOOL_10 },
      { id: 'solo-ch1-4', chapterId: 'ch1', level: 4, title: 'Mint Bakery', desc: 'District finale: balance symmetric windows and awning.', size: 10, sizeLabel: '10 × 10', difficulty: 'EASY', solution: MUSHROOM_BAKERY_10 },
    ],
  },
  {
    id: 'ch2',
    numberLabel: '02',
    districtTitle: 'Barrel Vault Promenade',
    size: '10 × 10 – 15 × 15',
    title: 'The Barrel Vault',
    desc: 'Curved sage roofs over arched terracotta halls and striped kiosks.',
    levels: [
      { id: 'solo-ch2-1', chapterId: 'ch2', level: 1, title: 'Striped Awning Kiosk', desc: 'A sunlit corner stall with striped trim.', size: 10, sizeLabel: '10 × 10', difficulty: 'EASY', solution: AWNING_KIOSK_10 },
      { id: 'solo-ch2-2', chapterId: 'ch2', level: 2, title: 'Stepped Monolith', desc: 'First 15×15 architectural facade with layered tiers.', size: 15, sizeLabel: '15 × 15', difficulty: 'MEDIUM', solution: STEPPED_MONOLITH_SOLUTION },
      { id: 'solo-ch2-3', chapterId: 'ch2', level: 3, title: 'Sunlit Archway', desc: 'Carve the twin-columned archways cleanly.', size: 15, sizeLabel: '15 × 15', difficulty: 'MEDIUM', solution: SUNLIT_ARCHWAY_SOLUTION },
      { id: 'solo-ch2-4', chapterId: 'ch2', level: 4, title: 'Atrium Watchtower', desc: 'Vaulted lookout spire closing Chapter 02.', size: 15, sizeLabel: '15 × 15', difficulty: 'MEDIUM', solution: ATRIUM_TOWER_15 },
    ],
  },
  {
    id: 'ch3',
    numberLabel: '03',
    districtTitle: 'Mustard & Mint Village',
    size: '15 × 15',
    title: 'The Two-Tone Block',
    desc: 'Warm terracotta and mustard storefronts along a bustling crossroad.',
    levels: [
      { id: 'solo-ch3-1', chapterId: 'ch3', level: 1, title: 'Mustard Awning Shop', desc: 'Solve the village bakery storefront.', size: 15, sizeLabel: '15 × 15', difficulty: 'MEDIUM', solution: MUSTARD_AWNING_SHOP_15 },
      { id: 'solo-ch3-2', chapterId: 'ch3', level: 2, title: 'Berry Roof Cottage', desc: 'Asymmetric dormer windows challenge row deductions.', size: 15, sizeLabel: '15 × 15', difficulty: 'MEDIUM', solution: BERRY_ROOF_COTTAGE_15 },
      { id: 'solo-ch3-3', chapterId: 'ch3', level: 3, title: 'Cobalt Bell Tower', desc: 'Narrow vertical spire with delicate window cutouts.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: COBALT_BELL_TOWER_15 },
      { id: 'solo-ch3-4', chapterId: 'ch3', level: 4, title: 'Twin Gable Hall', desc: 'Dual-peaked pavilion anchoring Mustard & Mint Village.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: TWIN_GABLE_15_SOLUTION },
    ],
  },
  {
    id: 'ch4',
    numberLabel: '04',
    districtTitle: 'Courtyard Terrace Row',
    size: '15 × 15',
    title: 'The Tiny Row',
    desc: 'Dense multi-block facades requiring cross-line Logic Lens reasoning.',
    levels: [
      { id: 'solo-ch4-1', chapterId: 'ch4', level: 1, title: 'North Courtyard Wing', desc: 'Tall vertical tower blocks along the north wall.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: COBALT_BELL_TOWER_15 },
      { id: 'solo-ch4-2', chapterId: 'ch4', level: 2, title: 'Lantern Colonnade', desc: 'Interlocking pillars and recessed arches.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: SUNLIT_ARCHWAY_SOLUTION },
      { id: 'solo-ch4-3', chapterId: 'ch4', level: 3, title: 'Double Roof Row', desc: 'Twin gables rising over the upper terrace.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: TWIN_GABLE_15_SOLUTION },
      { id: 'solo-ch4-4', chapterId: 'ch4', level: 4, title: 'Terrace Conservatory', desc: 'Chapter 04 finale unlocking the 20×20 Grand Atrium.', size: 15, sizeLabel: '15 × 15', difficulty: 'HARD', solution: ATRIUM_TOWER_15 },
    ],
  },
  {
    id: 'ch5',
    numberLabel: '05',
    districtTitle: 'The Grand Atrium Spire',
    size: '20 × 20',
    title: 'The Grand Atrium',
    desc: 'Master-scale 20×20 architectural monuments.',
    levels: [
      { id: 'solo-ch5-1', chapterId: 'ch5', level: 1, title: 'Twin Gable Monument', desc: 'Full 20×20 grand pavilion blueprint.', size: 20, sizeLabel: '20 × 20', difficulty: 'MASTER', solution: TWIN_GABLE_20 },
      { id: 'solo-ch5-2', chapterId: 'ch5', level: 2, title: 'Sunlit Courtyard Arch', desc: 'Grand 20×20 courtyard arch and lantern.', size: 20, sizeLabel: '20 × 20', difficulty: 'MASTER', solution: SUNLIT_COURTYARD_20 },
      { id: 'solo-ch5-3', chapterId: 'ch5', level: 3, title: 'Atrium Upper Gallery', desc: 'Extended 20×20 twin-gabled exhibition wing.', size: 20, sizeLabel: '20 × 20', difficulty: 'MASTER', solution: TWIN_GABLE_20 },
      { id: 'solo-ch5-4', chapterId: 'ch5', level: 4, title: 'Crown of the Exhibition', desc: 'Campaign Grand Finale.', size: 20, sizeLabel: '20 × 20', difficulty: 'MASTER', solution: SUNLIT_COURTYARD_20 },
    ],
  },
];

export function getChapterClearedCount(chapterId: SoloChapter['id'], solvedIds: string[]): number {
  const ch = CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId);
  if (!ch) return 0;
  return ch.levels.filter((l) => solvedIds.includes(l.id)).length;
}

export function isChapterUnlocked(chapterId: SoloChapter['id'], solvedIds: string[]): boolean {
  const idx = CAMPAIGN_CHAPTERS.findIndex((c) => c.id === chapterId);
  if (idx <= 0) return true;
  const prev = CAMPAIGN_CHAPTERS[idx - 1];
  return getChapterClearedCount(prev.id, solvedIds) >= prev.levels.length;
}

export function isLevelUnlocked(
  chapterId: SoloChapter['id'],
  levelNum: number,
  solvedIds: string[]
): boolean {
  if (!isChapterUnlocked(chapterId, solvedIds)) return false;
  if (levelNum <= 1) return true;
  const ch = CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId);
  if (!ch) return false;
  const prevLevel = ch.levels.find((l) => l.level === levelNum - 1);
  return prevLevel ? solvedIds.includes(prevLevel.id) : false;
}

export function getTotalCampaignLevels(): number {
  return CAMPAIGN_CHAPTERS.reduce((sum, c) => sum + c.levels.length, 0);
}
