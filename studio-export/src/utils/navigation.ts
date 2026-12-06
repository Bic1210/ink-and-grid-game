import { ScreenId, SoloChapter } from '../types/game';

export interface ParsedRoute {
  screen: ScreenId;
  chapterId?: SoloChapter['id'];
  roomCode?: string;
  dayNumber?: number;
}

const SCREEN_HASH_MAP: Record<ScreenId, string> = {
  'world-hub': '#/world-hub',
  'daily-atelier': '#/daily',
  'daily-archive': '#/daily/archive',
  'solo-courtyard': '#/solo',
  'solo-toytown': '#/solo/toytown',
  'multiplayer-lobby': '#/lobby',
  'gameplay': '#/play',
  'exhibition-folio': '#/folio',
  'community-world': '#/community',
  'architect-studio': '#/studio',
};

export function parseRouteFromHash(rawHash: string): ParsedRoute {
  const cleaned = (rawHash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) return { screen: 'world-hub' };

  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');
  const head = (segments[0] || '').toLowerCase();
  const sub = (segments[1] || '').toLowerCase();

  if (head === 'world-hub' || head === 'hub') return { screen: 'world-hub' };
  if (head === 'daily') {
    if (sub === 'archive') return { screen: 'daily-archive' };
    const dayNum = sub ? Number(sub) : undefined;
    return {
      screen: 'daily-atelier',
      dayNumber: dayNum && Number.isFinite(dayNum) ? dayNum : undefined,
    };
  }
  if (head === 'solo') {
    if (sub && /^ch[1-5]$/.test(sub)) {
      return { screen: 'solo-toytown', chapterId: sub as SoloChapter['id'] };
    }
    if (sub === 'toytown') {
      const ch = params.get('chapter');
      return {
        screen: 'solo-toytown',
        chapterId: ch && /^ch[1-5]$/.test(ch) ? (ch as SoloChapter['id']) : undefined,
      };
    }
    return { screen: 'solo-courtyard' };
  }
  if (head === 'lobby' || head === 'multiplayer') {
    const room = params.get('room') || segments[1] || undefined;
    return { screen: 'multiplayer-lobby', roomCode: room || undefined };
  }
  if (head === 'community') return { screen: 'community-world' };
  if (head === 'studio') return { screen: 'architect-studio' };
  if (head === 'play' || head === 'gameplay') return { screen: 'gameplay' };
  if (head === 'folio') return { screen: 'exhibition-folio' };

  return { screen: 'world-hub' };
}

export function buildHashForScreen(
  screen: ScreenId,
  opts?: { chapterId?: SoloChapter['id']; roomCode?: string }
): string {
  if (screen === 'solo-toytown' && opts?.chapterId) {
    return `#/solo/${opts.chapterId}`;
  }
  if (screen === 'multiplayer-lobby' && opts?.roomCode) {
    return `#/lobby?room=${encodeURIComponent(opts.roomCode)}`;
  }
  return SCREEN_HASH_MAP[screen] || '#/world-hub';
}
