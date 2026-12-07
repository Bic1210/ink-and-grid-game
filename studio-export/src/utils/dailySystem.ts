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
  TERRACED_ZIGGURAT_10,
  TOADSTOOL_10,
  TWIN_GABLE_15_SOLUTION,
} from '../data/puzzles';
import { DailyDayEntry } from '../types/game';

export interface DailyCatalogItem {
  name: string;
  size: 10 | 15;
  diff: 'EASY' | 'MEDIUM' | 'HARD';
  icon: DailyDayEntry['icon'];
  solution: number[][];
}

const DAILY_CATALOG: DailyCatalogItem[] = [
  { name: 'The Berry Roof Cottage', size: 15, diff: 'MEDIUM', icon: 'cottage', solution: BERRY_ROOF_COTTAGE_15 },
  { name: 'Cobalt Berry House', size: 10, diff: 'EASY', icon: 'cottage', solution: BERRY_HOUSE_10 },
  { name: 'Terracotta Toadstool', size: 10, diff: 'EASY', icon: 'mushroom', solution: TOADSTOOL_10 },
  { name: 'Sage Atrium Tower', size: 15, diff: 'HARD', icon: 'tower', solution: ATRIUM_TOWER_15 },
  { name: 'Cobalt Bell Tower', size: 15, diff: 'HARD', icon: 'tower', solution: COBALT_BELL_TOWER_15 },
  { name: 'Mustard Awning Shop', size: 15, diff: 'MEDIUM', icon: 'awning', solution: MUSTARD_AWNING_SHOP_15 },
  { name: 'Mint Mushroom Bakery', size: 10, diff: 'EASY', icon: 'mushroom', solution: MUSHROOM_BAKERY_10 },
  { name: 'Striped Awning Kiosk', size: 10, diff: 'EASY', icon: 'awning', solution: AWNING_KIOSK_10 },
  { name: 'Terraced Ziggurat', size: 10, diff: 'EASY', icon: 'tower', solution: TERRACED_ZIGGURAT_10 },
  { name: 'Stepped Monolith', size: 15, diff: 'MEDIUM', icon: 'tower', solution: STEPPED_MONOLITH_SOLUTION },
  { name: 'Twin Gable Pavilion', size: 15, diff: 'HARD', icon: 'cottage', solution: TWIN_GABLE_15_SOLUTION },
  { name: 'Sunlit Archway', size: 15, diff: 'MEDIUM', icon: 'awning', solution: SUNLIT_ARCHWAY_SOLUTION },
];

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatHumanDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).toUpperCase();
}

export function getParcelNumberForDate(dateKey: string): number {
  const epoch = new Date(2026, 6, 18); // July 18, 2026 = Parcel #1
  const target = parseDateKey(dateKey);
  const diffDays = Math.round((target.getTime() - epoch.getTime()) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function isFutureDateKey(dateKey: string, todayKey = getTodayDateKey()): boolean {
  return dateKey > todayKey;
}

export function getDailyPuzzleForDate(dateKey: string): DailyCatalogItem & {
  dateKey: string;
  parcelNumber: number;
  sizeLabel: string;
} {
  const parcelNumber = getParcelNumberForDate(dateKey);
  const idx = (parcelNumber - 1) % DAILY_CATALOG.length;
  const item = DAILY_CATALOG[idx >= 0 ? idx : 0];
  return {
    ...item,
    dateKey,
    parcelNumber,
    sizeLabel: `${item.size} × ${item.size}`,
  };
}

export function computeDailyStreak(
  completedDates: Record<string, { elapsedSeconds: number; accuracy: number }>,
  todayKey = getTodayDateKey()
): number {
  let cursor = parseDateKey(todayKey);
  if (!completedDates[formatLocalDateKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
    if (!completedDates[formatLocalDateKey(cursor)]) return 0;
  }
  let streak = 0;
  while (completedDates[formatLocalDateKey(cursor)]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getMonthCalendarMeta(year: number, monthIndex: number) {
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Monday-first grid: Mon=0 .. Sun=6
  const jsDay = first.getDay();
  const leadingEmpty = (jsDay + 6) % 7;
  const monthLabel = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return { daysInMonth, leadingEmpty, monthLabel };
}
