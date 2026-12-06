/**
 * Multiplayer & Community Client Adapter
 * Works seamlessly with both Devvit Web (/api/*) and Local Multi-Client Server (SSE + REST).
 */

const PLAYER_ID_KEY = 'inkgrid:v4:playerId';

export function getLocalPlayerId() {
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

export function isRealtimeBackendHost() {
  const host = window.location.hostname;
  const port = window.location.port;
  return (
    host.endsWith('.devvit.net') ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    port === '8789' ||
    window.location.search.includes('devvit=1') ||
    window.location.search.includes('room=')
  );
}

export async function apiJson(path, method = 'GET', body = null) {
  const opts = { method, headers: {} };
  if (body !== null) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export class RoomSubscription {
  constructor(code, onUpdate) {
    this.code = code;
    this.onUpdate = onUpdate;
    this.es = null;
    this.pollTimer = null;
    this.lastVersion = -1;
    this.closed = false;
  }

  start() {
    if (this.closed) return;
    if (typeof EventSource === 'function') {
      try {
        this.es = new EventSource(`/api/room/stream?code=${encodeURIComponent(this.code)}`);
        this.es.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'room-update' && msg.room && msg.room.version !== this.lastVersion) {
              this.lastVersion = msg.room.version;
              this.onUpdate(msg.room);
            }
          } catch { /* ignore */ }
        };
      } catch { /* fallback to polling */ }
    }
    // Resilient polling fallback (covers Devvit sandbox where SSE may be buffered)
    this.pollTimer = setInterval(async () => {
      if (this.closed) return;
      try {
        const res = await apiJson(`/api/room/state?code=${encodeURIComponent(this.code)}`);
        if (res.room && res.room.version !== this.lastVersion) {
          this.lastVersion = res.room.version;
          this.onUpdate(res.room);
        }
      } catch { /* ignore transient */ }
    }, 900);
  }

  stop() {
    this.closed = true;
    if (this.es) { this.es.close(); this.es = null; }
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
  }
}
