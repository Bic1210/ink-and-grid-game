export interface RemotePlayer {
  id: string;
  name: string;
  slot: number;
  color: string;
  symbol: string;
  ready: boolean;
  connected: boolean;
  contributions: number;
}

export interface RemoteRoomState {
  code: string;
  version: number;
  status: 'lobby' | 'playing' | 'completed';
  maxPlayers: number;
  coopMode: 'shared' | 'hidden-clues';
  hostId: string;
  puzzle: {
    id: string;
    title: string;
    width: number;
    height: number;
    rowClues: number[][];
    colClues: number[][];
  };
  grid: number[];
  owners: (string | null)[];
  players: RemotePlayer[];
  completedAt: number | null;
}

const PLAYER_ID_KEY = 'inkgrid:v7:playerId';
const PLAYER_NAME_KEY = 'inkgrid:v7:playerName';

export function getLocalPlayerId(): string {
  try {
    let id = sessionStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `arch-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(PLAYER_ID_KEY, id);
    }
    return id;
  } catch {
    return `arch-${Math.random().toString(36).slice(2, 9)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return sessionStorage.getItem(PLAYER_NAME_KEY) || localStorage.getItem(PLAYER_NAME_KEY) || 'Architect';
  } catch {
    return 'Architect';
  }
}

export function savePlayerName(name: string) {
  const clean = name.trim().slice(0, 20) || 'Architect';
  try {
    sessionStorage.setItem(PLAYER_NAME_KEY, clean);
    localStorage.setItem(PLAYER_NAME_KEY, clean);
  } catch {
    // ignore
  }
}

export async function apiJson<T = Record<string, unknown>>(
  path: string,
  method = 'GET',
  body: unknown = null
): Promise<T> {
  const opts: RequestInit = { method, headers: {} };
  if (body !== null) {
    (opts.headers as Record<string, string>)['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  }
  return data as T;
}

export class RoomSubscription {
  private code: string;
  private onUpdate: (room: RemoteRoomState) => void;
  private es: EventSource | null = null;
  private pollTimer: number | null = null;
  private lastVersion = -1;
  private closed = false;

  constructor(code: string, onUpdate: (room: RemoteRoomState) => void) {
    this.code = code;
    this.onUpdate = onUpdate;
  }

  start() {
    if (this.closed) return;
    if (typeof EventSource === 'function') {
      try {
        const es = new EventSource(`/api/room/stream?code=${encodeURIComponent(this.code)}`);
        this.es = es;
        es.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data) as { type?: string; room?: RemoteRoomState };
            if (msg.type === 'room-update' && msg.room && msg.room.version !== this.lastVersion) {
              this.lastVersion = msg.room.version;
              this.onUpdate(msg.room);
            }
          } catch {
            // ignore
          }
        };
        es.onerror = () => {
          es.close();
          if (this.es === es) this.es = null;
        };
      } catch {
        // fallback to polling
      }
    }

    this.pollTimer = window.setInterval(async () => {
      if (this.closed) return;
      try {
        const res = await apiJson<{ room?: RemoteRoomState }>(
          `/api/room/state?code=${encodeURIComponent(this.code)}`
        );
        if (res.room && res.room.version !== this.lastVersion) {
          this.lastVersion = res.room.version;
          this.onUpdate(res.room);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 800);
  }

  stop() {
    this.closed = true;
    if (this.es) {
      this.es.close();
      this.es = null;
    }
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
