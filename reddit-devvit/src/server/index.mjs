import { context, createServer, getServerPort, reddit, realtime, redis } from '@devvit/web/server';
import {
  applyRoomAction,
  createRoomState,
  generateRoomCode,
  joinRoomState,
  leaveRoomState,
  toggleReadyState,
} from './room-engine.mjs';

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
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
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function roomKey(code) {
  return `inkgrid:room:${String(code).toUpperCase()}`;
}

async function loadRoom(code) {
  const raw = await redis.get(roomKey(code));
  return raw ? JSON.parse(raw) : null;
}

async function saveAndBroadcastRoom(room) {
  await redis.set(roomKey(room.code), JSON.stringify(room));
  try {
    await realtime.send(`room_${room.code}`, { type: 'room-update', room });
  } catch {
    // Polling fallback on GET /api/room/state still works if realtime channel has no listeners
  }
}

async function getDailySummary(dateKey) {
  const solvesKey = `inkgrid:daily:${dateKey}:solves`;
  const boardKey = `inkgrid:daily:${dateKey}:board`;
  const countStr = await redis.get(solvesKey);
  const top = await redis.zRange(boardKey, 0, 9, { by: 'rank' });
  return {
    dateKey,
    totalSolves: Number(countStr || '0'),
    topTimes: (top || []).map((entry) => ({ user: entry.member, sec: entry.score })),
  };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');

  try {
    if (req.method === 'GET' && url.pathname === '/api/init') {
      const serverDateKey = new Date().toISOString().slice(0, 10);
      const dateKey = url.searchParams.get('date') || serverDateKey;
      const username = (await reddit.getCurrentUsername()) || 'redditor';
      const summary = await getDailySummary(dateKey);
      return sendJson(res, 200, { ok: true, username, serverDateKey, postId: context.postId || null, ...summary });
    }

    if (req.method === 'GET' && url.pathname === '/api/community/city') {
      const dateKey = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      const summary = await getDailySummary(dateKey);
      return sendJson(res, 200, { ok: true, ...summary });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/create') {
      const body = await readJsonBody(req);
      const username = (await reddit.getCurrentUsername()) || body.playerName || 'Architect';
      const playerId = body.playerId || username;
      let code = generateRoomCode();
      while (await loadRoom(code)) code = generateRoomCode();
      const room = createRoomState({
        code,
        hostId: playerId,
        hostName: username,
        maxPlayers: body.maxPlayers || 2,
        coopMode: body.coopMode || 'shared',
        puzzle: body.puzzle,
        dateKey: body.dateKey || new Date().toISOString().slice(0, 10),
      });
      await saveAndBroadcastRoom(room);
      return sendJson(res, 200, { ok: true, room, playerId });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/join') {
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = await loadRoom(code);
      if (!room) return sendJson(res, 404, { ok: false, error: `Room ${code} not found.` });
      const username = (await reddit.getCurrentUsername()) || body.playerName || 'Guest';
      const playerId = body.playerId || username;
      const result = joinRoomState(room, { playerId, playerName: username });
      if (!result.ok) return sendJson(res, 409, result);
      await saveAndBroadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room, playerId, reconnected: result.reconnected });
    }

    if (req.method === 'GET' && url.pathname === '/api/room/state') {
      const code = String(url.searchParams.get('code') || '').trim().toUpperCase();
      const room = await loadRoom(code);
      if (!room) return sendJson(res, 404, { ok: false, error: `Room ${code} not found.` });
      return sendJson(res, 200, { ok: true, room });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/ready') {
      const body = await readJsonBody(req);
      const room = await loadRoom(body.code);
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const result = toggleReadyState(room, { playerId: body.playerId, ready: body.ready, forceStart: body.forceStart });
      if (!result.ok) return sendJson(res, 400, result);
      await saveAndBroadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/action') {
      const body = await readJsonBody(req);
      const room = await loadRoom(body.code);
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const wasCompleted = room.status === 'completed';
      const result = applyRoomAction(room, body);
      if (!result.ok) return sendJson(res, 400, result);
      await saveAndBroadcastRoom(result.room);

      if (!wasCompleted && result.room.status === 'completed' && result.room.dateKey) {
        const solvesKey = `inkgrid:daily:${result.room.dateKey}:solves`;
        await redis.incrBy(solvesKey, 1);
      }
      return sendJson(res, 200, { ok: true, room: result.room, deduplicated: Boolean(result.deduplicated) });
    }

    if (req.method === 'POST' && url.pathname === '/api/room/leave') {
      const body = await readJsonBody(req);
      const room = await loadRoom(body.code);
      if (!room) return sendJson(res, 404, { ok: false, error: 'Room not found.' });
      const result = leaveRoomState(room, { playerId: body.playerId });
      await saveAndBroadcastRoom(result.room);
      return sendJson(res, 200, { ok: true, room: result.room });
    }

    if (req.method === 'POST' && url.pathname === '/api/complete') {
      const body = await readJsonBody(req);
      const dateKey = String(body.dateKey || new Date().toISOString().slice(0, 10));
      const elapsedSec = Math.max(0, Math.min(86400, Number(body.elapsedSec || 0)));
      const solvedBySolver = Boolean(body.solvedBySolver);
      const username = (await reddit.getCurrentUsername()) || body.playerName || 'anonymous';
      const userId = String(body.playerId || username);

      const solvesKey = `inkgrid:daily:${dateKey}:solves`;
      const boardKey = `inkgrid:daily:${dateKey}:board`;
      const userDoneKey = `inkgrid:daily:${dateKey}:user:${userId}`;
      const alreadyDone = await redis.get(userDoneKey);
      if (!alreadyDone) {
        await redis.set(userDoneKey, '1');
        await redis.incrBy(solvesKey, 1);
      }
      if (!solvedBySolver && username !== 'anonymous') {
        const existing = await redis.zScore(boardKey, username);
        if (existing === undefined || existing === null || elapsedSec < existing) {
          await redis.zAdd(boardKey, { member: username, score: elapsedSec });
        }
      }
      const summary = await getDailySummary(dateKey);
      return sendJson(res, 200, { ok: true, username, deduplicated: Boolean(alreadyDone), ...summary });
    }

    if (req.method === 'POST' && (url.pathname === '/internal/on-app-install' || url.pathname === '/internal/menu/post-create')) {
      const subredditName = context.subredditName;
      if (!subredditName) return sendJson(res, 400, { status: 'error', message: 'subredditName required' });
      const post = await reddit.submitCustomPost({
        subredditName,
        title: 'INK & GRID — Daily Co-op Nonogram',
        entry: 'default',
      });
      return sendJson(res, 200, { navigateTo: `https://reddit.com/r/${subredditName}/comments/${post.id}` });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (error) {
    return sendJson(res, 500, { error: error?.message || 'Internal server error' });
  }
});

const port = getServerPort();
server.listen(port);
