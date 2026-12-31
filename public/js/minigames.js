// One small desk game per role. Each calls done({q: 0..1, ...}) every time a round finishes.
import { PALETTE, GRID } from '../shared.js';
import { audio } from './audio.js';
import { picture, scramble } from './pictures.js';
import { Blobs } from './blobs.js';
import { brackets, review, mixer, misprint, memory, longNote } from './minigames2.js';
import { prompts, trace, piano, chant, platformer, dodge } from './minigames4.js';
import { dance, modChat, seesaw, emails, oddOne, speedrun } from './minigames3.js';
const pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => [...a].sort(() => Math.random() - .5);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

// ---------- Programmer: type it exactly ----------
const CODE = ['if (fun) removeFun();', 'while (true) { cry(); }', 'let bugs = features;', 'player.pants = null;', 'goto bed;', 'boss.hp = 999999999;', 'sleep(8); // I wish', 'delete floor;', 'git push --force', '// TODO: make game', 'return to.sender;', 'const PI = 3;', 'horse.legs += 1;', 'wallet.open(player);', 'if (lag) blame(wifi);', 'npc.say("hello???");', 'fps = fps / 2;', 'import soup;', 'catch (e) { shrug(); }', 'jump.height = moon;', 'user.cry(true);', 'loadScreen.wait(90);', 'enemy.become(friend);', 'save.maybe();', 'try { harder(); }', 'gravity = !gravity;', 'dog.pet(); dog.pet();', 'price *= 1.3;', 'door.open = "no";', 'throw new Party();', 'sort(teeth);', 'credits.skip = false;'];
function code(root, done, info) {
  const line = el('div', 'codeline'), log = el('div', 'codelog'); root.append(log, line, el('p', 'hint', 'Two lines make a code disk. Typos hatch into bugs.'));
  let text, at, miss, t0, last;
  const draw = () => { line.replaceChildren(el('b', '', text.slice(0, at)), el('i', '', text[at] === ' ' ? '\u2423' : text[at] || ''), document.createTextNode(text.slice(at + 1))); };
  const next = () => { do text = pick(CODE); while (text === last); last = text; at = miss = 0; t0 = 0; draw(); }; next();
  return { key(e) {
    if (e.key.length !== 1) return; e.preventDefault(); t0 ||= performance.now();
    if (e.key === text[at]) { at++; audio.play('type'); draw(); if (at >= text.length) { const secs = (performance.now() - t0) / 1000, q = Math.max(.25, 1 - miss * .12 - Math.max(0, secs / text.length - .3) * .9); const l = el('div', '', '> ' + text + (miss ? `   // ${miss} bug${miss > 1 ? 's' : ''}, ship it` : '   // perfect')); log.append(l); while (log.children.length > 4) log.firstChild.remove(); audio.play('good'); done({ q, miss }); next(); } }
    else { miss++; audio.play('wrong'); line.classList.remove('shake'); void line.offsetWidth; line.classList.add('shake'); }
  } };
}

