// The second and third desk games for code, art and sound. Same contract as minigames.js:
// game(root, done, info) calls done({ q: 0..1 }) per finished round and returns { key, up, stop, peek }. peek() is only for the tests.
import { PALETTE, GRID } from '../shared.js';
import { audio } from './audio.js';
import { picture, scramble } from './pictures.js';
import { pick, shuffle, rnd, clamp, el, btn, stage, meter, INK } from './kit.js';

// ---------- Code: close every bracket, last one first ----------
const PAIR = { '(': ')', '[': ']', '{': '}', '<': '>' }, CALLS = ['run', 'cry', 'hat', 'soup', 'jump', 'loot', 'dog', 'boss', 'npc', 'moon', 'tax', 'horse'];
export function brackets(root, done, info) {
  const line = el('div', 'codeline big'), log = el('div', 'codelog'), row = el('div', 'keys4'), ends = Object.values(PAIR); root.append(el('p', 'prompt', 'Somebody opened all of these and went to lunch.'), log, line, row, el('p', 'hint', 'Close the brackets from the inside out. Type them, or use 1 2 3 4.'));
  let open, at, miss, t0, rounds = 0, total = 0; ends.forEach((b, i) => { const k = btn(b, 'key', () => hit(b)); k.append(el('small', '', i + 1)); row.append(k); });
  const draw = () => { const left = open.length - at; line.replaceChildren(...open.map((o, i) => el('span', i === left - 1 ? 'now' : i >= left ? 'shut' : '', o.word + o.b)), el('b', '', open.slice(left).reverse().map(o => PAIR[o.b]).join('')), el('i', '', '?')); };
  const next = () => { const n = 4 + Math.min(3, Math.floor((info().day || 1) / 3)); open = Array.from({ length: n }, () => ({ b: pick(Object.keys(PAIR)), word: pick(CALLS) })); at = 0; draw(); }, start = () => { miss = total = rounds = 0; t0 = performance.now(); next(); }; start();
  const hit = b => {
    total++; if (b !== PAIR[open[open.length - 1 - at].b]) { miss++; audio.play('wrong'); line.classList.remove('shake'); void line.offsetWidth; line.classList.add('shake'); return; } audio.play('type'); audio.play('tick'); at++; draw(); if (at < open.length) return;
    log.append(el('div', '', '> ' + open.map(o => o.word + o.b).join('') + open.map(o => PAIR[o.b]).reverse().join(''))); while (log.children.length > 4) log.firstChild.remove(); audio.play('good');
    if (++rounds < 2) return next(); done({ q: clamp(1 - miss * .13 - Math.max(0, (performance.now() - t0) / 1000 - 9) * .03, .25, 1), miss }); start();
  };
  return { key(e) { const b = ends.includes(e.key) ? e.key : ends['1234'.indexOf(e.key)]; if (b) { e.preventDefault(); if (!e.repeat) hit(b); } }, stop() {}, peek: () => ({ key: PAIR[open[open.length - 1 - at].b] }) };
}

