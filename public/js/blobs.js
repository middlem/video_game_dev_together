// A tiny 2D soft-body world. Each blob is a ring of points that keeps trying to return to its own shape,
// which makes it squash, jiggle and bounce. They stand on one pedestal, and anything that misses it falls forever.
// Set plank to { x, y, half, angle, spin } and they stand on a tilting seesaw instead. Used by the design desk.
const POINTS = 18;
// Evenly spaced points round a soft rectangle. n = 2 is an ellipse, higher is boxier.
function ring(w, h, n) {
  const dense = Array.from({ length: 360 }, (_, i) => { const a = i / 180 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / n) * w / 2, Math.sign(s) * Math.abs(s) ** (2 / n) * h / 2]; }), out = []; let len = 0, walk = 0;
  const seg = dense.map((p, i) => { const q = dense[(i + 1) % 360], d = Math.hypot(q[0] - p[0], q[1] - p[1]); len += d; return d; }); for (let i = 0; i < 360 && out.length < POINTS; i++) { while (out.length < POINTS && walk >= out.length * len / POINTS) out.push(dense[i]); walk += seg[i]; } return out;
}
export class Blobs {
  constructor(left, right, top) { Object.assign(this, { left, right, top, slide: 0, list: [], gravity: 1500, fall: 260, stiff: 2600, wobble: .14, grip: .9, level: 32, calm: .02, plank: null }); }
  add(x, y, w, h, n, extra) { const b = { w, h, rest: ring(w, h, n), a: 0, hit: 0, peak: 0, ...extra }; b.p = b.rest.map(([qx, qy]) => ({ x: x + qx, y: y + qy, px: 0, py: 0, vx: 0, vy: 0 })); this.list.push(b); this.measure(b); return b; }
  measure(b) { let x = 0, y = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, vx = 0, vy = 0; for (const p of b.p) { x += p.x; y += p.y; vx += p.vx; vy += p.vy; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } Object.assign(b, { x: x / POINTS, y: y / POINTS, vx: vx / POINTS, vy: vy / POINTS, x0, x1, y0, y1 }); }
  inside(b, x, y) { if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return false; let c = false; for (let i = 0, j = POINTS - 1; i < POINTS; j = i++) { const a = b.p[i], d = b.p[j]; if ((a.y > y) !== (d.y > y) && x < (d.x - a.x) * (y - a.y) / (d.y - a.y) + a.x) c = !c; } return c; }
  // Spring every point toward where it would sit if the blob had its proper shape at its current place and angle.
  shape(b, dt) {
    this.measure(b); let s = 0, c = 0; b.p.forEach((p, i) => { const [qx, qy] = b.rest[i], x = p.x - b.x, y = p.y - b.y; c += qx * x + qy * y; s += qx * y - qy * x; }); b.a = Math.atan2(s, c); const C = Math.cos(b.a), S = Math.sin(b.a), k = this.stiff * dt;
    b.p.forEach((p, i) => { const [qx, qy] = b.rest[i]; p.vx += (b.x + C * qx - S * qy - p.x) * k; p.vy += (b.y + S * qx + C * qy - p.y) * k; });
  }
  // Keep a point above the seesaw, and carry it along as the plank turns
  ride(b, p, dt) {
    const k = this.plank, C = Math.cos(k.angle), S = Math.sin(k.angle), dx = p.x - k.x, dy = p.y - k.y, along = dx * C + dy * S, deep = dy * C - dx * S; if (Math.abs(along) > k.half || deep < 0 || deep > 30) return;
    b.on = true; p.x += S * deep; p.y -= C * deep; const slip = (p.x - p.px + k.spin * dt * (p.y - k.y)) * C + (p.y - p.py - k.spin * dt * (p.x - k.x)) * S; p.x -= C * slip * this.grip; p.y -= S * slip * this.grip;
  }
  // The thing in the middle of the seesaw: a narrow cone that pushes everybody off to one side
  poke(b, p) {
    const k = this.plank, C = Math.cos(k.angle), S = Math.sin(k.angle), dx = p.x - k.x, dy = p.y - k.y, along = dx * C + dy * S, up = dx * S - dy * C; if (up < 0 || up > k.post.h) return; const half = k.post.half * (1 - .55 * up / k.post.h); if (Math.abs(along) >= half) return;
    const out = (b.x < k.x ? -half : half) - along; p.x += C * out; p.y += S * out; b.poked = true;
  }
  touch(a, b) { // push a's points out of b
    for (const p of a.p) {
      if (!this.inside(b, p.x, p.y)) continue; let best = 1e9, e;
      for (let i = 0; i < POINTS; i++) { const u = b.p[i], v = b.p[(i + 1) % POINTS], dx = v.x - u.x, dy = v.y - u.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.y - u.y) * dy) / l)), nx = u.x + dx * t - p.x, ny = u.y + dy * t - p.y, d = nx * nx + ny * ny; if (d < best) { best = d; e = { u, v, t, nx, ny }; } }
      const { u, v, t, nx, ny } = e, cap = Math.max(p.v0, u.v0, v.v0); p.cap = Math.max(p.cap, cap); u.cap = Math.max(u.cap, cap); v.cap = Math.max(v.cap, cap); const d = Math.sqrt(best) || 1, A = 1 - t, m = A * A + t * t; p.x += nx * .5; p.y += ny * .5; u.x -= nx * .5 * A / m; u.y -= ny * .5 * A / m; v.x -= nx * .5 * t / m; v.y -= ny * .5 * t / m;
      const tx = -ny / d, ty = nx / d, slip = ((p.x - p.px) - A * (u.x - u.px) - t * (v.x - v.px)) * tx + ((p.y - p.py) - A * (u.y - u.py) - t * (v.y - v.py)) * ty, f = slip * this.grip * .5; p.x -= tx * f; p.y -= ty * f; u.x += tx * f * A; u.y += ty * f * A; v.x += tx * f * t; v.y += ty * f * t;
    }
  }
  // hit is set for one step when something falling fast is stopped. slide is the pedestal's speed; whatever stands on it is carried.
  step(dt) {
    this.left += this.slide * dt; this.right += this.slide * dt; for (const b of this.list) { b.was = b.on; b.on = false; }
    for (const b of this.list) {
      this.shape(b, dt); this.measure(b);
      for (const p of b.p) { p.vy = Math.min(p.vy + this.gravity * dt, this.fall); p.px = p.x; p.py = p.y; p.v0 = p.cap = Math.hypot(p.vx, p.vy); p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    for (let it = 0; it < 5; it++) {
      for (const b of this.list) this.measure(b);
      for (const a of this.list) for (const b of this.list) if (a !== b && a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) this.touch(a, b);
      for (const b of this.list) for (const p of b.p) {
        if (this.plank) { this.ride(b, p, dt); if (this.plank.post) this.poke(b, p); continue; }
        if (p.y <= this.top || p.x <= this.left || p.x >= this.right) continue; const side = Math.min(p.x - this.left, this.right - p.x);
        if (p.y - this.top < side + 6) { p.y = this.top; p.x -= (p.x - p.px - this.slide * dt) * this.grip; } else p.x = p.x - this.left < this.right - p.x ? this.left : this.right;
      }
    }
    for (const b of this.list) {
      for (const p of b.p) { p.vx = (p.x - p.px) / dt; p.vy = (p.y - p.py) / dt; const v = Math.hypot(p.vx, p.vy), m = p.cap + 4; if (v > m) { p.vx *= m / v; p.vy *= m / v; } } // a contact may pass speed on, never create it
      this.measure(b); let spin = 0, I = 0; for (const p of b.p) { const x = p.x - b.x, y = p.y - b.y; spin += x * (p.vy - b.vy) - y * (p.vx - b.vx); I += x * x + y * y; } spin /= I || 1;
      // small tilts gently right themselves so towers are forgiving; past about 25 degrees a blob is on its own
      const flat = this.plank && b.on ? this.plank.angle : 0, lean = b.a - flat - Math.round((b.a - flat) / (Math.PI / 2)) * Math.PI / 2, want = spin * (1 - this.calm) - (Math.abs(lean) < .45 ? lean * this.level * dt * 10 : 0), dv = want - spin; for (const p of b.p) { p.vx -= dv * (p.y - b.y); p.vy += dv * (p.x - b.x); } spin = want;
      for (const p of b.p) { p.vx += (b.vx - spin * (p.y - b.y) - p.vx) * this.wobble; p.vy += (b.vy + spin * (p.x - b.x) - p.vy) * this.wobble; p.vx *= .997; p.vy *= .997; } b.peak = Math.max(b.peak * .985, b.vy); b.hit = b.peak > 90 && b.vy < b.peak * .35 ? b.peak : 0; if (b.hit) b.peak = 0;
    }
  }
}
