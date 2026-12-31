// The five levels: where everything is, and what is trying to kill you there.
// x runs west to east, z runs north to south, the middle of the room is 0,0. Sizes are full widths. dir is the way a seated person faces.
// Moving things (lifts, gloves, carts, sway) are worked out from the server clock, so everybody sees them in the same place.
const N = [0, -1], S = [0, 1], E = [1, 0], W = [-1, 0];
const SIZE = { code: [2.6, 1.2], produce: [2.6, 1.2], pr: [2.6, 1.2], sound: [2.4, 1.2], art: [1.8, .5], qa: [2.2, .8] };
const PIT = -30;

export const SECRET = 5;                     // the hidden sixth level (counting from 0)
export const DAYS = 5;                       // survive this many to beat a level
const LEVELS_RAW = [
  {
    name: 'The Garage', tag: 'Mom says you can have it until spring.', theme: 'garage', room: { x: 12, z: 9 }, money: 2500, heat: [1, 1.4, 1.8, 2.2, 2.7], parts: { code: 1, art: 1, sound: 3 }, spawn: [0, 2.9], events: { raccoon: 2, standup: 3, outage: 4 },
    desks: [['code', -10.6, -4, W], ['code', -10.6, .4, W], ['art', 10.9, -4.4, E], ['art', 10.9, -.8, E], ['sound', -3.4, 7.7, S], ['sound', 1.6, 7.7, S]],
    benches: [[-3.9, -3], [3.9, -3], [-3.9, 2], [3.9, 2]], button: [0, -.5], standup: [0, 3.4, 2.4], coffee: [11, 4.2, 2.4], breaker: 5.4, door: [8, 7.5],
    solids: [[9.6, -7.9, 2.6, 1.2, 1.3, 'boxes'], [-9.6, 7.6, 2, 1.6, 1.1, 'tyres']], items: { chair: [[-6.8, 5]], plant: [[-11, -8]], duck: [[6.4, 5.6]], bin: [[6.8, -7.8]], fish: [[10.6, 6.6]], wrench: [[-2, 2.6]] }, shelf: [-1, S], nooks: [[-7.6, -8], [7, 8], [-11, 3.6], [11, 7.6], [-6.8, 7.9], [4.6, 7.9]], posters: [[-11.96, -7.6, 0], [-11.96, 2.8, 1], [11.96, 1.8, 2], [-8.6, -8.96, 3]],
  },
  {
    name: 'The Office', tag: 'Real carpet. Fake plants. Wet floors.', theme: 'office', room: { x: 20, z: 14 }, money: 4000, heat: [2.4, 2.9, 3.4, 3.9, 4.4], parts: { code: 1, art: 1, sound: 1, hype: 2, design: 4 }, spawn: [0, 7.5], events: { investor: 1, standup: 2, raccoon: 2, outage: 3, printer: 3, fire: 4 },
    desks: [['code', -15.5, -10, N], ['code', -11.5, -10, N], ['produce', -2.6, -8.2, N], ['produce', 2.6, -8.2, N], ['art', 9.5, -11, N], ['art', 13, -11, N], ['sound', 17.6, 1.2, E], ['sound', 17.6, 5, E], ['pr', -15.5, 8.6, S], ['pr', -11.5, 8.6, S]],
    benches: [[-5, -2.6], [5, -2.6], [-5, 2.4], [5, 2.4]], button: [0, 0], standup: [0, 4.6, 3], coffee: [-19, 1.5, 4], breaker: -5, server: [18.6, -6.5], printer: [-13, 2.5], door: [17.5, 12.5],
    solids: [[-7.4, -9.5, .3, 7, 1.7, 'wall'], [6.6, -10, .3, 6, 1.7, 'wall'], [-7.4, 10.4, .3, 5, 1.7, 'wall'], [14.4, 3.1, .3, 4.4, 1.7, 'wall'], [1, 12.6, 4.4, 1.5, .9, 'sofa']], slicks: [[-9.6, -.6, 1.7], [9.8, 3, 1.8], [0, -4.9, 1.3]],
    items: { chair: [[-10, -4], [7.5, 6.5], [11, 7]], plant: [[-18, 12], [18.4, -12.4], [5, -12.6]], duck: [[-13.5, -5.5]], bin: [[-5.6, -11.5], [15.5, 9.5]], monitor: [[-18.6, -12.6]], fish: [[-16.5, 3.4]], extinguisher: [[15.6, -5], [-17.5, -7.5]], wrench: [[-2.6, 2.2]] }, shelf: [2.5, S], nooks: [[18.7, -2.4], [16.2, -12.6], [18.9, 8.4], [-18.6, 11.4], [-8.6, -6.1], [6, 9.5]], posters: [[-19.96, -9.4, 0], [-19.96, -2, 1], [7.1, -13.96, 2], [-8.3, -13.96, 3], [19.96, 7.5, 4], [-9, 13.96, 5], [15.6, 13.96, 6]],
  },
  {
    name: 'The Warehouse', tag: 'The rent is low because of the forklift.', theme: 'warehouse', room: { x: 20, z: 13 }, money: 7000, heat: [3, 3.4, 3.8, 4.2, 4.6], parts: { code: 1, art: 1, sound: 1, hype: 1, design: 1, qa: 2 }, spawn: [-3, 8.8], events: { standup: 1, raccoon: 1, outage: 2, printer: 2, investor: 3, fire: 3 },
    desks: [['code', -16.4, -11.3, N], ['code', -12.2, -11.3, N], ['produce', -2.6, -11, N], ['produce', 2.6, -11, N], ['art', 10.4, -11.9, N], ['art', 14, -11.9, N], ['sound', -18.7, 5.4, W], ['sound', -18.7, 9.4, W], ['pr', -9.2, 11.5, S], ['pr', -5, 11.5, S], ['qa', 3.4, 11.7, S], ['qa', 7, 11.7, S]],
    benches: [[-9, -5.8], [9, -5.8], [-9, 5.8], [9, 5.8]], button: [15.4, 0], standup: [14.6, 8.4, 2.6], coffee: [-19, -3.6, 3.4], breaker: 1.6, server: [18.6, -7], printer: [18.4, 11.4], door: [18, 4.6],
    solids: [[0, -5.8, 6, 1.1, 2.7, 'shelf'], [0, 5.8, 6, 1.1, 2.7, 'shelf'], [-15.2, -5.8, 2.4, 1.1, 2.7, 'shelf'], [16.4, -4.2, 1.2, 1.2, 1.2, 'crate'], [-14, 7.6, 1.2, 1.2, 1.2, 'crate']],
    belts: [[-.6, 0, 29, 2, 1, 0, 2.6]], carts: [{ kind: 'forklift', path: [[-13.6, -3], [12.6, -3], [12.6, 3], [-13.6, 3]], speed: 4.2, r: 1.05 }],
    items: { chair: [[-15, 1.8], [4, 8.6]], bin: [[6.4, -11.8]], duck: [[12, 9.8]], monitor: [[-18.6, -11.6]], fish: [[-17, -1.2]], plant: [[-18.6, 12]], extinguisher: [[15.6, -8.6], [-13.8, -8.2]], wrench: [[-5.2, -8.2]] }, shelf: [12.4, S], nooks: [[18.7, -3], [17.6, -11.8], [-18.8, 1.8], [-13.4, 12], [-8.2, -12.2], [11.2, 11.6]], posters: [[-19.96, -8, 1], [19.96, 9, 6], [-8.6, -12.96, 3], [7.4, -12.96, 0]],
  },
  {
    name: 'The Cruise Ship', tag: 'Team building, at sea, in a storm.', theme: 'ship', room: { x: 21, z: 10.5 }, money: 10000, heat: [3.4, 3.7, 4, 4.4, 4.8], parts: { code: 1, art: 1, sound: 1, hype: 1, design: 1, qa: 1 }, spawn: [0, 2.7], events: { investor: 1, standup: 1, raccoon: 1, outage: 2, fire: 2 }, sway: { force: 5.2, secs: 9, tilt: .055 },
    desks: [['code', -17.6, -8.9, N], ['code', -13.4, -8.9, N], ['produce', -7.6, -8.7, N], ['produce', 7.6, -8.7, N], ['art', 12.4, -9.5, N], ['art', 16, -9.5, N], ['sound', 19.7, -3, E], ['sound', 19.7, 1, E], ['pr', -17, 9, S], ['pr', -12.8, 9, S], ['qa', 9.4, 9.2, S], ['qa', 13, 9.2, S]],
    benches: [[-14.4, -.2], [14, -1.2], [-3.4, -4.2], [3.4, -4.2]], button: [0, 0], standup: [0, 7.4, 2.4], coffee: [-20, 1.4, 3], breaker: -5, server: [19.6, 6.6], door: [17.4, 8],
    solids: [[-5.6, 9.4, 2.6, 1, .9, 'sofa'], [5.2, 9.4, 1.2, 1.2, 1.2, 'crate']], pits: [[-8, 1, 6.4, 4.4, 'pool'], [8, 1, 6.4, 4.4, 'pool']], slicks: [[-8, 4.4, 1.2], [8, -2.2, 1.2]], carts: [{ kind: 'piano', path: [[-15.5, 5.6], [15.5, 5.6]], speed: 4.6, r: 1, bounce: true }],
    items: { chair: [[-10.8, -3.4], [11, -4.6]], plant: [[-20, -9.6], [4.2, -9.4]], duck: [[-8, -2.4]], bin: [[-4, -9.4]], fish: [[-18.6, 4]], monitor: [[-20, 7]], extinguisher: [[17.2, 4.6], [-10.4, -7]], wrench: [[2.6, 2.6]] }, shelf: [0, S], nooks: [[19.6, 3.9], [19.6, -9.4], [19.8, -6.6], [-20, 9.4], [-9.8, 9.6], [2.4, 9.4]], posters: [],
  },
  {
    name: 'The Volcano Lair', tag: 'The publisher\'s summer house. Mind the lava.', theme: 'volcano', room: { x: 21, z: 14 }, money: 14000, heat: [4, 4.5, 5, 5.5, 6], parts: { code: 1, art: 1, sound: 1, hype: 1, design: 1, qa: 1 }, spawn: [0, 10], events: { investor: 1, standup: 1, raccoon: 1, outage: 1, printer: 2, fire: 2 },
    desks: [['code', -16.6, -12.2, N], ['code', -12.4, -12.2, N], ['produce', -2.6, -11.8, N], ['produce', 2.6, -11.8, N], ['art', 12, -12.9, N], ['art', 15.6, -12.9, N], ['sound', 19.6, -3.4, E], ['sound', 19.6, .8, E], ['pr', -16.6, 12.2, S], ['pr', -12.4, 12.2, S], ['qa', 11, 12.6, S], ['qa', 14.6, 12.6, S]],
    benches: [[0, -3.4], [0, 3.4], [-14.2, 0], [14, 0]], button: [0, 0], standup: [0, 9.6, 2.6], coffee: [-20, 3.4, 3.4], breaker: -4, server: [19.4, -9], printer: [-19.4, 8.6], door: [18.6, 9],
    solids: [[-8, -12.8, 1.8, 1.4, 2.2, 'rock'], [7.8, -12.8, 1.6, 1.4, 1.9, 'rock'], [-7.4, 12.8, 1.6, 1.2, 1.7, 'rock'], [6.2, 12.9, 1.8, 1.2, 1.4, 'rock']],
    pits: [[-7.4, -3.6, 6.4, 4.4, 'lava'], [-7.4, 3.6, 6.4, 4.4, 'lava'], [7.4, -3.6, 6.4, 4.4, 'lava'], [7.4, 3.6, 6.4, 4.4, 'lava']],
    lifts: [{ w: 2, d: 2, a: [-9.4, 3.6], b: [-5.4, 3.6], secs: 6 }, { w: 2, d: 2, a: [9.4, -3.6], b: [5.4, -3.6], secs: 6 }], springs: [{ x: -11.8, z: -4.4, to: [-1.8, -5.6] }, { x: 11.8, z: 4.4, to: [1.8, 5.6] }], gloves: [{ x: -7.4, z: -1.9, dir: [0, 1], len: 3.6, every: 5200, at: 0 }, { x: 7.4, z: 1.9, dir: [0, -1], len: 3.6, every: 5200, at: 2600 }],
    carts: [{ kind: 'boulder', path: [[-12, -7.6], [11.6, -7.6], [11.6, 7.4], [-12, 7.4]], speed: 4.6, r: 1.1 }],
    items: { chair: [[-16, 5], [16, 4.6]], plant: [[-20, -13]], duck: [[17.4, -6.6]], bin: [[5.8, -13]], fish: [[-17.6, 1.4]], monitor: [[-20, -9]], extinguisher: [[16.4, -9.4], [-18.6, -8]], wrench: [[2.4, 0]] }, shelf: [0, S], nooks: [[19.4, -6], [19.2, -12.8], [19.8, 4.2], [-20, 12.8], [-20, -6.4], [3.6, 12.8]], posters: [[20.96, -11, 1], [-20.96, 11, 5]],
  },
  {
    // Secret. walls: for each of the 7 rows of 10 cells, which of the 9 lines between cells are walled (v), and which cells have a wall below them (h)
    name: 'The Back Office', tag: 'You fell through the floor. There is no reception here.', theme: 'backrooms', room: { x: 22, z: 15.4 }, money: 14000, heat: [3.4, 3.7, 4, 4.4, 4.8], parts: { code: 1, art: 1, sound: 1, hype: 1, design: 1, qa: 1 }, spawn: [0, 9.6], events: { outage: 1, printer: 2, fire: 3 },
    maze: { cell: 4.4, v: [[3, 8], [5], [1, 3, 7], [2, 8], [1, 3, 6], [2, 4, 7], [3, 7]], h: [[0, 3, 5, 6], [1, 3, 4, 6, 8], [1, 8], [1, 3, 4, 5, 8], [0, 4, 7], [0, 2, 6, 8]], calm: [[0, 0], [0, 1], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [2, 3], [2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [3, 5], [3, 6], [3, 0], [4, 0], [3, 9], [4, 9], [6, 4], [6, 5], [6, 0], [6, 1], [6, 8], [6, 9], [5, 0], [5, 8]] }, entities: { wires: [1, 3], smile: [1, 4] },
    desks: [['code', -20, -14.3, N], ['code', -15.7, -14.3, N], ['produce', -2.6, -13.4, N], ['produce', 2.6, -13.4, N], ['art', 15.1, -14.3, N], ['art', 19.3, -14.3, N], ['sound', -20.9, .4, W], ['sound', -20.9, 4.8, W], ['pr', -15.2, 14.1, S], ['pr', -19.4, 14.1, S], ['qa', 15.8, 14.3, S], ['qa', 20.1, 14.3, S]],
    benches: [[-5, -2.2], [5, -2.2], [-17.6, 8.8], [15.4, 8.8]], button: [0, -2.2], standup: [0, 10.6, 2.6], coffee: [21, 0, 2.6], breaker: -5, server: [20.9, 4.4], printer: [-6.6, 14.2], door: [10.8, 14.4],
    solids: [], items: { chair: [[-8, 9], [9, -9]], plant: [[-10.6, -10], [21.2, -9.8]], duck: [[11, 4.4]], bin: [[8, 14.4]], fish: [[-11, 1]], monitor: [[-16.4, -5]], extinguisher: [[18.6, 1.4], [-3.4, -5.8]], wrench: [[2.4, .8]] }, shelf: [0, S], nooks: [[21, -7.6], [10.4, -14.4], [-21, -1.4], [-12, 14.4], [-20.8, -9], [4.4, 14]], posters: [],
  },
];

// Turn the maze lines into walls, merging neighbours, and into the routes its residents walk
const HIGH = 4.6;
function buildMaze(m, R) {
  const c = m.cell, X = i => i * c - R.x, Z = j => j * c - R.z, t = .5, walls = [], cols = R.x * 2 / c, rows = m.v.length, put = (x, z, w, d) => walls.push({ x, z, w, d, h: HIGH, look: 'maze' });
  for (let i = 1; i < cols; i++) for (let j = 0; j < rows; j++) if (m.v[j].includes(i)) { let e = j; while (e + 1 < rows && m.v[e + 1].includes(i)) e++; put(X(i), (Z(j) + Z(e + 1)) / 2, t, (e - j + 1) * c + (j ? t : 0) + (e < rows - 1 ? t : 0) - .02); j = e; }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) if (m.h[j].includes(i)) { let e = i; while (e + 1 < cols && m.h[j].includes(e + 1)) e++; put((X(i) + X(e + 1)) / 2, Z(j + 1), (e - i + 1) * c, t); i = e; }
  const id = (r, q) => r * cols + q, calm = new Set(m.calm.map(([r, q]) => id(r, q))), halls = Array.from({ length: rows * cols }, (_, k) => { const r = Math.floor(k / cols), q = k % cols, to = []; if (!m.v[r].includes(q) && q) to.push(k - 1); if (!m.v[r].includes(q + 1) && q < cols - 1) to.push(k + 1); if (r && !m.h[r - 1].includes(q)) to.push(k - cols); if (r < rows - 1 && !m.h[r].includes(q)) to.push(k + cols); return { x: X(q) + c / 2, z: Z(r) + c / 2, calm: calm.has(k), to }; });
  for (const h of halls) h.prowl = h.to.filter(k => !halls[k].calm); return { walls, halls };
}
const desk = ([kind, x, z, dir], id) => { const [a, b] = SIZE[kind], w = dir[0] ? b : a, d = dir[0] ? a : b, [dx, dz] = dir, o = a / 2 + .42; return { id, kind, x, z, w, d, dir, seat: [x - dx * 1.35, z - dz * 1.35], tray: [x - dz * o, z + dx * o], ry: Math.atan2(dx, dz) }; };
// The dev room: type "devroom" in the chat before a level starts. One desk per mini game: a column for each kind, and the row says which game.
const DEV_ROOM = {
  dev: true, name: 'Dev Room', tag: 'Every desk game, as often as you like. Nothing counts.', theme: 'dev', room: { x: 20, z: 13 }, money: 0, heat: [3, 3, 3, 3, 3], parts: {}, spawn: [0, 10.4], events: {},
  desks: ['code', 'art', 'sound', 'pr', 'produce', 'qa'].flatMap((k, c) => [0, 1, 2, 3].map(r => [k, -15.6 + c * 6.1, -8.4 + r * 5, N])),
  benches: [], button: [18.6, 11.6], standup: [0, 10.4, 1], coffee: [-19.2, 11, 2.4], breaker: 0, door: [14, 12.4], solids: [], items: {}, shelf: [0, S], nooks: [[19, -11.6], [16, -12], [-19, -11.8], [-16.6, 12], [19, 5], [12, 12]], posters: [],
};
const build = (l, n) => {
  const count = {}, stations = l.desks.map(a => desk(a, a[0] + (count[a[0]] = (count[a[0]] || 0) + 1))), benches = l.benches.map(([x, z], id) => ({ id, x, z, w: 2.5, d: 1.3, r: 2.1 })), R = l.room, [cx, cz, cl] = l.coffee;
  const spots = { button: { x: l.button[0], z: l.button[1], r: 2.3 }, board: { x: 0, z: -R.z + .8, r: 3 }, coffee: { x: cx, z: cz, r: 2.4, len: cl, side: Math.sign(cx) }, breaker: { x: -R.x + .6, z: l.breaker, r: 2.4 }, standup: { x: l.standup[0], z: l.standup[1], r: l.standup[2] }, door: { x: l.door[0], z: l.door[1] } };
  if (l.server) spots.server = { x: l.server[0], z: l.server[1], r: 4.2 }; if (l.printer) spots.printer = { x: l.printer[0], z: l.printer[1], r: 2.2 };
  const solids = [...stations.map(s => ({ x: s.x, z: s.z, w: s.w, d: s.d, h: 1.1 })), ...benches.map(b => ({ x: b.x, z: b.z, w: b.w, d: b.d, h: 1 })), { x: l.button[0], z: l.button[1], w: 1.5, d: 1.5, h: 1 }, { x: cx, z: cz, w: 1.5, d: cl, h: 1.15 }, ...(l.server ? [{ x: l.server[0], z: l.server[1], w: 1.6, d: 3.4, h: 2.4 }] : []), ...(l.printer ? [{ x: l.printer[0], z: l.printer[1], w: 1.3, d: 1.1, h: 1.2 }] : []), ...l.solids.map(([x, z, w, d, h, look]) => ({ x, z, w, d, h, look }))];
  const maze = l.maze && buildMaze(l.maze, R); if (maze) solids.push(...maze.walls);
  // busy: there is a desk or bench in the middle of that cell
  if (maze) for (const h of maze.halls) h.busy = solids.some(s => Math.abs(h.x - s.x) < s.w / 2 + .5 && Math.abs(h.z - s.z) < s.d / 2 + .5);
  const rect = ([x, z, w, d, look]) => ({ x, z, w, d, look });
  return { ...l, n, kinds: [...new Set(stations.map(s => s.kind))], room: { ...R, h: HIGH }, halls: maze?.halls, entities: l.entities || {}, stations, benches, spots, solids, pits: (l.pits || []).map(rect), slicks: (l.slicks || []).map(([x, z, r]) => ({ x, z, r })), belts: (l.belts || []).map(([x, z, w, d, dx, dz, v]) => ({ x, z, w, d, dx, dz, v })), lifts: l.lifts || [], springs: l.springs || [], gloves: l.gloves || [], carts: l.carts || [], spawns: Object.entries(l.items).flatMap(([k, a]) => a.map(([x, z]) => [k, x, z])) };
};
export const LEVELS = LEVELS_RAW.map(build);
LEVELS.dev = build(DEV_ROOM, 'dev');   // not in the list, so it is never part of the campaign
// Which parts customers order on a given day of a level
export const partsOn = (L, day) => Object.keys(L.parts).filter(k => L.parts[k] <= day);

