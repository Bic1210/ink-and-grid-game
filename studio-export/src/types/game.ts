export type ScreenId =
  | 'world-hub'
  | 'daily-atelier'
  | 'daily-archive'
  | 'solo-courtyard'
  | 'solo-toytown'
  | 'multiplayer-lobby'
  | 'gameplay'
  | 'exhibition-folio'
  | 'community-world'
  | 'architect-studio';

export type WorldModeId = 'daily' | 'multiplayer' | 'solo' | 'community' | 'studio';

/**
 * 0 = empty, 1 = ink filled, 2 = cross (X), 3 = teammate suggestion pin
 */
export type CellState = 0 | 1 | 2 | 3;

export type ToolId = 'fill' | 'cross' | 'erase' | 'suggest';

export type PlayerId = 1 | 2 | 3 | 4;

export type PuzzleOrigin = 'daily' | 'solo' | 'coop' | 'community' | 'studio';

export interface PuzzleDefinition {
  id: string;
  title: string;
  subtitle?: string;
  size: 10 | 15 | 20;
  difficulty: string;
  origin: PuzzleOrigin;
  solution: number[][];
  codeLabel?: string;
  backTarget: ScreenId;
  dayNumber?: number;
  dailyDateKey?: string;
  levelNumber?: number;
  chapterId?: string;
  roomCode?: string;
  /** Optional pre-filled initial board for Co-op Pavilion showcase */
  initialBoard?: CellState[][];
  /** Optional initial player attribution map `"r,c" -> PlayerId` */
  initialOwners?: Record<string, PlayerId>;
}

export interface DailyDayEntry {
  day: number;
  parcelNumber: number;
  status: 'completed' | 'progress' | 'unopened' | 'today';
  name: string;
  sizeLabel: string;
  size: 10 | 15;
  diff: 'EASY' | 'MEDIUM' | 'HARD';
  icon: 'cottage' | 'mushroom' | 'tower' | 'awning' | 'sealed' | 'progress';
  progressPct?: number;
  solution: number[][];
}

export interface SoloChapter {
  id: 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5';
  indexLabel: string;
  tag: string;
  size: string;
  title: string;
  desc: string;
  cleared: number;
  total: number;
  locked: boolean;
}

export interface SoloLevel {
  level: number;
  x: number;
  y: number;
  status: 'cleared' | 'active' | 'next' | 'finale';
  tag: string;
  size: 10 | 15;
  sizeLabel: string;
  title: string;
  desc: string;
  solution: number[][];
}

export interface LobbyExhibit {
  id: 'archway' | 'gable' | 'ziggurat';
  title: string;
  size: 10 | 15;
  sizeLabel: string;
  diffLabel: string;
  tag: string;
  solution: number[][];
}

export interface LobbyRuleset {
  sharedLens: boolean;
  liveCursors: boolean;
  autoCross: boolean;
}

export interface CommunityExhibit {
  id: string;
  title: string;
  author: string;
  originType?: 'official' | 'local-creation';
  size: '10x10' | '15x15' | '20x20';
  gridSize: 10 | 15 | 20;
  sizeLabel: string;
  diff: string;
  solves: number;
  likes: number;
  liked?: boolean;
  bg: string;
  svgType?: 'conservatory' | 'belltower' | 'mushroom' | 'kiosk' | 'twingable' | 'sunlitarch';
  solution: number[][];
}

export interface FolioResult {
  puzzle: PuzzleDefinition;
  elapsedSeconds: number;
  accuracy: number;
  isCoop: boolean;
  owners: Record<string, PlayerId>;
  finalBoard: CellState[][];
  exhibitNumber: string;
}

export type QualityTier = 'high' | 'balanced' | 'performance' | 'fallback';

export interface UserSettings {
  soundEnabled: boolean;
  autoCrossLines: boolean;
  highlightActiveLine: boolean;
  showTimer: boolean;
  qualityTier?: QualityTier;
}
