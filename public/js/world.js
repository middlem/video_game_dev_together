// Builds the office and everything in it that is not a person.
import * as THREE from 'three';
import { TRAY_H, WEAR, TRACKS, PALETTE, GRID } from '../shared.js';
import { swayAt } from '../levels.js';
import { buildShell, solidModel, flicker, THEMES } from './places.js';

const grad = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); grad.needsUpdate = true;
const mats = new Map();
export function mat(color, opt) { const k = color + JSON.stringify(opt || ''); if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color, gradientMap: grad, ...opt })); return mats.get(k); }
const shared = m => [...mats.values(), ...Object.values(badge)].includes(m);
export function mesh(geo, color, x = 0, y = 0, z = 0, opt) { const m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color, opt)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
export const cyl = (r1, r2, h, c, x, y, z, n = 14, o) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z, o);
export const ball = (r, c, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, o);
const soft = new Map();
// A box with soft corners: push every point of a subdivided box onto a rounded shell.
export function softBox(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2, d / 2); const n = 9, key = [w, h, d, r].join(); if (soft.has(key)) return soft.get(key);
  const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), lim = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const even = (x, half) => { const t = Math.round((x / half + 1) / 2 * n); return t <= 4 ? -half + r * t / 4 : half - r * (n - t) / 4; }; // most segments go to the corners
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(even(v.x, w / 2), even(v.y, h / 2), even(v.z, d / 2)); c.copy(v).clamp(lim.clone().negate(), lim); v.sub(c).normalize(); q.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x, c.y, c.z); }
  soft.set(key, g); return g;
}
export const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = f => { f(g, w, h); t.needsUpdate = true; }; return t;
}
export function wrap(g, text, x, y, w, lh, max = 9) {
  const words = String(text).split(' '); let line = '', n = 0;
  for (const wd of words) { if (g.measureText(line + wd).width > w && line) { g.fillText(line.trim(), x, y); y += lh; line = ''; if (++n >= max) return y; } line += wd + ' '; }
  g.fillText(line.trim(), x, y); return y + lh;
}
const KIND = { code: '#3f7de8', produce: '#e8483f', art: '#e85fae', sound: '#8a5be0', pr: '#f0a11f', qa: '#35a853' };
export const HEAD = '"Lilita One", "Arial Black", Impact, sans-serif', BODY = 'Figtree, "Trebuchet MS", sans-serif';

export function drawCover(g, w, h, cover, title) {
  const top = h * .2; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  if (cover) { const s = w / GRID, sy = (h - top) / GRID; for (let i = 0; i < cover.length; i++) { g.fillStyle = PALETTE[+cover[i]]; g.fillRect((i % GRID) * s, top + Math.floor(i / GRID) * sy, s + 1, sy + 1); } }
  else { g.fillStyle = '#ff00d4'; g.fillRect(0, top, w, h); g.fillStyle = '#1d1a26'; for (let i = 0; i < 36; i++) if ((i + Math.floor(i / 6)) % 2) g.fillRect((i % 6) * w / 6, top + Math.floor(i / 6) * (h - top) / 6, w / 6, (h - top) / 6); g.fillStyle = '#fff'; g.font = `${w * .1}px ${HEAD}`; g.textAlign = 'center'; g.fillText('ART GOES HERE', w / 2, h * .62); }
  g.fillStyle = '#1d1a26'; g.fillRect(0, 0, w, top); g.fillStyle = '#ffe066'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = w * .13; g.font = `${fs}px ${HEAD}`; while (g.measureText(title).width > w * 1.8 && fs > 8) { fs -= 1; g.font = `${fs}px ${HEAD}`; }
  if (g.measureText(title).width <= w * .92) g.fillText(title, w / 2, top / 2);
  else { const ws = title.split(' '); let a = '', b = title; for (let i = 1; i < ws.length; i++) { a = ws.slice(0, i).join(' '); b = ws.slice(i).join(' '); if (a.length >= b.length) break; } g.fillText(a, w / 2, top * .3, w * .94); g.fillText(b, w / 2, top * .72, w * .94); }
  g.textBaseline = 'alphabetic';
}

// A coloured tile with a part's icon on it. done: already on a bench. faint: not made yet.
export function drawIcon(g, track, x, y, s, look = '') {
  const T = TRACKS[track]; g.save(); g.translate(x, y); if (look === 'done') g.globalAlpha = .3; g.fillStyle = T.color; g.beginPath(); g.roundRect(0, 0, s, s, s * .2); g.fill();
  g.scale(s / 32, s / 32); g.translate(4, 4); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(T.icon)); g.restore();
  if (look === 'done') { g.save(); g.translate(x, y); g.scale(s / 32, s / 32); g.strokeStyle = '#1d1a26'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(6, 17); g.lineTo(13, 24); g.lineTo(26, 8); g.stroke(); g.restore(); }
}