// ---------- Code: one of these lines is nonsense ----------
// Written so that nobody needs to know how to code: three lines make sense, one plainly does not.
const GOOD = ['player jumps  ->  go up', 'health is zero  ->  game over', 'coin touched  ->  add 1 coin', 'door opens  ->  play a creak', 'boss defeated  ->  play victory song', 'entry button pressed  ->  open the door', 'time runs out  ->  end the round', 'player eats food  ->  restore health', 'game saved  ->  show "Saved!"', 'it is raining  ->  show umbrellas', 'key found  ->  unlock the chest', 'horse is hungry  ->  eat hay', 'level finished  ->  go to next level', 'sword swings  ->  play a whoosh', 'night falls  ->  turn on the lamps', 'volume is zero  ->  play no sound', 'bomb lands  ->  explode', 'dog is petted  ->  wag tail', 'pause pressed  ->  stop the game', 'player is on fire  ->  lose health'];
const BAD = ['player jumps  ->  delete the player', 'health is zero  ->  keep going anyway', 'complete quest  ->  call the police', 'door opens  ->  close the game', 'boss defeated  ->  boss wins', 'button pressed  ->  ignore the button', 'time runs out  ->  win 100 treasures', 'player eats soup  ->  soup eats player', 'game saved  ->  erase the save', 'it is raining  ->  remove player inventory', 'key found  ->  lose the key forever', 'horse is hungry  ->  eat the user interface', 'level finished  ->  go back to checkpoint', 'sword swings  ->  all quests fail', 'night falls  ->  create 50 suns', 'volume is zero  ->  blast music', 'bomb lands  ->  subtract 2,000 gold', 'dog is petted  ->  spawn final boss', 'pause pressed  ->  double game speed', 'player loots gear  ->  moo'];
export function review(root, done) {
  const list = el('div', 'review'), head = el('p', 'prompt'); root.append(head, list, el('p', 'hint', 'Three lines make sense and one does not. Find it with 1 2 3 4, or click it.')); let bad, opts, rounds, miss, t0, lock = false, timer;
  const next = () => { lock = false; bad = pick(BAD); { const about = o => o.split('  ->')[0]; opts = shuffle([bad, ...shuffle(GOOD).filter(o => about(o) !== about(bad)).slice(0, 3)]); } head.textContent = pick(['Which line did the intern write?', 'Which of these should not happen?', 'One of these ends the company.', 'Find the line that makes no sense.']); list.replaceChildren(...opts.map((o, i) => { const b = btn(o, 'cline', () => go(i)); b.prepend(el('small', '', i + 1)); return b; })); }, start = () => { rounds = miss = 0; t0 = performance.now(); next(); }; start();
  const go = i => {
    const b = list.children[i]; if (lock || !b || b.disabled) return; if (opts[i] !== bad) { miss++; b.disabled = true; b.classList.add('fine'); audio.play('wrong'); return; } lock = true; b.classList.add('caught'); audio.play('good'); audio.play('squish', .5);
    timer = setTimeout(() => { if (++rounds < 2) return next(); done({ q: clamp(1 - miss * .2 - Math.max(0, (performance.now() - t0) / 1000 - 9) * .03, .25, 1), miss: Math.min(2, miss) }); start(); }, 420);
  };
  return { key(e) { const i = '1234'.indexOf(e.key); if (i >= 0 && e.key) { e.preventDefault(); go(i); } }, stop() { clearTimeout(timer); }, peek: () => ({ lock, i: opts.indexOf(bad) }) };
}

// ---------- shared by the art games: turn a picture into box art with a colored background ----------
const boxArt = pic => { const bg = pick([4, 6, 8, 3, 7, 5].filter(v => !pic.includes(v))) || 4; return pic.map(v => v || bg).join(''); };
const paintPic = (g, pic, x, y, s, tint) => pic.forEach((v, i) => { g.fillStyle = tint?.[v] || PALETTE[v]; g.fillRect(x + (i % GRID) * s, y + Math.floor(i / GRID) * s, s + .5, s + .5); });

