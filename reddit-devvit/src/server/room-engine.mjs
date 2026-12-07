/**
 * Shared Multiplayer Room Engine & Server-Side Nonogram Validator
 * Used by both Devvit Web Server (Redis + Realtime) and local multi-client E2E server.
 */

export const PLAYER_PALETTE = [
  { color: '#1844B8', symbol: '■', name: 'Cobalt' },
  { color: '#D85A32', symbol: '▲', name: 'Terracotta' },
  { color: '#6F9D95', symbol: '●', name: 'Sage' },
  { color: '#DFC662', symbol: '◆', name: 'Mustard' },
];

export function generateRoomCode(seedStr = '') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'IG';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function normalizeClue(clue) {
  if (!clue || clue.length === 0) return [];
  if (clue.length === 1 && clue[0] === 0) return [];
  return clue;
}

function extractRuns(arr) {
  const runs = [];
  let run = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === 1) run++;
    else if (run > 0) { runs.push(run); run = 0; }
  }
  if (run > 0) runs.push(run);
  return runs;
}

export function validateSolvedBoardServer(puzzle, grid) {
  const { width, height, rowClues, colClues } = puzzle;
  if (!Array.isArray(grid) || grid.length !== width * height) return false;
  const rowBuf = new Array(width);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) rowBuf[c] = grid[r * width + c] === 1 ? 1 : 0;
    const runs = extractRuns(rowBuf);
    const target = normalizeClue(rowClues[r]);
    if (runs.length !== target.length || !runs.every((v, i) => v === target[i])) return false;
  }
  const colBuf = new Array(height);
  for (let c = 0; c < width; c++) {
    for (let r = 0; r < height; r++) colBuf[r] = grid[r * width + c] === 1 ? 1 : 0;
    const runs = extractRuns(colBuf);
    const target = normalizeClue(colClues[c]);
    if (runs.length !== target.length || !runs.every((v, i) => v === target[i])) return false;
  }
  return true;
}

export function createRoomState({ code, hostId, hostName, maxPlayers = 2, coopMode = 'shared', puzzle, dateKey = '' }) {
  const clampedMax = Math.max(1, Math.min(4, Number(maxPlayers) || 1));
  const total = puzzle.width * puzzle.height;
  return {
    code,
    version: 1,
    status: clampedMax === 1 ? 'playing' : 'lobby', // 'lobby' | 'playing' | 'completed'
    maxPlayers: clampedMax,
    coopMode: coopMode === 'hidden-clues' && clampedMax > 1 ? 'hidden-clues' : 'shared',
    hostId,
    dateKey,
    puzzle: {
      id: puzzle.id,
      title: puzzle.title,
      width: puzzle.width,
      height: puzzle.height,
      rowClues: puzzle.rowClues,
      colClues: puzzle.colClues,
    },
    grid: new Array(total).fill(0),        // 0=UNKNOWN, 1=FILLED, 2=EMPTY
    owners: new Array(total).fill(null),   // playerId who last set cell
    suggestions: {},                       // key "r,c" -> { playerId, value, color }
    recentOpIds: [],
    players: [
      {
        id: hostId,
        name: hostName || 'Architect 1',
        slot: 0,
        color: PLAYER_PALETTE[0].color,
        symbol: PLAYER_PALETTE[0].symbol,
        ready: clampedMax === 1,
        connected: true,
        cursor: null,
        contributions: 0,
        lastSeen: Date.now(),
      },
    ],
    createdAt: Date.now(),
    completedAt: null,
  };
}

export function joinRoomState(room, { playerId, playerName }) {
  const existing = room.players.find((p) => p.id === playerId);
  if (existing) {
    existing.connected = true;
    existing.lastSeen = Date.now();
    if (playerName) existing.name = playerName;
    room.version++;
    return { ok: true, room, reconnected: true };
  }

  const activePlayers = room.players.filter((p) => p.connected);
  if (activePlayers.length >= room.maxPlayers) {
    return { ok: false, error: `Room ${room.code} is full (${room.maxPlayers}/${room.maxPlayers}).` };
  }

  const usedSlots = new Set(room.players.map((p) => p.slot));
  let slot = 0;
  while (usedSlots.has(slot) && slot < 4) slot++;
  const palette = PLAYER_PALETTE[slot % PLAYER_PALETTE.length];

  room.players.push({
    id: playerId,
    name: playerName || `Architect ${slot + 1}`,
    slot,
    color: palette.color,
    symbol: palette.symbol,
    ready: false,
    connected: true,
    cursor: null,
    contributions: 0,
    lastSeen: Date.now(),
  });
  room.version++;
  return { ok: true, room, reconnected: false };
}