// ---------- items people can carry ----------
const INK2 = '#1d1a26', badge = {}, iconMat = k => badge[k] ||= new THREE.MeshBasicMaterial({ map: canvasTex(96, 96, g => { g.fillStyle = TRACKS[k].color; g.fillRect(0, 0, 96, 96); drawIcon(g, k, 0, 0, 96); }) });
const face = (k, s, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), iconMat(k)); m.position.set(x, y, z); return m; };
const both = (k, s, y, z) => { const b = face(k, s, 0, y, -z); b.rotation.y = Math.PI; return [face(k, s, 0, y, z), b]; };
export function partModel(k) {
  const c = TRACKS[k].color, S = (w, h, d, r, col, x, y, z) => mesh(softBox(w, h, d, r), col, x, y, z);
  switch (k) {
    case 'code': return group(S(.66, .66, .1, .05, c, 0, .36, 0), box(.36, .2, .12, '#d8dbe4', .02, .58, 0), box(.09, .15, .13, INK2, .1, .58, 0), ...both(k, .34, .27, .065));
    case 'art': return group(S(.78, .64, .08, .03, '#8a5a3b', 0, .36, 0), box(.66, .52, .1, '#fffaf0', 0, .36, 0), ...both(k, .4, .36, .056));
    case 'sound': return group(S(.8, .5, .16, .06, c, 0, .3, 0), ...[-.2, .2].flatMap(x => [cyl(.1, .1, .18, '#fffaf0', x, .36, 0).rotateX(Math.PI / 2), cyl(.045, .045, .19, INK2, x, .36, 0).rotateX(Math.PI / 2)]), box(.5, .1, .18, '#fffaf0', 0, .13, 0));
    case 'hype': return group(S(.6, .56, .5, .18, '#d9a24a', 0, .3, 0), cyl(.12, .2, .14, '#d9a24a', 0, .62, 0), cyl(.14, .14, .05, '#e8483f', 0, .58, 0), ...both(k, .34, .3, .255));
    case 'design': return group(S(.58, .74, .07, .03, '#8a5a3b', 0, .4, 0), box(.48, .6, .09, '#fffaf0', 0, .37, 0), box(.22, .08, .12, '#8d93a8', 0, .75, 0), ...both(k, .34, .36, .05));
    default: return group(S(.62, .72, .1, .04, c, 0, .38, 0), box(.5, .58, .12, '#fffaf0', 0, .38, 0), ...both('qa', .36, .4, .065));
  }
}
export function boxModel(title = 'Game', cover = null) {
  const t = canvasTex(160, 200, (g, w, h) => drawCover(g, w, h, cover, title)), side = mat(INK2), f = new THREE.MeshBasicMaterial({ map: t }), m = new THREE.Mesh(new THREE.BoxGeometry(.78, .98, .22), [side, side, side, side, f, f]);
  m.position.y = .5; m.castShadow = true; const g = group(m); g.userData.free = () => { t.dispose(); f.dispose(); }; return g;
}
export function itemModel(kind) {
  if (kind.startsWith('part:')) return partModel(kind.slice(5)); if (kind === 'box') return boxModel();
  switch (kind) {
    case 'chair': return group(box(.75, .14, .75, '#e8483f', 0, .55, 0), box(.75, .75, .12, '#e8483f', 0, .98, -.34), cyl(.06, .06, .5, '#2a2736', 0, .28, 0), cyl(.36, .42, .08, '#2a2736', 0, .06, 0, 5));
    case 'plant': { const g = group(cyl(.32, .22, .45, '#d9743a', 0, .22, 0)); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.ConeGeometry(.13, .85, 5), i % 2 ? '#35a853' : '#58c26e', Math.sin(i) * .14, .8, Math.cos(i) * .14); l.rotation.set(Math.cos(i * 2) * .5, 0, Math.sin(i * 2) * .5); g.add(l); } return g; }
    case 'duck': return group(ball(.32, '#ffd23f', 0, .3, 0), ball(.21, '#ffd23f', 0, .66, .14), mesh(new THREE.ConeGeometry(.09, .2, 6).rotateX(Math.PI / 2), '#f0801f', 0, .63, .38), ball(.035, '#1d1a26', .1, .72, .31), ball(.035, '#1d1a26', -.1, .72, .31));
    case 'bin': return group(cyl(.34, .26, .7, '#7f8aa3', 0, .35, 0, 12), ball(.16, '#fffaf0', .06, .72, .02), ball(.13, '#ffe066', -.12, .7, .08));
    case 'monitor': return group(box(.85, .65, .5, '#e9dcc0', 0, .5, 0), box(.66, .46, .03, '#2b5fd9', 0, .53, .26, { emissive: '#1b3f99' }), box(.45, .15, .4, '#d3c5a5', 0, .1, 0));
    case 'fish': { const b = ball(.26, '#5aa9c9', 0, .3, 0); b.scale.set(.6, .9, 1.7); const t = mesh(new THREE.ConeGeometry(.22, .32, 4).rotateX(Math.PI / 2), '#3f86a8', 0, .3, -.52); return group(b, t, ball(.07, '#fff', .13, .38, .28), ball(.035, '#1d1a26', .18, .39, .3), ball(.07, '#fff', -.13, .38, .28), ball(.035, '#1d1a26', -.18, .39, .3)); }
    case 'wrench': { const st = '#b9c0d0', w = group(box(.16, .8, .09, st, 0, .5, 0), ...[-1, 1].map(s => { const m = box(.13, .3, .1, st, s * .15, 1.02, 0); m.rotation.z = s * -.12; return m; }), box(.42, .16, .1, st, 0, .87, 0), cyl(.15, .15, .1, st, 0, .12, 0).rotateX(Math.PI / 2), box(.18, .3, .11, '#e8483f', 0, .4, 0)); w.scale.setScalar(1.15); return group(w); }
    case 'extinguisher': return group(cyl(.18, .18, .75, '#e8483f', 0, .42, 0), cyl(.07, .12, .16, '#2a2736', 0, .86, 0), box(.08, .06, .35, '#2a2736', 0, .95, .1), box(.2, .22, .02, '#fffaf0', 0, .45, .18));
    default: return group(cyl(.15, .11, .32, '#fffaf0', 0, .16, 0), cyl(.13, .13, .02, '#5a3520', 0, .32, 0), box(.05, .16, .05, '#fffaf0', .18, .17, 0));
  }
}
export function bugModel() {
  const c = ['#8bc34a', '#e8483f', '#8a5be0', '#f0a11f'][Math.floor(Math.random() * 4)], b = ball(.32, c, 0, .28, 0); b.scale.set(1, .7, 1.25);
  const g = group(b, ball(.17, '#1d1a26', 0, .3, .38)); g.legs = [];
  for (const s of [-1, 1]) { const e = ball(.12, '#fff', s * .11, .46, .42); e.add(ball(.055, '#1d1a26', 0, .02, .09)); g.add(e); for (let i = 0; i < 3; i++) { const l = box(.3, .05, .05, '#1d1a26', s * .38, .14, -.2 + i * .2); l.rotation.z = -s * .5; g.add(l); g.legs.push(l); } }
  return g;
}
export function npcModel(kind) {
  if (kind === 'raccoon') { const b = ball(.38, '#7d7f8c', 0, .42, 0); b.scale.z = 1.4; const h = ball(.28, '#9a9caa', 0, .72, .48); const m = box(.5, .15, .1, '#2a2736', 0, .76, .7); const t = cyl(.12, .16, .8, '#4a4a55', 0, .6, -.75); t.rotation.x = -.9; return group(b, h, m, t, ball(.06, '#fff', .11, .78, .74), ball(.06, '#fff', -.11, .78, .74), ball(.05, '#1d1a26', 0, .64, .76), mesh(new THREE.ConeGeometry(.09, .18, 5), '#4a4a55', .17, 1, .44), mesh(new THREE.ConeGeometry(.09, .18, 5), '#4a4a55', -.17, 1, .44), box(.5, .04, .36, '#fffaf0', 0, .56, .86)); }
  if (kind === 'goose') { const b = ball(.38, '#fffaf0', 0, .6, 0); b.scale.z = 1.45; const n = cyl(.1, .13, .8, '#fffaf0', 0, 1.1, .42); n.rotation.x = .15; return group(b, n, ball(.17, '#fffaf0', 0, 1.52, .48), mesh(new THREE.ConeGeometry(.09, .28, 6).rotateX(Math.PI / 2), '#f0801f', 0, 1.49, .72), ball(.035, '#1d1a26', .1, 1.58, .58), ball(.035, '#1d1a26', -.1, 1.58, .58), box(.07, .3, .07, '#f0801f', .14, .14, 0), box(.07, .3, .07, '#f0801f', -.14, .14, 0)); }
  if (kind === 'robot') { // a dinner plate with a hammer and opinions
    const w = '#fffaf0', eye = s => { const e = ball(.17, '#ffffff', s * .19, .62, .2); e.add(ball(.08, '#1d1a26', 0, 0, .12)); return e; }, g = group(cyl(.5, .54, .2, w, 0, .17, 0, 22), cyl(.55, .55, .07, '#3f7de8', 0, .16, 0, 22), cyl(.36, .46, .12, '#d8dbe4', 0, .32, 0, 20), mesh(softBox(.62, .4, .4, .14), w, 0, .56, 0), eye(-1), eye(1), cyl(.02, .02, .3, '#7f8aa3', -.2, .88, 0), ball(.06, '#e8483f', -.2, 1.05, 0, { emissive: '#a00000' }));
    g.hammer = group(cyl(.045, .045, .95, '#c99a5b', 0, .45, 0), mesh(softBox(.34, .3, .52, .08), '#e8483f', 0, .95, 0)); g.hammer.position.set(.38, .42, 0); g.add(g.hammer); g.jets = group(...[-1, 1].flatMap(s => [cyl(.13, .17, .4, '#8d93a8', s * .3, .34, -.46).rotateX(Math.PI / 2 - .2), (() => { const f = new THREE.Mesh(new THREE.ConeGeometry(.13, .55, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb02e' })); f.position.set(s * .3, .36, -.92); return f; })()])); g.jets.visible = false; g.add(g.jets); g.scale.setScalar(1.1); return g;
  }
  if (kind === 'wires') { // everything you ever unplugged, standing up
    const g = new THREE.Group(), COL = ['#1d1a26', '#2a2736', '#3a3646', '#1d1a26', '#4a4458'], PLUG = ['#e8483f', '#ffd23f', '#3f7de8', '#35a853', '#fffaf0', '#e85fae']; g.limbs = [];
    const cable = (pts, r, c) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 22, r, 6), c), j = a => (Math.random() - .5) * a;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, f = .75 + j(.3), l = group(cable([[j(.3), 2.5 + j(.5), j(.3)], [Math.sin(a) * .5 + j(.3), 1.8, Math.cos(a) * .5 + j(.3)], [Math.sin(a + .8) * .75, 1, Math.cos(a + .8) * .75], [Math.sin(a) * f, .1, Math.cos(a) * f]], .07 + Math.random() * .04, COL[i % 5]), mesh(softBox(.24, .16, .24, .05), PLUG[i % 6], Math.sin(a) * f, .1, Math.cos(a) * f)); g.limbs.push(l); g.add(l); }
    for (let i = 0; i < 11; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32 + Math.random() * .34, .06 + Math.random() * .03, 6, 18), mat(COL[i % 5])); t.position.set(j(.3), 1.5 + i * .13, j(.3)); t.rotation.set(j(3), j(3), j(3)); t.castShadow = true; g.add(t); }
    g.arms = [-1, 1].map(s => { const a = group(cable([[0, 0, 0], [s * .5, .25, .15], [s * .95, -.1, .3], [s * 1.35, .25, .25]], .1, COL[s > 0 ? 1 : 3]), mesh(softBox(.3, .24, .34, .07), PLUG[s > 0 ? 0 : 2], s * 1.4, .28, .25), box(.05, .05, .22, '#b9c0d0', s * 1.48, .28, .5), box(.05, .05, .22, '#b9c0d0', s * 1.32, .28, .5)); a.position.set(s * .25, 2.35, 0); g.add(a); return a; });
    const eye = x => group(cyl(.17, .17, .06, '#e6dac4', x, 0, .2).rotateX(Math.PI / 2), box(.04, .13, .05, '#1d1a26', x - .05, .02, .23), box(.04, .13, .05, '#1d1a26', x + .05, .02, .23)); g.head = group(mesh(softBox(1.15, .46, .36, .1), '#fffaf0', 0, 0, 0), eye(-.24), eye(.24), box(.12, .1, .06, '#e8483f', .48, .08, .19, { emissive: '#a00000' })); g.head.position.set(0, 3.25, .1); g.add(g.head, cable([[0, 3.1, 0], [.12, 2.9, -.1], [-.1, 2.7, .1], [0, 2.4, 0]], .09, '#1d1a26')); return g;
  }
  if (kind === 'smile') { // Customer Service. Everything here fades, so nothing is shared
    const g = new THREE.Group(), fades = [], add = (geo, color, x, y, z, o = 1, extra = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, ...extra })); m.position.set(x, y, z); fades.push([m.material, o]); g.add(m); return m; };
    g.puffs = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.puffs.push(add(new THREE.SphereGeometry(.62 + (i % 3) * .14, 14, 10), '#15121c', Math.sin(a) * .66, 1.9 + Math.cos(a) * .66, -.75, .5)); } add(new THREE.SphereGeometry(1, 18, 14), '#0d0b12', 0, 1.9, -.45, .94).scale.z = .5;
    const halo = canvasTex(128, 128, c => { const q = c.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,248,190,.75)'); q.addColorStop(1, 'rgba(255,248,190,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }); add(new THREE.PlaneGeometry(2.3, 1.9), '#ffffff', 0, 1.8, .4, .55, { map: halo, blending: THREE.AdditiveBlending }).renderOrder = 5;
    const t = canvasTex(256, 200, (c, w) => { c.clearRect(0, 0, w, 200); c.shadowColor = '#fff6c4'; c.shadowBlur = 16; c.fillStyle = '#fffdf0'; c.beginPath(); c.moveTo(24, 98); c.quadraticCurveTo(128, 138, 232, 98); c.quadraticCurveTo(200, 192, 128, 192); c.quadraticCurveTo(56, 192, 24, 98); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#15121c'; c.lineWidth = 4; for (let i = 1; i < 9; i++) { const x = 24 + i * 23; c.beginPath(); c.moveTo(x, 92); c.lineTo(128 + (x - 128) * .8, 196); c.stroke(); } c.beginPath(); c.moveTo(40, 130); c.quadraticCurveTo(128, 172, 216, 130); c.stroke(); });
    add(new THREE.PlaneGeometry(1.75, 1.37), '#ffffff', 0, 1.88, .42, 1, { map: t }).renderOrder = 6;
    const band = add(new THREE.TorusGeometry(1.02, .06, 8, 26, Math.PI), '#5d5a66', 0, 1.95, .1); for (const s of [-1, 1]) add(new THREE.SphereGeometry(.2, 12, 10), '#e8483f', s * 1.02, 1.9, .1); add(new THREE.CylinderGeometry(.03, .03, .75, 6).rotateZ(1.1), '#5d5a66', .72, 1.48, .4); add(new THREE.SphereGeometry(.09, 10, 8), '#ffd23f', .4, 1.32, .52); band.renderOrder = 5;
    // the same googly eyes as everybody else
    g.pup = [-1, 1].map(s => { const r = .37, x = s * .4, y = 2.3; add(new THREE.SphereGeometry(r + .035, 20, 14), '#15121c', x, y, .1).renderOrder = 7; add(new THREE.SphereGeometry(r, 20, 14), '#ffffff', x, y, .16).renderOrder = 8; const p = add(new THREE.SphereGeometry(r * .5, 16, 12), '#1d1a26', x, y, .4); p.renderOrder = 9; return { p, x, y, r }; });
    g.fade = v => { for (const [m, o] of fades) m.opacity = o * v; g.visible = v > .01; }; g.fade(0); g.userData.free = () => { t.dispose(); halo.dispose(); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }; return g;
  }
  // investor: very tall, very suit
  const b = mesh(new THREE.CapsuleGeometry(.42, 1.05, 6, 14), '#2c3252', 0, 1.35, 0);
  return group(b, box(.2, .7, .06, '#fffaf0', 0, 1.6, .4), box(.09, .55, .05, '#35a853', 0, 1.58, .44), ball(.34, '#e9b48c', 0, 2.55, 0), cyl(.36, .36, .5, '#1d1a26', 0, 3, 0), cyl(.55, .55, .06, '#1d1a26', 0, 2.78, 0), cyl(.12, .12, .03, '#ffe066', .13, 2.6, .32), ball(.05, '#1d1a26', -.13, 2.6, .31), box(.36, .07, .08, '#5a3520', 0, 2.44, .32), box(.2, .5, .22, '#1d1a26', .18, .3, 0), box(.2, .5, .22, '#1d1a26', -.18, .3, 0), box(.5, .36, .16, '#8a5a3b', .68, .9, 0));
}

