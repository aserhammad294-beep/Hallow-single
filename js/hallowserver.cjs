// HALLOW.SINGLE room server: room codes, state relay and WebRTC signalling.
const http = require('http');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
// Set ALLOWED_ORIGIN to https://YOURNAME.github.io to stop other websites using your server.
const ALLOWED = process.env.ALLOWED_ORIGIN || '';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS = ['Red', 'Blue', 'Green', 'Purple', 'Yellow', 'Orange', 'Pink', 'White', 'Black'];
const STATES = ['patrol', 'alert', 'chase', 'search', 'retreat'];
const MAX_PLAYERS = 10, MAX_ROOMS = 200;
const rooms = new Map();   // code -> { players: Map(id -> ws), host }
let nextId = 1;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end(`HALLOW.SINGLE server running. Rooms: ${rooms.size}\n`);
});
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024,
  verifyClient: ({ origin }) => !ALLOWED || origin === ALLOWED });

const send = (ws, msg) => { if (ws.readyState === 1 && ws.bufferedAmount < 256 * 1024) ws.send(JSON.stringify(msg)); };
const others = (ws, msg) => { for (const p of rooms.get(ws.code)?.players.values() || []) if (p !== ws) send(p, msg); };
const color = c => (COLORS.includes(c) ? c : 'Green');
const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(v) && Math.abs(v) < 1000);

function newCode() {
  let code;
  do code = Array.from({ length: 5 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
  while (rooms.has(code));
  return code;
}

function leave(ws) {
  const room = rooms.get(ws.code);
  if (!room) return;
  room.players.delete(ws.id);
  if (!room.players.size) rooms.delete(ws.code);
  else {
    if (room.host === ws.id) room.host = room.players.keys().next().value;
    others(ws, { type: 'gone', id: ws.id, host: room.host });
  }
  ws.code = null;
}

function enter(ws, code, room, c) {
  leave(ws);
  ws.code = code; ws.color = color(c);
  const players = [...room.players.values()].map(p => ({ id: p.id, color: p.color }));
  room.players.set(ws.id, ws);
  send(ws, { type: 'joined', code, id: ws.id, host: room.host, players });
  others(ws, { type: 'peer', player: { id: ws.id, color: ws.color } });
}

function handle(ws, m) {
  const room = rooms.get(ws.code);
  switch (m.type) {
    case 'create': {
      if (rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', reason: 'Server is full' });
      const code = newCode(), r = { players: new Map(), host: ws.id };
      rooms.set(code, r);
      return enter(ws, code, r, m.color);
    }
    case 'join': {
      const code = String(m.code || '').toUpperCase(), r = rooms.get(code);
      if (!r) return send(ws, { type: 'error', reason: 'No room with that code' });
      if (r === room) return send(ws, { type: 'error', reason: 'Already in that room' });
      if (r.players.size >= MAX_PLAYERS) return send(ws, { type: 'error', reason: 'Room is full' });
      return enter(ws, code, r, m.color);
    }
    case 'leave': leave(ws); return send(ws, { type: 'left' });
  }
  if (!room) return;
  if (m.type === 'state') {
    const s = m.s;
    if (s && nums(s.head, 3) && nums(s.look, 4) && nums(s.lh, 3) && nums(s.lq, 4) && nums(s.rh, 3) && nums(s.rq, 4) && nums(s.curl, 4))
      others(ws, { type: 'state', id: ws.id, s: { head: s.head, look: s.look, lh: s.lh, lq: s.lq, rh: s.rh, rq: s.rq, curl: s.curl } });
  } else if (m.type === 'color') { ws.color = color(m.color); others(ws, { type: 'color', id: ws.id, color: ws.color }); }
  else if (m.type === 'monster' && room.host === ws.id) {
    const s = m.s;
    if (s && nums([s.x, s.z, s.yaw], 3) && STATES.includes(s.state))
      others(ws, { type: 'monster', s: { x: s.x, z: s.z, yaw: s.yaw, state: s.state } });
  } else if (m.type === 'signal') {
    const to = room.players.get(m.to);
    if (to && m.data) send(to, { type: 'signal', from: ws.id, data: m.data });
  }
}

wss.on('connection', ws => {
  ws.id = nextId++; ws.code = null; ws.alive = true; ws.budget = 0; ws.since = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    const now = Date.now();
    if (now - ws.since > 1000) { ws.since = now; ws.budget = 0; }
    if (++ws.budget > 200) return;                       // flood guard
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m && typeof m === 'object') handle(ws, m);
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => ws.terminate());
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 15000);
wss.on('close', () => clearInterval(heartbeat));
server.listen(PORT, () => console.log(`Listening on ${PORT}`));
