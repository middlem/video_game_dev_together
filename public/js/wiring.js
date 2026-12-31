// The breaker box: join each wire on the left to the one that matches on the right. Drag, or click one end and then the other.
import { audio } from './audio.js';
const NS = 'http://www.w3.org/2000/svg', INK = '#1d1a26', X = [58, 342], TOP = 46, GAP = 62;
const WIRES = [['#e8483f', 'circle'], ['#ffd23f', 'square'], ['#3f7de8', 'triangle'], ['#35c46a', 'star']];   // shapes too, for people who cannot tell the colors apart
const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
const shape = (kind, x, y) => (kind === 'circle' ? el('circle', { cx: x, cy: y, r: 8, fill: INK }) : el('path', { fill: INK, d: kind === 'square' ? `M${x - 7} ${y - 7}h14v14h-14z` : kind === 'triangle' ? `M${x} ${y - 9}l9 16h-18z` : `M${x} ${y - 10}l3 7 7 .6-5.4 4.8 1.7 7.2L${x} ${y + 5.8}l-6.3 3.8 1.7-7.2L${x - 10} ${y - 2.4}l7-.6z` }));
const shuffle = a => { do a = [...a].sort(() => Math.random() - .5); while (a.every((v, i) => v === i)); return a; };
const curve = (x0, y0, x1, y1) => { const s = Math.sign(x1 - x0) || 1, b = Math.max(40, Math.abs(x1 - x0) * .5) * s; return `M${x0} ${y0}C${x0 + b} ${y0} ${x1 - b} ${y1 + 18} ${x1} ${y1}`; };

export function wiring(root, done) {
  const order = [shuffle([0, 1, 2, 3]), shuffle([0, 1, 2, 3])], svg = el('svg', { viewBox: '0 0 400 300', class: 'wirebox' }), under = el('g'), over = el('g'), ends = []; let held = null, fresh = false, left = 4, timer = 0;
  svg.append(el('rect', { x: 0, y: 0, width: 400, height: 300, rx: 12, fill: '#4a4458' }), el('rect', { x: 14, y: 14, width: 372, height: 272, rx: 8, fill: '#2a2736' }), under, over);
  order.forEach((list, side) => list.forEach((w, row) => {
    const x = X[side], y = TOP + row * GAP + 11, [color, kind] = WIRES[w], ring = el('circle', { cx: x, cy: y, r: 23, fill: color, stroke: '#fffaf0', 'stroke-width': 3 }); under.append(el('path', { d: `M${side ? 400 : 0} ${y}H${x}`, stroke: color, 'stroke-width': 15 })); over.append(ring, shape(kind, x, y)); ends.push({ w, side, x, y, color, ring, on: false });
  }));
  const loose = el('path', { fill: 'none', 'stroke-width': 13, 'stroke-linecap': 'round', 'pointer-events': 'none' }); under.append(loose); root.replaceChildren(svg);
  const spot = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 300]; }, hit = (x, y) => ends.find(t => !t.on && Math.hypot(t.x - x, t.y - y) < 32);
  const letGo = () => { held?.ring.setAttribute('stroke', '#fffaf0'); held = null; loose.removeAttribute('d'); }, follow = (x, y) => { if (held) { loose.setAttribute('d', curve(held.x, held.y, x, y)); loose.setAttribute('stroke', held.color); } };
  const take = t => { held = t; fresh = true; t.ring.setAttribute('stroke', '#ffd23f'); audio.play('tick'); };
  const join = t => {
    if (t.side === held.side) { letGo(); return take(t); }
    if (t.w !== held.w) { audio.play('zap'); svg.classList.remove('shock'); void svg.getBoundingClientRect(); svg.classList.add('shock'); return letGo(); }
    const [a, b] = held.side ? [t, held] : [held, t]; under.append(el('path', { d: curve(a.x, a.y, b.x, b.y), fill: 'none', stroke: a.color, 'stroke-width': 13, 'stroke-linecap': 'round' })); a.on = b.on = true; letGo(); audio.play('clunk'); if (--left === 0) { audio.play('relief'); svg.classList.add('live'); timer = setTimeout(done, 350); }
  };
  svg.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = spot(e), t = hit(x, y); if (held) { if (t && t !== held) join(t); else if (!t) letGo(); return; } if (t) { take(t); follow(x, y); } });
  const move = e => follow(...spot(e)), up = e => { if (!held) return; const t = hit(...spot(e)); if (t && t !== held) join(t); else if (!t && fresh) letGo(); fresh = false; };
  addEventListener('pointermove', move); addEventListener('pointerup', up); return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); clearTimeout(timer); };
}