// Split a picture into the sections the paint bucket fills. Touching cells of one color belong together (corners count).
// Crumbs of up to 3 cells join the other crumbs of their color, so nobody has to hunt for single pixels.
export function sections(goal) {
  const id = Array(goal.length).fill(-1), crumbs = {}; let n = 0;
  goal.forEach((v, i) => {
    if (!v || id[i] >= 0) return; const list = [i]; id[i] = n; for (const k of list) { const x = k % GRID, y = Math.floor(k / GRID); for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, q = Y * GRID + X; if (X >= 0 && Y >= 0 && X < GRID && Y < GRID && id[q] < 0 && goal[q] === v) { id[q] = n; list.push(q); } } }
    if (list.length < 4) { if (crumbs[v] !== undefined) { for (const k of list) id[k] = crumbs[v]; return; } crumbs[v] = n; } n++;
  }); return id;
}
// ---------- Artist: fill the sections of the tinted silhouette. It prints once every section has its right color; each wrong fill costs a little quality ----------
const STYLE = ['The client is watching.', 'Stay inside the lines. HR checks.', 'Make it pop.', 'Exactly like the reference, but better.', 'The printer is warming up.', 'Legal has approved these colors.', 'No creativity, please.'];
let saved = null; // survives being knocked off the chair
function art(root, done, info) {
  const S = 30, P = GRID * S, c = el('canvas', 'paint'), g = c.getContext('2d'), ref = el('canvas', 'ref'), pal = el('div', 'pal'), prompt = el('p', 'prompt'), side = el('div', 'artside'), wrap = el('div', 'artrow'), pct = el('b', 'pct'), meter = el('div', 'meter'), fill = el('i'); c.width = c.height = P; ref.width = ref.height = GRID; meter.append(fill);
  let col = 0, t0 = 0, busy = false, over = -1;
  const count = () => { const all = new Set(saved.id.filter(k => k >= 0)), left = new Set(saved.id.filter((k, i) => k >= 0 && saved.cells[i] !== saved.goal[i])); return [all.size - left.size, all.size]; };
  const draw = () => {
    g.fillStyle = PALETTE[0]; g.fillRect(0, 0, P, P); const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? 0 : saved.goal[y * GRID + x]);
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x, v = saved.cells[i], w = saved.goal[i];
      if (v) { g.fillStyle = PALETTE[v]; g.fillRect(x * S, y * S, S, S); if (v !== w) { g.strokeStyle = v === 1 ? '#fff' : '#1d1a26'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x * S + 10, y * S + 10); g.lineTo(x * S + 20, y * S + 20); g.moveTo(x * S + 20, y * S + 10); g.lineTo(x * S + 10, y * S + 20); g.stroke(); } }
      else if (w) { g.globalAlpha = .3; g.fillStyle = PALETTE[w]; g.fillRect(x * S, y * S, S, S); g.globalAlpha = 1; }
    }
    g.strokeStyle = 'rgba(29,26,38,.55)'; g.lineWidth = 2; g.beginPath(); for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) { if (at(x, y) !== at(x - 1, y)) { g.moveTo(x * S, y * S); g.lineTo(x * S, y * S + S); } if (at(x, y) !== at(x, y - 1)) { g.moveTo(x * S, y * S); g.lineTo(x * S + S, y * S); } } g.stroke();
    if (over >= 0) { const id = saved.id, inn = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID && id[y * GRID + x] === over; g.fillStyle = PALETTE[col]; g.globalAlpha = .45; id.forEach((v, i) => { if (v === over && saved.cells[i] !== col) g.fillRect(i % GRID * S, Math.floor(i / GRID) * S, S, S); }); g.globalAlpha = 1; g.strokeStyle = '#1d1a26'; g.lineWidth = 5; g.beginPath(); for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) { if (inn(x, y) !== inn(x - 1, y)) { g.moveTo(x * S, y * S); g.lineTo(x * S, y * S + S); } if (inn(x, y) !== inn(x, y - 1)) { g.moveTo(x * S, y * S); g.lineTo(x * S + S, y * S); } } g.stroke(); }
    const [ok, all] = count(); pct.textContent = `${ok} of ${all}`; fill.style.width = ok / all * 100 + '%'; meter.classList.toggle('ok', ok === all);
  };
  const next = () => {
    if (!saved) { const o = info(); saved = { goal: scramble(picture(o.topic)), cells: Array(GRID * GRID).fill(0), title: o.title }; saved.id = sections(saved.goal); } busy = false; t0 = performance.now(); prompt.textContent = `"${saved.title}". ${pick(STYLE)}`;
    const r = ref.getContext('2d'); saved.goal.forEach((v, i) => { r.fillStyle = PALETTE[v]; r.fillRect(i % GRID, Math.floor(i / GRID), 1, 1); });
    const uses = [...new Set(saved.goal)].filter(v => v); col = uses.sort((a, b) => saved.goal.filter(v => v === b).length - saved.goal.filter(v => v === a).length)[0]; sw.forEach((b, i) => b.classList.toggle('used', uses.includes(i))); over = -1; mark();
  };
  const print = () => {
    if (busy) return; const wait = 4100 - (performance.now() - t0), slips = saved.slips || 0; busy = true;
    setTimeout(() => { const bg = pick([4, 6, 8, 3, 7, 5].filter(v => !saved.goal.includes(v))) || 0; done({ q: Math.max(.6, 1 - slips * .08), art: saved.cells.map(v => v || bg).join('') }); audio.play('good'); prompt.textContent = !slips ? 'Flawless. The client wants it bigger.' : slips < 3 ? 'Beautiful. Ship it.' : 'Close enough. Nobody saw the first six tries.'; saved = null; root.timer = setTimeout(next, 700); }, Math.max(0, wait));
  };
  const at = e => { const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * GRID), y = Math.floor((e.clientY - r.top) / r.height * GRID); return x < 0 || y < 0 || x >= GRID || y >= GRID ? -1 : saved.id[y * GRID + x]; };
  c.onpointerdown = e => {
    if (busy || !saved) return; const k = at(e), v = e.button === 2 ? 0 : col; if (k < 0) return; let right = true; saved.id.forEach((q, i) => { if (q === k) { saved.cells[i] = v; if (saved.goal[i] !== v) right = false; } }); if (!right && v) saved.slips = (saved.slips || 0) + 1; audio.play(right ? 'splash' : v ? 'wrong' : 'tick', right ? .45 : 1); draw(); const [n, all] = count(); if (n === all) print();
  };
  c.onpointermove = e => { if (!saved) return; const k = at(e); if (k !== over) { over = k; draw(); } }; c.onpointerleave = () => { over = -1; if (saved) draw(); }; c.oncontextmenu = e => e.preventDefault();
  const sw = PALETTE.map((p, i) => { const b = btn('', 'sw', () => { col = i; mark(); }); b.style.background = p; b.ariaLabel = i ? 'Color ' + i : 'Eraser'; b.title = i ? `Key ${i}` : 'Eraser (key 0)'; if (!i) b.textContent = 'x'; return b; }); pal.append(...sw.slice(1), sw[0]); const mark = () => { sw.forEach((b, i) => b.classList.toggle('on', i === col)); if (saved) draw(); };
  side.append(ref, pct, meter); wrap.append(c, side); root.append(prompt, wrap, pal, el('p', 'hint', 'Pick a color, then click a section to fill it. Keys 1-9 pick colors, 0 erases. It prints when every section is right. Wrong colors cost a little quality.')); next();
  return { key(e) { if (/^[0-9]$/.test(e.key)) { col = +e.key; mark(); } if (e.code === 'Space') e.preventDefault(); }, stop() { clearTimeout(root.timer); }, peek: () => saved && !busy && ({ id: saved.id, goal: saved.goal, cells: saved.cells }) };
}

