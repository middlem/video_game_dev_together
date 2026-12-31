// One studio: players, physics for thrown junk, orders, parts, benches, bugs, disasters and rent.
import * as S from '../public/shared.js';
import { LEVELS, DAYS, partsOn, floorAt, collide, carry, swayAt, cartAt, gloveAt, slick, pitAt, openSpot, sees, SECRET, WIRES_R } from '../public/levels.js';
import { GENRES, TOPICS, makeTitle, STUDIO, makeReview, EVENT_TEXT, CREDITS, FALLS, CARTS, STARED, pick } from './content.js';

const { ITEMS, WORK, ROLES, TRACKS, UPGRADES, RULES } = S;
const TICK = 1 / 20;
const rnd = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const r2 = v => Math.round(v * 100) / 100;
const sample = (a, n) => [...a].sort(() => Math.random() - .5).slice(0, n);
const sig = tracks => [...tracks].sort().join('+');       // two games match when they use the same parts

const STAFF = ['goose', 'robot'];                 // bought in the shop
const STAYS = [...STAFF, 'wires', 'smile'];       // visitors that outlive a disaster
const newUid = () => Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 8)).join('');
// Saves come back from people's browsers, so keep only what makes sense
export function cleanSave(s) {
  if (!s || typeof s !== 'object' || !/^[a-z0-9]{6,24}$/.test(s.uid) || !/^[A-Z]{4}$/.test(s.code)) return null; const lv = v => Math.floor(num(v, 0, LEVELS.length - 1)), level = lv(s.level);
  return { uid: s.uid, code: s.code, at: num(s.at, 0, 1e14), level, unlocked: Math.max(level, lv(s.unlocked)), money: Math.round(num(s.money, 0, 1e6)), shipped: Math.floor(num(s.shipped, 0, 1e6)), studio: String(s.studio || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 40) || STUDIO(),
    upgrades: Object.fromEntries(Object.entries(UPGRADES).map(([k, u]) => [k, u.max ? (k === 'warranty' && s.upgrades?.[k] === true ? u.max : Math.floor(num(typeof s.upgrades?.[k] === 'object' ? 0 : +s.upgrades?.[k], 0, u.max))) : s.upgrades?.[k] === true]).filter(a => a[1])), stars: Object.fromEntries(LEVELS.map((_, i) => [i, Math.floor(num(s.stars?.[i], 0, 3))]).filter(a => a[1])) };
}

export class Room {
  constructor(code, onEmpty, clock = () => Date.now()) {
    this.base = clock; this.skew = 0; this.clock = () => this.base() - this.skew;   // stands still while nobody is connected
    this.uid = newUid(); this.away = new Map();
    this.code = code; this.onEmpty = onEmpty;
    this.players = new Map(); this.nextId = 1; this.shelf = []; this.dirty = true;
    this.items = []; this.bugs = []; this.npcs = [];
    Object.assign(this, { studio: STUDIO(), level: 0, unlocked: 0, upgrades: {}, stars: {}, shipped: 0 }); this.setLevel(0);
    this.last = this.clock(); this.tickN = 0;
    this.timer = setInterval(() => this.tick(), TICK * 1000);
  }
  // ---------- saving ----------
  // Every browser in the room keeps a copy of the last save point, so any one of them can bring the studio back.
  mark() {
    if (this.L.dev) return;   // the dev room is never saved
    const won = this.phase === 'launch' && this.result?.won; this.point = { uid: this.uid, code: this.code, at: this.base(), level: won ? Math.min(LEVELS.length - 1, this.level + 1) : this.level, unlocked: this.unlocked, money: Math.round(won ? this.money : this.cash), shipped: this.shipped, studio: this.studio, upgrades: { ...this.upgrades }, stars: { ...this.stars } }; this.cast({ t: 'save', save: this.point });
  }
  restore(s) { Object.assign(this, { uid: s.uid, unlocked: s.unlocked, stars: { ...s.stars }, upgrades: { ...s.upgrades }, studio: s.studio, shipped: s.shipped, restored: true }); this.setLevel(s.level, s.money); this.point.at = s.at; }
  // ---------- dares ----------
  offer() { const n = Math.max(1, this.players.size), day = Math.min(DAYS, this.day + 1); this.dares = this.L.dev ? [] : sample(Object.keys(S.DARES).filter(k => k !== this.lastDare && (!S.DARES[k].when || S.DARES[k].when(this.L, day, n))), 3); this.dare = null; this.dirty = true; }
  is(k) { return this.active === k; }
  // Things a dare does by the clock: hot parts and swapping bodies
  runDare(now) {
    if (this.is('potato')) for (const p of this.players.values()) {
      const i = this.held(p); if (!i || !['part', 'box'].includes(i.kind)) { p.hot = 0; continue; } if (p.hotId !== i.id || !p.hot) { p.hotId = i.id; p.hot = now; p.warned = false; continue; }
      if (!p.warned && now - p.hot > S.HOT - 2500) { p.warned = true; this.fx('hot', p.x, p.z); } if (now - p.hot > S.HOT) { p.hot = 0; const a = rnd(0, 6.28); this.fumble(p, Math.sin(a), Math.cos(a)); this.fx('ouch', p.x, p.z); }
    }
    if (this.is('swap') && now > this.nextSwap - 3000) {
      if (!this.swapTold) { this.swapTold = true; this.feed('Everybody swaps in 3 seconds...', 'bad'); } if (now < this.nextSwap) return; this.nextSwap = now + S.SWAP; this.swapTold = false; const who = [...this.players.values()].filter(p => !p.seat && p.down < now && p.y > -.2); if (who.length < 2) return;
      const at = who.map(p => ({ x: p.x, z: p.z, y: p.y })); who.forEach((p, k) => { Object.assign(p, at[(k + 1) % who.length]); this.send(p, { t: 'warp', x: p.x, y: Math.max(0, p.y), z: p.z }); this.fx('poof', p.x, p.z); }); this.dirty = true;
    }
  }
  // Move everybody into a level and wait for someone to open it. money: what they bring, if they earned their way here.
  setLevel(n, money) {
    if (!LEVELS[n].dev) this.cash = money || 0; else if (!this.L.dev) this.home = this.level;
    const L = this.L = LEVELS[n]; Object.assign(this, { level: n, day: 0, rent: 0, streak: 0, phase: 'lobby', ends: 0, event: null, result: null, failed: false, rel: Object.fromEntries(L.stations.map(s => [s.id, 100])), broken: {}, lastGame: {} });
    this.money = Math.max(L.money, Math.min(money || 0, L.money + 10000)); this.npcs = []; this.items = []; for (const p of this.players.values()) Object.assign(p, { holding: 0, seat: null, down: 0, fix: null, x: L.spawn[0], y: 0, z: L.spawn[1] }); this.clearFloor(); for (const [kind, x, z] of L.spawns) this.addItem(kind, x, z); this.active = null; this.offer(); this.dirty = true; this.mark();
  }
  get heat() { return this.L.dev ? this.tryHeat || 3 :  this.L.heat[Math.max(0, Math.min(DAYS, this.day) - 1)] || this.L.heat[0]; }
  startLevel() { this.save = { money: this.money, upgrades: { ...this.upgrades } }; this.day = 0; this.failed = false; this.run = { missed: 0, shipped: 0 }; this.startDay(); }
  clearFloor() {
    this.orders = []; this.benches = this.L.benches.map(b => ({ ...b, parts: [], order: 0 })); this.prog = {}; this.jobs = {}; this.games = {}; for (const p of this.players.values()) p.fix = null; this.bugs = []; this.event = null; this.npcs = this.npcs.filter(n => STAFF.includes(n.kind));
    for (const p of this.players.values()) if (['part', 'box'].includes(this.held(p)?.kind)) p.holding = 0;
    this.items = this.items.filter(i => i.kind !== 'part' && i.kind !== 'box');
  }
  id() { return this.nextId++; }
  addItem(kind, x, z, y = 0) { const i = { id: this.id(), kind, bug: 0, safe: this.clock() + S.BUG_LOOT.wait, x, y, z, vx: 0, vy: 0, vz: 0, home: [x, z], holder: 0, thrower: 0, live: false }; this.items.push(i); return i; }