// ---------- Art: squirt paint into the bucket until it matches ----------
const TUBES = [['Red', [232, 48, 48]], ['Yellow', [255, 218, 40]], ['Blue', [40, 96, 226]], ['White', [255, 252, 244]], ['Black', [28, 24, 34]]];
const mixUp = n => { const sum = n.reduce((a, b) => a + b, 0); return sum ? [0, 1, 2].map(k => Math.exp(n.reduce((a, c, i) => a + c * Math.log(TUBES[i][1][k]), 0) / sum)) : [255, 250, 240]; }, css = c => `rgb(${c.map(Math.round).join()})`;
export function mixer(root, done, info) {
  const NEED = .85, head = el('p', 'prompt'), wrap = el('div', 'mixrow'), mk = t => { const d = el('div', 'swatch'), c = el('canvas'); c.width = c.height = GRID * 8; d.append(c, el('b', '', t)); wrap.append(d); return c.getContext('2d'); }, G1 = mk('Client wants'), G2 = mk('Your mix'), m = meter(NEED), tubes = el('div', 'tubes'), row = el('div', 'row'), undo = btn('Undo', 'mini', () => { const i = order.pop(); if (i != null) { n[i]--; audio.play('tick'); draw(); } }), go = btn('', 'go', () => print());
  let goal, recipe, n, order, pic, main, busy = false, timer, t0; TUBES.forEach(([name, col], i) => { const b = btn(name, 'tube', () => add(i)); b.style.setProperty('--p', css(col)); b.append(el('small', '', i + 1)); tubes.append(b); }); row.append(undo, go); root.append(head, wrap, m.row, tubes, row, el('p', 'hint', 'Squirt paint with 1 to 5 until the colors match. It is the balance that counts, not the amount. Backspace undoes.'));
  const match = () => (order.length ? clamp(1 - Math.hypot(...mixUp(n).map((v, k) => v - goal[k])) / 190, 0, 1) : 0), draw = () => { const mine = mixUp(n), q = match(); paintPic(G1, pic, 0, 0, 8, { [main]: css(goal) }); paintPic(G2, pic, 0, 0, 8, { [main]: css(mine) }); m.set(Math.floor(q * 100) + '%', q, q >= NEED); go.disabled = q < NEED || busy; go.textContent = q >= NEED ? 'Print it' : `Match ${NEED * 100}% to print`; tubes.childNodes.forEach((b, i) => { b.dataset.n = n[i] || ''; }); };
  const start = () => { const o = info(), d = o.day || 1; busy = false; t0 = performance.now(); pic = scramble(picture(o.topic)); const uses = {}; pic.forEach(v => { if (v) uses[v] = (uses[v] || 0) + 1; }); main = +Object.keys(uses).sort((a, b) => uses[b] - uses[a])[0]; do { recipe = [0, 0, 0, 0, 0]; const a = shuffle([0, 1, 2]); recipe[a[0]] = pick([1, 2, 2]); recipe[a[1]] = pick([1, 1, 2]); if (Math.random() < .6) recipe[pick(d < 5 ? [3] : [3, 4])] = 1; } while (recipe[0] === recipe[1] && recipe[2] === 0 && recipe[0] === 2); n = [0, 0, 0, 0, 0]; order = []; goal = mixUp(recipe); head.textContent = `"${o.title}" needs this exact ${pick(['color', 'vibe', 'shade of regret', 'energy', 'corporate mood'])}.`; draw(); };
  const add = i => { if (busy || order.length >= 14) return; n[i]++; order.push(i); audio.play('splat', .35); draw(); if (match() > .995) print(); }, print = () => { const q = match(); if (busy || q < NEED) return; busy = true; draw(); timer = setTimeout(() => { audio.play('good'); done({ q: clamp(.6 + (q - NEED) / (1 - NEED) * .4 - Math.max(0, order.length - 7) * .03, .5, 1), art: boxArt(pic) }); timer = setTimeout(start, 700); }, Math.max(250, 4100 - (performance.now() - t0))); }; start();
  return { key(e) { const i = '12345'.indexOf(e.key); if (i >= 0) add(i); if (e.key === 'Backspace') { e.preventDefault(); undo.click(); } if (e.code === 'Space') { e.preventDefault(); print(); } }, stop() { clearTimeout(timer); }, peek: () => ({ busy, i: recipe.findIndex((r, i) => n[i] < r) }) };
}

// ---------- Art: the printer got some patches wrong, click them ----------
export function misprint(root, done, info) {
  const N = 5, SZ = 14, head = el('p', 'prompt'), m = meter(); let pic, mine, spots, found, wrong, t0, over = false, timer, flash = [];
  const S = stage(434, 236, (dt, t) => {
    const g = S.g; g.fillStyle = '#e6dac4'; g.fillRect(0, 0, 434, 236); S.text('Correct', 104, 14, 17); S.text('Yours', 330, 14, 17); paintPic(g, pic, 6, 30, SZ); paintPic(g, mine, 232, 30, SZ); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(6, 30, 196, 196); g.strokeRect(232, 30, 196, 196);
    for (const s of spots) if (s.hit) for (const ox of [6, 232]) { g.strokeStyle = '#2c8f47'; g.lineWidth = 4; g.beginPath(); g.arc(ox + (s.x + 1) * SZ, 30 + (s.y + 1) * SZ, 19, 0, 7); g.stroke(); } flash = flash.filter(f => t - f[2] < .5); for (const [x, y] of flash) { g.strokeStyle = '#e8483f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.moveTo(x + 9, y - 9); g.lineTo(x - 9, y + 9); g.stroke(); }
  });
  const start = () => {
    const o = info(); over = false; found = wrong = 0; t0 = performance.now(); let tries = 0; do { pic = scramble(picture(o.topic)); mine = [...pic]; spots = []; const all = shuffle(Array.from({ length: 13 * 13 }, (_, i) => [i % 13, Math.floor(i / 13)])), cells = (x, y) => [0, 1, GRID, GRID + 1].map(d => y * GRID + x + d); for (const [x, y] of all) { if (spots.length >= N) break; const c = cells(x, y), v = pic[c[0]]; if (!v || c.some(i => pic[i] !== v) || spots.some(s => Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 3)) continue; const w = pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(q => q !== v)); c.forEach(i => { mine[i] = w; }); spots.push({ x, y, c, v }); } } while (spots.length < 4 && ++tries < 20);
    head.textContent = `"${o.title}". ${pick(['The printer had ideas.', 'Something is off. Several things.', 'The client noticed. You should too.'])}`; m.set(`0 of ${spots.length} fixed`, 0);
  }; start(); root.append(head, m.row, S.c, el('p', 'hint', 'Click every patch in your copy that is the wrong color.'));
  S.c.onpointerdown = e => {
    if (over) return; const [x, y] = S.at(e), px = (x < 215 ? x - 6 : x - 232) / SZ, py = (y - 30) / SZ, s = spots.find(s => !s.hit && px > s.x - .5 && px < s.x + 2.5 && py > s.y - .5 && py < s.y + 2.5);
    if (!s) { wrong++; flash.push([x, y, S.t]); audio.play('wrong'); return; } s.hit = true; s.c.forEach(i => { mine[i] = s.v; }); found++; audio.play('splat', .5); S.say(x, y, pick(['Fixed', 'Yes', 'Better']), '#5dff8a'); m.set(`${found} of ${spots.length} fixed`, found / spots.length, true); if (found < spots.length) return;
    over = true; timer = setTimeout(() => { audio.play('good'); done({ q: clamp(1 - wrong * .09 - Math.max(0, (performance.now() - t0) / 1000 - 14) * .02, .35, 1), art: boxArt(pic) }); timer = setTimeout(start, 900); }, Math.max(300, 4100 - (performance.now() - t0)));
  };
  return { key() {}, stop() { S.stop(); clearTimeout(timer); }, peek: () => { const s = spots.find(s => !s.hit); return { over, x: s && 232 + (s.x + 1) * SZ, y: s && 30 + (s.y + 1) * SZ }; } };
}