// ---------- Sound: mouth noises, four lanes ----------
const LANES = [['Q', 'burp', '#e8483f'], ['W', 'boing', '#f0a11f'], ['E', 'meow', '#35a853'], ['R', 'pew', '#3f7de8']], ASK = ['Footsteps on gravel', 'Dragon, but shy', 'Door opening (emotional)', 'A sword being disappointed', 'Main menu ambience', 'Horse, from memory', 'Level up', 'Wet explosion', 'Rain on a manager'];
// Difficulty by day. beats: length of a take, beat: seconds between notes, fall: speed on screen, need: score that makes a tape.
// hold / double / cough / offbeat: chance per beat, and nothing before its first day. great / good: timing windows in seconds.
const from = (day, chance) => d => (d >= day ? chance : 0);
const TAKE = { beats: d => Math.min(14, 8 + Math.floor(d / 2)), beat: d => Math.max(.4, .56 - d * .015), fall: 250, hold: from(1, .16), double: from(4, .12), cough: from(5, .08), offbeat: from(7, .1), great: .1, good: .2, need: .5, wrong: .1, coughed: .4 };
function sound(root, done, info) {
  const c = el('canvas', 'lanes'), g = c.getContext('2d'), p = el('p', 'prompt'), hud = el('div', 'hunt'), pct = el('b'), bar = el('div', 'meter'), fill = el('i'), LINE = 330; c.width = 420; c.height = 400; bar.append(fill, el('u')); bar.lastChild.style.left = TAKE.need * 100 + '%'; hud.append(pct, bar);
  root.append(p, hud, c, el('p', 'hint', `Press Q W E R on the line and hold the long ones. ${info().day >= 5 ? 'Never record a cough. ' : ''}${TAKE.need * 100}% makes a tape.`));
  let notes, total, score, t0, end, raf, nextT, over = false, streak = 0, msg = '', msgT = 0; const flash = [0, 0, 0, 0], held = [null, null, null, null], hum = [null, null, null, null], clock = () => performance.now() / 1000, now = () => clock() - t0, say = m => { msg = m; msgT = clock(); };
  const next = () => {
    const d = Math.max(1, info().day || 1), beat = TAKE.beat(d), n = TAKE.beats(d), busy = [0, 0, 0, 0]; notes = c.notes = []; let last = -1;
    const lane = at => { const free = [0, 1, 2, 3].filter(l => busy[l] <= at && (l !== last || Math.random() < .3)); return free.length ? (last = pick(free)) : -1; }, add = (at, x = {}) => { const l = lane(at); if (l < 0) return; notes.push({ l, at, len: 0, s: 0, ...x }); busy[l] = at + (x.len || 0) + beat * .6; };
    const H = TAKE.hold(d), D = H + TAKE.double(d), C = D + TAKE.cough(d);
    for (let i = 0; i < n; i++) {
      const at = 1.7 + i * beat, r = Math.random();
      if (r < H && i < n - 2) { add(at, { len: beat * 1.8 }); if (d < 6) i += 2; } // early on, nothing else happens while you hold
      else if (r < D && r >= H) { add(at); add(at); } else if (r < C && r >= D) add(at, { cough: true }); else { add(at); if (Math.random() < TAKE.offbeat(d)) add(at + beat / 2); }
    }
    total = notes.reduce((a, o) => a + (o.cough ? 0 : o.len ? 2 : 1), 0) || 1; end = Math.max(...notes.map(o => o.at + o.len)) + .45; score = streak = 0; over = false; p.textContent = 'Now recording: ' + pick(ASK); t0 = clock(); c.now = now;
  }; next();
  const quiet = l => { hum[l]?.(); hum[l] = null; };
  const hit = l => {
    flash[l] = 1; if (over) return audio.mouth(l); const t = now(), o = notes.filter(o => !o.s && o.l === l && Math.abs(o.at - t) < TAKE.good).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t))[0];
    if (!o) { audio.mouth(l); score -= TAKE.wrong; streak = 0; return say(pick(['Ew', 'What was that?', 'Nobody asked'])); }
    if (o.cough) { o.s = 2; score -= TAKE.coughed; streak = 0; audio.play('cough'); return say('You recorded a cough!'); }
    const great = Math.abs(o.at - t) < TAKE.great; streak++; if (o.len) { o.s = 3; score += great ? .8 : .65; held[l] = o; quiet(l); hum[l] = audio.sustain(l); say('Hold it...'); } else { o.s = 1; audio.mouth(l); score += great ? 1 : .8; say(great ? (streak > 5 ? `Moist! x${streak}` : 'Moist!') : 'Okay'); }
  };
  const release = l => { const o = held[l]; quiet(l); if (!o) return; held[l] = null; o.s = 1; const f = Math.max(0, Math.min(1, (now() - o.at) / o.len)); score += f > .7 ? 1.2 : f; if (f <= .7) { streak = 0; say('Let go too soon'); } else say('What lungs!'); };
  const finish = () => { over = true; [0, 1, 2, 3].forEach(release); const q = Math.max(0, Math.min(1, score / total)); done({ q }); audio.play(q >= TAKE.need ? 'good' : 'wrong'); say(q > .9 ? 'Give that mouth an award' : q >= TAKE.need ? 'That is a tape' : q >= .25 ? 'Half usable. Again!' : 'Please never do that again'); nextT = setTimeout(next, 1100); };
  const loop = () => {
    raf = requestAnimationFrame(loop); const t = now(), y = at => LINE - (at - t) * TAKE.fall; g.fillStyle = '#1d1a26'; g.fillRect(0, 0, 420, 400); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    LANES.forEach(([k, n, col], i) => { const x = i * 105; g.fillStyle = col; g.globalAlpha = .13 + Math.max(flash[i], held[i] ? .55 : 0) * .45; g.fillRect(x + 3, 0, 99, 400); g.globalAlpha = 1; flash[i] *= .86; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x + 52, LINE, 32, 0, 7); g.stroke(); g.fillStyle = '#fffaf0'; g.font = '28px "Lilita One", sans-serif'; g.fillText(k, x + 52, LINE + 10); g.font = '700 15px Figtree, sans-serif'; g.fillText(n, x + 52, 387); });
    for (const o of notes) {
      const x = o.l * 105 + 52, h = o.s === 3, y0 = h ? LINE : y(o.at), y1 = y(o.at + o.len); if (h && t > o.at + o.len) { release(o.l); continue; } if (!o.s && t - o.at > TAKE.good) { o.s = 2; if (!o.cough) { streak = 0; say('Missed'); } } if (o.s === 1 || y1 > 440 || y0 < -40) continue;
      const col = o.s === 2 ? '#5d5a66' : o.cough ? '#8f8a9c' : LANES[o.l][2]; if (o.len) { g.fillStyle = col; g.globalAlpha = .6; g.beginPath(); g.roundRect(x - 15 + (h ? Math.sin(t * 40) * 2 : 0), y1, 30, Math.max(0, y0 - y1), 15); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = col; g.beginPath(); g.arc(x, y0, h ? 30 : 26, 0, 7); g.fill(); if (o.cough) { g.strokeStyle = '#1d1a26'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 10, y0 - 10); g.lineTo(x + 10, y0 + 10); g.moveTo(x + 10, y0 - 10); g.lineTo(x - 10, y0 + 10); g.stroke(); g.fillStyle = '#fffaf0'; g.font = '700 13px Figtree, sans-serif'; g.fillText('cough', x, y0 - 31); } else { g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, y0 + 4, 12, h ? 13 : 7, 0, 0, 7); g.fill(); }
    }
    if (clock() - msgT < .9 || over) { g.fillStyle = '#ffe066'; g.font = '26px "Lilita One", sans-serif'; g.strokeStyle = '#1d1a26'; g.lineWidth = 6; g.strokeText(msg, 210, 34); g.fillText(msg, 210, 34); } const q = Math.max(0, Math.min(1, score / total)); pct.textContent = Math.round(q * 100) + '%'; fill.style.width = q * 100 + '%'; bar.classList.toggle('ok', q >= TAKE.need); if (!over && t > end) finish();
  }; loop();
  const lane = e => ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(e.code), all = () => [0, 1, 2, 3].forEach(l => (over ? quiet(l) : release(l))); let finger = -1; c.onpointerdown = e => { const r = c.getBoundingClientRect(); finger = Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4)); hit(finger); }; c.onpointerup = c.onpointerleave = () => { if (finger >= 0) release(finger); finger = -1; }; addEventListener('blur', all);
  return { key(e) { const l = lane(e); if (l < 0) return; e.preventDefault(); if (!e.repeat) hit(l); }, up(e) { const l = lane(e); if (l >= 0) release(l); }, stop() { cancelAnimationFrame(raf); clearTimeout(nextT); [0, 1, 2, 3].forEach(quiet); removeEventListener('blur', all); } };
}

