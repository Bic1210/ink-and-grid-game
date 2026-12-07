import { DAILY_BANK_120 } from '../data/dailyBank120';
import { DailyDayEntry } from '../types/game';

export interface DailyCatalogItem {
  id: string;
  name: string;
  theme: string;
  collectibleId: string;
  seed: number;
  solutionHash: string;
  uniqueness: 'UNIQUE';
  size: 10 | 15;
  diff: 'EASY' | 'MEDIUM' | 'HARD';
  icon: DailyDayEntry['icon'];
  solution: number[][];
}

let authoritativeUtcDateKey: string | null = null;

export function setAuthoritativeUtcDateKey(dateKey: string | null) {
  if (dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    authoritativeUtcDateKey = dateKey;
  }
}

export function formatUtcDateKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatLocalDateKey(d: Date): string {
  return formatUtcDateKey(d);
}

export function getTodayDateKey(): string {
  return authoritativeUtcDateKey || formatUtcDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatHumanDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).toUpperCase();
}

export function getUtcCountdownText(now = new Date()): string {
  const nextUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextUtcMidnight - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s} UTC`;
}

export function getParcelNumberForDate(dateKey: string): number {
  const epoch = Date.UTC(2026, 11, 1); // Dec 01, 2026 UTC = Parcel #1
  const target = parseDateKey(dateKey).getTime();
  const diffDays = Math.round((target - epoch) / 86400000);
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
  const exact = DAILY_BANK_120.find((item) => item.dateKey === dateKey);
  const parcelNumber = exact ? exact.parcelNumber : getParcelNumberForDate(dateKey);
  const item = exact || DAILY_BANK_120[(parcelNumber - 1) % DAILY_BANK_120.length];
  return {
    id: item.id,
    name: item.name,
    theme: item.theme,
    collectibleId: item.collectibleId,
    seed: item.seed,
    solutionHash: item.solutionHash,
    uniqueness: item.uniqueness,
    size: item.size,
    diff: item.difficulty,
    icon: item.icon,
    solution: item.solution,
    dateKey,
    parcelNumber,
    sizeLabel: `${item.size} × ${item.size}`,
  };
}

export function computeDailyStreak(
  completedDates: Record<string, { elapsedSeconds: number; accuracy: number }>,
  todayKey = getTodayDateKey()
): number {
  const cursor = parseDateKey(todayKey);
  if (!completedDates[formatUtcDateKey(cursor)]) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!completedDates[formatUtcDateKey(cursor)]) return 0;
  }
  let streak = 0;
  while (completedDates[formatUtcDateKey(cursor)]) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function getMonthCalendarMeta(year: number, monthIndex: number) {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const jsDay = first.getUTCDay();
  const leadingEmpty = (jsDay + 6) % 7;
  const monthLabel = first.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return { daysInMonth, leadingEmpty, monthLabel };
}