// ---------- Sound: listen, then do it back ----------
const PADS = [['Q', 'burp', '#e8483f'], ['W', 'boing', '#f0a11f'], ['E', 'meow', '#35a853'], ['R', 'pew', '#3f7de8']];
export function memory(root, done, info) {
  const head = el('p', 'prompt'), m = meter(), grid = el('div', 'pads'); let seq, round, at, miss, show = 0, timer, over; const pads = PADS.map(([k, n, col], i) => { const b = btn(k, 'pad', () => hit(i)); b.style.setProperty('--p', col); b.append(el('small', '', n)); grid.append(b); return b; }); root.append(head, m.row, grid, el('p', 'hint', 'Listen first, then play it back with Q W E R. It gets one noise longer each time.'));
  const first = () => 3 + (info().day >= 8 ? 1 : 0), lit = (i, ms = 230) => { pads[i].classList.add('on'); audio.mouth(i); setTimeout(() => pads[i].classList.remove('on'), ms); };
  const play = () => { show = 1; at = 0; grid.classList.add('wait'); head.textContent = pick(['Listen closely...', 'The director demonstrates...', 'Shh. Art is happening...']); let i = 0; const tick = () => { if (i >= seq.length) { show = 0; grid.classList.remove('wait'); head.textContent = 'Now you.'; return; } lit(seq[i++]); timer = setTimeout(tick, 430); }; timer = setTimeout(tick, 550); };
  const start = () => { over = false; round = miss = 0; seq = Array.from({ length: first() }, () => Math.floor(Math.random() * 4)); m.set('Take 1 of 3', 0); play(); };
  const end = q => { over = true; done({ q }); audio.play(q >= .5 ? 'good' : 'wrong'); head.textContent = q >= .5 ? pick(['Perfect. Disgusting. Perfect.', 'The director wept.', 'That is the sound of money.']) : 'The director has left the building.'; timer = setTimeout(start, 1200); };
  const hit = i => {
    if (show || over) return; lit(i, 160); if (i !== seq[at]) { miss++; audio.play('wrong'); head.textContent = 'Not that one! Listen again.'; if (miss >= 4) return end(round / 3 * .7); show = 1; timer = setTimeout(play, 700); return; }
    if (++at < seq.length) return; round++; m.set(round < 3 ? `Take ${round + 1} of 3` : 'Done', round / 3, true); if (round >= 3) { show = 1; timer = setTimeout(() => end(clamp(1 - miss * .15, .55, 1)), 300); return; } seq.push(Math.floor(Math.random() * 4)); show = 1; timer = setTimeout(play, 650);
  }; start();
  return { key(e) { const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(e.code); if (i >= 0) { e.preventDefault(); if (!e.repeat) hit(i); } }, stop() { clearTimeout(timer); }, peek: () => ({ wait: show || over, i: seq[at] }) };
}