// ---------- PR: reply to the internet. First answer is best, last one is a disaster ----------
const POSTS = [
  ['why does the main character have three elbows', 'Elbows are a journey.', 'We are looking into the elbows.', 'Your mother has three elbows.'],
  ['I found my own house in level 4. how', 'A tribute to our fans!', 'Pure coincidence.', 'Nice curtains.'],
  ['is it true the devs sleep under their desks', 'We offer flexible floors.', 'Sleep is a strong word.', 'Not true. We do not let them sleep.'],
  ['will there be microtransactions', 'Only tiny, polite ones.', 'Define "micro".', 'That will be $4.99 for the answer.'],
  ['the trailer said "real gameplay" and it was a cake', 'And you wanted to play it. Success!', 'It was in-engine cake.', 'You are a cake.'],
  ['my grandma beat the final boss in one hit', 'We would like to hire your grandma.', 'We will nerf grandmas.', 'She cheated. Tell her we know.'],
  ['game deleted all my photos', 'A fresh start! We are fixing it.', 'Were they good photos?', 'We saw them. You are welcome.'],
  ['when is the release date', 'When it is ready. So, Tuesday.', 'Soon, legally speaking.', 'It came out last year. You missed it.'],
  ['I am a streamer with 9 followers. free key?', 'For you? Ten keys.', 'We will circle back.', 'Our intern has 11.'],
  ['the horse looks at me when I pause', 'He just likes you.', 'Please do not pause near the horse.', 'What horse?'],
  ['why is the download 400 GB', 'It is full of love (and one long burp).', 'We forgot what a zip file is.', 'Buy a bigger computer, coward.'],
  ['my son cried at the ending', 'So did we. Thank you.', 'There is an ending?', 'Weak son.'],
  ['your last game bricked my toaster', 'We will send you bread and a patch.', 'Toasters are not supported.', 'It is a smart toaster now.'],
  ['are the wages fair at your studio', 'We are always improving, and here is how.', 'Pizza is a currency.', 'Who is asking? Is it Kevin?'],
  ['can you pet the dog', 'You can pet the dog. Always.', 'Dog petting arrives in Season 2.', 'The dog is gone.'],
  ['does it run on my 2009 laptop', 'It believes in itself and so do we.', 'It walks.', 'Your laptop applied to work here. We said no.'],
];
const HANDLES = ['@xX_dave_Xx', '@concerned_mom', '@game_law_guy', '@brenda1961', '@definitely_not_ceo', '@refund_steve', '@horse_truther', '@9followers'];
function pr(root, done) {
  const who = el('b'), msg = el('p', 'tweet'), opts = el('div', 'opts'), bar = el('div', 'fuse'), fuse = el('i'); bar.append(fuse); const card = el('div', 'post'); card.append(who, msg); root.append(card, bar, opts, el('p', 'hint', 'Two decent replies make a bag of hype. Use 1, 2 or 3. Kind and funny wins.'));
  let deck = [], cur, t, ready = 0; const LIMIT = 9000;
  const next = () => { clearTimeout(t); if (!deck.length) deck = shuffle(POSTS); const [q, ...a] = deck.pop(); who.textContent = pick(HANDLES); msg.textContent = q; cur = shuffle(a.map((x, i) => [x, i])); opts.replaceChildren(...cur.map(([x], i) => btn(`${i + 1}. ${x}`, 'opt', () => choose(i)))); fuse.style.animation = 'none'; void fuse.offsetWidth; fuse.style.animation = `fuse ${LIMIT}ms linear forwards`; ready = performance.now() + 1500; t = setTimeout(() => { msg.textContent = 'Too slow. #YourStudioIsOverParty is trending.'; audio.play('wrong'); done({ q: 0, bad: true }); t = setTimeout(next, 1300); cur = null; }, LIMIT); }; next();
  const choose = i => { if (!cur || !cur[i] || performance.now() < ready) return; const k = cur[i][1]; [...opts.children].forEach((b, j) => b.classList.add(['best', 'meh', 'awful'][cur[j][1]])); cur = null; clearTimeout(t); audio.play(k === 2 ? 'wrong' : k ? 'tick' : 'good'); done({ q: [1, .45, 0][k], bad: k === 2 }); t = setTimeout(next, 900); };
  return { key(e) { const i = '123'.indexOf(e.key); if (i >= 0) { e.preventDefault(); choose(i); } }, stop() { clearTimeout(t); } };
}