// ---------- geometry, used by both the server and the browser ----------
const within = (o, x, z, m = 0) => Math.abs(x - o.x) < o.w / 2 + m && Math.abs(z - o.z) < o.d / 2 + m;
export const pitAt = (L, x, z) => L.pits.find(p => within(p, x, z, -.12));
export function liftAt(l, t) { const p = t / 1000 / l.secs * Math.PI * 2, k = (1 - Math.cos(p)) / 2, v = Math.sin(p) * Math.PI / l.secs; return { x: l.a[0] + (l.b[0] - l.a[0]) * k, z: l.a[1] + (l.b[1] - l.a[1]) * k, vx: (l.b[0] - l.a[0]) * v, vz: (l.b[1] - l.a[1]) * v, w: l.w, d: l.d }; }
const onLift = (L, x, z, t) => { for (const l of L.lifts) { const q = liftAt(l, t); if (within(q, x, z, .2)) return q; } };
// Height of whatever is underfoot. Over a pit that is a very long way down.
export function floorAt(L, x, z, y, t = 0) {
  let f = pitAt(L, x, z) && !onLift(L, x, z, t) ? PIT : 0; for (const s of L.solids) if (within(s, x, z, .2) && y >= s.h - .06) f = Math.max(f, s.h); return f;
}
// Push a circle out of solid boxes and walls. wary: also stay out of pits (bugs and visitors are not stupid).
export function collide(L, p, r = .45, wary = false) {
  const out = (s, m) => { const hx = s.w / 2 + m, hz = s.d / 2 + m, dx = p.x - s.x, dz = p.z - s.z; if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = s.x + Math.sign(dx || 1) * hx; else p.z = s.z + Math.sign(dz || 1) * hz; } };
  for (const s of L.solids) if ((p.y || 0) < s.h - .05) out(s, r); if (wary) for (const s of L.pits) out(s, r); if ((p.y || 0) < -.3) for (const s of L.pits) if (within(s, p.x, p.z, .5)) { p.x = Math.max(s.x - s.w / 2 + r, Math.min(s.x + s.w / 2 - r, p.x)); p.z = Math.max(s.z - s.d / 2 + r, Math.min(s.z + s.d / 2 - r, p.z)); }
  p.x = Math.max(-L.room.x + r, Math.min(L.room.x - r, p.x)); p.z = Math.max(-L.room.z + r, Math.min(L.room.z - r, p.z)); return p;
}
// Is there a straight view from a to b, with no wall as tall as the ceiling in between?
export function sees(L, ax, az, bx, bz, pad = 0) {
  for (const s of L.solids) { if (s.look !== 'maze') continue; let lo = 0, hi = 1; for (const [p, d, c, h] of [[ax, bx - ax, s.x, s.w / 2 + pad], [az, bz - az, s.z, s.d / 2 + pad]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p - c) > h) lo = 2; continue; } const u = (c - h - p) / d, v = (c + h - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } if (lo < hi) return false; } return true;
}
// The cable monster is this wide, so a hallway with it in is a hallway you are not using. The grin needs this long a look.
export const WIRES_R = 1.12, STARE = 1700;
// How the ground itself carries you: belts and moving platforms
export function carry(L, x, z, t) { for (const b of L.belts) if (within(b, x, z)) return { x: b.dx * b.v, z: b.dz * b.v, belt: true }; if (L.lifts.length && pitAt(L, x, z)) { const q = onLift(L, x, z, t); if (q) return { x: q.vx, z: q.vz }; } return null; }
export const slick = (L, x, z) => L.slicks.some(s => Math.hypot(x - s.x, z - s.z) < s.r);
export const swayAt = (L, t) => (L.sway ? Math.sin(t / 1000 / L.sway.secs * Math.PI * 2) : 0);            // -1 to 1, tips north and south
export function cartAt(c, t) {
  const pts = c.bounce ? [...c.path, ...c.path.slice(1, -1).reverse()] : c.path, legs = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { p, q, l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }), all = legs.reduce((a, l) => a + l.l, 0); let d = t / 1000 * c.speed % all;
  for (const { p, q, l } of legs) { if (d <= l) { const k = d / l, e = c.bounce ? (1 - Math.cos(k * Math.PI)) / 2 : k; return { x: p[0] + (q[0] - p[0]) * e, z: p[1] + (q[1] - p[1]) * e, dx: (q[0] - p[0]) / l, dz: (q[1] - p[1]) / l, go: d }; } d -= l; }
}
export function gloveAt(g, t) { const k = ((t - g.at) % g.every + g.every) % g.every / 1000; return k < .7 ? { reach: 0, warn: k / .7 } : k < .82 ? { reach: (k - .7) / .12, hit: true } : k < 1.15 ? { reach: 1 } : k < 1.9 ? { reach: 1 - (k - 1.15) / .75 } : { reach: 0 }; }
export function openSpot(L, rnd = Math.random) { for (let i = 0; i < 60; i++) { const p = { x: (rnd() * 2 - 1) * (L.room.x - 1.5), z: (rnd() * 2 - 1) * (L.room.z - 2) }; if (!L.solids.some(s => within(s, p.x, p.z, .7)) && !L.pits.some(s => within(s, p.x, p.z, .7))) return p; } return { x: L.spawn[0], z: L.spawn[1] }; }
