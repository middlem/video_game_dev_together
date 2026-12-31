// One 14x14 picture per game topic, for the art desk. Drawn with tiny shape commands:
// e: ellipse [cx, cy, rx, ry]   r: rectangle [x, y, w, h]   p: single cells [x, y, x, y, ...]
// Colours are palette numbers: 1 black 2 red 3 orange 4 yellow 5 green 6 blue 7 purple 8 pink 9 brown. 0 is empty paper.
import { GRID } from '../shared.js';
const DRAW = {
  'Taxes': [['r', 6, 2, 1, 10, 12], ['r', 4, 3, 2, 8, 3], ['r', 2, 3, 6, 2, 2], ['r', 1, 6, 6, 2, 2], ['r', 1, 3, 9, 2, 2], ['r', 1, 6, 9, 2, 2], ['r', 5, 9, 6, 2, 5]],
  'Geese': [['e', 6, 8, 9.5, 4.5, 3], ['r', 6, 8, 3, 3, 6], ['e', 6, 9.5, 2.5, 2.2, 2], ['r', 3, 11, 2, 3, 1], ['p', 1, 10, 2], ['e', 7, 6, 9.5, 2.5, 1.4], ['r', 3, 6, 12, 1, 2], ['r', 3, 9, 12, 1, 2]],
  'Divorce': [['e', 2, 4.2, 4.6, 3, 2.8], ['e', 2, 9.8, 4.6, 3, 2.8], ['r', 2, 2, 5, 10, 3], ['r', 2, 3, 8, 8, 2], ['r', 2, 5, 10, 4, 1], ['r', 2, 6, 11, 2, 1], ['p', 1, 7, 3, 7, 4, 6, 5, 6, 6, 7, 7, 7, 8, 6, 9, 6, 10]],
  'Hot Dogs': [['e', 9, 7, 8, 6.5, 3.6], ['r', 2, 0, 6, 14, 3], ['r', 4, 2, 6, 2, 1], ['r', 4, 4, 7, 2, 1], ['r', 4, 6, 6, 2, 1], ['r', 4, 8, 7, 2, 1], ['r', 4, 10, 6, 2, 1]],
  'Medieval War': [['e', 6, 7, 6, 5.5, 5], ['r', 6, 2, 2, 10, 6], ['e', 6, 7, 9, 4, 4.5], ['r', 4, 6, 2, 2, 11], ['r', 4, 2, 5, 10, 2], ['r', 2, 3, 3, 2, 1], ['r', 2, 9, 9, 1, 1]],
  'Ghosts': [['e', 7, 7, 6, 4.6, 5], ['r', 7, 2, 6, 10, 6], ['p', 0, 4, 11, 7, 11, 10, 11], ['r', 1, 4, 4, 2, 3], ['r', 1, 8, 4, 2, 3], ['r', 8, 6, 8, 2, 2]],
  'Middle Management': [['r', 9, 1, 5, 12, 7], ['r', 1, 5, 2, 4, 1], ['r', 1, 4, 3, 1, 2], ['r', 1, 9, 3, 1, 2], ['r', 3, 1, 8, 12, 1], ['r', 4, 6, 7, 2, 3]],
  'Frogs': [['e', 5, 7, 8.5, 6, 4], ['e', 5, 3.8, 4, 2.2, 2.2], ['e', 5, 10.2, 4, 2.2, 2.2], ['r', 1, 3, 3, 2, 2], ['r', 1, 9, 3, 2, 2], ['r', 2, 4, 9, 6, 1], ['r', 8, 6, 10, 2, 1]],
  'Laundry': [['r', 6, 4, 1, 5, 9], ['e', 6, 8.5, 10, 4, 2.6], ['r', 2, 4, 1, 5, 2], ['r', 4, 4, 4, 5, 1], ['r', 4, 4, 6, 5, 1], ['r', 2, 11, 9, 2, 3]],
  'Vampires': [['e', 7, 7, 7.5, 4.4, 5], ['e', 1, 7, 3.6, 4.6, 2.6], ['p', 7, 4, 4, 5, 4, 8, 4, 9, 4, 4, 5, 9, 5], ['r', 2, 4, 6, 2, 2], ['r', 2, 8, 6, 2, 2], ['r', 1, 5, 9, 4, 1], ['r', 2, 5, 10, 1, 1], ['r', 2, 8, 10, 1, 1]],
  'Dads': [['e', 3, 7, 7.5, 4.5, 5], ['r', 6, 2, 2, 10, 3], ['r', 6, 1, 4, 12, 1], ['r', 1, 4, 6, 2, 1], ['r', 1, 8, 6, 2, 1], ['r', 9, 3, 8, 8, 2], ['r', 9, 2, 9, 2, 1], ['r', 9, 10, 9, 2, 1]],
  'Parallel Parking': [['r', 2, 1, 6, 12, 4], ['r', 2, 3, 3, 8, 3], ['r', 6, 4, 4, 3, 2], ['r', 6, 8, 4, 2, 2], ['e', 1, 3.8, 10.2, 1.7, 1.7], ['e', 1, 10.2, 10.2, 1.7, 1.7], ['r', 4, 12, 7, 1, 2]],
  'Soup': [['e', 6, 7, 7.5, 6, 5], ['r', 0, 0, 1, 14, 5], ['r', 3, 2, 6, 10, 2], ['r', 5, 4, 6, 2, 1], ['r', 2, 8, 6, 2, 1], ['r', 9, 10, 2, 1, 5], ['r', 6, 4, 12, 6, 1]],
  'Space Marines': [['e', 6, 7, 6, 5.4, 5], ['r', 6, 3, 9, 8, 3], ['r', 4, 3, 5, 8, 3], ['r', 1, 6, 5, 2, 2], ['r', 1, 5, 9, 4, 1], ['r', 2, 6, 0, 2, 3]],
  'Raccoons': [['e', 9, 7, 7.5, 5.4, 4.6], ['r', 9, 2, 1, 3, 3], ['r', 9, 9, 1, 3, 3], ['r', 1, 2, 6, 10, 2], ['r', 4, 4, 6, 2, 2], ['r', 4, 8, 6, 2, 2], ['r', 3, 5, 9, 4, 2], ['r', 1, 6, 9, 2, 1]],
  'Wizards': [['r', 7, 6, 0, 2, 2], ['r', 7, 5, 2, 4, 3], ['r', 7, 4, 5, 6, 3], ['r', 4, 3, 7, 8, 1], ['r', 7, 1, 8, 12, 2], ['p', 4, 7, 3, 5, 5, 8, 6], ['e', 6, 7, 11.2, 3.2, 2.2]],
  'IKEA Furniture': [['r', 9, 2, 1, 10, 12], ['r', 4, 3, 2, 8, 3], ['r', 4, 3, 6, 8, 3], ['r', 4, 3, 10, 8, 2], ['r', 2, 4, 2, 1, 3], ['r', 6, 5, 2, 2, 3], ['r', 5, 8, 6, 2, 3], ['r', 7, 4, 7, 2, 2], ['r', 1, 6, 11, 3, 1]],
  'Clowns': [['e', 2, 2.6, 5.5, 2.6, 3], ['e', 2, 11.4, 5.5, 2.6, 3], ['e', 4, 7, 7, 4.4, 5.2], ['r', 6, 4, 4, 2, 2], ['r', 6, 8, 4, 2, 2], ['e', 2, 7, 7.5, 1.4, 1.4], ['r', 1, 4, 10, 6, 1], ['r', 5, 5, 0, 4, 2]],
  'Existential Dread': [['e', 7, 7, 7, 6.4, 6.4], ['e', 1, 7, 7, 4.6, 4.6], ['e', 6, 7, 7, 3, 3], ['e', 4, 7, 7, 1.4, 1.4]],
  'Retirement Homes': [['e', 7, 7, 3.4, 4.4, 3.2], ['e', 8, 7, 7.5, 4, 4.4], ['r', 1, 3, 6, 3, 2], ['r', 1, 8, 6, 3, 2], ['r', 1, 6, 6, 2, 1], ['r', 2, 5, 9, 4, 1], ['r', 5, 3, 12, 8, 2]],
};
export const TOPICS = Object.keys(DRAW);
// Chaos settings: how often a picture is turned on its side, and the most colours that get swapped for wrong ones.
const TURN = .5, SWAPS = 3;
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
export function scramble(pic) {
  const used = shuffle([...new Set(pic)].filter(v => v)), spare = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => !used.includes(v))), n = Math.min(1 + Math.floor(Math.random() * SWAPS), used.length, spare.length), swap = new Map(used.slice(0, n).map((v, i) => [v, spare[i]]));
  const turn = Math.random() < TURN ? (Math.random() < .5 ? 1 : -1) : 0, N = GRID - 1;
  return pic.map((_, i) => { const x = i % GRID, y = Math.floor(i / GRID), v = turn === 1 ? pic[(N - x) * GRID + y] : turn === -1 ? pic[x * GRID + N - y] : pic[i]; return swap.get(v) ?? v; });
}
export function picture(topic, flip = Math.random() < .5) {
  const ops = DRAW[topic] || DRAW[TOPICS[Math.floor(Math.random() * TOPICS.length)]], out = Array(GRID * GRID).fill(0), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < GRID && y < GRID) out[y * GRID + (flip ? GRID - 1 - x : x)] = c; };
  for (const [k, c, ...a] of ops) {
    if (k === 'p') for (let i = 0; i < a.length; i += 2) set(a[i], a[i + 1], c);
    if (k === 'r') for (let y = 0; y < a[3]; y++) for (let x = 0; x < a[2]; x++) set(a[0] + x, a[1] + y, c);
    if (k === 'e') for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (((x + .5 - a[0]) / a[2]) ** 2 + ((y + .5 - a[1]) / a[3]) ** 2 <= 1) set(x, y, c);
  }
  return out;
}