// ---------- Design: a claw sweeps squishy features across the top, click to drop them on the pile ----------
// tall: blobs needed, speed: claw pixels per second, level: how strongly a leaning blob rights itself (lower is tippier),
// nudge: seconds between Kevins, drift: how far the pedestal wanders from the middle, wander: seconds for a full trip, guide: last day with the aiming line, help: how far a near miss is pulled toward the middle (0 to 1)
const TOWER = { tall: d => (d < 8 ? 3 : 4), speed: d => Math.min(270, 165 + Math.max(0, d - 4) * 14), level: d => Math.max(27, 32 - Math.max(0, d - 4)), nudge: d => (d < 7 ? Infinity : 10), drift: d => (d < 6 ? 0 : Math.min(85, 35 + (d - 6) * 10)), wander: d => Math.max(7, 11 - (d - 6) * .5), guide: 6, help: .3, reload: .55, steady: .6, quick: 11 };
export const IDEAS = ['fun', 'lore', 'loot', 'a dog', 'hats', 'story', 'jumping', 'romance', 'fishing', 'DLC', 'vibes', 'crafting', 'pants', 'horses', 'a map', 'dancing', 'swords', 'soup', 'co-op', 'a boss'];
export const JELLY = ['#ff8fc0', '#ffd23f', '#45c9d6', '#ff7a4d', '#9ad84f', '#b07cf0'];
export const SHAPES = [[80, 40, 5], [74, 44, 5], [66, 46, 5], [58, 52, 4.5], [64, 48, 3.2]];
export function drawBlob(g, b, t, hung) {
    const P = b.p, n = P.length; g.beginPath(); for (let i = 0; i < n; i++) { const q = P[i], r = P[(i + 1) % n]; if (!i) g.moveTo((P[n - 1].x + q.x) / 2, (P[n - 1].y + q.y) / 2); g.quadraticCurveTo(q.x, q.y, (q.x + r.x) / 2, (q.y + r.y) / 2); } g.closePath(); g.fillStyle = b.col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1d1a26'; g.stroke();
    const sx = (b.x1 - b.x0) / b.w, sy = (b.y1 - b.y0) / b.h, fast = Math.hypot(b.vx, b.vy), lean = Math.abs(b.a - Math.round(b.a / (Math.PI / 2)) * Math.PI / 2), scared = hung || fast > 160 || lean > .17, a = b.a - Math.round(b.a / (Math.PI / 2)) * Math.PI / 2; g.save(); g.translate(b.x, b.y); g.rotate(a); g.scale(Math.min(1.2, sx), Math.min(1.2, sy)); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-b.w * .24, -b.h * .3, 9, 4.5, -.4, 0, 7); g.fill(); g.globalAlpha = 1;
    const shut = (t + b.blink) % 4 < .12; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.strokeStyle = '#1d1a26'; g.lineWidth = 2; g.beginPath(); g.ellipse(s * 10, -9, 7.5, shut ? 1 : scared ? 9 : 7.5, 0, 0, 7); g.fill(); g.stroke(); if (!shut) { g.fillStyle = '#1d1a26'; g.beginPath(); g.arc(s * 10 + Math.max(-3, Math.min(3, b.vx * .02)), -9 + Math.max(-3, Math.min(3, b.vy * .02 + 1)), scared ? 2.6 : 4, 0, 7); g.fill(); } }
    g.fillStyle = '#1d1a26'; if (scared) { g.beginPath(); g.ellipse(0, 1, 3, 3.6, 0, 0, 7); g.fill(); } g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 15; g.font = `${fs}px "Lilita One", sans-serif`; const m = g.measureText(b.text).width; if (m > b.w - 16) g.font = `${fs * (b.w - 16) / m}px "Lilita One", sans-serif`; g.fillText(b.text, 0, 11); g.restore();
  }