export function toggleReadyState(room, { playerId, ready, forceStart = false }) {
  const p = room.players.find((x) => x.id === playerId);
  if (!p) return { ok: false, error: 'Player not in room.' };
  if (typeof ready === 'boolean') p.ready = ready;
  p.lastSeen = Date.now();

  const connected = room.players.filter((x) => x.connected);
  const allReady = connected.length > 0 && connected.every((x) => x.ready);
  if ((allReady && connected.length >= Math.min(2, room.maxPlayers)) || (forceStart && room.hostId === playerId)) {
    room.status = 'playing';
  }
  room.version++;
  return { ok: true, room };
}

export function applyRoomAction(room, { playerId, opId, action, r, c, value }) {
  const p = room.players.find((x) => x.id === playerId);
  if (!p) return { ok: false, error: 'Player not in room.' };
  p.connected = true;
  p.lastSeen = Date.now();

  // Deduplicate repeated operations
  if (opId && room.recentOpIds.includes(opId)) {
    return { ok: true, room, deduplicated: true };
  }
  if (opId) {
    room.recentOpIds.push(opId);
    if (room.recentOpIds.length > 120) room.recentOpIds.shift();
  }

  if (action === 'cursor') {
    p.cursor = r >= 0 && c >= 0 ? { r, c } : null;
    room.version++;
    return { ok: true, room };
  }

  if (room.status === 'completed') {
    return { ok: true, room };
  }

  const { width, height } = room.puzzle;
  if (r < 0 || r >= height || c < 0 || c >= width) {
    return { ok: false, error: 'Cell out of bounds.' };
  }
  const idx = r * width + c;

  if (action === 'suggest') {
    const key = `${r},${c}`;
    if (room.suggestions[key] && room.suggestions[key].playerId === playerId) {
      delete room.suggestions[key];
    } else {
      room.suggestions[key] = { playerId, value: value === 2 ? 2 : 1, color: p.color, symbol: p.symbol };
    }
    p.cursor = { r, c };
    room.version++;
    return { ok: true, room };
  }

  if (action === 'fill' || action === 'cross' || action === 'clear' || action === 'set') {
    const nextVal = action === 'fill' ? 1 : action === 'cross' ? 2 : action === 'clear' ? 0 : (Number(value) || 0);
    const prevVal = room.grid[idx];
    room.grid[idx] = nextVal;
    room.owners[idx] = nextVal === 0 ? null : playerId;
    delete room.suggestions[`${r},${c}`];
    if (prevVal !== nextVal && nextVal !== 0) p.contributions++;
    p.cursor = { r, c };

    if (validateSolvedBoardServer(room.puzzle, room.grid)) {
      room.status = 'completed';
      room.completedAt = Date.now();
    }
    room.version++;
    return { ok: true, room };
  }

  if (action === 'restart') {
    room.grid.fill(0);
    room.owners.fill(null);
    room.suggestions = {};
    room.status = 'playing';
    room.completedAt = null;
    room.version++;
    return { ok: true, room };
  }

  return { ok: false, error: `Unknown action: ${action}` };
}

export function leaveRoomState(room, { playerId }) {
  const p = room.players.find((x) => x.id === playerId);
  if (!p) return { ok: true, room };
  p.connected = false;
  p.ready = false;
  p.cursor = null;

  // Migrate host if host left
  if (room.hostId === playerId) {
    const nextHost = room.players.find((x) => x.connected);
    if (nextHost) {
      room.hostId = nextHost.id;
      nextHost.ready = true;
    }
  }
  room.version++;
  return { ok: true, room };
}
