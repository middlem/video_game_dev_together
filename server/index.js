// Static file server + WebSocket rooms. Run with: npm start
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { Room, cleanSave } from './room.js';
import { LEVELS } from '../public/levels.js';
import { MAX_PLAYERS } from '../public/shared.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public'), three = path.join(root, 'node_modules/three/build');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/healthz') return res.end('ok');
    if (p === '/') p = '/index.html';
    const base = p.startsWith('/vendor/') ? three : pub;
    const file = path.join(base, p.replace(/^\/vendor/, ''));
    if (!file.startsWith(base + path.sep)) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': base === three ? 'max-age=86400' : 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found. It was probably cut for scope.'); }
});

const rooms = new Map();
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); while (rooms.has(c)); return c; };

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });
wss.on('connection', ws => {
  let room = null, player = null, budget = 200;
  const refill = setInterval(() => { budget = Math.min(200, budget + 100); }, 1000);
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', raw => {
    if (--budget < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (!player) {
      if (m.t !== 'join') return;
      const code = String(m.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), save = cleanSave(m.save);
      room = code ? rooms.get(code) : null; if (room && m.mine && save && room.uid !== save.uid) room = null;   // continuing a studio whose old code now belongs to someone else
      if (code && !room && !save) return ws.send(JSON.stringify({ t: 'err', msg: `No studio with the code ${code}. It may have gone bankrupt.` }));
      if (!room) {
        if (rooms.size >= 200) return ws.send(JSON.stringify({ t: 'err', msg: 'This server is full of studios. Try again later.' }));
        const c = save && !rooms.has(save.code) ? save.code : newCode(); room = new Room(c, () => rooms.delete(c)); rooms.set(c, room); if (save) room.restore(save);
      } else if (save && room.restored && room.phase === 'lobby' && room.day === 0 && save.uid === room.uid && save.at > room.point.at) room.restore(save);   // someone turned up with a newer copy
      const name = String(m.name || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 16) || 'Intern', known = room.find(m.key, m.last);
      if (!known?.live && room.players.size >= MAX_PLAYERS) { room = null; return ws.send(JSON.stringify({ t: 'err', msg: 'That studio is full. Fire code.' })); }
      if (known) { const old = known.live?.ws; player = room.rejoin(ws, name, m.look, m.key, known); if (old) { old.close(4001, 'replaced'); setTimeout(() => old.terminate(), 2000); } } else player = room.join(ws, name, m.look, m.key);
      if (Number.isInteger(m.unlocked)) { room.unlocked = Math.max(room.unlocked, Math.min(LEVELS.length - 1, Math.max(0, m.unlocked))); room.dirty = true; }
      return;
    }
    try { room.message(player, m); } catch (e) { console.error('message error', m.t, e); }
  });
  ws.on('close', () => { clearInterval(refill); if (player) room.leave(player); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 6000);   // a dead connection is noticed within about 12 seconds

const port = process.env.PORT || 3000;
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Is the game already running?` : e); process.exit(1); });
server.listen(port, () => {
  console.log(`\n  WORKS ON MY MACHINE is running (on your machine)\n\n  On this computer:  http://localhost:${port}`);
  for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`  On your network:   http://${a.address}:${port}`);
  console.log('\n  Press Ctrl+C to stop.\n');
});
