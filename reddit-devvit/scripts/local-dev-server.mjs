/**
 * Local Multi-Client Dev & E2E Server (Port 8789)
 * Serves ../../dist static files + exact /api/room/* + SSE /api/room/stream + /api/community/city
 * so real multi-browser-context Playwright sync tests work identically to Devvit Web.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  applyRoomAction,
  createRoomState,
  generateRoomCode,
  joinRoomState,
  leaveRoomState,
  toggleReadyState,
} from '../../dist/core/room-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', '..', 'dist');
const port = Number(process.env.PORT || 8789);

const rooms = new Map();
const sseClients = new Map(); // code -> Set<res>
const dailyStats = new Map(); // dateKey -> { totalSolves, topTimes: Map<user, sec> }

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        resolve(text ? JSON.parse(text) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function broadcastRoom(room) {
  const set = sseClients.get(room.code);
  if (!set) return;
  const msg = `data: ${JSON.stringify({ type: 'room-update', room })}\n\n`;
  for (const client of set) {
    try { client.write(msg); } catch { /* ignore closed */ }
  }
}

function getDaily(dateKey) {
  if (!dailyStats.has(dateKey)) {
    dailyStats.set(dateKey, { totalSolves: 0, completedUsers: new Set(), topTimes: new Map() });
  }
  const d = dailyStats.get(dateKey);
  const topTimes = Array.from(d.topTimes.entries())
    .sort((a, b) => a[1] - b[1])
    .slice(0, 10)
    .map(([user, sec]) => ({ user, sec }));
  return { dateKey, totalSolves: d.totalSolves, topTimes };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${port}`);

  try {
    if (req.method === 'GET' && url.pathname === '/api/init') {
      const serverDateKey = new Date().toISOString().slice(0, 10);
      const dateKey = url.searchParams.get('date') || serverDateKey;
      return sendJson(res, 200, { ok: true, username: 'local_redditor', serverDateKey, ...getDaily(dateKey) });
    }

    if (req.method === 'GET' && url.pathname === '/api/community/city') {
      const dateKey = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      return sendJson(res, 200, { ok: true, ...getDaily(dateKey) });
    }

    if (req.method === 'GET' && url.pathname === '/api/room/stream') {
      const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      if (!sseClients.has(code)) sseClients.set(code, new Set());
      sseClients.get(code).add(res);
      const room = rooms.get(code);
      if (room) res.write(`data: ${JSON.stringify({ type: 'room-update', room })}\n\n`);
      req.on('close', () => sseClients.get(code)?.delete(res));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/room/create') {
      const body = await readJsonBody(req);
      let code = generateRoomCode();
      while (rooms.has(code)) code = generateRoomCode();
      const playerId = body.playerId || `p-${Math.random().toString(36).slice(2, 8)}`;
      const room = createRoomState({
        code,
        hostId: playerId,
        hostName: body.playerName || 'Host',
        maxPlayers: body.maxPlayers || 2,
        coopMode: body.coopMode || 'shared',
        puzzle: body.puzzle,
        dateKey: body.dateKey || new Date().toISOString().slice(0, 10),
      });
      rooms.set(code, room);
      broadcastRoom(room);
      return sendJson(res, 200, { ok: true, room, playerId });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/join') {
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) return sendJson(res, 404, { ok: false, error: `Room ${code} not found.` });
      const playerId = body.playerId || `p-${Math.random().toString(36).slice(2, 8)}`;
      const result = joinRoomState(room, { playerId, playerName: body.playerName || 'Guest' });
      if (!result.ok) return sendJson(res, 409, result);
      broadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room, playerId, reconnected: result.reconnected });
    }

    if (req.method === 'GET' && url.pathname === '/api/room/state') {
      const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) return sendJson(res, 404, { ok: false, error: `Room ${code} not found.` });
      return sendJson(res, 200, { ok: true, room });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/ready') {
      const body = await readJsonBody(req);
      const room = rooms.get(String(body.code || '').toUpperCase());
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const result = toggleReadyState(room, body);
      if (!result.ok) return sendJson(res, 400, result);
      broadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/action') {
      const body = await readJsonBody(req);
      const room = rooms.get(String(body.code || '').toUpperCase());
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const wasDone = room.status === 'completed';
      const result = applyRoomAction(room, body);
      if (!result.ok) return sendJson(res, 400, result);
      broadcastRoom(result.room);
      if (!wasDone && result.room.status === 'completed' && result.room.dateKey) {
        getDaily(result.room.dateKey);
        dailyStats.get(result.room.dateKey).totalSolves++;
      }
      return sendJson(res, 200, { ok: true, room: result.room, deduplicated: Boolean(result.deduplicated) });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/leave') {
      const body = await readJsonBody(req);
      const room = rooms.get(String(body.code || '').toUpperCase());
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const result = leaveRoomState(room, body);
      broadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room });
    }

    if (req.method === 'POST' && url.pathname === '/api/complete') {
      const body = await readJsonBody(req);
      const dateKey = String(body.dateKey || new Date().toISOString().slice(0, 10));
      const d = dailyStats.get(dateKey) || (() => { getDaily(dateKey); return dailyStats.get(dateKey); })();
      const user = body.playerName || 'local_redditor';
      const userKey = String(body.playerId || user);
      const alreadyDone = d.completedUsers.has(userKey);
      if (!alreadyDone) {
        d.completedUsers.add(userKey);
        d.totalSolves++;
      }
      if (!body.solvedBySolver) {
        const sec = Number(body.elapsedSec || 0);
        if (!d.topTimes.has(user) || sec < d.topTimes.get(user)) d.topTimes.set(user, sec);
      }
      return sendJson(res, 200, { ok: true, username: user, deduplicated: alreadyDone, ...getDaily(dateKey) });
    }

    // Static files from dist/
    let relPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = path.resolve(distDir, '.' + relPath);
    if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Server error' });
  }
});

server.listen(port, () => {
  console.log(`INK & GRID Local Devvit-Compatible Server listening at http://localhost:${port}/`);
});