function produce(root, done, info) {
  const W = 460, H = 350, FLOOR = 296, L = 150, RR = 310, CLAW = 58, c = el('canvas', 'field'), g = c.getContext('2d'), p = el('p', 'prompt'); c.width = W; c.height = H; root.append(p, c, el('p', 'hint', 'Click or press Space to drop the blob. Time it so they pile up to the line.'));
  let world, goal, next, claw, steady, spent, reload, streak, over = false, raf, nextT, last = performance.now(), acc = 0, t = 0, marks = [], ideas = [], hue = 0, kevin, day; const say = (x, y, text, col = '#fffaf0') => marks.push({ x, y, text, col, t });
  const load = () => { const [w, h, n] = pick(SHAPES), k = .94 + Math.random() * .12; if (!ideas.length) ideas = shuffle(IDEAS); next = world.add(claw.x, CLAW, w * k, h * k, n, { text: ideas.pop(), col: JELLY[hue++ % JELLY.length], high: 0, blink: Math.random() * 4, born: t }); world.list.pop(); };
  const start = () => { day = Math.max(1, info().day || 1); world = c.world = new Blobs(L, RR, FLOOR); world.level = TOWER.level(day); c.goal = goal = FLOOR - TOWER.tall(day) * 35 + 1; claw = c.claw = { x: 60, dir: 1 }; steady = spent = reload = streak = 0; over = false; kevin = TOWER.nudge(day); p.textContent = `Pitch: ${pick(['it has everything', 'the everything game', 'like the last one, but taller', 'features on features', 'just add more'])}. ${TOWER.tall(day)} features tall.`; load(); }; start();
  const topOf = () => world.list.filter(b => b.y1 < FLOOR + 8 && b.x > world.left - 20 && b.x < world.right + 20 && Math.abs(b.vy) < 90).sort((a, b) => a.y0 - b.y0)[0];
  const drop = () => {
    if (over || !next || t - next.born < .12) return; const b = next, u = topOf(), off = u ? u.x - b.x : 0; next = null; reload = TOWER.reload; world.list.push(b); if (u && Math.abs(off) < 46) for (const v of b.p) v.x += off * TOWER.help; for (const v of b.p) { v.vx = 0; v.vy = 60; } b.fresh = true;
    if (u && Math.abs(off) < 9) { streak++; say(b.x, CLAW + 40, streak > 1 ? `Perfect x${streak}` : 'Perfect', '#5dff8a'); audio.play('ding', .5); } else { streak = 0; audio.play('blob', .4, 1.6); }
  };
  c.onpointerdown = e => { e.preventDefault(); drop(); };
  const win = b => { over = true; const q = Math.max(.55, Math.min(1, 1 - (spent - TOWER.quick) / 45)); done({ q }); audio.play('good'); for (const o of world.list) if (o.y0 < FLOOR - 30) { for (const v of o.p) v.vy -= 120; } say(b.x, goal + 40, 'APPROVED', '#5dff8a'); p.textContent = pick(['Design approved. Nobody read it.', 'A towering vision. Mostly soup.', 'The tower is the document.', 'Kevin cried. Good or bad, unclear.']); nextT = setTimeout(start, 1500); };
  const tick = dt => {
    { const far = TOWER.drift(day); if (far) world.slide = over ? 0 : Math.cos(spent / TOWER.wander(day) * Math.PI * 2) * far * Math.PI * 2 / TOWER.wander(day); }
    world.step(dt); let top = null;
    for (const b of world.list) {
      if (b.hit && !(b.ding > t)) { b.ding = t + .2; audio.play('blob', Math.min(.8, b.hit / 330), 58 / b.h * (.9 + Math.random() * .2)); }
      if (b.fresh && b.vy < 30) b.fresh = false;
      if (b.y0 > FLOOR + 14 && !b.lost) { b.lost = true; streak = 0; if (!over) { say(Math.max(50, Math.min(W - 50, b.x)), H - 34, pick(['Feature cut!', 'Oops', 'Scope reduced', 'Bye', 'Moved to the sequel']), '#ff9c8f'); audio.play('throw', .6, .7); } }
      if (!b.fresh && b.y0 < goal + (steady > 0 ? 9 : 0) && b.y1 < FLOOR && Math.hypot(b.vx, b.vy) < 60) top = b;
    }
    world.list = world.list.filter(b => b.y0 < H + 80);
    claw.x += claw.dir * TOWER.speed(day) * dt; if (claw.x > W - 52) claw.dir = -1; if (claw.x < 52) claw.dir = 1;
    if (next) { const sway = claw.dir * .1; next.p.forEach((v, i) => { const [qx, qy] = next.rest[i], grow = Math.min(1, (t - next.born) * 7), sq = 1 + Math.sin(t * 7) * .03; v.x = claw.x + (qx * sq - qy * sway) * grow; v.y = CLAW + qy / sq * grow; v.vx = v.vy = 0; }); world.measure(next); next.a = 0; } else if (!over && (reload -= dt) < 0) load();
    if (over) return; spent += dt; steady = top ? steady + dt : Math.max(0, steady - dt * 3); // jiggling is fine, falling is not
    if (top && steady > TOWER.steady) win(top);
    if ((kevin -= dt) < 0) { kevin = TOWER.nudge(day); const s = Math.random() < .5 ? -1 : 1; for (const b of world.list) for (const v of b.p) v.vx += s * 55 * (1 - b.y / (H * 1.6)); say(W / 2, 60, 'Kevin leaned on the table', '#ffd23f'); audio.play('thud', .8); }
  };
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt; while (acc > 1 / 120) { t += 1 / 120; tick(1 / 120); acc -= 1 / 120; }
    g.fillStyle = '#fbe3c4'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(29,26,38,.13)'; g.fillRect(0, FLOOR + 22, W, H); g.fillStyle = '#8a5a3b'; g.beginPath(); g.roundRect(world.left + 26, FLOOR + 8, RR - L - 52, H, 6); g.fill(); g.fillStyle = '#a87350'; g.beginPath(); g.roundRect(world.left, FLOOR, RR - L, 18, 6); g.fill(); g.strokeStyle = '#1d1a26'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = steady > 0 ? '#2c8f47' : '#e8483f'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(0, goal); g.lineTo(W, goal); g.stroke(); g.setLineDash([]); g.fillStyle = g.strokeStyle; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '17px "Lilita One", sans-serif'; g.fillText(steady > 0 ? 'hold still...' : 'stack to here', 10, goal - 8);
    if (steady > 0 && !over) { g.fillStyle = '#4cc26a'; g.fillRect(0, goal - 3, W * Math.min(1, steady / TOWER.steady), 6); } if (next && day <= TOWER.guide && !over) { const u = topOf(); g.strokeStyle = 'rgba(29,26,38,.28)'; g.lineWidth = 3; g.setLineDash([4, 8]); g.beginPath(); g.moveTo(claw.x, CLAW + 34); g.lineTo(claw.x, u ? u.y0 : claw.x > world.left && claw.x < world.right ? FLOOR : H); g.stroke(); g.setLineDash([]); }
    for (const b of world.list) drawBlob(g, b, t); if (next) drawBlob(g, next, t, true);
    g.fillStyle = '#5d4b57'; g.fillRect(0, 10, W, 9); g.fillStyle = '#1d1a26'; g.beginPath(); g.roundRect(claw.x - 19, 5, 38, 19, 5); g.fill(); g.strokeStyle = '#1d1a26'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (const s of [-1, 1]) { const open = next ? 0 : 9; g.moveTo(claw.x + s * 8, 24); g.lineTo(claw.x + s * (19 + open), 31); g.lineTo(claw.x + s * (15 + open), 41); } g.stroke(); g.lineCap = 'butt';
    marks = marks.filter(m => t - m.t < 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '23px "Lilita One", sans-serif'; for (const m of marks) { const a = t - m.t, hw = g.measureText(m.text).width / 2 + 8, x = Math.max(hw, Math.min(W - hw, m.x)), y = Math.max(20, m.y - a * 30); g.globalAlpha = 1 - a * a; g.lineWidth = 5; g.strokeStyle = '#1d1a26'; g.strokeText(m.text, x, y); g.fillStyle = m.col; g.fillText(m.text, x, y); g.globalAlpha = 1; }
  }; raf = requestAnimationFrame(loop);
  return { key(e) { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) drop(); } }, stop() { cancelAnimationFrame(raf); clearTimeout(nextT); } };
}