  // ---------- networking ----------
  send(p, m) { if (p.ws.readyState === 1) p.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); }
  cast(m, not) { const s = JSON.stringify(m); for (const p of this.players.values()) if (p !== not) this.send(p, s); }
  feed(text, tone = '') { this.cast({ t: 'feed', text, tone }); }
  fx(kind, x, z, extra = {}) { this.cast({ t: 'fx', kind, x: r2(x), z: r2(z), ...extra }); }

  // Somebody whose connection dropped, or who is still here as a ghost. last: an older key, only good for people who really left
  find(key, last) { const ok = k => typeof k === 'string' && k.length > 7; if (!ok(key)) return null; const p = [...this.players.values()].find(p => p.key === key); return p ? { live: p } : this.away.has(key) ? { key } : ok(last) && this.away.has(last) ? { key: last } : null; }
  rejoin(ws, name, look, key, f) {
    if (f.live) { this.leave(f.live, true); f = { key }; } const a = this.away.get(f.key); this.away.delete(f.key); const p = this.join(ws, name, look, key, a); return p;
  }
  join(ws, name, look, key, was) {
    clearTimeout(this.reaper); if (this.pausedAt != null) { this.skew += this.base() - this.pausedAt; this.pausedAt = null; this.last = this.clock(); }
    const p = { ws, id: this.id(), name, role: 'dev', look: S.cleanLook(look), x: this.L.spawn[0] + rnd(-1.5, 1.5), y: 0, z: this.L.spawn[1] + rnd(-.8, .8), ry: Math.PI, anim: 0, seat: null, down: 0, safe: 0, coffee: 0, yell: 0, cd: 0, lastWork: 0, holding: 0, swing: 0, ready: false, voice: false, credit: {}, stats: {} };
    p.key = typeof key === 'string' ? key.slice(0, 40) : null; const same = was && was.began === this.began && was.level === this.level;
    if (was) { p.id = was.id; p.role = was.role; if (was.level === this.level && was.y > -.5 && !pitAt(this.L, was.x, was.z)) Object.assign(p, { x: was.x, z: was.z, ry: was.ry }); if (same) Object.assign(p, { credit: was.credit, ready: was.ready, coffee: was.coffee, yell: was.yell, cd: was.cd }); p.safe = this.clock() + 3000; p.bugged = p.safe; }
    this.players.set(p.id, p);
    this.send(p, { t: 'hi', id: p.id, code: this.code, x: p.x, z: p.z, r: p.ry, back: !!was }); this.send(p, { t: 'save', save: this.point });
    this.send(p, { t: 'shelf', shelf: this.shelf });
    for (const i of this.items) if (i.kind === 'box') this.send(p, { t: 'box', id: i.id, title: i.title, cover: i.cover });
    this.send(p, this.state());   // the browser needs this before it can show results
    if (this.result) this.send(p, { t: 'result', result: this.result, late: true });
    if (was) {
      this.cast({ t: 'back', id: p.id }, p); this.feed(`${name} is back. ${pick(['Nobody noticed.', 'Their chair was still warm.', 'Their lunch is gone.', 'They missed three meetings and nothing else.'])}`);
      if (same && this.phase === 'crunch') { const n = this.players.size; this.rent = Math.max(this.rent, Math.min(was.rent, RULES.rent(this.heat, n, partsOn(this.L, this.day).length))); }
      const i = same && this.items.find(i => i.id === was.item); if (i && !i.holder && !i.bug) { Object.assign(i, { holder: p.id, tray: 0, live: false, vx: 0, vy: 0, vz: 0 }); p.holding = i.id; }
      if (same && was.seat && !p.holding && !this.jobs[was.seat] && !this.broken[was.seat] && ![...this.players.values()].some(q => q.seat === was.seat)) this.message(p, { t: 'seat', id: was.seat });
    } else this.feed(`${name} has joined as a developer. HR has been notified.`);
    this.dirty = true;
    return p;
  }
  leave(p, quiet) {
    if (this.players.get(p.id) !== p) return;
    if (p.key) { this.away.set(p.key, { id: p.id, x: p.x, y: p.y, z: p.z, ry: p.ry, role: p.role, seat: p.seat, item: p.holding, credit: p.credit, ready: p.ready, coffee: p.coffee, yell: p.yell, cd: p.cd, level: this.level, began: this.began, rent: this.rent }); while (this.away.size > 24) this.away.delete(this.away.keys().next().value); }
    this.drop(p); const n = this.players.size; this.players.delete(p.id); this.dirty = true;
    if (this.phase === 'crunch' && n > 1) this.rent = Math.min(this.rent, RULES.rent(this.heat, n - 1, partsOn(this.L, this.day).length));   // nobody pays for a quitter
    if (quiet) return; this.feed(`${p.name} left to pursue other opportunities.`);
    this.allReady(this.clock());
    if (!this.players.size) this.pausedAt = this.base(); if (!this.players.size) this.reaper = setTimeout(() => { clearInterval(this.timer); this.onEmpty(); }, 15 * 60000);
  }
  state() {
    const now = this.clock();
    return {
      t: 'st', phase: this.phase, left: Math.max(0, this.ends - now), studio: this.studio, money: Math.round(this.money), now, level: this.level, unlocked: this.unlocked, stars: this.stars, failed: this.failed, heat: this.heat, dares: this.dares, dare: this.dare, active: this.active, day: this.day, rent: this.rent, shipped: this.shipped, streak: this.streak,
      upgrades: this.upgrades, event: this.event && { kind: this.event.kind, hp: Math.round(this.event.hp), left: this.event.ends - now }, bugs: this.bugs.length,
      rel: Object.fromEntries(Object.entries(this.rel).map(([k, v]) => [k, Math.round(v)])), broken: Object.keys(this.broken), fixing: [...this.players.values()].filter(p => p.fix).map(p => p.fix.id),
      orders: this.orders.map(o => ({ id: o.id, title: o.title, about: o.about, need: o.need, left: o.ends - now, wait: o.wait, pay: o.pay })),
      benches: this.benches.map(b => ({ id: b.id, parts: b.parts.map(p => p.track), order: b.order, done: this.done(b) })), prog: Object.fromEntries(Object.entries(this.prog).map(([k, v]) => [k, r2(v.p)])), jobs: Object.fromEntries(Object.entries(this.jobs).map(([k, j]) => [k, { track: j.track, left: Math.round(j.left), total: Math.round(j.total) }])), trays: Object.fromEntries(this.items.filter(i => i.tray && !i.holder).map(i => [i.tray, i.track])), ready: this.items.filter(i => i.tray && !i.holder).map(i => i.track),
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, role: p.role, look: p.look, seat: p.seat, ready: p.ready, voice: p.voice, coffee: Math.max(0, p.coffee - now), yell: Math.max(0, p.yell - now), paint: p.paint > now ? p.paintC : null })),
    };
  }

  message(p, m) {
    const now = this.clock(), near = (s, extra = 1.2) => Math.hypot(p.x - s.x, p.z - s.z) < s.r + extra;
    switch (m.t) {
      case 'm':
        p.x = num(m.x, -this.L.room.x, this.L.room.x); p.z = num(m.z, -this.L.room.z, this.L.room.z); p.y = num(m.y, -12, 14); p.ry = num(m.r, -99, 99); p.anim = num(m.a, 0, 9) | 0;
        return;
      case 'stare': return this.stared(p, m.id, now);
      case 'chat': {
        const text = String(m.text || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, 90);
        if (text && now - (p.lastChat || 0) > 400) { p.lastChat = now; this.cast({ t: 'chat', id: p.id, name: p.name, text }); if (/^dev.?room[.!]*$/i.test(text) && this.phase === 'lobby') { if (this.L.dev) this.setLevel(this.home || 0, this.cash); else { this.setLevel('dev'); this.feed(`${p.name} went to test some things.`); } return; }
        if (/^no.?clip[.!]*$/i.test(text) && this.phase === 'lobby' && this.level !== SECRET) { this.unlocked = SECRET; this.feed(`${p.name} leaned on the wrong wall.`, 'bad'); this.setLevel(SECRET, this.cash); } }
        return;
      }
      case 'voice': p.voice = !!m.on; this.dirty = true; return;
      case 'sig': { const o = this.players.get(m.to); if (o && o !== p) this.send(o, { t: 'sig', from: p.id, d: m.d }); return; }
      case 'look': if (now - (p.lastLook || 0) > 60) { p.lastLook = now; p.look = S.cleanLook(m.look); this.dirty = true; } return;
      case 'start': if (this.L.dev) this.setLevel(this.home || 0, this.cash); else if (this.phase === 'lobby') this.startLevel(); return;
      case 'heat': if (this.L.dev && Number.isInteger(m.n)) { this.tryHeat = num(m.n, 1, 6); this.dirty = true; } return;
      case 'level': if (this.phase === 'lobby' && Number.isInteger(m.n) && m.n >= 0 && m.n <= this.unlocked && m.n !== this.level) { this.setLevel(m.n, this.cash); this.feed(`${p.name} moved the company to ${this.L.name}.`); } return;
      case 'fell': {
        const pit = pitAt(this.L, p.x, p.z); if (!pit || p.y > -1 || p.fell > now) return; p.fell = now + 1500; const i = this.upgrades.vest ? null : this.held(p); if (i) p.holding = 0; p.seat = null; p.fix = null; p.down = now + 1700; p.safe = now + 4200; p.bugged = now + 5000; if (i) { i.holder = 0; this.lose(i, pit); }
        this.credit(p, 'falls', 1); this.cast({ t: 'fell', id: p.id, look: pit.look, x: r2(p.x), z: r2(p.z) }); this.feed(`${p.name} ${pick(FALLS[pit.look])}`, 'bad'); this.dirty = true; return;
      }
      case 'ready': if (this.phase === 'launch') { p.ready = true; this.dirty = true; this.allReady(now); } return;
      case 'buy': return this.buy(p, m.id);
      case 'dare': if ((this.phase === 'lobby' || (this.phase === 'launch' && !this.result?.broke && !this.result?.won)) && (m.id === null || this.dares.includes(m.id)) && m.id !== this.dare) { this.dare = m.id; const D = S.DARES[m.id]; this.feed(D ? `${p.name} dared everyone: ${D.name}. +${Math.round(D.bonus * 100)}% pay.` : `${p.name} chickened out of the dare.`, D ? 'good' : ''); this.dirty = true; } return;
      case 'sell': { const n = S.geese(this.upgrades); if (m.id !== 'goose' || !n || this.phase !== 'launch') return; if (n > 1) this.upgrades.goose = n - 1; else delete this.upgrades.goose; this.staff(); this.fx('honk', this.L.spawn[0], this.L.spawn[1]); this.feed(`${p.name} let a goose go. ${pick(['It did not look back.', 'It kept its lanyard.', 'It will write a book about this.', 'It took a chair.'])} No refund.`); if (this.result?.won) this.mark(); this.dirty = true; return; }
      case 'seat': {
        const s = this.L.stations.find(s => s.id === m.id);
        if (!s || p.down > now || p.seat) return;
        if ([...this.players.values()].some(q => q.seat === s.id)) return this.send(p, { t: 'no', msg: 'Somebody is already pretending to work there.' });
        if (this.broken[s.id]) return this.send(p, { t: 'no', msg: 'It has crashed. Find the wrench and hold E here to fix it.' });
        if (this.jobs[s.id]) return this.send(p, { t: 'no', msg: `Still compiling, ${Math.ceil(this.jobs[s.id].left / 1000)} seconds. Go make something else.` });
        if (dist(p, { x: s.x, z: s.z }) > 4.5) return;
        this.drop(p); p.seat = s.id; p.role = S.roleFor(s.kind); p.lastWork = now; // the desk keeps its mini game, whoever sits down, until the part is finished
        let n; if (this.phase === 'crunch') { n = this.games[s.id] ??= pick(Array.from({ length: S.DESK_GAMES }, (_, i) => i).filter(i => i !== this.lastGame[s.id])); this.lastGame[s.id] = n; }
        if (this.L.dev) n = +s.id.at(-1) - 1;   // here every desk has its own game
        this.send(p, { t: 'seat', id: s.id, n }); this.dirty = true; return;
      }
      case 'unseat': p.seat = null; this.dirty = true; return;
      case 'work': return this.work(p, m, now);
      case 'grab': {
        const i = this.items.find(i => i.id === m.id);
        if (!i || i.holder || p.holding || p.seat || p.down > now || dist(p, i) > 3) return;
        if (i.bug) { const b = this.bugs.find(b => b.id === i.bug); this.unload(b); if (b) b.run = now + 1500; this.fx('bugmad', i.x, i.z, { p: 1.3 }); }
        i.holder = p.id; i.tray = 0; i.live = false; p.holding = i.id; this.dirty = true; return;
      }
      case 'drop': return this.drop(p);
      case 'bump': return this.bump(p, this.players.get(m.id), now);
      case 'throw': return this.throwItem(p, m);
      case 'bonk': return this.bonk(p, now);
      case 'ability': return this.ability(p, now);
      case 'emote': if (now - (p.lastEmote || 0) > 500) { p.lastEmote = now; this.cast({ t: 'emote', id: p.id, n: num(m.n, 0, 3) | 0 }); } return;
      case 'coffee':
        if (!near(this.L.spots.coffee) || p.holding || p.seat) return;
        { const cups = this.items.filter(i => i.kind === 'coffee'); if (cups.length >= 6) { const c = cups.find(c => !c.holder); if (!c) return; this.remove(c); } }
        { const c = this.addItem('coffee', p.x, p.z); c.holder = p.id; p.holding = c.id; c.qa = p.role === 'qa'; this.fx('pour', this.L.spots.coffee.x, this.L.spots.coffee.z); this.dirty = true; } return;
      case 'give': {
        const i = this.items.find(i => i.id === p.holding); if (!i || i.kind !== 'coffee') return;
        const o = this.players.get(m.id) || p; if (o !== p && dist(o, p) > 3.5) return;
        this.remove(i); p.holding = 0;
        o.coffee = now + (this.upgrades.espresso ? 50000 : 25000) * (i.qa ? 1.4 : 1);
        if (o !== p) this.credit(p, 'coffee', 1);
        this.fx('sip', o.x, o.z); this.feed(o === p ? `${p.name} drank the coffee alone, in silence.` : `${p.name} gave ${o.name} a coffee. ${o.name} can hear colors.`, 'good'); this.dirty = true; return;
      }
      case 'spray': {
        const i = this.items.find(i => i.id === p.holding); if (!i || i.kind !== 'extinguisher' || now - (p.lastSpray || 0) < 350) return;
        p.lastSpray = now; this.cast({ t: 'spray', id: p.id });
        if (this.event?.kind === 'fire' && near(this.L.spots.server, 0.8)) { this.event.hp -= 17; this.dirty = true; if (this.event.hp <= 0) this.endEvent(`${p.name} put out the fire. The servers are now merely damp.`, 'good'); }
        for (const o of this.players.values()) if (o !== p && this.inFront(p, o, 3)) this.knock(o, Math.sin(p.ry) * 5, Math.cos(p.ry) * 5, 700, p);
        return;
      }
      case 'breaker': if (this.event?.kind === 'outage' && near(this.L.spots.breaker)) this.endEvent(`${p.name} rewired the breaker. Nobody checked which wire was which.`, 'good'); return;
      case 'fix': {
        const s = this.L.stations.find(s => s.id === m.id), i = this.held(p); if (!m.on) { p.fix = null; this.dirty = true; return; }
        if (!s || i?.kind !== 'wrench' || p.seat || p.down > now || Math.hypot(p.x - s.x, p.z - s.z) > 3.4 || (!this.broken[s.id] && this.rel[s.id] > 95)) return;
        p.fix = { id: s.id, start: now, tick: 0 }; this.dirty = true; return;
      }
      case 'bench': return this.useBench(p, this.benches[m.id], near);
      case 'ship': { const i = this.held(p); if (i?.kind === 'box' && near(this.L.spots.button, 1)) this.deliver(i, p); return; }
    }
  }
  allReady(now) { if (this.phase === 'launch' && this.players.size && [...this.players.values()].every(q => q.ready)) this.ends = Math.min(this.ends, now + 300); }
  credit(p, k, n) { p.credit[k] = (p.credit[k] || 0) + n; }

  // ---------- junk ----------
  // Something went into a pit. Parts and games are gone; the furniture always finds its way back.
  lose(i, pit) {
    this.fx(pit?.look === 'lava' ? 'burn' : 'plop', i.x, i.z); if (i.kind === 'part' || i.kind === 'box') { this.feed(`A ${i.kind === 'box' ? 'finished game' : TRACKS[i.track].item.toLowerCase()} ${pit?.look === 'lava' ? 'burned up' : 'sank'}. ${pick(['It had potential.', 'It floats in our hearts.', 'Write it off.'])}`, 'bad'); this.remove(i); } else if (i.kind === 'coffee') this.remove(i);
    else Object.assign(i, { x: i.home[0], z: i.home[1], y: 5, vx: 0, vy: -.1, vz: 0, holder: 0, live: false }); this.dirty = true;
  }
  remove(i) { this.items = this.items.filter(x => x !== i); }
  held(p) { return this.items.find(i => i.id === p.holding); }
  drop(p, vx = 0, vz = 0) {
    const i = this.held(p); p.holding = 0; if (!i) return;
    i.holder = 0; i.safe = this.clock() + S.BUG_LOOT.wait; i.x = p.x + Math.sin(p.ry) * .8; i.z = p.z + Math.cos(p.ry) * .8; i.y = p.y + 1; i.vx = vx; i.vz = vz; i.vy = 1; i.live = false; this.dirty = true;
  }
  throwItem(p, m) {
    const i = this.held(p); if (!i) return;
    const a = num(m.r, -99, 99), up = num(m.up, -.6, 1), k = 15 / Math.sqrt(ITEMS[i.kind].mass);
    p.holding = 0; Object.assign(i, { holder: 0, safe: this.clock() + S.BUG_LOOT.wait, x: p.x + Math.sin(a) * .7, z: p.z + Math.cos(a) * .7, y: p.y + 1.5, vx: Math.sin(a) * k, vz: Math.cos(a) * k, vy: 3 + up * 7, live: true, thrower: p.id });
    this.assist(p, i, a);
    this.credit(p, 'throws', 1); this.fx('throw', p.x, p.z); this.dirty = true;
  }
  // Parts and finished games curve kindly toward a sensible target near where you aimed.
  assist(p, i, a) {
    if (i.kind !== 'part' && i.kind !== 'box') return;
    const T = [...this.players.values()].filter(o => o !== p && !o.seat && !o.holding).map(o => [o, o.y + 1.1]);
    if (i.kind === 'part') T.push(...this.benches.filter(b => b.parts.length < 6).map(b => [b, 1.25])); else T.push([this.L.spots.button, 1.5]);
    const best = T.map(([o, y]) => { const d = dist(o, p), g = Math.atan2(o.x - p.x, o.z - p.z) - a; return { o, y, d, off: Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) }; }).filter(c => c.d > 1.2 && c.d < 14 && c.off < .32 && sees(this.L, p.x, p.z, c.o.x, c.o.z)).sort((x, y) => x.off * x.d - y.off * y.d)[0];
    if (!best) return; const t = Math.max(.3, best.d / 13); i.vx = (best.o.x - i.x) / t; i.vz = (best.o.z - i.z) / t; i.vy = (best.y - i.y) / t + S.gravity(this.active) / 2 * t;
  }
  physics(dt) {
    const T = this.clock(), tip = swayAt(this.L, T);
    for (const i of [...this.items]) {
      if (i.holder) { const p = this.players.get(i.holder); if (!p) { i.holder = 0; continue; } i.x = p.x; i.y = p.y; i.z = p.z; continue; }
      if (i.tray) continue;
      if (i.bug) { const b = this.bugs.find(b => b.id === i.bug); if (b) { i.x = b.x; i.z = b.z; i.y = .5 * b.s; continue; } i.bug = 0; }
      if (i.y < -4) { this.lose(i, pitAt(this.L, i.x, i.z)); continue; }
      if (i.y <= .06 && !i.vy) { // the floor itself may move things
        const c = carry(this.L, i.x, i.z, T); if (c) { i.x += c.x * dt; i.z += c.z * dt; collide(this.L, i, ITEMS[i.kind].r); if (c.belt && i.kind === 'box' && dist(i, this.L.spots.button) < 1.9 && this.deliver(i, this.players.get(i.thrower), true)) continue; } else if (Math.abs(tip) > .4 && this.L.sway) { i.z += tip * 1.5 * dt / Math.sqrt(ITEMS[i.kind].mass); collide(this.L, i, ITEMS[i.kind].r); }
        if (floorAt(this.L, i.x, i.z, .3, T) < 0) i.vy = -.5;
      }
      if (!i.vx && !i.vz && !i.vy && i.y <= 0 && i.y > -.5) continue;
      const r = ITEMS[i.kind].r;
      i.vy -= S.gravity(this.active) * dt; i.y += i.vy * dt; const hop = this.L.halls ? Math.ceil(Math.hypot(i.vx, i.vz) * dt / .25) || 1 : 1; for (let k = 0; k < hop; k++) { i.x += i.vx * dt / hop; i.z += i.vz * dt / hop; if (hop < 2) break; const x = i.x, z = i.z; collide(this.L, i, r); if (Math.abs(i.x - x) > .001) { i.vx *= -.4; break; } if (Math.abs(i.z - z) > .001) { i.vz *= -.4; break; } }
      const sp = Math.hypot(i.vx, i.vz);
      if (i.live && sp > 4) {
        for (const p of this.players.values()) if (p.id !== i.thrower && Math.hypot(p.x - i.x, p.z - i.z) < r + .55 && i.y < p.y + 2.1 && i.y > p.y - .3) {
          const by = this.players.get(i.thrower);
          if ((i.kind === 'part' || i.kind === 'box') && !p.holding && !p.seat && p.down < this.clock()) { Object.assign(i, { holder: p.id, live: false, vx: 0, vy: 0, vz: 0 }); p.holding = i.id; this.fx('catch', p.x, p.z); this.dirty = true; break; }
          if (this.knock(p, i.vx * .6, i.vz * .6, ITEMS[i.kind].ko, by)) { if (by) { this.credit(by, 'bonks', 1); this.feed(`${by.name} hit ${p.name} with a ${i.kind === 'coffee' ? 'hot coffee' : i.kind === 'part' ? TRACKS[i.track].item.toLowerCase() : i.kind === 'box' ? 'finished game' : i.kind}.`); } }
          i.vx *= -.3; i.vz *= -.3; i.live = false; if (i.kind === 'coffee') { this.fx('splash', i.x, i.z); this.remove(i); } break;
        }
        if (i.holder) continue;
        if (i.kind === 'part') { const b = this.benches.find(b => Math.abs(b.x - i.x) < 1.5 && Math.abs(b.z - i.z) < 1 && i.y < 2.6); if (b && this.place(i, b, this.players.get(i.thrower))) continue; }
        if (i.kind === 'box' && dist(i, this.L.spots.button) < 1.3 && i.y < 3 && this.deliver(i, this.players.get(i.thrower), true)) continue;
        for (const b of [...this.bugs]) if (Math.hypot(b.x - i.x, b.z - i.z) < r + .5 && i.y < 1) this.squash(b, this.players.get(i.thrower));
        for (const n of this.npcs) if (Math.hypot(n.x - i.x, n.z - i.z) < r + .6 && i.y < 2 && i.live) { i.live = false; this.hitNpc(n, this.players.get(i.thrower)); i.vx *= -.3; i.vz *= -.3; }
      }
      const before = { x: i.x, z: i.z }, fl = floorAt(this.L, i.x, i.z, i.y + .3, T);
      if (i.y <= fl) { i.y = fl; if (i.vy < -3) this.fx('thud', i.x, i.z); i.vy = i.vy < -2 ? -i.vy * .35 : 0; { const g = this.is('ice') || slick(this.L, i.x, i.z) ? .93 : .62; i.vx *= g; i.vz *= g; } if (sp < .6) { i.vx = i.vz = 0; i.live = false; } if (i.kind === 'coffee' && i.live) { this.fx('splash', i.x, i.z); this.remove(i); continue; } }
      collide(this.L, i, r);
      if (Math.abs(i.x - before.x) > .001) i.vx *= -.5; if (Math.abs(i.z - before.z) > .001) i.vz *= -.5;
      if (i.y > fl && !i.vy) i.vy = -.01;
    }
  }

  // ---------- violence ----------
  inFront(p, o, range) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); return d < range && (d < .7 || (dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) / d > .35); }
  knock(p, vx, vz, ms, by) {
    const now = this.clock(); if (p.safe > now) return false; if (this.upgrades.hats) ms = Math.round(ms * .55);
    p.down = now + ms; p.safe = now + ms + 1300; p.seat = null; p.fix = null; this.drop(p, vx * .5, vz * .5); this.credit(p, 'floor', 1);
    this.cast({ t: 'kd', id: p.id, vx: r2(vx), vz: r2(vz), ms }); this.dirty = true; return true;
  }
  // Whatever they hold pops out of their hands, roughly in direction (nx, nz).
  fumble(p, nx, nz) { const i = this.held(p), side = rnd(-2.5, 2.5); this.drop(p); if (i) Object.assign(i, { x: p.x + nx * .3, z: p.z + nz * .3, vx: nx * 2 - nz * side, vz: nz * 2 + nx * side, vy: 5 }); }
  pitch(b) { return r2(Math.max(.45, Math.min(1.5, 1.05 / b.s ** .75))); }   // little bugs squeak, big ones honk
  // A bug headbutts someone's shins, then scuttles off giggling.
  bugBump(b, p, now) {
    const d = dist(b, p) || 1, nx = (p.x - b.x) / d, nz = (p.z - b.z) / d, had = p.holding; p.bugged = now + S.BUG_REST; b.mad = 0; b.run = now + 1600; b.a = Math.atan2(-nx, -nz) + rnd(-.6, .6); this.credit(p, 'bugged', 1); if (!b.k.down || !this.knock(p, nx * b.k.shove, nz * b.k.shove, b.k.down)) this.fumble(p, nx, nz);
    this.cast({ t: 'bugbump', id: p.id, bug: b.id, x: r2(b.x), z: r2(b.z), nx: r2(nx), nz: r2(nz), v: b.k.shove, p: this.pitch(b) }); if (had && Math.random() < .3) this.feed(pick([`A bug headbutted ${p.name}. It has been marked "won't fix".`, `${p.name} was bullied by a typo.`, `A bug took out ${p.name}'s shins. It felt nothing.`])); this.dirty = true;
  }
  // Two people ran into each other: both bounce off. Nobody drops anything.
  bump(a, b, now) {
    if (!b || a === b || a.seat || b.seat || a.down > now || b.down > now || a.bumped > now || b.bumped > now || Math.abs(a.y - b.y) > 1.5) return;
    const d = dist(a, b); if (d > 2) return; const nx = d > .01 ? (b.x - a.x) / d : 1, nz = d > .01 ? (b.z - a.z) / d : 0;
    a.bumped = b.bumped = now + S.BUMP_REST; this.credit(a, 'bumps', 1); this.cast({ t: 'bump', a: a.id, b: b.id, x: r2((a.x + b.x) / 2), z: r2((a.z + b.z) / 2), nx: r2(nx), nz: r2(nz) });
  }
  bonk(p, now) {
    if (now - p.swing < 380 || p.down > now || p.seat) return; p.swing = now;
    this.cast({ t: 'swing', id: p.id }, p);
    for (const b of [...this.bugs]) if (this.inFront(p, b, 2.2 + b.s * .35)) { if (++b.hits >= b.k.hits) this.squash(b, p); else { this.fx('hit', b.x, b.z); b.mad = 0; b.run = now + 900; b.a = p.ry; } }
    for (const n of [...this.npcs]) if (this.inFront(p, n, 2.4)) this.hitNpc(n, p);
    for (const o of this.players.values()) if (o !== p && this.inFront(p, o, 2.1) && sees(this.L, p.x, p.z, o.x, o.z) && Math.abs(o.y - p.y) < 1.6) {
      if (this.knock(o, Math.sin(p.ry) * 8, Math.cos(p.ry) * 8, 1100, p)) { this.credit(p, 'bonks', 1); this.fx('bonk', o.x, o.z); if (Math.random() < .35) this.feed(pick([`${p.name} gave ${o.name} some feedback.`, `${o.name} was realigned by ${p.name}.`, `${p.name} and ${o.name} are circling back.`])); }
    }
    if (this.upgrades.slap) for (const s of this.L.stations) { const j = this.jobs[s.id]; if (!j || !this.inFront(p, s, 2.8)) continue; if ((j.slaps = (j.slaps || 0) + 1) <= S.SLAPS) { j.left -= 1000; this.wear(s, S.WEAR.slap); this.fx('slap', s.x, s.z); } else this.fx('slapped', s.x, s.z); this.dirty = true; break; }
    if (this.event?.kind === 'printer' && Math.hypot(p.x - this.L.spots.printer.x, p.z - this.L.spots.printer.z) < 2.9) { this.event.hp -= 14; this.fx('bonk', this.L.spots.printer.x, this.L.spots.printer.z); this.dirty = true; if (this.event.hp <= 0) this.endEvent('The printer has been defeated. It will remember this.', 'good'); }
  }
  hitNpc(n, by) {
    if (n.kind === 'smile') return; const now = this.clock(); if (n.hurt > now) return; n.hurt = now + 700; this.fx('bonk', n.x, n.z);
    if (n.kind === 'raccoon') { if (++n.hits >= 3) { this.npcs = this.npcs.filter(x => x !== n); if (n.loot) { const i = this.addItem('part', n.x, n.z, 1); Object.assign(i, n.loot); } this.endEvent(n.loot ? `The raccoon dropped the ${TRACKS[n.loot.track].item.toLowerCase()}. It is sticky now.` : 'The raccoon left. It had better offers.', 'good'); } else this.feed('The raccoon says something you cannot repeat.'); }
    if (n.kind === 'investor') { n.hits++; if (by) this.feed(`${by.name} bonked the investor. In front of everyone.`, 'bad'); }
    if (n.kind === 'wires') { n.hits++; if (n.hits >= 3) { n.hits = 0; n.flee = now + 4500; n.rest = 0; n.at = n.goalAt ?? n.at; const h = this.L.halls, far = k => Math.min(...[...this.players.values()].map(p => dist(p, h[k]))); n.from = -1; n.goalAt = [n.at, ...h[n.at].to].sort((a, b) => far(b) - far(a))[0]; if (by) this.credit(by, 'tangled', 1); this.feed(`${by?.name || 'Somebody'} yanked a plug. The cables are leaving in a huff.`, 'good'); } }
    if (n.kind === 'robot') { n.dizzy = now + 4000; if (by) this.feed(pick([`${by.name} bonked the Squashbot. It has logged this.`, `The Squashbot asks ${by.name} to stop resisting.`, `${by.name} hit the robot. Error: feelings.`])); }
    if (n.kind === 'goose') { n.angry = now + 8000; n.target = by?.id; }
  }
  // A bug lets go of the part it was carrying
  unload(b) { const i = b?.loot && this.items.find(i => i.id === b.loot); if (b) b.loot = 0; if (i) Object.assign(i, { bug: 0, vx: rnd(-1.5, 1.5), vz: rnd(-1.5, 1.5), vy: 4, safe: this.clock() + S.BUG_LOOT.wait }); }
  squash(b, by) { this.unload(b); this.bugs = this.bugs.filter(x => x !== b); this.fx('squish', b.x, b.z); if (by) this.credit(by, 'squash', 1); this.dirty = true; }
  spawnBug(x, z) {
    if (this.bugs.length >= 16 || this.phase !== 'crunch') return;
    const kinds = S.BUG_SIZES.filter(k => (k.day || 1) <= this.heat); let roll = Math.random() * kinds.reduce((a, k) => a + k.odds, 0); const k = kinds.find(k => (roll -= k.odds) < 0) || kinds[0];
    if (k.down) this.feed('A huge bug has crawled out of the legacy code.', 'bad');
    const at = openSpot(this.L); this.bugs.push({ k, s: r2(rnd(...k.size)), id: this.id(), x: x ?? at.x, z: z ?? at.z, a: rnd(0, 6.28), hits: 0, run: 0 }); this.dirty = true;
  }
  // Forklifts, pianos, boulders and boxing gloves
  hazards(now) {
    const hit = (p, dx, dz, ms, why) => { if (p.seat || p.down > now || p.y > 1.3 || p.y < -.4 || !this.knock(p, dx, dz, ms)) return; if (Math.random() < .6) this.feed(`${p.name} ${pick(CARTS[why])}`); this.fx('bonk', p.x, p.z); };
    for (const c of this.L.carts) { const q = cartAt(c, now); for (const p of this.players.values()) if (Math.hypot(p.x - q.x, p.z - q.z) < c.r + .45) { const side = (p.x - q.x) * -q.dz + (p.z - q.z) * q.dx > 0 ? 1 : -1; hit(p, q.dx * 7 - q.dz * side * 5, q.dz * 7 + q.dx * side * 5, 1300, c.kind); } for (const b of [...this.bugs]) if (Math.hypot(b.x - q.x, b.z - q.z) < c.r + .2) this.squash(b); }
    for (const g of this.L.gloves) { const q = gloveAt(g, now); if (!q.hit && q.reach < .9) continue; for (const p of this.players.values()) { const a = (p.x - g.x) * g.dir[0] + (p.z - g.z) * g.dir[1], o = Math.abs((p.x - g.x) * g.dir[1] - (p.z - g.z) * g.dir[0]); if (o < .95 && a > -.2 && a < g.len * q.reach + .6) hit(p, g.dir[0] * 13, g.dir[1] * 13, 1100, 'glove'); } }
  }
  ability(p, now) {
    if (p.cd > now || p.down > now) return;
    p.cd = now + ROLES[p.role].cd * 1000; this.send(p, { t: 'cd', ms: ROLES[p.role].cd * 1000 });
    const around = r => [...this.players.values()].filter(o => o !== p && dist(o, p) < r);
    this.cast({ t: 'ability', id: p.id, role: p.role, x: r2(p.x), z: r2(p.z) });
    if (p.role === 'producer') { for (const o of [p, ...around(9)]) o.yell = now + 10000; }
    if (p.role === 'programmer') { for (const b of this.bugs.filter(b => dist(b, p) < 7)) this.squash(b, p); }
    if (p.role === 'artist') { const c = pick(S.PALETTE.slice(2, 9)); for (const o of around(5)) { o.paint = now + 25000; o.paintC = c; } for (const i of this.items) if (i.kind === 'part' && dist(i, p) < 5) i.q = 1; }
    if (p.role === 'sound') { for (const o of around(5.5)) { const d = dist(o, p) || 1; this.knock(o, (o.x - p.x) / d * 11, (o.z - p.z) / d * 11, 1200, p) && this.credit(p, 'bonks', 1); } for (const b of this.bugs) if (dist(b, p) < 6) b.stun = now + 6000; for (const n of [...this.npcs]) if (n.kind === 'raccoon' && dist(n, p) < 7) { n.hits = 2; n.hurt = 0; this.hitNpc(n, p); } }
    if (p.role === 'pr') { for (const o of this.orders) { o.ends = Math.min(o.ends + 12000, now + o.wait); } this.feed(`PRESS RELEASE: ${pick(['"Our game has graphics now."', '"We are listening to players and disagreeing."', '"It is not a delay, it is a journey."', '"The rumors about the soup are false."', '"Pre-order now to receive a pre-order."'])}`, 'good'); }
    if (p.role === 'qa' || p.role === 'dev') { p.dive = now + 600; }
    this.dirty = true;
  }

  // ---------- orders ----------
  startDay() {
    const now = this.clock(); this.clearFloor(); this.day++; const n = Math.max(1, this.players.size), parts = partsOn(this.L, this.day); this.result = null; this.phase = 'crunch'; this.began = now; this.ends = now + RULES.dayMs(this.heat);
    this.rent = RULES.rent(this.heat, n, parts.length); this.streak = 0; this.today = { earned: 0, missed: 0, games: [], dare: 0, early: 0 }; this.closing = false; this.lastGone = ''; this.nextOrder = now + 1500; this.nextBug = now + 20000; this.nextEvent = now + RULES.disaster(this.heat) * .6;
    this.active = this.dare; this.lastDare = this.dare || this.lastDare; this.dare = null; this.nextSwap = now + S.SWAP; this.swapTold = false; if (this.is('chaos')) this.nextEvent = now + RULES.disaster(this.heat) * .25;
    this.staff();
    this.wake(now); if (this.day > 1 && this.upgrades.crew) this.feed('The night crew was here. Every desk is at 90% or better.', 'good'); else if (this.day === 4) this.feed('The desks sound tired this morning. Keep the wrench handy.', 'bad'); else if (this.day === 5) this.feed('Final day, and every desk is hanging on by a screw. Somebody hold the wrench.', 'bad');
    for (const p of this.players.values()) { p.seat = null; p.ready = false; p.credit = {}; }
    this.cast({ t: 'day', day: this.day, rent: this.rent, name: this.L.name, dare: this.active, fresh: this.day > 1 ? parts.filter(k => this.L.parts[k] === this.day) : [] }); this.dirty = true;
  }
  // As many geese and robots on the floor as the company owns
  staff() {
    for (const [kind, want] of [['goose', S.geese(this.upgrades) + (this.is('geese') && this.phase === 'crunch' ? S.VISITORS : 0)], ['robot', this.upgrades.robot ? 1 : 0]]) { const have = this.npcs.filter(n => n.kind === kind); for (const n of have.slice(want)) this.npcs = this.npcs.filter(o => o !== n); for (let i = have.length; i < want; i++) this.npcs.push({ id: this.id(), kind, x: this.L.spawn[0] + (kind === 'robot' ? -2 : 2) + (i ? rnd(-.8, .8) : 0), z: this.L.spawn[1] + (i ? rnd(-.8, .8) : 0), a: 0, hits: 0 }); }
  }
  spawnOrder() {
    const h = this.heat, n = Math.max(1, this.players.size), have = partsOn(this.L, this.day), [lo, hi] = RULES.size(h), size = Math.min(have.length * 2, lo + Math.floor(Math.random() * (hi - lo + 1))), need = [], order = Object.keys(TRACKS);
    const fresh = have.filter(k => this.L.parts[k] === this.day); if (this.day > 1 && fresh.length && Math.random() < .55) need.push(fresh[0]);
    while (need.length < size) { const left = have.filter(k => !need.includes(k)); need.push(pick(left.length && Math.random() > (h >= 3 ? .2 : 0) ? left : have.filter(k => need.filter(x => x === k).length < 2))); }
    need.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const genre = pick(Object.keys(GENRES)), topic = pick(Object.keys(TOPICS)), wait = RULES.patience(h, n, size) * (this.upgrades.pizza ? 1.15 : 1) * (this.is('rush') ? .7 : 1), now = this.clock();
    this.orders.push({ id: this.id(), title: makeTitle(genre, topic), genre, topic, about: `${genre} about ${topic}`, need, wait, ends: now + wait, pay: size * S.PART_PAY });
    this.nextOrder = now + RULES.every(h, n, size, have.length); this.aim(); this.cast({ t: 'order' }); this.dirty = true;
  }
  runOrders(now) {
    for (const o of this.orders.filter(o => now > o.ends)) {
      this.orders = this.orders.filter(x => x !== o); this.streak = 0; this.lastGone = 'missed'; this.today.missed++; const fee = this.upgrades.refund ? 0 : o.need.length * 200; this.money -= fee; this.today.earned -= fee; this.aim();
      this.cast({ t: 'missed' }); this.feed(`"${o.title}" was cancelled. ${pick(['The customer bought a puzzle instead.', 'They are making it themselves now.', 'They have joined a competitor and a gym.', 'They cried, then invoiced us.'])}${fee ? ` -$${fee}` : ' No refunds.'}`, 'bad'); this.dirty = true;
    }
    const n = Math.max(1, this.players.size), open = this.orders.length;
    if (open < RULES.open(this.heat, n) && this.ends - now > RULES.lastCall && (now > this.nextOrder || (open < Math.max(1, Math.ceil(n * .5)) && now - this.began > 1500 && now > this.nextOrder - RULES.every(this.heat, n, 1, partsOn(this.L, this.day).length) * 2))) this.spawnOrder();
  }
  // No more orders are coming and none are left, so there is no reason to stay. An investor gets to finish the visit first.
  closeEarly(now) {
    const left = this.ends - now; if (this.closing || this.orders.length || left > RULES.lastCall || left < 7000 || this.event?.kind === 'investor') return; this.closing = true; this.ends = now + 5000;
    const bonus = this.lastGone === 'shipped' ? Math.floor(left / 1000) * S.EARLY_PAY : 0; this.money += bonus; this.today.earned += bonus; this.today.early = bonus; this.cast({ t: 'closing', bonus }); this.feed(bonus ? `Every order is done! Closing ${Math.floor(left / 1000)} seconds early. +$${bonus}` : 'No customers left. Closing early.', bonus ? 'good' : ''); this.dirty = true;
  }
  // Point each started bench at the most urgent order its parts still fit.
  aim() {
    const taken = new Set(); for (const b of [...this.benches].sort((a, c) => c.parts.length - a.parts.length)) {
      b.order = 0; if (!b.parts.length) continue;
      const o = this.orders.filter(o => !taken.has(o.id) && b.parts.every(p => b.parts.filter(q => q.track === p.track).length <= o.need.filter(k => k === p.track).length)).sort((x, y) => (y.need.length === b.parts.length) - (x.need.length === b.parts.length) || x.ends - y.ends)[0];
      if (o) { b.order = o.id; taken.add(o.id); }
    }
  }
  done(b) { const o = this.orders.find(o => o.id === b.order); return !!o && o.need.length === b.parts.length; }
  place(i, b, by) {
    if (b.parts.length >= 6) return false;
    b.parts.push({ track: i.track, q: i.q, art: i.art, by: i.by }); if (i.holder) { const p = this.players.get(i.holder); if (p) p.holding = 0; } this.remove(i); if (by) this.credit(by, 'bench', 1);
    this.aim(); this.fx(this.done(b) ? 'ding' : 'clunk', b.x, b.z); this.dirty = true; return true;
  }
  useBench(p, b, near) {
    if (!b || p.seat || p.down > this.clock() || !near(b, 1)) return; const i = this.held(p);
    if (i?.kind === 'part') { this.place(i, b, p); return; }
    if (i?.kind === 'box') { if (b.parts.length) return this.send(p, { t: 'no', msg: 'That bench is in use.' }); b.parts = i.parts; p.holding = 0; this.remove(i); this.aim(); this.fx('clunk', b.x, b.z); this.dirty = true; return; }
    if (i || !b.parts.length) return;
    if (this.done(b)) {
      const o = this.orders.find(o => o.id === b.order), x = this.addItem('box', p.x, p.z), art = b.parts.find(q => q.art);
      Object.assign(x, { parts: b.parts, title: o.title, cover: art?.art || null, holder: p.id }); p.holding = x.id; b.parts = []; this.cast({ t: 'box', id: x.id, title: x.title, cover: x.cover }); this.fx('boxed', b.x, b.z);
    } else { const q = b.parts.pop(), x = this.addItem('part', p.x, p.z); Object.assign(x, q, { holder: p.id }); p.holding = x.id; }
    this.aim(); this.dirty = true;
  }
  deliver(i, p, thrown) {
    const k = sig(i.parts.map(q => q.track)), fits = this.orders.filter(o => sig(o.need) === k).sort((a, b) => (b.title === i.title) - (a.title === i.title) || a.ends - b.ends), o = fits[0], now = this.clock();
    if (!o) { if (p && !thrown) this.send(p, { t: 'no', msg: 'Nobody is waiting for that one any more. Unpack it on an empty bench.' }); return false; }
    this.orders = this.orders.filter(x => x !== o); this.lastGone = 'shipped'; this.streak++; if (i.holder && p) p.holding = 0; this.remove(i); if (p) this.credit(p, 'ship', 1);
    const q = i.parts.reduce((a, x) => a + x.q, 0) / i.parts.length, bugs = this.bugs.length, score = Math.round(Math.max(1, Math.min(100, 22 + q * 74 - bugs * 3 + rnd(-4, 6)))), left = Math.max(0, (o.ends - now) / o.wait);
    const base = o.pay * (.7 + .4 * score / 100) * (1 - Math.min(.3, bugs * .03)), tip = o.pay * .45 * left * (1 + Math.min(4, this.streak - 1) * .25) * S.gooseTip(this.upgrades), plain = Math.round((base + tip) / 10) * 10, extra = this.active ? Math.round(plain * S.DARES[this.active].bonus / 10) * 10 : 0, pay = plain + extra; this.today.dare += extra;
    this.money += pay; this.today.earned += pay; this.shipped++;
    const g = { title: o.title, genre: o.genre, topic: o.topic, parts: i.parts, cover: i.cover, score, pay, bugs }; this.today.games.push(g); g.review = makeReview(g);
    this.shelf.push({ title: g.title, cover: g.cover, score }); this.shelf = this.shelf.slice(-18); this.cast({ t: 'shelf', shelf: this.shelf });
    this.cast({ t: 'shipped', title: g.title, cover: g.cover, score, pay, tip: Math.round(tip), streak: this.streak, thrown: !!thrown, who: p?.name || 'Somebody', review: g.review }); this.aim(); this.dirty = true; return true;
  }

  // ---------- desks ----------
  wear(s, n) { this.rel[s.id] = Math.max(0, this.rel[s.id] - n * S.WEAR.day(this.day) * S.WEAR.team(Math.max(1, this.players.size)) * (1 - S.owned('warranty', this.upgrades) * .1) * (this.is('cursed') ? 2 : 1)); }
  crash(s) {
    this.broken[s.id] = true; this.fx('crash', s.x, s.z); const p = [...this.players.values()].find(p => p.seat === s.id); if (p) this.send(p, { t: 'crash', id: s.id });
    this.feed({ code: 'A code desk blue-screened.', art: 'An easel has thrown itself on the floor.', sound: 'A sound booth is only making one noise now.', pr: 'A PR desk got banned from the internet.', produce: 'A design desk is smoking. It is not a vibe.', qa: 'A QA console overheated from judging us.' }[s.kind] + ' Get the wrench!', 'bad'); this.dirty = true;
  }
  runDesks(dt, now) {
    for (const s of this.L.stations) {
      if (this.broken[s.id] || this.blocked(s.kind)) continue; const used = [...this.players.values()].some(p => p.seat === s.id) && !this.jobs[s.id]; if (used) this.wear(s, S.WEAR.use * dt); if (!used && !this.jobs[s.id]) continue;
      const r = this.rel[s.id]; if (r < S.WEAR.safe && Math.random() < S.WEAR.chance(r, this.day) * dt * (used ? 1 : .5)) this.crash(s);
    }
    for (const p of this.players.values()) {
      if (!p.fix) continue; const s = this.L.stations.find(s => s.id === p.fix.id); if (this.held(p)?.kind !== 'wrench' || p.seat || Math.hypot(p.x - s.x, p.z - s.z) > 3.6) { p.fix = null; this.dirty = true; continue; }
      if (now > p.fix.tick) { p.fix.tick = now + 420; this.fx('ratchet', s.x, s.z); }
      if (now - p.fix.start < S.WEAR.fix) continue; p.fix = null; const was = this.broken[s.id]; delete this.broken[s.id]; this.rel[s.id] = 100; this.credit(p, 'fixes', 1); this.fx('fixed', s.x, s.z);
      if (was) this.feed(pick([`${p.name} fixed it by turning it off and on again.`, `${p.name} hit it with a wrench until it apologized.`, `${p.name} fixed it. There are three screws left over.`]), 'good'); this.dirty = true;
    }
  }
  runJobs(dt) {
    for (const [id, j] of Object.entries(this.jobs)) {
      if (this.blocked(j.kind) || this.broken[id] || (j.left -= dt * 1000) > 0) continue; const s = this.L.stations.find(s => s.id === id), n = this.items.filter(i => i.tray === id && !i.holder).length;
      delete this.jobs[id]; const i = this.addItem('part', ...s.tray, S.TRAY_H + n * .3); Object.assign(i, { track: j.track, q: j.q, art: j.art, by: j.by, tray: id }); this.fx('part', ...s.tray, { track: j.track });
      const loose = this.items.filter(i => i.kind === 'part' && !i.holder && !i.bug); if (loose.length > 30) this.remove(loose[0]); this.dirty = true;
    }
  }
  blocked(kind) { const e = this.event?.kind; return e === 'outage' || (e === 'fire' && kind === 'code') || (e === 'printer' && kind === 'pr'); }
  work(p, m, now) {
    const s = this.L.stations.find(s => s.id === p.seat); if (!s || this.phase !== 'crunch') return;
    if (this.broken[s.id] || this.jobs[s.id]) return;
    const W = WORK[s.kind]; if (now - p.lastWork < W.min) return; p.lastWork = now;
    if (this.blocked(s.kind)) return this.send(p, { t: 'no', msg: 'This desk is down. That did not count. Fix the disaster first.' });
    const q = num(m.q, 0, 1), U = this.upgrades, g = this.prog[s.id] ||= { p: 0, q: 0, n: 0 };
    if (s.kind === 'code' && Math.random() < .08 + num(m.miss, 0, 9) * .2) this.spawnBug(p.x + rnd(-1, 1), p.z + rnd(.5, 1.5));
    if (m.bad) { g.p = Math.max(0, g.p - .2); this.dirty = true; return; }
    g.p += W.step * (q < (W.pass || 0) ? (q < W.half ? 0 : .5) : 1); g.q += q; g.n++; if (s.kind === 'art' && typeof m.art === 'string' && /^[0-9]{196}$/.test(m.art)) g.art = m.art;
    if (s.kind === 'qa' && this.bugs.length) this.squash(pick(this.bugs), p);
    if (g.p >= .99) { // the work is done: the desk compiles by itself, and nobody can use it until it has
      let k = 1; if (p.coffee > now) k *= 1.35; if (p.yell > now) k *= 1.4; if (U.chairs) k *= 1.15; for (const id in U) k *= UPGRADES[id].compile || 1;
      if ((s.kind === 'code' && U.rgb) || (s.kind === 'art' && U.tablet) || (s.kind === 'sound' && U.mic) || (s.kind === 'pr' && U.legal) || (s.kind === 'produce' && U.ideas) || (s.kind === 'qa' && U.lens)) k *= 1.35;
      const total = Math.max(S.COMPILE_MIN, rnd(...S.COMPILE) / k); this.jobs[s.id] = { kind: s.kind, track: W.track, q: g.q / g.n, art: g.art, by: p.name, total, left: total }; delete this.prog[s.id]; delete this.games[s.id]; this.wear(s, S.WEAR.part);
      this.credit(p, 'parts', 1); this.send(p, { t: 'compiling', id: s.id, track: W.track, ms: total }); this.fx('compile', s.x, s.z);
    }
    this.dirty = true;
  }

  // ---------- disasters ----------
  startEvent(kind) {
    const now = this.clock(); kind ||= pick(Object.keys(EVENT_TEXT).filter(k => k !== this.lastEvent && this.L.events[k] <= this.day)); if (!kind) { this.nextEvent = now + 9e5; return; } this.lastEvent = kind;
    const e = this.event = { kind, hp: 100, ends: now + ({ fire: 60, outage: 45, printer: 45, investor: 24, raccoon: 40, standup: 15 })[kind] * 1000 };
    if (kind === 'investor') this.npcs.push({ id: this.id(), kind, x: this.L.spots.door.x, z: this.L.spots.door.z - .5, a: 0, hits: 0, goal: null });
    if (kind === 'raccoon') this.npcs.push({ id: this.id(), kind, x: this.L.spots.door.x, z: this.L.spots.door.z - .5, a: 0, hits: 0, goal: null });
    if (kind === 'fire' && this.upgrades.sprinkler) e.ends = now + 7000;
    this.cast({ t: 'event', kind, title: EVENT_TEXT[kind][0], text: EVENT_TEXT[kind][1] }); this.dirty = true;
  }
  endEvent(text, tone) {
    this.npcs = this.npcs.filter(n => STAYS.includes(n.kind)); this.event = null; this.nextEvent = this.clock() + RULES.disaster(this.heat) * rnd(.75, 1.2) * (this.is('chaos') ? .45 : 1);
    this.cast({ t: 'eventEnd', text, tone }); this.feed(text, tone); this.dirty = true;
  }
  runEvent(now, dt) {
    const e = this.event; if (!e) { if (now > this.nextEvent && this.ends - now > 16000) this.startEvent(); return; }
    if (now < e.ends) return;
    if (e.kind === 'fire') this.endEvent(this.upgrades.sprinkler ? 'The sprinklers handled it. Everything else is wet.' : 'The fire ran out of server to burn.', this.upgrades.sprinkler ? 'good' : 'bad');
    if (e.kind === 'outage') this.endEvent('The power came back on its own, disappointed.', '');
    if (e.kind === 'printer') this.endEvent('The printer ran out of ink and rage.', 'bad');
    if (e.kind === 'raccoon') this.endEvent(this.npcs.some(n => n.loot) ? 'The raccoon left with a part. It is making its own game.' : 'The raccoon left disappointed. We all did.', 'bad');
    if (e.kind === 'investor') {
      const n = this.npcs.find(n => n.kind === 'investor'), hits = n?.hits || 0;
      const busy = [...this.players.values()].filter(p => p.seat).length / Math.max(1, this.players.size);
      if (hits) { if (Math.random() < .35) { this.money += 3000; this.endEvent('The investor "loved the energy". +$3,000 and a mild concussion.', 'good'); } else if (this.upgrades.legal) this.endEvent('Your lawyer said something quietly and the investor left.', 'good'); else { this.money -= 1500; this.endEvent('The investor is suing over the bonking. -$1,500.', 'bad'); } }
      else { const cash = Math.round((500 + 1500 * busy) / 100) * 100; this.money += cash; this.endEvent(busy > .5 ? `The investor saw people typing and was thrilled. +$${cash.toLocaleString('en-US')}.` : `The investor saw nobody working. +$${cash.toLocaleString('en-US')}, out of pity.`, 'good'); }
    }
    if (e.kind === 'standup') {
      const all = [...this.players.values()], here = all.filter(p => dist(p, this.L.spots.standup) < this.L.spots.standup.r + .3), gone = all.filter(p => !here.includes(p));
      for (const p of here) p.coffee = Math.max(p.coffee, now + 20000); for (let i = 0; i < gone.length * 2; i++) this.spawnBug();
      this.endEvent(gone.length ? `${gone.map(p => p.name).join(', ')} skipped the stand-up. Two bugs each.` : 'Everyone attended the stand-up. Free coffee! Nothing was decided.', gone.length ? 'bad' : 'good');
    }
  }
  // ---------- the residents of the secret level ----------
  wake(now) {
    this.npcs = this.npcs.filter(n => STAFF.includes(n.kind)); const H = this.L.halls; if (!H) return; const far = H.map((h, k) => k).filter(k => H[k].prowl.length > 1 && !H[k].calm).sort((a, b) => dist(H[b], this.L.spots.button) - dist(H[a], this.L.spots.button));
    for (const [kind, days] of Object.entries(this.L.entities)) days.forEach((d, i) => { if (d > this.day) return; const k = far[i * 3 % far.length]; this.npcs.push({ id: this.id(), kind, x: H[k].x, z: H[k].z, a: 0, hits: 0, at: k, goalAt: k, from: -1, rest: 0, show: 0, wait: now + 7000 + i * 6000 }); });
  }
  // The cables walk the hallways from cell to cell. Meet somebody and they simply stand there.
  prowl(n, dt, now) {
    const H = this.L.halls, g = H[n.goalAt], fleeing = n.flee > now; if (n.rest > now) return;
    const d = dist(n, g); if (d < .12) {
      n.x = g.x; n.z = g.z; const back = n.at; n.at = n.goalAt; const ways = fleeing || !H[n.at].prowl.length ? H[n.at].to : H[n.at].prowl, opts = ways.filter(k => k !== back), near = [...this.players.values()].filter(p => !p.seat);
      const all = opts.length ? opts : ways, want = k => Math.min(...near.map(p => dist(p, H[k])), 99); n.goalAt = fleeing ? [...all].sort((a, b) => want(b) - want(a))[0] : near.length && Math.random() < .55 ? [...all].sort((a, b) => want(a) - want(b))[0] : pick(all); if (!fleeing && Math.random() < .16) n.rest = now + rnd(1500, 3500); return;
    }
    const dx = (g.x - n.x) / d, dz = (g.z - n.z) / d; n.a = Math.atan2(dx, dz);
    if (!fleeing) { const p = [...this.players.values()].find(p => !p.seat && dist(p, n) < 2.5 && ((p.x - n.x) * dx + (p.z - n.z) * dz) > .6); if (p) { // block, for a while, then give up and turn round
      if (!n.met || now - n.met > 9000) { n.met = now; n.rest = now + 500; if (now > (this.told || 0)) { this.told = now + 40000; this.feed(`A wall of cables is in ${p.name}'s way. Bonk it three times, or go around.`, 'bad'); } this.fx('zap', n.x, n.z); return; } if (now - n.met < 5000) return; const k = n.goalAt; n.goalAt = n.at; n.at = k; n.met = now; return; } }
    const v = Math.min(d, (fleeing ? 4.4 : 1.7) * dt); n.x += dx * v; n.z += dz * v;
  }
  // The grin fades in down the hall from somebody, waits to be looked at, and fades out again
  haunt(n, dt, now) {
    if (n.show && now > n.until) { n.show = 0; n.wait = now + rnd(5000, 10000); } if (n.show || now < n.wait) return; const who = pick([...this.players.values()].filter(p => !p.seat && p.down < now)); if (!who) { n.wait = now + 1500; return; }
    const ok = this.L.halls.filter(h => { const d = dist(h, who); return d > 5 && d < 15 && sees(this.L, who.x, who.z, h.x, h.z) && !this.npcs.some(o => o !== n && dist(o, h) < 3); }), ahead = ok.filter(h => ((h.x - who.x) * Math.sin(who.ry) + (h.z - who.z) * Math.cos(who.ry)) > 0), h = pick(ahead.length ? ahead : ok); if (!h) { n.wait = now + 1200; return; }
    n.x = h.x; n.z = h.z; n.show = now; n.until = now + rnd(6500, 9500); this.fx('grin', n.x, n.z);
  }
  stared(p, id, now) {
    const n = this.npcs.find(n => n.id === id && n.kind === 'smile'); if (!n || !n.show || now - n.show < 1000 || p.seat || p.down > now || dist(p, n) > 20 || !sees(this.L, p.x, p.z, n.x, n.z)) return; p.safe = 0; const d = dist(p, n) || 1;
    if (this.knock(p, (p.x - n.x) / d * 3, (p.z - n.z) / d * 3, 2300)) { this.credit(p, 'stared', 1); this.cast({ t: 'stared', id: p.id }); this.feed(`${p.name} ${pick(STARED)}`, 'bad'); } n.show = 0; n.wait = now + rnd(9000, 14000);
  }
  // Rolls to the nearest bug it can get at, and flattens it
  drive(n, to, d, now) { // straight at it, or round whatever is in the way
    n.a = Math.atan2(to.x - n.x, to.z - n.z) + (n.dodge > now ? n.turn : 0); const x = n.x, z = n.z, want = n.a; this.step(n, d, .4); n.a = want;
    if (Math.hypot(n.x - x, n.z - z) < d * .55) { n.turn = n.dodge > now ? -n.turn : Math.random() < .5 ? 1.45 : -1.45; n.dodge = now + 900; }
  }
  hunt(n, dt, now) {
    if (n.dizzy > now) { n.a += dt * 9; return; } if (n.rest > now) return;
    if (!n.prey || now > n.lose || !this.bugs.includes(n.prey)) { n.prey = this.bugs.filter(b => b !== n.skip && dist(b, n) < 16 && sees(this.L, n.x, n.z, b.x, b.z, .3)).sort((a, b) => dist(a, n) - dist(b, n))[0]; n.lose = now + 5000; n.skip = null; }
    if (n.prey) { if (dist(n.prey, n) < .75 + n.prey.s * .3) { this.squash(n.prey); n.prey = null; n.rest = now + (this.upgrades.boosters ? 1500 : 2600); n.slam = now + 600; return; } this.drive(n, n.prey, (this.upgrades.boosters ? 5.6 : 3.1) * dt, now); if (now + 100 > n.lose) n.skip = n.prey; return; }
    if (!n.goal || dist(n, n.goal) < (n.goal.busy ? 2.4 : .5) || now > (n.tire || 0)) { n.tire = now + (this.L.halls ? 4000 : 9000); n.goal = (this.L.halls && this.route(n)) || openSpot(this.L); }
    this.drive(n, n.goal, (this.upgrades.boosters ? 2.8 : 1.7) * dt, now);
  }
  // In the maze: the next hallway cell on the way to the closest bug
  route(n) {
    const H = this.L.halls, cell = o => H.reduce((a, h, k) => (dist(h, o) < dist(H[a], o) ? k : a), 0), here = cell(n), ends = new Set(this.bugs.map(cell)); if (!ends.size) return H[pick(H[here].to)];
    const from = new Map([[here, -1]]), q = [here]; for (const k of q) { if (ends.has(k) && k !== here) { let c = k; while (from.get(c) !== here) c = from.get(c); return sees(this.L, n.x, n.z, H[c].x, H[c].z, .35) || dist(n, H[here]) < (H[here].busy ? 2.4 : .5) ? H[c] : H[here]; } for (const o of H[k].to) if (!from.has(o)) { from.set(o, k); q.push(o); } } return H[pick(H[here].to)];
  }
  wander(dt, now) {
    for (const b of this.bugs) {
      if (b.stun > now) { b.mad = 0; this.unload(b); continue; } let sp = b.run > now ? 4.2 : 1.5; const bumpable = p => !p.seat && p.down < now && !(p.dive > now) && !(p.bugged > now) && p.y < .8;
      if (b.run > now) { this.step(b, sp * b.k.speed * dt, .35 * b.s); continue; }
      if (b.loot && !this.items.some(i => i.id === b.loot && i.bug === b.id)) b.loot = 0;
      if (!b.loot && !b.mad && this.bugs.filter(x => x.loot).length < S.BUG_LOOT.most(this.heat)) {
        const i = this.items.filter(i => i.kind === 'part' && !i.holder && !i.bug && !i.live && i.y < .3 && now > i.safe && dist(i, b) < S.BUG_LOOT.see).sort((x, y) => dist(x, b) - dist(y, b))[0];
        if (i && dist(i, b) < .7 + b.s * .25) { i.bug = b.id; i.vx = i.vy = i.vz = 0; b.loot = i.id; b.a = rnd(0, 6.28); this.fx('bugloot', b.x, b.z, { p: this.pitch(b) }); if (Math.random() < .5) this.feed(`A bug is walking off with a ${TRACKS[i.track].item.toLowerCase()}.`, 'bad'); this.dirty = true; }
        else if (i) { b.a = Math.atan2(i.x - b.x, i.z - b.z); this.step(b, 2.2 * b.k.speed * dt, .35 * b.s); continue; }
      }
      if (b.loot) { const p = [...this.players.values()].filter(p => !p.seat && dist(p, b) < 3.2).sort((x, y) => dist(x, b) - dist(y, b))[0]; for (const q of this.players.values()) if (q.dive > now && dist(q, b) < 1.4 + b.s * .3) { this.squash(b, q); break; } if (p) b.a = Math.atan2(b.x - p.x, b.z - p.z) + rnd(-.4, .4); else if (Math.random() < .03) b.a += rnd(-1.5, 1.5); this.step(b, (p ? 3.4 : 1.7) * b.k.speed * dt, .35 * b.s); continue; }
      if (!b.mad && this.bugs.filter(x => x.mad > now).length < 2) { const p = [...this.players.values()].filter(p => bumpable(p) && dist(p, b) < 5).sort((x, y) => !!y.holding - !!x.holding || dist(x, b) - dist(y, b))[0]; if (p && Math.random() < S.BUG_CHARGE(this.heat) * (p.holding ? 1.6 : .6) * dt) { b.mad = now + 3500; b.prey = p.id; this.fx('bugmad', b.x, b.z, { p: this.pitch(b) }); } }
      const prey = b.mad > now && this.players.get(b.prey); if (!prey || !bumpable(prey)) b.mad = 0;
      for (const p of this.players.values()) { if (p.dive > now && dist(p, b) < 1.4 + b.s * .3) { this.squash(b, p); break; } if (dist(p, b) < .55 + b.s * .32 && bumpable(p)) { this.bugBump(b, p, now); break; } if (b.mad) continue; if (dist(p, b) < 2 && !p.seat) { b.a = Math.atan2(b.x - p.x, b.z - p.z) + rnd(-.5, .5); sp = 2.8; } }
      if (b.mad) { b.a = Math.atan2(prey.x - b.x, prey.z - b.z); sp = 4.6; } else if (Math.random() < .03) b.a += rnd(-1.5, 1.5); this.step(b, sp * b.k.speed * dt, .35 * b.s);
    }
    for (const p of this.players.values()) if (p.dive > now) for (const o of this.players.values()) if (o !== p && dist(o, p) < 1.1) if (this.knock(o, Math.sin(p.ry) * 7, Math.cos(p.ry) * 7, 1000, p)) this.credit(p, 'bonks', 1);
    for (const n of this.npcs) {
      if (n.kind === 'robot') { this.hunt(n, dt, now); continue; }
      if (n.kind === 'wires') { this.prowl(n, dt, now); continue; } if (n.kind === 'smile') { this.haunt(n, dt, now); continue; }
      if (n.kind === 'goose' && n.angry > now) { const o = this.players.get(n.target); if (o) { n.a = Math.atan2(o.x - n.x, o.z - n.z); if (dist(o, n) < 1.1 && this.knock(o, Math.sin(n.a) * 9, Math.cos(n.a) * 9, 1200)) { n.angry = 0; this.feed(`The goose has dealt with ${o.name}.`); this.fx('honk', n.x, n.z); } } this.step(n, 5.6 * dt, .4); continue; }
      if (n.kind === 'raccoon' && !n.loot) {
        const b = this.benches.filter(b => b.parts.length).sort((a, c) => dist(a, n) - dist(c, n))[0], i = this.items.filter(i => i.kind === 'part' && !i.holder && !i.bug).sort((a, c) => dist(a, n) - dist(c, n))[0], g = i && (!b || dist(i, n) < dist(b, n)) ? i : b;
        if (g) { n.goal = g; if (dist(g, n) < 1.9) { if (g === i) { n.loot = { track: i.track, q: i.q, art: i.art }; this.remove(i); } else { const q = b.parts.pop(); n.loot = { track: q.track, q: q.q, art: q.art }; this.aim(); } n.goal = null; this.feed(`The raccoon stole a ${TRACKS[n.loot.track].item.toLowerCase()}!`, 'bad'); this.dirty = true; } }
      } else if (n.kind === 'raccoon') for (const p of this.players.values()) if (dist(p, n) < 4) n.goal = { x: Math.max(1.5 - this.L.room.x, Math.min(this.L.room.x - 1.5, n.x + (n.x - p.x) * 3 + rnd(-6, 6))), z: Math.max(2 - this.L.room.z, Math.min(this.L.room.z - 2, n.z + (n.z - p.z) * 3 + rnd(-6, 6))) };
      if (!n.goal || dist(n, n.goal) < 1 || (Math.random() < .006 && !(n.kind === 'raccoon' && !n.loot))) { n.goal = openSpot(this.L); n.wait = now + (n.kind === 'raccoon' ? 0 : rnd(600, 2200)); if (n.kind === 'goose' && Math.random() < .2) { this.fx('honk', n.x, n.z); const v = pick([...this.players.values()]); if (v && Math.random() < (this.is('geese') ? .55 : .4)) { n.angry = now + 4000; n.target = v.id; } } }
      if (n.wait > now) continue;
      n.a = Math.atan2(n.goal.x - n.x, n.goal.z - n.z); this.step(n, ({ investor: 2.2, raccoon: 5.2, goose: 1.6 })[n.kind] * dt, .45);
    }
  }
  step(o, d, r) { const x = o.x, z = o.z; o.x += Math.sin(o.a) * d; o.z += Math.cos(o.a) * d; const tx = o.x, tz = o.z; collide(this.L, o, r, true); if (Math.abs(o.x - tx) + Math.abs(o.z - tz) > .001) { o.a += rnd(.6, 2.2); if (Math.hypot(o.x - x, o.z - z) < d * .3) o.goal = null; } }

  // ---------- end of the day ----------
  // Everyone has seen the results: next day, next level, or another go at this one
  nextUp() {
    const r = this.result; if (r?.broke) { const { money, upgrades } = this.save; this.upgrades = { ...upgrades }; this.setLevel(this.level, money); this.failed = true; this.studio = STUDIO(); this.mark(); this.feed(`The company reopened as ${this.studio}. Nobody was fooled.`); return; }
    if (r?.won) { const cash = this.money, last = this.level >= LEVELS.length - 1; this.setLevel(last ? this.level : this.level + 1, cash); this.feed(last ? 'You got out. It smells different up here. Better? No.' : this.level === SECRET ? 'The victory party was cut short when the floor gave way.' : `Welcome to ${this.L.name}. ${this.L.tag}`, 'good'); return; }
    this.startDay();
  }
  endDay() {
    const T = this.today, rent = this.rent, people = [...this.players.values()], awards = []; this.money -= rent;
    for (const [k, [name, unit]] of Object.entries(CREDITS)) { const b = people.reduce((a, p) => ((p.credit[k] || 0) > (a?.credit[k] || 0) ? p : a), null); if (b) awards.push({ name, who: b.name, n: b.credit[k], unit }); }
    const by = [...T.games].sort((a, b) => b.score - a.score), show = by.length > 4 ? [by[0], by[1], by.at(-2), by.at(-1)] : by, next = Math.min(DAYS, this.day + 1), broke = this.money < 0, won = !broke && this.day >= DAYS; this.run.missed += T.missed; this.run.shipped += T.games.length;
    let stars = 0; if (won) { const lost = this.run.missed / Math.max(1, this.run.missed + this.run.shipped); stars = lost < .06 ? 3 : lost < .18 ? 2 : 1; this.stars[this.level] = Math.max(this.stars[this.level] || 0, stars); this.unlocked = Math.max(this.unlocked, Math.min(LEVELS.length - 1, this.level + 1)); }
    this.result = { level: this.level, won, stars, last: won && this.level === LEVELS.length - 1, run: { ...this.run }, day: this.day, studio: this.studio, earned: T.earned, rent, money: Math.round(this.money), missed: T.missed, dare: this.active && { id: this.active, extra: T.dare }, early: T.early, shipped: T.games.length, broke, awards: sample(awards, 4), games: show.map(g => ({ title: g.title, cover: g.cover, score: g.score, pay: g.pay, review: g.review })), next: { fresh: Object.keys(this.L.parts).filter(k => this.L.parts[k] === next), rent: RULES.rent(this.L.heat[next - 1], Math.max(1, people.length), partsOn(this.L, next).length) } };
    this.clearFloor(); this.broken = {}; for (const k in this.rel) this.rel[k] = Math.min(100, Math.min(S.WEAR.start(this.day + 1), Math.max(40, this.rel[k] + S.WEAR.night))); this.crew(); for (const p of people) { p.seat = null; p.ready = false; }
    this.active = null; this.staff(); this.offer();
    this.phase = 'launch'; this.ends = this.clock() + 75000; this.cast({ t: 'result', result: this.result }); if (won) this.mark(); this.dirty = true;
  }
  crew() { if (this.upgrades.crew) for (const k in this.rel) this.rel[k] = Math.max(S.WEAR.crew, this.rel[k]); }
  buy(p, id) {
    const u = Object.hasOwn(UPGRADES, id) && UPGRADES[id];
    const cost = u && S.priceOf(id, this.upgrades), n = u ? S.owned(id, this.upgrades) : 0; if (!u || S.full(id, this.upgrades) || (u.needs && !this.upgrades[u.needs]) || this.phase !== 'launch' || this.money < cost) return;
    this.money -= cost; this.upgrades[id] = u.max ? n + 1 : true; this.feed(id === 'goose' && n ? `${p.name} bought another goose. That makes ${n + 1}. Why.` : id === 'warranty' && n ? `${p.name} extended the extended warranty.` : `${p.name} bought ${u.name} with the company card.`, 'good'); this.cast({ t: 'bought', id, who: p.name });
    this.staff(); this.crew();   // they start the night they are hired
    if (this.result?.won) this.mark(); this.dirty = true;
  }

  // ---------- heartbeat ----------
  tick() {
    const now = this.clock(), dt = Math.min(.1, (now - this.last) / 1000); this.last = now; this.tickN++;
    if (!this.players.size) return;
    this.physics(dt); this.wander(dt, now); this.hazards(now);
    if (this.phase === 'crunch') {
      this.runDare(now); this.runEvent(now, dt); this.runOrders(now); this.closeEarly(now); this.runJobs(dt); this.runDesks(dt, now);
      if (now > this.nextBug) { this.nextBug = now + rnd(16000, 26000) * (this.is('bugs') ? .4 : 1) / Math.sqrt(this.players.size) * Math.max(.5, 1.5 - this.heat * .1); this.spawnBug(); }
      if (now > this.ends) this.endDay();
    } else if (this.phase === 'launch' && now > this.ends) this.nextUp();
    if (this.tickN % 2 === 0) this.cast({
      t: 's', p: [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.ry), p.anim]),
      b: this.bugs.map(b => [b.id, r2(b.x), r2(b.z), r2(b.a), b.stun > now ? 1 : 0, b.s]), i: this.items.map(i => [i.id, i.track ? 'part:' + i.track : i.kind, r2(i.x), r2(i.y), r2(i.z), i.holder, i.bug ? 1 : i.tray ? 2 : 0]), n: this.npcs.map(n => [n.id, n.kind, r2(n.x), r2(n.z), r2(n.a), n.kind === 'robot' ? (n.dizzy > now ? 2 : n.slam > now ? 1 : 0) : n.kind === 'smile' ? (n.show ? 1 : 0) : n.kind === 'wires' ? (n.flee > now ? 2 : n.met && now - n.met < 5000 ? 1 : 0) : n.angry > now ? 1 : 0]),
    });
    if ((this.dirty && this.tickN % 5 === 0) || this.tickN % 40 === 0) { this.dirty = false; this.cast(this.state()); }
  }
}