// ---------- a level ----------
export function buildWorld(scene, L, nameOf) {
  const theme = THEMES[L.theme], { stations: STATIONS, spots: SPOTS, benches: BENCHES, solids: SOLIDS, room: ROOM, nooks } = L, B = SPOTS.button;
  scene.background = new THREE.Color(theme.sky); scene.fog = new THREE.Fog(theme.sky, ...theme.haze);
  const hemi = new THREE.HemisphereLight(...theme.hemi), sun = new THREE.DirectionalLight(...theme.sun);
  sun.position.set(-12, 26, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 60 }); scene.add(hemi, sun);
  const W = new THREE.Group(); scene.add(W); if (L.halls) sun.position.set(3, 30, 4); const { live, lamps } = buildShell(L, W), trim = theme.trim;

  // posters
  const poster = (x, y, z, ry, w, h, draw) => { const t = canvasTex(Math.round(w * 170), Math.round(h * 170), draw), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; W.add(m); return t; };
  const words = (bg, fg, big, small) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = fg; g.textAlign = 'center'; g.font = `${w * .15}px ${HEAD}`; const y = wrap(g, big, w / 2, h * .28, w * .82, w * .16); g.font = `600 ${w * .068}px ${BODY}`; wrap(g, small, w / 2, Math.max(y + 8, h * .72), w * .8, w * .085); };
  const WORDS = [
    [1.8, 2.3, words('#3f7de8', '#fffaf0', 'IT COMPILED ONCE', 'Nobody touch anything.')], [1.6, 2.2, words('#e8483f', '#ffe066', 'DAYS WITHOUT A BUG: 0', 'Personal best: 0')], [1.4, 2.2, words('#e85fae', '#fffaf0', 'MAKE THE LOGO BIGGER', 'No. Bigger.')], [1.5, 2.2, words('#fffaf0', '#1d1a26', 'TEAMWORK', 'So you can blame someone else.')],
    [1.8, 2.3, words('#8a5be0', '#ffe066', 'QUIET PLEASE', 'Burps are being recorded.')], [1.6, 2.2, words('#f0a11f', '#1d1a26', 'NO COMMENT', 'That was a comment. Start again.')], [1.5, 2.2, words('#35a853', '#fffaf0', 'BLAME QA', 'They saw it. They wrote it down. You closed the ticket.')],
  ];
  const posters = L.posters.map(([x, z, i]) => { const [w, h, f] = WORDS[i], side = Math.abs(x) > ROOM.x - .1; return [poster(x, 2.75, z, side ? -Math.sign(x) * Math.PI / 2 : z > 0 ? Math.PI : 0, w, h, f), f]; });

  // the main monitor: every open order, big enough to shout about
  const NZ = .07 - ROOM.z; W.add(box(13.2, 3.05, .16, '#2a2736', 0, 2.72, NZ), box(.3, .3, .3, '#e8483f', 6.4, 4.35, NZ + .03, { emissive: '#a00000' }), box(.3, .3, .3, '#e8483f', -6.4, 4.35, NZ + .03, { emissive: '#a00000' }));
  let boardFn = null; const board = canvasTex(1920, 420, () => {}), scr = new THREE.Mesh(new THREE.PlaneGeometry(12.9, 2.82), new THREE.MeshBasicMaterial({ map: board })); scr.position.set(0, 2.72, NZ + .1); W.add(scr);
  const setBoard = st => {
    boardFn = (g, w, h) => {
      g.fillStyle = '#10242c'; g.fillRect(0, 0, w, h); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const Q = st.orders || [];
      if (st.phase !== 'crunch') { g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.font = `150px ${HEAD}`; g.fillText(st.phase === 'lobby' ? L.name.toUpperCase() : 'CLOSED FOR THE NIGHT', w / 2, 210); g.font = `700 58px ${BODY}`; g.fillStyle = '#fffaf0'; g.fillText(st.phase === 'launch' ? 'Please stop calling' : L.dev ? 'Press Enter to leave' : 'Press Enter to open the studio', w / 2, 320); return; }
      if (!Q.length) { g.fillStyle = '#5fb8b0'; g.textAlign = 'center'; g.font = `110px ${HEAD}`; g.fillText('No orders. Look busy.', w / 2, 240); return; }
      const cw = Math.min(460, (w - 24) / Q.length); Q.forEach((o, i) => {
        const x = 16 + i * cw, W2 = cw - 16, f = Math.max(0, o.left / o.wait), b = (st.benches || []).find(b => b.order === o.id), on = [...(b?.parts || [])]; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(x, 16, W2, h - 32, 18); g.fill(); g.fillStyle = f > .5 ? '#35a853' : f > .25 ? '#f0a11f' : '#e8483f'; g.fillRect(x, h - 58, W2 * f, 42);
        g.fillStyle = INK2; const fs = Math.min(46, cw * .13); g.font = `${fs}px ${HEAD}`; wrap(g, o.title, x + 16, 16 + fs * 1.2, W2 - 28, fs * 1.02, 3); const n = o.need.length, s = Math.min(84, (W2 - 24) / Math.min(n, 3) - 8), r = n > 3 ? 2 : 1, z = Math.min(s, 176 / r - 8);
        o.need.forEach((k, j) => { const q = on.indexOf(k); if (q >= 0) on.splice(q, 1); drawIcon(g, k, x + 14 + (j % 3) * (z + 8), 178 + Math.floor(j / 3) * (z + 8), z, q >= 0 ? 'done' : ''); });
      });
    }; board.redraw(boardFn);
  };
  setBoard({ phase: 'lobby' });

  // assembly benches, each with a sign showing what is on it and what is missing
  const tables = BENCHES.map(b => {
    const g = new THREE.Group(), top = new THREE.Group(), lamp = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), new THREE.MeshBasicMaterial({ color: '#8d93a8' })); g.position.set(b.x, 0, b.z); W.add(g); lamp.position.set(1.1, 1.18, -.5);
    g.add(box(b.w, .14, b.d, '#ffd23f', 0, .95, 0), box(b.w - .3, .8, b.d - .3, '#8d93a8', 0, .46, 0), box(b.w + .04, .08, .06, INK2, 0, .93, b.d / 2), box(b.w + .04, .08, .06, INK2, 0, .93, -b.d / 2), top, lamp);
    const t = canvasTex(384, 150, () => {}), sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); sign.scale.set(2.2, .86, 1); sign.position.y = 2.5; g.add(sign); return { ...b, g, top, lamp, t, sign, key: null };
  });
  const setBenches = st => tables.forEach((b, i) => {
    const s = st.benches?.[i] || { parts: [] }, o = st.orders?.find(o => o.id === s.order), key = JSON.stringify([s, o?.title, st.phase]); if (key === b.key) return; b.key = key; b.n = s.parts.length; b.ok = !!o; b.done = !!s.done;
    b.top.clear(); s.parts.forEach((k, j) => { const m = partModel(k); m.position.set((j % 3 - (Math.min(3, s.parts.length) - 1) / 2) * .78, 1.02, j > 2 ? -.35 : s.parts.length > 3 ? .3 : 0); b.top.add(m); });
    b.show = st.phase === 'crunch' && b.n > 0; b.t.redraw((g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = b.done ? '#35a853' : b.n && !o ? '#e8483f' : 'rgba(29,26,38,.88)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 20); g.fill(); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; let fs = 34; const txt = b.done ? 'READY! Box it up' : o ? o.title : b.n ? 'Nobody ordered this' : 'Empty bench'; g.font = `${fs}px ${HEAD}`; while (g.measureText(txt).width > w - 36 && fs > 16) g.font = `${--fs}px ${HEAD}`; g.fillText(txt, w / 2, 48);
      const L = o ? o.need : s.parts, on = [...s.parts], z = Math.min(60, (w - 30) / Math.max(1, L.length) - 6), x0 = w / 2 - L.length * (z + 6) / 2; if (!L.length) { g.font = `700 25px ${BODY}`; g.fillText('Bring parts here', w / 2, 100); } L.forEach((k, j) => { const q = on.indexOf(k); if (q >= 0) on.splice(q, 1); g.globalAlpha = 1; if (o && q < 0) { g.strokeStyle = TRACKS[k].color; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.roundRect(x0 + j * (z + 6) + 3, 71, z - 4, z - 4, 10); g.stroke(); g.setLineDash([]); g.save(); g.globalAlpha = .55; drawIcon(g, k, x0 + j * (z + 6) + 8, 76, z - 14); g.restore(); } else drawIcon(g, k, x0 + j * (z + 6) + 1, 69, z); });
    });
  });

  // out-trays beside each desk, and a progress sign while it compiles
  const HMM = ['Compiling', 'Rendering', 'Thinking', 'Buffering'], jobs = STATIONS.map((s, i) => {
    const c = KIND[s.kind]; W.add(box(.95, .07, .95, c, s.tray[0], TRAY_H - .06, s.tray[1]), cyl(.07, .07, TRAY_H - .1, '#7f8aa3', s.tray[0], (TRAY_H - .1) / 2, s.tray[1]), cyl(.32, .36, .06, '#2a2736', s.tray[0], .03, s.tray[1]));
    const t = canvasTex(256, 84, () => {}), sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sign.renderOrder = 3; sign.visible = false; W.add(sign);
    const bulb = (y, r) => { const m = mesh(new THREE.ConeGeometry(.2, .3, 12), '#ffe9a8', 0, y, 0, { emissive: '#7a5a10' }); m.rotation.x = r; return m; }, glass = group(bulb(.13, Math.PI), bulb(-.13, 0), cyl(.24, .24, .06, '#8a5a3b', 0, .3, 0), cyl(.24, .24, .06, '#8a5a3b', 0, -.3, 0)); glass.visible = false; glass.position.set(s.x + s.dir[1] * .95, 2.05, s.z - s.dir[0] * .95); W.add(glass);
    const rt = canvasTex(200, 84, () => {}), ready = new THREE.Sprite(new THREE.SpriteMaterial({ map: rt, transparent: true, depthTest: false })); ready.renderOrder = 4; ready.visible = false; W.add(ready); return { s, c, t, sign, glass, rt, ready, word: HMM[i % 4], drawn: 0 };
  });
  const tagT = canvasTex(220, 84, (g, w, h) => { g.fillStyle = '#e8483f'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 16, 16); g.fill(); g.beginPath(); g.moveTo(w / 2 - 12, h - 14); g.lineTo(w / 2 + 12, h - 14); g.lineTo(w / 2, h - 1); g.fill(); g.fillStyle = '#fffaf0'; g.font = `34px ${HEAD}`; g.textAlign = 'center'; g.fillText('WRENCH', w / 2, 48); }), wrenchTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagT, transparent: true, depthTest: false })); wrenchTag.renderOrder = 4; W.add(wrenchTag); let wrenchAt = null;
  let jobAt = 0; const setJobs = st => { jobAt = performance.now(); for (const j of jobs) { j.job = st.jobs?.[j.s.id] || null; j.bust = st.broken?.includes(j.s.id); j.fix = st.fixing?.includes(j.s.id); if (j.fix && !j.fixAt) j.fixAt = performance.now(); if (!j.fix) j.fixAt = 0; j.glass.visible = !!j.job && !j.bust; j.sign.visible = !!j.job || j.bust || j.fix; const k = st.trays?.[j.s.id]; j.ready.visible = !!k; if (k && k !== j.shown) { j.shown = k; j.rt.redraw((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#35a853'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 16, 16); g.fill(); g.beginPath(); g.moveTo(w / 2 - 12, h - 14); g.lineTo(w / 2 + 12, h - 14); g.lineTo(w / 2, h - 1); g.fill(); drawIcon(g, k, 14, 13, 46); g.fillStyle = '#fffaf0'; g.font = `34px ${HEAD}`; g.textAlign = 'left'; g.fillText('READY', 70, 48); }); } j.down = st.event?.kind === 'outage' || (st.event?.kind === 'fire' && j.s.kind === 'code') || (st.event?.kind === 'printer' && j.s.kind === 'pr'); } };
  const drawJobs = now => { for (const j of jobs) { if (!j.sign.visible || now - j.drawn < 120) continue; j.drawn = now; if (j.bust || j.fix) { j.t.redraw((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = j.fix ? 'rgba(29,26,38,.92)' : '#c8322a'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 16); g.fill(); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.font = `36px ${HEAD}`; g.fillText(j.fix ? 'Fixing...' : 'CRASHED', w / 2, 41); if (j.fix) { g.fillStyle = '#4a4458'; g.fillRect(18, 52, w - 36, 16); g.fillStyle = '#5dff8a'; g.fillRect(18, 52, (w - 36) * Math.min(1, (now - j.fixAt) / WEAR.fix), 16); } else { g.font = `700 20px ${BODY}`; g.fillText('needs the wrench', w / 2, 66); } }); continue; } const left = Math.max(0, j.job.left - (j.down ? 0 : now - jobAt)); j.t.redraw((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(29,26,38,.9)'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 16); g.fill(); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.font = `30px ${HEAD}`; g.fillText(j.down ? 'Stuck!' : `${j.word} ${Math.ceil(left / 1000)}s`, w / 2, 37); g.fillStyle = '#4a4458'; g.fillRect(18, 50, w - 36, 18); g.fillStyle = j.down ? '#e8483f' : j.c; g.fillRect(18, 50, (w - 36) * (1 - left / j.job.total), 18); }); } };

  // solid furniture
  const screens = [], glow = c => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: .55, gradientMap: grad });
  const seatOf = (g, z = -1.35, c = '#2a2736') => g.add(cyl(.38, .38, .12, c, 0, .55, z), cyl(.05, .05, .5, '#7f8aa3', 0, .27, z), cyl(.3, .36, .07, c, 0, .05, z, 5));
  const deskSigns = [], LAB = { code: 'CODE', produce: 'DESIGN', art: 'ART', sound: 'SOUND', pr: 'HYPE', qa: 'QA' }, KC = { code: '#3f7de8', produce: '#e8483f', art: '#e85fae', sound: '#8a5be0', pr: '#f0a11f', qa: '#35a853' };
  for (const s of STATIONS) {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry; W.add(g); const c = KC[s.kind];
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24).rotateX(-Math.PI / 2), mat(c)); rug.position.set(0, .015, -1.2); rug.receiveShadow = true; g.add(rug);
    if (s.kind === 'art') {
      const a = box(.09, 2.5, .09, '#8a5a3b', -.65, 1.2, 0), b = box(.09, 2.5, .09, '#8a5a3b', .65, 1.2, 0); a.rotation.z = -.12; b.rotation.z = .12;
      const face = new THREE.MeshBasicMaterial({ color: '#fffaf0' }), cv = box(1.5, 1.5, .07, '#fffaf0', 0, 1.75, -.12), f = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), face); f.position.set(0, 1.75, -.17); f.rotation.y = Math.PI; g.add(a, b, box(1.5, .1, .3, '#8a5a3b', 0, .95, -.1), cv, f); screens.push({ s, face }); g.add(cyl(.16, .13, .25, '#7f8aa3', .55, 1.1, -.15)); seatOf(g, -1.35, c);
    } else if (s.kind === 'qa') {
      const m = glow('#35a853'); g.add(box(2.2, .5, .8, '#8a5a3b', 0, .25, 0), box(1.7, 1.15, .5, '#2a2736', 0, 1.1, .05), box(1.45, .9, .04, m, 0, 1.12, -.22), box(.5, .12, .35, '#e9dcc0', .75, .56, -.3)); screens.push({ s, m }); const b = ball(.55, '#ff8fa3', 0, .3, -1.35); b.scale.y = .65; g.add(b);
    } else {
      const top = s.kind === 'produce' ? '#8a5a3b' : '#f3e3c3', m = glow(c), hx = s.kind === 'sound' ? 2.4 : 2.6;
      g.add(box(hx, .12, 1.2, top, 0, 1.02, 0), box(.12, 1, 1.1, '#5d4b57', -hx / 2 + .15, .5, 0), box(.12, 1, 1.1, '#5d4b57', hx / 2 - .15, .5, 0));
      const n = s.kind === 'code' ? [-.55, .55] : [s.kind === 'sound' ? .55 : 0]; for (const x of n) { g.add(box(.95, .7, .1, '#2a2736', x, 1.6, .28), box(.82, .56, .03, m, x, 1.6, .22), box(.1, .3, .1, '#2a2736', x, 1.2, .3)); }
      g.add(box(.8, .05, .3, '#fffaf0', 0, 1.1, -.3)); screens.push({ s, m });
      if (s.kind === 'sound') { g.add(cyl(.03, .03, .8, '#7f8aa3', -.6, 1.45, 0), ball(.16, '#2a2736', -.6, 1.9, -.05)); }
      if (s.kind === 'produce') g.add(box(.5, .3, .02, '#ffe066', -.85, 1.25, -.2), ball(.13, '#e8483f', .95, 1.2, -.1));
      if (s.kind === 'pr') { g.add(box(.35, .16, .3, '#e8483f', -.9, 1.16, -.1), box(.45, .1, .12, '#e8483f', -.9, 1.29, -.1)); }
      seatOf(g);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(L.dev ? 3.6 : 1.5, .5), new THREE.MeshBasicMaterial({ map: canvasTex(L.dev ? 460 : 192, 64, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#fffaf0'; x.font = `44px ${HEAD}`; x.textAlign = 'center'; x.fillText(L.dev ? nameOf(s) : LAB[s.kind], w / 2, 48, w - 16); }), side: THREE.DoubleSide })); if (s.kind === 'produce' && !L.dev) { sign.position.set(0, .55, -.45); sign.scale.setScalar(.85); } else sign.position.set(0, 3.1, .1); sign.rotation.y = Math.PI; g.add(sign); sign.userData.sign = true; deskSigns.push([sign, s]);
  }
  for (const s of SOLIDS) if (s.look) W.add(solidModel(s, trim));

  // big red button
  const hazard = canvasTex(256, 64, (g) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1d1a26'; for (let i = -1; i < 8; i++) { g.beginPath(); g.moveTo(i * 40, 64); g.lineTo(i * 40 + 20, 64); g.lineTo(i * 40 + 52, 0); g.lineTo(i * 40 + 32, 0); g.fill(); } });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, .12, 28), new THREE.MeshToonMaterial({ map: hazard, gradientMap: grad })); plate.position.y = .06; hazard.wrapS = THREE.RepeatWrapping; hazard.repeat.set(4, 1);
  const btn = cyl(.52, .55, .32, '#ff2d2d', 0, 1.12, 0, 24, { emissive: '#7a0000' }); const ship3 = new THREE.Group(); ship3.position.set(B.x, 0, B.z); W.add(ship3); ship3.add(plate, box(1.5, .95, 1.5, '#7f8aa3', 0, .5, 0), cyl(.64, .68, .1, '#2a2736', 0, 1, 0, 24), btn);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .55), new THREE.MeshBasicMaterial({ map: canvasTex(208, 88, (g, w, h) => { g.fillStyle = '#1d1a26'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe066'; g.font = `60px ${HEAD}`; g.textAlign = 'center'; g.fillText('SHIP IT', w / 2, 66); }) })); const a = i * Math.PI / 2; p.position.set(Math.sin(a) * .76, .52, Math.cos(a) * .76); p.rotation.y = a; ship3.add(p); }

  // coffee counter, server rack, breaker, printer, door. The counter is built facing east and turned round if it is on the other wall
  const cf = SPOTS.coffee, ck = cf.len / 4, bar = group(box(1.5, 1.05, cf.len, '#fffaf0', 0, .52, 0), box(1.56, .1, cf.len + .1, '#8a5a3b', 0, 1.1, 0), box(.9, 1.1, 1, '#e8483f', -.1, 1.7, 0), box(.3, .3, .5, '#2a2736', .4, 1.45, 0), box(.05, .2, .5, '#ffe066', .36, 2, 0, { emissive: '#aa7700' }), box(.8, .5, .8, '#d8dbe4', -.1, 1.4, 1.4 * ck), box(.7, .4, .5, '#ffb3c1', 0, 1.35, -1.4 * ck)); bar.position.set(cf.x, 0, cf.z); if (cf.side > 0) bar.rotation.y = Math.PI; W.add(bar);
  const leds = [], sv = SPOTS.server; if (sv) { W.add(box(1.6, 2.4, 3.4, '#2a2736', sv.x, 1.2, sv.z)); for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.04, .09, .16), new THREE.MeshBasicMaterial({ color: '#35ff8a' })); l.position.set(sv.x - .81, .4 + r * .34, sv.z - 1.4 + i * .35); W.add(l); leds.push(l); } }
  const BZ = SPOTS.breaker.z, lever = box(.12, .5, .12, '#e8483f', .3 - ROOM.x, 1.95, BZ); W.add(box(.3, 1.3, 1, '#7f8aa3', .1 - ROOM.x, 1.9, BZ), lever);
  const printer = group(box(1.3, .8, 1.1, '#e9dcc0', 0, .4, 0), box(1.2, .35, 1, '#cfc09c', 0, .98, 0), box(.8, .04, .5, '#fffaf0', 0, .75, .7), box(.3, .08, .04, '#35a853', .35, .98, .52)); if (SPOTS.printer) { printer.position.set(SPOTS.printer.x, 0, SPOTS.printer.z); W.add(printer); }
  if (!['garage', 'warehouse'].includes(L.theme)) { const D = SPOTS.door, east = ROOM.x - D.x < ROOM.z - D.z, door = group(box(2, 3.6, .12, '#8a5a3b', 0, 1.8, 0), box(1.2, .42, .06, '#35a853', 0, 3.1, -.07), ball(.09, '#ffe066', -.7, 1.7, -.1)); door.position.set(east ? ROOM.x - .05 : D.x, 0, east ? D.z : ROOM.z - .05); if (east) door.rotation.y = Math.PI / 2; W.add(door); }

  // shelf of shipped games
  const shelfG = new THREE.Group(); W.add(shelfG); const setShelf = list => {
    shelfG.traverse(o => { if (Array.isArray(o.material)) { const m = o.material.at(-1); m.map?.dispose(); m.dispose(); } }); shelfG.clear();
    const SX = L.shelf[0], SZ = ROOM.z - .2; if (theme.rails) shelfG.add(box(10.6, 2.9, .1, '#fffaf0', SX, 2.95, SZ + .25), ...[-5, 0, 5].map(x => box(.16, 4.4, .16, '#d8dbe4', SX + x, 2.2, SZ + .32))); for (const y of [1.75, 3.05]) shelfG.add(box(10.4, .1, .4, '#8a5a3b', SX, y, SZ));
    list.forEach((g, i) => { const t = canvasTex(128, 160, (c, w, h) => { drawCover(c, w, h, g.cover, g.title); c.fillStyle = g.score >= 75 ? '#35a853' : g.score >= 50 ? '#f0a11f' : '#e8483f'; c.fillRect(w - 38, h - 32, 38, 32); c.fillStyle = '#fff'; c.font = `24px ${HEAD}`; c.fillText(g.score, w - 19, h - 8); }); const m = new THREE.Mesh(new THREE.BoxGeometry(.84, 1.05, .16), [mat('#1d1a26'), mat('#1d1a26'), mat('#1d1a26'), mat('#1d1a26'), mat('#1d1a26'), new THREE.MeshBasicMaterial({ map: t })]); m.position.set(SX + 4.5 - (i % 9) * 1.13, (i < 9 ? 3.1 : 1.8) + .525, SZ - .08); shelfG.add(m); });
  }; setShelf([]);

  // upgrades that show up in the room
  // nooks: free corners each level sets aside for these
  const at = (x, y, z, ry, ...m) => { const g = group(...m); g.position.set(x, y, z); g.rotation.y = ry; return g; }, codes = STATIONS.filter(s => s.kind === 'code'), c1 = codes[0], c2 = codes[1], [nMega, nTab, nMic, nLegal, nSlap, nGoose] = nooks, turn = x => (x > 0 ? 0 : Math.PI), above = (s, y) => (sv ? null : [s.x + s.dir[0] * .35, y, s.z + s.dir[1] * .35, s.ry + Math.PI / 2]);
  const ups = {
    ram: at(...(above(c1, 2.05) || [sv.x - .1, 2.4, sv.z - .6, 0]), ...[0, 1, 2, 3].map(i => box(.9, .5, .12, '#35d06a', 0, .25, -.5 + i * .32, { emissive: '#0c6b30' }))),
    gpu: at(...(above(c2, 2) || [sv.x - .1, 2.4, sv.z + .9, 0]), box(1.3, .75, 1.5, '#2a2736', 0, .38, 0), ...[-.38, .38].map(z => cyl(.3, .3, .06, '#ff4fa3', -.66, .38, z, 16, { emissive: '#a01060' }).rotateZ(Math.PI / 2))),
    mega: at(nMega[0], 0, nMega[1], turn(nMega[0]), mesh(softBox(1.5, 3, 1.7, .25), '#1d2f6b', .2, 1.5, 0), ...[0, 1, 2, 3, 4].map(i => box(.06, .16, 1.2, ['#45c9d6', '#ffd23f', '#ff4fa3'][i % 3], -.57, .7 + i * .45, 0, { emissive: ['#1a7f8a', '#a07800', '#a01060'][i % 3] })), box(.05, .3, .9, '#fffaf0', -.58, 2.86, 0)),
    slap: at(nSlap[0], 0, nSlap[1], 0, cyl(.05, .05, 1.1, '#c99a5b', 0, 1.3, 0), mesh(softBox(.5, .3, .3, .06), '#e8483f', 0, 1.85, 0), box(.9, .75, .5, '#8d93a8', 0, .38, 0)),
    chairs: group(...STATIONS.filter(s => s.kind !== 'qa').map(s => { const b = box(.7, .8, .1, '#ffd23f', s.seat[0] - s.dir[0] * .42, 1.05, s.seat[1] - s.dir[1] * .42); b.rotation.y = s.ry; return b; })),
    espresso: at(cf.x, 0, cf.z, cf.side > 0 ? Math.PI : 0, cyl(.4, .4, 1.5, '#d98a3a', -.1, 1.9, 1.5 * ck), cyl(.42, .3, .3, '#ffe066', -.1, 2.8, 1.5 * ck), cyl(.05, .05, .8, '#d98a3a', .2, 2.9, 1.5 * ck)),
    rgb: group(...codes.map(s => { const b = box(2.7, .08, .08, '#ff00aa', s.x + s.dir[0] * .22, 1.98, s.z + s.dir[1] * .22, { emissive: '#ff00aa' }); b.rotation.y = s.ry; return b; })),
    tablet: at(nTab[0], 0, nTab[1], 0, box(1.7, .08, 1.2, '#2a2736', 0, 1.1, 0), box(1.5, .03, 1, '#ff9ecb', 0, 1.16, 0, { emissive: '#a03a70' }), cyl(.06, .06, 1.1, '#7f8aa3', 0, .55, 0)),
    mic: at(nMic[0], 0, nMic[1], 0, cyl(.05, .05, 2.2, '#ffd23f', 0, 1.1, 0), ball(.32, '#ffd23f', 0, 2.4, 0)),
    legal: at(nLegal[0], 0, nLegal[1], turn(-nLegal[0]), box(.7, 1.5, .5, '#1d1a26', 0, .75, 0), ball(.3, '#e9b48c', 0, 1.8, 0), box(.35, .05, .06, '#1d1a26', .25, 1.86, 0), box(.5, .35, .15, '#8a5a3b', .6, .2, .4)),
    ideas: group(new THREE.Group(), ...STATIONS.filter(s => s.kind === 'produce').map(s => at(s.x, 1.08, s.z, s.ry, ...[.98].flatMap(x => [cyl(.17, .24, .3, '#e8483f', x, .15, -.05), box(.12, .1, .04, '#ffd23f', x, .13, -.27), cyl(.2, .2, .05, '#ffd23f', x, .32, -.05), mesh(new THREE.SphereGeometry(.3, 18, 14), new THREE.MeshToonMaterial({ color: '#dff4ff', transparent: true, opacity: .35, gradientMap: grad }), x, .6, -.05), ...Array.from({ length: 11 }, (_, i) => ball(.075, ['#ffd23f', '#e85fae', '#3f7de8', '#35a853', '#f0801f'][i % 5], x + Math.sin(i * 2.4) * .15, .43 + (i % 4) * .085, -.05 + Math.cos(i * 2.4) * .15)), ball(.08, '#e8483f', x, .93, -.05)])))),
    lens: group(new THREE.Group(), ...STATIONS.filter(s => s.kind === 'qa').map(s => { const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .07, 10, 28), mat('#ffd23f')), glass = new THREE.Mesh(new THREE.CircleGeometry(.4, 28), new THREE.MeshBasicMaterial({ color: '#bfeaf5', transparent: true, opacity: .45, side: THREE.DoubleSide })), g = group(ring, glass, cyl(.07, .09, .6, '#8a5a3b', 0, -.76, 0)); ring.castShadow = true; g.position.set(-.45, 2.62, .05); g.rotation.z = -.3; return at(s.x, 0, s.z, s.ry, g); })),
    pizza: at(cf.x, 0, cf.z, cf.side > 0 ? Math.PI : 0, ...[0, 1, 2, 3].map(i => { const b = mesh(softBox(.9, .12, .9, .04), i % 2 ? '#fffaf0' : '#e8c79a', .05, 1.62 + i * .13, -1.45 * ck); b.rotation.y = i * .3; return b; })),
    sprinkler: group(...[-.5, 0, .5, .9].map(k => cyl(.18, .05, .2, '#e8483f', k * ROOM.x, 4.3, sv?.z ?? 0)), box(ROOM.x * 1.6, .08, .08, '#d8dbe4', ROOM.x * .2, 4.45, sv?.z ?? 0)),
    goose: at(nGoose[0], 0, nGoose[1], 0, cyl(.8, .9, .15, '#e0c36a', 0, .08, 0), box(.6, .4, .05, '#fffaf0', .9, .6, 0)),
  }; for (const k in ups) { ups[k].visible = false; W.add(ups[k]); }

  // disaster dressing
  const flames = new THREE.Group(); for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.3, 7), new THREE.MeshBasicMaterial({ color: ['#ff5a1f', '#ffb02e', '#ffe066'][i % 3] })); f.position.set((sv?.x ?? 0) - .6 + (i % 2) * .8, 1 + (i % 4) * .6, (sv?.z ?? 0) - 1.5 + i * .2); flames.add(f); } flames.visible = false; W.add(flames);
  const fireLight = new THREE.PointLight('#ff7a2e', 0, 14); fireLight.position.set((sv?.x ?? 0) - 1.8, 2.5, sv?.z ?? 0); W.add(fireLight);
  const ring = new THREE.Mesh(new THREE.RingGeometry(SPOTS.standup.r - .25, SPOTS.standup.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe066' })); ring.position.set(SPOTS.standup.x, .03, SPOTS.standup.z); ring.visible = false; W.add(ring);
  const beacon = new THREE.Mesh(new THREE.ConeGeometry(.35, .7, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffe066' })); beacon.visible = false; W.add(beacon);

  // a power cut darkens everything, including things that ignore the lamps. Lava does not care.
  const alarm = new THREE.PointLight('#ff2d2d', 0, 13), bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshBasicMaterial({ color: '#5a1f1d' })); alarm.position.set(1.3 - ROOM.x, 2.9, BZ); bulb.position.set(.25 - ROOM.x, 2.85, BZ); bulb.material.userData.glow = true; W.add(alarm, bulb);
  const day = new THREE.Color(theme.sky), flatOnes = new Map(); let shade = 1; const darken = k => {
    if (k > .995) { if (shade < 1) { for (const [m, c] of flatOnes) m.color.copy(c); flatOnes.clear(); scene.background.copy(day); scene.fog.color.copy(day); shade = 1; } return; }
    if (!flatOnes.size) W.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshBasicMaterial && !m.userData.glow && !shared(m) && !flatOnes.has(m)) flatOnes.set(m, m.color.clone()); }); shade = k; const f = .1 + .9 * k; for (const [m, c] of flatOnes) m.color.copy(c).multiplyScalar(f); scene.background.copy(day).multiplyScalar(f); scene.fog.color.copy(scene.background);
  };
  let ev = null, ship = 0, light = 1, cutAt = 0, gloom = false, dipped = false; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    L, get light() { return ev === 'outage' ? 0 : dipped ? light : 1; }, tilt: now => (L.sway ? swayAt(L, now) * L.sway.tilt : 0),
    dispose() { scene.remove(W, hemi, sun); sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); W.traverse(o => { o.geometry?.dispose(); if (o.isLight) o.dispose?.(); for (const m of [].concat(o.material || [])) if (!shared(m)) { m.map?.dispose(); m.dispose(); } }); },
    setWrench(p) { wrenchAt = p; }, setBoard, setBenches, setJobs, setShelf, screens,
    setCanvas(cover) { for (const s of screens) if (s.face) { if (!s.tex) { s.tex = canvasTex(140, 140, () => {}); s.face.map = s.tex; s.face.color.set('#fff'); s.face.needsUpdate = true; } s.tex.redraw((g, w) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, w); if (cover) for (let i = 0; i < cover.length; i++) { g.fillStyle = PALETTE[+cover[i]]; g.fillRect(i % GRID * 10, Math.floor(i / GRID) * 10, 10, 10); } }); } },
    setUpgrades(u) { for (const k in ups) ups[k].visible = !!u[k]; },
    setGloom(v) { gloom = v; }, setEvent(e) { ev = e?.kind || null; }, setShip(v) { ship = v; },
    refreshFonts() { for (const [t, f] of posters) t.redraw(f); board.redraw(boardFn); W.traverse(o => { if (o.userData.sign) o.material.map.needsUpdate = true; }); },
    update(t, dt, npcs, eye, now = performance.now()) {
      for (const f of live) f(t, now, dt);
      drawJobs(performance.now()); for (const [m, s] of deskSigns) m.visible = Math.hypot(s.x - eye.x, s.z - eye.z) > 2.6;   // never fill the screen with a sign
      wrenchTag.visible = !!wrenchAt; if (wrenchAt) { const far = Math.max(1, Math.hypot(wrenchAt.x - eye.x, wrenchAt.z - eye.z) / 7.5); wrenchTag.scale.set(1.5 * far, .57 * far, 1); wrenchTag.position.set(wrenchAt.x, wrenchAt.y + 1.5 + far * .3 + Math.abs(Math.sin(t * 4)) * .2, wrenchAt.z); }
      for (const j of jobs) { // signs keep a readable size from across the room
        const far = Math.max(1, Math.hypot(j.s.x - eye.x, j.s.z - eye.z) / 7.5); if (j.sign.visible) { j.sign.scale.set(1.9 * far, .62 * far, 1); j.sign.position.set(j.s.x, 2.75 + far * .3, j.s.z); j.glass.rotation.z = j.down ? 0 : Math.floor(t) * Math.PI + Math.min(1, (t % 1) * 3) * Math.PI; }
        if (j.ready.visible) { j.ready.scale.set(1.35 * far, .57 * far, 1); j.ready.position.set(j.s.tray[0], 1.75 + far * .3 + Math.abs(Math.sin(t * 3.4)) * .18, j.s.tray[1]); }
      }
      if (ev === 'outage' && !cutAt) cutAt = t; if (ev !== 'outage') cutAt = 0; const dying = cutAt && t - cutAt < .7 && Math.sin((t - cutAt) * 18) > .2; light += ((ev === 'outage' ? (dying ? .75 : .1) : gloom ? .2 : 1) - light) * Math.min(1, dt * (dying ? 30 : 9)); const dip = L.halls && ev !== 'outage' && !still ? flicker(now) : 1; if (dip < 1 || dipped) { light = dip * (gloom ? .2 : 1); dipped = dip < 1; } darken(light); { const on = ev === 'outage' && Math.sin(t * 7) > -.1; alarm.intensity = on ? 38 : 0; bulb.material.color.set(on ? '#ff3b30' : '#5a1f1d'); } hemi.intensity = theme.hemi[2] * light; sun.intensity = theme.sun[1] * light;
      for (const l of lamps) l.material.emissiveIntensity = light; if (screens.length) for (const s of screens) if (s.m) { const j = jobs.find(j => j.s === s.s), bust = j?.bust, busy = j?.job && !j.down && !bust; s.m.emissiveIntensity = ev === 'outage' ? 0 : bust ? (Math.random() < .12 ? 0 : .8) : busy ? .35 + (Math.sin(t * 13) > 0 ? .75 : 0) : .5 + Math.sin(t * 3 + s.s.x) * .15; const look = bust ? 'bust' : busy ? 'busy' : ''; if (s.look !== look) { s.look = look; s.m.color.set(bust ? '#1b3fff' : busy ? '#ffd23f' : j.c); s.m.emissive.set(bust ? '#1b3fff' : busy ? '#ffb000' : j.c); } }
      flames.visible = ev === 'fire'; fireLight.intensity = ev === 'fire' ? 40 + Math.sin(t * 20) * 14 : 0; if (flames.visible) flames.children.forEach((f, i) => { f.scale.set(1, .7 + Math.sin(t * 11 + i * 2) * .4, 1); });
      ring.visible = ev === 'standup'; printer.rotation.y = ev === 'printer' ? Math.sin(t * 40) * .09 : 0; printer.position.y = ev === 'printer' ? Math.abs(Math.sin(t * 14)) * .25 : 0;
      for (const b of tables) { b.sign.visible = !!b.show && Math.hypot(b.x - eye.x, b.z - eye.z) > 4; b.sign.material.opacity = Math.min(1, Math.hypot(b.x - eye.x, b.z - eye.z) / 2 - 1.9); b.lamp.material.color.set(b.done ? (Math.sin(t * 8) > 0 ? '#5dff8a' : '#2c9a4b') : b.n ? (b.ok ? '#ffd23f' : '#e8483f') : '#8d93a8'); b.top.position.y = b.done ? Math.abs(Math.sin(t * 5)) * .12 : 0; }
      lever.rotation.z = ev === 'outage' ? .7 : 0; btn.position.y = 1.12 - (ship ? .16 : 0);
      leds.forEach((l, i) => { l.visible = ev !== 'outage' && Math.sin(t * (3 + i % 5) + i * 1.7) > -.3; });
      if (ups.rgb.visible) ups.rgb.children.forEach((m, i) => { m.material.color.setHSL((t * .3 + i * .2) % 1, 1, .55); m.material.emissive.copy(m.material.color); });
      const at = ({ fire: sv && { x: sv.x - 1.4, z: sv.z, y: 3.6 }, outage: { x: 1 - ROOM.x, z: BZ, y: 3.4 }, printer: SPOTS.printer && { ...SPOTS.printer, y: 2.6 }, standup: { ...SPOTS.standup, y: 3 } })[ev] || (npcs.find(n => n.kind === ev) && { ...npcs.find(n => n.kind === ev).pos(), y: ev === 'investor' ? 4.2 : 2.3 });
      beacon.visible = !!at; if (at) { beacon.position.set(at.x, at.y + Math.sin(t * 5) * .2, at.z); beacon.rotation.y = t * 3; }
    },
  };
}