// ---------- QA: chase bug cards around a broken build, leave the features alone ----------
// Bug Hunt by difficulty (1 to 6): bugs to file, time limit, how many roam at once, blue features in the way, speed
const hunt = d => ({ bugs: 9 + Math.floor(d / 2), secs: 16 + Math.floor(d / 2), onScreen: d < 3 ? 3 : 4, features: 4 + Math.floor(d / 2), speed: 230 + d * 4 });
const BUGS = ['no floor', 'T-pose', 'two heads', 'crash', 'NaN gold', 'evil cow', 'no jaw', 'lag', 'void', 'door eats you', 'flying cop', 'moon fell', 'legs?', 'horse x99'], FEATS = ['jumping', 'hats', 'main menu', 'the horse', 'the plot', 'saving', 'pet dog', 'credits'];
const QUIRKS = ['run', 'run', 'dodge', 'dodge', 'dodge', 'warp', 'split', 'liar'];    // each bug in a round gets one of these
function qa(root, done, info) {
  let HUNT;
  const W = 420, H = 310, c = el('canvas', 'field'), g = c.getContext('2d'), head = el('p', 'prompt'), row = el('div', 'hunt'), count = el('b'), bar = el('div', 'meter'), fill = el('i'); c.width = W; c.height = H; bar.append(fill); row.append(count, bar); root.append(head, row, c, el('p', 'hint', 'Click the red bugs. Leave the blue features alone. Some bugs dodge, teleport, split in two, or pretend to be features.'));
  let cards, queue, filed, wrong, left, over, streak, marks = [], mouse = [-99, -99], raf, last = performance.now(), t = 0, build = 0, nextT; const R = (a, b) => a + Math.random() * (b - a);
  const add = (bug, quirk, x, y, small) => { const a = R(0, 6.28), v = HUNT.speed * R(.8, 1.25) * (bug ? 1 : .6) * (small ? 1.25 : 1), k = small ? .72 : 1; cards.push({ bug, quirk, x: x ?? R(60, W - 60), y: y ?? R(40, H - 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v, v, w: 92 * k, h: 42 * k, k, text: pick(bug ? BUGS : FEATS), born: t, warp: t + R(.8, 1.3), dash: 0, small }); };
  const start = () => { cards = c.cards = []; HUNT = hunt(Math.max(1, Math.min(6, info().day || 3))); queue = shuffle([...QUIRKS, ...shuffle(['dodge', 'warp', 'split', 'liar'])].slice(0, HUNT.bugs)); filed = wrong = streak = 0; left = HUNT.secs; over = false; head.textContent = `Build 0.0.${++build}: ${pick(['"fully tested"', '"it is fine"', 'nobody ran this', 'do not show the publisher', 'compiled by accident'])}`; for (let i = 0; i < HUNT.features; i++) add(false); }; start();
  const say = (x, y, text, col) => marks.push({ x, y, text, col, t });
  const finish = win => { over = true; const q = win ? .7 + .3 * Math.min(1, left / (HUNT.secs * .6)) : filed / HUNT.bugs * .7; done({ q: Math.max(0, q - wrong * .06) }); audio.play(win ? 'good' : 'wrong'); head.textContent = win ? pick(['Every bug filed. All closed as "works on my machine".', 'Spotless. The programmers are furious.', 'Build approved. Blame transferred.']) : filed >= 3 ? 'Out of time. The rest are features now.' : 'The bugs are testing you.'; nextT = setTimeout(start, 1100); };
  const look = o => o.bug && (o.quirk !== 'liar' || (t - o.born) % 1 < .42); // liars flash their true colors
  c.onpointermove = e => { const r = c.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }; c.onpointerleave = () => { mouse = [-99, -99]; };
  c.onpointerdown = e => {
    c.onpointermove(e); if (over) return; const [x, y] = mouse, o = [...cards].reverse().sort((a, b) => b.bug - a.bug).find(o => Math.abs(o.x - x) < o.w / 2 + 4 && Math.abs(o.y - y) < o.h / 2 + 4);
    if (!o) { streak = 0; say(x, y, 'miss', '#8d8a96'); audio.play('tick'); return; }
    if (!o.bug) { wrong++; streak = 0; filed = Math.max(0, filed - 1); queue.push('run'); say(o.x, o.y, pick(['That was the plot!', 'People liked that!', 'On purpose!!']), '#5fa0ff'); audio.play('wrong'); cards.splice(cards.indexOf(o), 1); add(false); return; }
    cards.splice(cards.indexOf(o), 1);
    if (o.quirk === 'split') { add(true, 'run', o.x - 12, o.y, true); add(true, 'half', o.x + 12, o.y, true); say(o.x, o.y, 'It split!', '#ffd23f'); audio.play('bugmad', .8, 1.3); return; }
    if (o.quirk !== 'half') filed++; streak++; say(o.x, o.y, streak > 2 ? `FILED x${streak}` : 'FILED', '#5dff8a'); audio.play('squish', .6); audio.play('bugbump', .35, 1.4);
    if (filed >= HUNT.bugs && !cards.some(o => o.bug)) finish(true);
  };
  const move = dt => {
    for (const o of cards) {
      const dx = o.x - mouse[0], dy = o.y - mouse[1], d = Math.hypot(dx, dy) || 1; let sp = o.v;
      if (o.quirk === 'dodge' && d < 78 && t > o.dash) { o.dash = t + 1.15; o.zip = t + .22; const a = Math.atan2(dy, dx) + R(-.9, .9); o.vx = Math.cos(a) * o.v; o.vy = Math.sin(a) * o.v; } if (o.zip > t) sp *= 3.1; else if (o.dash > t) sp *= .45;
      if (o.quirk === 'warp' && t > o.warp) { o.ghost = [o.x, o.y, t]; o.x = R(60, W - 60); o.y = R(35, H - 35); o.warp = t + R(1, 1.5); }
      if (Math.random() < dt * 1.1) { const a = Math.atan2(o.vy, o.vx) + R(-1.2, 1.2); o.vx = Math.cos(a) * o.v; o.vy = Math.sin(a) * o.v; }
      o.x += o.vx / o.v * sp * dt; o.y += o.vy / o.v * sp * dt; if (o.x < o.w / 2 && o.vx < 0 || o.x > W - o.w / 2 && o.vx > 0) o.vx *= -1; if (o.y < o.h / 2 && o.vy < 0 || o.y > H - o.h / 2 && o.vy > 0) o.vy *= -1; o.x = Math.max(o.w / 2, Math.min(W - o.w / 2, o.x)); o.y = Math.max(o.h / 2, Math.min(H - o.h / 2, o.y));
    }
  };
  const card = (o, x, y, alpha) => {
    const bug = look(o), grow = Math.min(1, (t - o.born) * 6); g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(Math.sin(t * 9 + o.born * 7) * (o.bug ? .09 : .03)); g.scale(grow, grow); const w = o.w, h = o.h;
    if (bug) { g.strokeStyle = '#0f0d16'; g.lineWidth = 4 * o.k; g.beginPath(); for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { const l = Math.sin(t * 24 + i * 2 + s) * 5; g.moveTo(i * w * .3, s * h * .4); g.lineTo(i * w * .3 + l, s * (h * .5 + 9 * o.k)); } g.stroke(); }
    g.fillStyle = bug ? '#e8483f' : '#3f7de8'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 9); g.fill(); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 19 * o.k; g.font = `${fs}px "Lilita One", sans-serif`; const m = g.measureText(o.text).width; if (m > w - 14) g.font = `${fs * (w - 14) / m}px "Lilita One", sans-serif`; g.fillText(o.text, 0, bug ? 5 * o.k : 1);
    if (bug) for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 11 * o.k, -h / 2 + 1, 7 * o.k, 0, 7); g.fill(); g.fillStyle = '#0f0d16'; g.beginPath(); g.arc(s * 11 * o.k + o.vx / o.v * 3, -h / 2 + 1 + o.vy / o.v * 3, 3.2 * o.k, 0, 7); g.fill(); } g.restore();
  };
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; if (!over) { left -= dt; while (queue.length && cards.filter(o => o.bug).length < HUNT.onScreen) add(true, queue.shift()); move(dt); if (left <= 0) finish(false); }
    g.fillStyle = '#17323a'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(95,184,176,.22)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= W; x += 30) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 5; y <= H; y += 30) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    for (const o of cards) { if (o.ghost && t - o.ghost[2] < .3) card(o, o.ghost[0], o.ghost[1], .3 - (t - o.ghost[2])); card(o, o.x, o.y, over ? .35 : 1); }
    marks = marks.filter(m => t - m.t < .8); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const m of marks) { const a = (t - m.t) / .8; g.globalAlpha = 1 - a * a; g.font = '23px "Lilita One", sans-serif'; g.lineWidth = 5; g.strokeStyle = '#0f0d16'; const hw = g.measureText(m.text).width / 2 + 8, x = Math.max(hw, Math.min(W - hw, m.x)), y = Math.max(20, m.y - a * 34); g.strokeText(m.text, x, y); g.fillStyle = m.col; g.fillText(m.text, x, y); g.globalAlpha = 1; }
    count.textContent = `${filed} of ${HUNT.bugs} filed`; fill.style.width = Math.max(0, left / HUNT.secs * 100) + '%'; bar.classList.toggle('ok', left > HUNT.secs * .35);
  }; raf = requestAnimationFrame(loop);
  return { key() {}, stop() { cancelAnimationFrame(raf); clearTimeout(nextT); } };
}