// ---------- Sound: hold a note inside the wobbling zone ----------
const CHORES = ['The dragon sighs for nine seconds', 'A door that will not finish opening', 'Elevator, but emotional', 'One very long goose', 'Wind through a manager'];
export function longNote(root, done, info) {
  const SECS = 9, head = el('p', 'prompt'), m = meter(.5), H = 280; let y = .3, v = 0, on = false, good, left, seed, over = false, timer, voice = null, wait, trail = []; const zone = t => ({ c: .5 + Math.sin(t * .9 + seed) * .22 + Math.sin(t * 1.7 + seed * 2) * .12, h: info().day >= 7 ? .15 : .19 });
  const start = () => { over = false; good = 0; left = SECS; seed = rnd(0, 9); y = .3; v = 0; wait = 1.1; trail = []; head.textContent = 'Now recording: ' + pick(CHORES); m.set('0%', 0); };
  const S = stage(434, H, (dt, t) => {
    const g = S.g, z = zone(SECS - left), live = !over && (wait -= dt) < 0; if (!over) { v += (on ? 2.9 : -2.5) * dt; v = clamp(v, -.95, .95); y += v * dt; if (y < 0) { y = 0; v = Math.max(0, v); } if (y > 1) { y = 1; v = Math.min(0, v); } } const inside = Math.abs(y - z.c) < z.h; if (live) { left -= dt; if (inside) good += dt; const q = clamp(good / (SECS * .8), 0, 1); m.set(Math.round(q * 100) + '%', q, q >= .5); if (left <= 0) finish(q); }
    if (on && !over) { voice ||= audio.glide(); voice?.set(150 + y * 620); } else { voice?.stop(); voice = null; } trail.push([y, inside]); if (trail.length > 90) trail.shift();
    const Y = p => H - 20 - p * (H - 40); g.fillStyle = INK; g.fillRect(0, 0, 434, H); for (let x = 0; x < 434; x += 7) { const q = zone(SECS - left + (x - 210) / 110); g.fillStyle = inside && x > 190 && x < 226 ? '#4cc26a' : '#256b45'; g.fillRect(x, Y(q.c + q.h), 6, Y(q.c - q.h) - Y(q.c + q.h)); }
    trail.forEach(([p, ok], i) => { g.fillStyle = ok ? '#5dff8a' : '#e8483f'; g.globalAlpha = i / 90; g.fillRect(210 - (trail.length - i) * 2.3, Y(p) - 3, 4, 6); }); g.globalAlpha = 1; const wob = on ? Math.sin(t * 45) * 2 : 0; g.fillStyle = inside ? '#ffd23f' : '#ff7a4d'; g.beginPath(); g.arc(210, Y(y) + wob, 21, 0, 7); g.fill(); g.strokeStyle = '#fffaf0'; g.lineWidth = 3; g.stroke(); g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(210 + s * 7, Y(y) - 6 + wob, 3, 0, 7); g.fill(); } g.beginPath(); g.ellipse(210, Y(y) + 7 + wob, on ? 7 : 5, on ? 7 : 1.5, 0, 0, 7); g.fill(); if (wait > 0 && !over) S.text('Get ready...', 217, 40, 26, '#ffe066');
  });
  const finish = q => { over = true; done({ q }); audio.play(q >= .5 ? 'good' : 'wrong'); head.textContent = q > .9 ? 'One breath. Incredible lungs.' : q >= .5 ? 'Usable. Slightly haunting.' : 'The neighbors have called.'; timer = setTimeout(start, 1200); };
  start(); root.append(head, m.row, S.c, el('p', 'hint', 'Hold Space or the mouse to go up, let go to come down. Stay in the green.')); S.c.onpointerdown = e => { S.c.setPointerCapture?.(e.pointerId); on = true; }; S.c.onpointerup = S.c.onpointercancel = () => { on = false; }; const off = () => { on = false; }; addEventListener('blur', off);
  return { key(e) { if (e.code === 'Space') { e.preventDefault(); on = true; } }, up(e) { if (e.code === 'Space') on = false; }, stop() { S.stop(); voice?.stop(); clearTimeout(timer); removeEventListener('blur', off); }, peek: () => ({ y, v, c: zone(SECS - left).c }) };
}
