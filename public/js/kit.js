// Small helpers shared by all the desk games.
export const pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
export const INK = '#1d1a26', HEAD = '"Lilita One", sans-serif';
// A canvas with its own frame loop. frame(dt, t) runs until stop(). say() floats a word up and away.
export function stage(W, H, frame) {
  const c = el('canvas', 'field'), g = c.getContext('2d'); c.width = W; c.height = H; let raf, last = performance.now(), t = 0, marks = [];
  const S = { c, g, W, H, get t() { return t; }, say(x, y, text, col = '#fffaf0') { marks.push({ x, y, text, col, t }); }, stop() { cancelAnimationFrame(raf); },
    at(e) { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; },
    text(s, x, y, size, col = INK, align = 'center') { g.font = `${size}px ${HEAD}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); } };
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; frame(dt, t); marks = marks.filter(m => t - m.t < .9); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `23px ${HEAD}`;
    for (const m of marks) { const a = (t - m.t) / .9, hw = g.measureText(m.text).width / 2 + 8, x = clamp(m.x, hw, W - hw), y = Math.max(18, m.y - a * 34); g.globalAlpha = 1 - a * a; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(m.text, x, y); g.fillStyle = m.col; g.fillText(m.text, x, y); g.globalAlpha = 1; }
  }; raf = requestAnimationFrame(loop); return S;
}
// A progress row: big label on the left, bar on the right
export function meter(need) { const row = el('div', 'hunt'), label = el('b'), bar = el('div', 'meter'), fill = el('i'); bar.append(fill); if (need) { const u = el('u'); u.style.left = need * 100 + '%'; bar.append(u); } row.append(label, bar); return { row, set(text, v, ok) { label.textContent = text; fill.style.width = clamp(v, 0, 1) * 100 + '%'; bar.classList.toggle('ok', !!ok); } }; }