// Every desk has a few games. The server picks a random one for each part (`force`) and the desk keeps it until that part is done.
// Practising outside a working day just picks at random. If you add or remove games, keep DESK_GAMES in shared.js in step.
const GAMES = {
  code: [['Terminal of Regret', code], ['Bracket Panic', brackets], ['Code Review', review], ['Prompt Engineer', prompts]], art: [['Box Art Department', art], ['Paint Mixer', mixer], ['Misprints', misprint], ['Trace the Line', trace]], sound: [['Mouth Noise Booth', sound], ['Repeat After Me', memory], ['One Long Note', longNote], ['Tiny Piano', piano]],
  pr: [['Hype Department', pr], ['Hype Dance', dance], ['Mod the Chat', modChat], ['Hype Chant', chant]], produce: [['Feature Tower', produce], ['Office Politics', seesaw], ['Kevin\'s Emails', emails], ['Ten Second Platformer', platformer]], qa: [['Bug Hunt', qa], ['Odd One Out', oddOne], ['Speedrun Test', speedrun], ['Bug Avoidance', dodge]],
};
export const gameName = (kind, n) => GAMES[kind][n]?.[0] || '?';
const lastGame = {};
export function startGame(kind, root, done, info, force) { root.replaceChildren(); const list = GAMES[kind], n = force != null ? force % list.length : pick(list.map((_, i) => i).filter(i => i !== lastGame[kind])); lastGame[kind] = n; return { title: list[n][0], stop() {}, ...list[n][1](root, done, info) }; }
