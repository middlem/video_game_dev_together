// Client: connection, controls, camera, HUD, and the glue between them.
import * as THREE from 'three';
import * as S from '../shared.js';
import { LEVELS, DAYS, floorAt, collide, carry, slick, swayAt, pitAt, sees, SECRET, WIRES_R, STARE } from '../levels.js';
import { buildWorld, itemModel, boxModel, bugModel, npcModel, canvasTex, drawCover } from './world.js';
import { Avatar } from './avatar.js';
import { audio } from './audio.js';
import { Voice } from './voice.js';
import { startGame, gameName } from './minigames.js';
import { wiring } from './wiring.js';
const { ROLES, TRACKS, UPGRADES, WORK } = S;
const $ = s => document.querySelector(s), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === 'style') e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids.filter(k => k != null)); return e; };
const usd = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const store = { get(k) { try { return localStorage.getItem('dop.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('dop.' + k, v); } catch {} } };

// ---------- scene ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('#err').textContent = 'This browser cannot draw 3D (WebGL is off). Try Chrome, Edge or Firefox on a computer.'; throw new Error('no webgl'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 200); let L = LEVELS[1], world = buildWorld(scene, L);   // the title screen borrows the office
const quality = v => { renderer.setPixelRatio(Math.min(devicePixelRatio, v === 'low' ? .75 : 1.75)); renderer.shadowMap.enabled = v !== 'low'; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); size(); };
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', size); quality(store.get('quality') || 'high');
document.fonts?.ready.then(() => document.fonts.load('40px "Lilita One"')).then(() => world.refreshFonts()).catch(() => {});

// confetti, goo and sparks share one instanced pool
const FXN = 260, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .13), new THREE.MeshBasicMaterial(), FXN), bit = Array.from({ length: FXN }, () => ({ life: 0, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), s: 1 })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Color(); let bi = 0; bits.frustumCulled = false; for (let i = 0; i < FXN; i++) bits.setColorAt(i, C.set('#fff')); scene.add(bits);
function burst(x, y, z, cols, n = 12, sp = 5, life = .8, s = 1) { for (let i = 0; i < n; i++) { const b = bit[bi = (bi + 1) % FXN]; b.life = life * (.6 + Math.random() * .6); b.p.set(x, y, z); b.v.set((Math.random() - .5) * sp * 2, Math.random() * sp, (Math.random() - .5) * sp * 2); b.s = s * (.6 + Math.random()); bits.setColorAt(bi, C.set(pick(cols))); } bits.instanceColor.needsUpdate = true; }
const splats = []; function splat(x, z, col, r = .8) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * (.6 + Math.random() * .7), 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, .02 + splats.length % 40 * .0006, z); m.rotation.y = Math.random() * 6; scene.add(m); splats.push(m); if (splats.length > 45) { const o = splats.shift(); scene.remove(o); o.geometry.dispose(); o.material.dispose(); } }
function floater(x, y, z, text, color) { V.set(x, y, z).project(cam); if (V.z > 1) return; const b = h('b', { textContent: text, style: `left:${(V.x + 1) / 2 * innerWidth}px;top:${(1 - V.y) / 2 * innerHeight}px;--c:${color}` }); $('#floaters').append(b); setTimeout(() => b.remove(), 1200); }

// ---------- state ----------
let ws, st = null, myId = 0, joined = false, role = 'dev', roomCode = '', game = null, retry = 0, stAt = 0, lastEventText = '', pendingLock = false;
let look = S.cleanLook((() => { try { return JSON.parse(store.get('look')); } catch { return null; } })() || S.randomLook());
const boxes = new Map(), people = new Map(), items = new Map(), bugs = new Map(), npcs = new Map(), keys = new Set();
const me = { x: 0, y: 0, z: 7, vx: 0, vy: 0, vz: 0, ry: Math.PI, yaw: Math.PI, pitch: .28, down: 0, dive: 0, seat: null, holding: null, cdEnd: 0, cdMax: 1, ground: true };
const send = m => ws?.readyState === 1 && ws.send(JSON.stringify(m)), voice = new Voice(send), mine = () => st?.players.find(p => p.id === myId), sfxAt = (n, x, z, p) => audio.play(n, clamp(1.1 - Math.hypot(x - me.x, z - me.z) / 24, 0, 1), p);
const modal = () => !$('#launch').hidden || !$('#menu').hidden || !$('#dress').hidden || !$('#wires').hidden, typing = () => !$('#chat').hidden || document.activeElement?.tagName === 'INPUT';
let noteT; const note = t => { $('#note').textContent = t; $('#note').classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => $('#note').classList.remove('on'), 2600); };
function feed(text, cls = '') { const p = h('p', { className: cls, textContent: text }); $('#feed').append(p); while ($('#feed').children.length > 6) $('#feed').firstChild.remove(); setTimeout(() => p.remove(), 9000); }

// ---------- levels ----------
let shelf = [], clockOff = null; const serverNow = () => performance.now() + (clockOff ?? 0), reached = () => clamp(+(store.get('level') || 0) || 0, 0, LEVELS.length - 1), myStars = () => { try { return JSON.parse(store.get('stars')) || {}; } catch { return {}; } }, starText = n => '\u2605'.repeat(n) + '\u2606'.repeat(3 - n);
function loadLevel(n) {
  stand(true); world.dispose(); L = LEVELS[n]; world = buildWorld(scene, L, s => gameName(s.kind, +s.id.at(-1) - 1)); audio.hum(!!L.halls); world.setShelf(shelf); for (const m of splats.splice(0)) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
  Object.assign(me, { x: L.spawn[0] + (Math.random() - .5) * 3, z: L.spawn[1] + (Math.random() - .5) * 1.4, y: L.halls ? 2.4 : 6, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ry: Math.PI, fell: 0, fly: 0, down: 0 }); camPos.set(me.x, L.halls ? 3.5 : 7, me.z + (L.halls ? 3 : 5)); camAt.set(me.x, 2, me.z); flush();
}
const pct = k => `+${Math.round(S.DARES[k].bonus * 100)}% pay`, nextDare = () => { const l = [null, ...st.dares], n = l[(l.indexOf(st.dare) + 1) % l.length]; audio.play('tick'); send({ t: 'dare', id: n }); };
function dareCards() {
  return h('div', { className: 'dares' }, ...st.dares.map(k => { const D = S.DARES[k], on = st.dare === k; return h('button', { type: 'button', className: 'dare' + (on ? ' on' : ''), ariaPressed: String(on), onclick() { audio.play('tick'); send({ t: 'dare', id: on ? null : k }); } }, h('b', {}, D.name, h('span', { textContent: pct(k) })), D.desc); }));
}
const pickLevel = d => { if (L.dev) { audio.play('tick'); return send({ t: 'heat', n: clamp(Math.round(st.heat) + d, 1, 6) }); } const n = st.level + d; if (n < 0 || n >= LEVELS.length || (n === SECRET && n > st.unlocked)) return; if (n > st.unlocked) { note(`Beat ${LEVELS[n - 1].name} to open ${LEVELS[n].name}.`); audio.play('wrong'); return; } audio.play('tick'); send({ t: 'level', n }); };
function drawLevels() {
  const e = $('#lvl'), show = st.phase === 'lobby'; e.hidden = !show; if (!show) return; const best = Math.max(myStars()[st.level] || 0, st.stars[st.level] || 0), k = [st.level, st.unlocked, best, st.failed, st.dare, st.dares, st.heat].join(); if (e.dataset.k === k) return; e.dataset.k = k;
  e.classList.toggle('dev', !!L.dev); if (L.dev) return e.replaceChildren(h('b', { textContent: `Difficulty ${Math.round(st.heat)} of 6` }), h('div', { className: 'how' }, h('kbd', { textContent: 'Z' }), h('kbd', { textContent: 'X' }), 'change it', h('kbd', { textContent: 'R' }), 'sit', h('kbd', { textContent: 'Enter' }), 'leave'));
  e.replaceChildren(h('div', { className: 'dots' }, ...LEVELS.map((_, i) => (i === SECRET && i > st.unlocked ? '' : h('i', { className: (i === st.level ? 'on ' : '') + (i > st.unlocked ? 'shut' : ''), textContent: i === SECRET ? '?' : i + 1 })))), h('b', { textContent: L.name }), h('p', { textContent: st.failed ? 'Broke, but not beaten. You have the same money and upgrades you walked in with.' : L.tag }), h('div', { className: 'dareline' + (st.dare ? ' on' : '') }, h('b', { textContent: st.dare ? `Dare: ${S.DARES[st.dare].name}, ${pct(st.dare)}` : 'No dare today' }), h('span', { textContent: st.dare ? S.DARES[st.dare].desc : 'Take one to make day 1 harder and better paid.' })), h('span', { className: 'stars', textContent: best ? starText(best) : 'Survive 5 days to beat it' }), h('div', { className: 'how' }, h('kbd', { textContent: 'Enter' }), st.failed ? 'try again' : 'start', ...(st.unlocked ? [h('kbd', { textContent: 'Z' }), h('kbd', { textContent: 'X' }), 'change level'] : []), h('kbd', { textContent: 'C' }), 'dare'));
}
// Fell in a pit: sink, then drop back in through the ceiling
function fall(now) {
  if (!me.fell) { me.fell = now; me.down = now + 1700; const p = pitAt(L, me.x, me.z); audio.play(p?.look === 'lava' ? 'burn' : 'plop'); flush(); send({ t: 'fell' }); }
  else if (now - me.fell > 1000) Object.assign(me, { x: L.spawn[0] + (Math.random() - .5) * 2, z: L.spawn[1] + (Math.random() - .5), y: 9, vx: 0, vy: 0, vz: 0, fell: 0, down: now + 900 });
}

// ---------- connection ----------
// key: this window. It lets the server give you your old self back. last: the window before it, in case that one was closed
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(36).padStart(2, '0')).join(''), lastKey = store.get('key'); let key; try { key = sessionStorage.getItem('dop.key') || newKey(); sessionStorage.setItem('dop.key', key); } catch { key = newKey(); }
const saves = () => { try { const a = JSON.parse(store.get('saves')); return Array.isArray(a) ? a.filter(s => s?.uid && LEVELS[s.level]) : []; } catch { return []; } }, progress = s => s.level > 0 || Object.keys(s.stars || {}).length > 0;
function keep(s) { const a = [s, ...saves().filter(o => o.uid !== s.uid)].sort((x, y) => y.at - x.at); store.set('saves', JSON.stringify([...a.filter(progress).slice(0, 5), ...a.filter(o => !progress(o)).slice(0, 1)])); }
let lastMsg = 0, stale = 0, waiting = 0;
function connect(code, mine) {
  $('#err').textContent = ''; audio.start(); const name = $('#name').value.trim() || 'Intern'; store.set('name', name); lastMsg = performance.now(); stale = 0; waiting = 0;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${location.pathname.replace(/[^/]*$/, '')}ws`); const sock = ws, save = mine || (code && saves().find(s => s.code === code.toUpperCase()));
  ws.onopen = () => sock === ws && send({ t: 'join', name, code, look, unlocked: reached(), key, last: lastKey, save, mine: !!mine }); ws.onmessage = e => { if (sock !== ws) return; lastMsg = performance.now(); stale = 0; on(JSON.parse(e.data)); };
  ws.onclose = e => { if (sock !== ws) return; if (e.code === 4001) return toTitle('You joined from another window, so this one left.'); if (!joined) { if (!$('#err').textContent) $('#err').textContent = 'Could not reach the game server. Is it running?'; return; } lost(); };
}
// Wi-Fi can die without telling anyone. The server talks 10 times a second, so silence means it is gone.
setInterval(() => { if (!joined || !ws || waiting || performance.now() - lastMsg < (ws.readyState === 1 ? 4000 : 9000)) return; if (++stale < 2) return; const old = ws; ws = null; old.close(); lost(); }, 1000);
function lost() {
  stand(true); closeWires(); if (++retry > 40) return toTitle('The server went quiet. Your studio is saved, so you can continue it from here.'); if (retry % 2) note('Connection lost. Crawling back into the building...');
  clearTimeout(waiting); waiting = setTimeout(() => { for (const a of people.values()) a.dispose(); people.clear(); voice.reset(); connect(roomCode); }, retry === 1 ? 700 : 2500);
}
function clearRoom() { for (const m of [items, bugs, npcs]) sync(m, []); for (const e of tix.values()) e.remove(); tix.clear(); }
function toTitle(msg) {
  $('#err').textContent = msg; if (joined) { joined = false; clearTimeout(waiting); waiting = 0; stand(true); for (const a of people.values()) a.dispose(); people.clear(); voice.reset(); $('#title').hidden = false; for (const k of ['#hud', '#launch', '#menu', '#dress']) $(k).hidden = true; $('#code').value = ''; $('#create').textContent = 'Found a studio'; retry = 0; history.replaceState(null, '', location.pathname); clearRoom(); unlock(); loadLevel(1); st = null; clock.began = 0; }
  if (ws) { ws.onclose = null; ws.close(); ws = null; } drawSaves();
}
function drawSaves() {
  const a = saves().filter(progress).slice(0, 3); $('#saves').hidden = !a.length; $('#saves').replaceChildren(h('b', { textContent: 'Pick up where you left off' }), ...a.map(s => h('button', { type: 'button', className: 'save', onclick: () => connect(s.code, s) }, h('span', { textContent: s.studio }), h('small', { textContent: `Level ${s.level + 1}, ${LEVELS[s.level].name}` }))));
}
function on(m) {
  const H = {
    err() { toTitle(m.msg); }, save() { keep(m.save); }, back() { voice.drop(m.id); if (voice.on) voice.link(m.id); },
    hi() { joined = true; retry = 0; myId = voice.me = m.id; roomCode = m.code; Object.assign(me, { x: m.x, z: m.z, y: 0, vx: 0, vy: 0, vz: 0, fell: 0, fly: 0, down: 0, seat: null, home: m.back ? [m.x, m.z, m.r] : null }); clearRoom(); store.set('key', key); if (voice.on) send({ t: 'voice', on: true }); $('#title').hidden = true; $('#hud').hidden = false; history.replaceState(null, '', '?room=' + m.code); lock(); },
    st() { state(m); }, s() { snap(m); }, seat() { sit(m.id, m.n); }, no() { note(m.msg); audio.play('wrong'); }, cd() { me.cdEnd = performance.now() + m.ms; me.cdMax = m.ms; }, feed() { feed(m.text, m.tone); },
    chat() { feed(`${m.name}: ${m.text}`, 'talk'); people.get(m.id)?.say(m.text); audio.gibber(m.id, m.text.length); }, emote() { people.get(m.id)?.doEmote(m.n); }, sig() { voice.signal(m.from, m.d); }, shelf() { shelf = m.shelf; world.setShelf(shelf); },
    kd() { const a = people.get(m.id); if (a) { a.anim = 3; burst(a.g.position.x, 1.6, a.g.position.z, ['#ffe066', '#fffaf0'], 7, 4, .5); } if (m.id === myId) { stand(true); closeWires(); me.down = performance.now() + m.ms; me.vx = m.vx; me.vz = m.vz; me.vy = 5; me.shake = .35; me.dive = 0; } },
    bump() { sfxAt('bonk', m.x, m.z, .7); floater(m.x, 2.4, m.z, pick(['Oof!', 'Sorry!', 'Excuse me!', 'Watch it!']), '#ffe066'); burst(m.x, 1.3, m.z, ['#fffaf0', '#ffe066'], 10, 4, .5); const s = m.a === myId ? -1 : m.b === myId ? 1 : 0; if (s) { me.vx = m.nx * s * 7; me.vz = m.nz * s * 7; if (me.ground) { me.vy = 3; me.ground = false; } me.bumped = performance.now() + S.BUMP_REST; me.shake = .2; } },
    bugbump() { sfxAt('bugbump', m.x, m.z, m.p * (.9 + Math.random() * .2)); const b = bugs.get(m.bug); if (b) b.hop = performance.now() + 450; floater(m.x, 1.6, m.z, pick(['Meep!', 'Boop!', 'Hehehe', 'Not a bug!', 'Feature!']), '#b9f26b'); burst(m.x, .6, m.z, ['#b9f26b', '#fffaf0'], 8, 3.5, .45); if (m.id === myId) { if (me.down < performance.now()) { me.vx = m.nx * m.v; me.vz = m.nz * m.v; } if (me.ground) { me.vy = 3.2; me.ground = false; } me.bumped = performance.now() + 500; me.shake = .18; } },
    swing() { people.get(m.id)?.doSwing(); const a = people.get(m.id); if (a) sfxAt('swing', a.g.position.x, a.g.position.z); },
    spray() { const a = people.get(m.id); if (!a) return; const r = a.g.rotation.y, p = a.g.position; sfxAt('spray', p.x, p.z); for (let i = 1; i < 5; i++) burst(p.x + Math.sin(r) * i * .8, 1.2, p.z + Math.cos(r) * i * .8, ['#ffffff', '#dfeaf2'], 4, 1.6, .5, 1.7); },
    ability() { ability(m); }, fx() { fx(m); }, day() { audio.play('fanfare'); audio.tempo(1); const b = $('#daybig'); b.hidden = false; b.replaceChildren(m.day === DAYS ? 'Final day!' : `Day ${m.day} of ${DAYS}`, h('small', { textContent: m.fresh.length ? `New today: ${m.fresh.map(k => TRACKS[k].name).join(' and ')}` : `Rent tonight: ${usd(m.rent)}` }), ...(m.dare ? [h('small', { className: 'dared', textContent: `${S.DARES[m.dare].name}! ${pct(m.dare)}` })] : [])); setTimeout(() => { b.hidden = true; }, 3200); },
    order() { audio.play('ding'); }, missed() { audio.play('sad'); }, box() { boxes.set(m.id, m); const i = items.get(m.id); if (i) dress3d(i); }, crash() { if (me.seat?.id === m.id) leaveCrash(); }, compiling() { if (me.seat?.id === m.id) leaveCompiling(m); },
    shipped() { audio.play('slam'); audio.play('coin'); const B = L.spots.button; burst(B.x, 1.8, B.z, S.PALETTE.slice(2, 9), 70, 8, 1.8); floater(B.x, 2.4, B.z, '+' + usd(m.pay), '#5dff8a'); if (m.thrown) feed(`${m.who} THREW a finished game at the button. It counted.`, 'good'); feed(`"${m.title}" shipped for ${usd(m.pay)}${m.streak > 1 ? `. ${m.streak} in a row!` : ''}`, 'good'); setTimeout(() => feed(`${m.review.who}, ${m.review.score}/10: ${m.review.text}`, 'talk'), 1500); },
    stared() { const a = people.get(m.id); if (a) floater(a.g.position.x, 2.6, a.g.position.z, 'Have a nice day!', '#fffdf0'); if (m.id === myId) audio.play('grinned'); },
    closing() { audio.play(m.bonus ? 'fanfare' : 'relief'); const b = $('#daybig'); b.hidden = false; b.replaceChildren(m.bonus ? 'All orders done!' : 'Nobody left!', h('small', { textContent: 'Closing in 5 seconds' }), ...(m.bonus ? [h('small', { className: 'dared', textContent: `Early bonus +${usd(m.bonus)}` })] : [])); setTimeout(() => { b.hidden = true; }, 3600); },
    warp() { Object.assign(me, { x: m.x, y: m.y, z: m.z, vx: 0, vz: 0, fly: 0 }); me.shake = .3; audio.play('boing'); note('You are somebody else now.'); flush(); },
    fell() { const c = m.look === 'lava' ? ['#ff6a1f', '#ffb02e', '#5d5a66'] : ['#8fe3f2', '#ffffff', '#3fb3d6']; burst(m.x, .3, m.z, c, 40, 6, 1.1, 1.3); floater(m.x, 1.6, m.z, m.look === 'lava' ? pick(['Tsss!', 'Toasty!', 'Hot hot hot']) : pick(['Splash!', 'Bloop!', 'Cannonball!']), c[1]); if (m.id !== myId) sfxAt(m.look === 'lava' ? 'burn' : 'plop', m.x, m.z); },
    event() { lastEventText = m.text; $('#event b').textContent = m.title; $('#event span').textContent = m.text; audio.play('alarm'); }, eventEnd() { audio.play(m.tone === 'bad' ? 'wrong' : 'relief'); },
    result() { showLaunch(m.result, m.late); }, bought() { audio.play('coin'); burst(me.x, 2.5, me.z, ['#ffd23f'], 14); },
  }; H[m.t]?.();
}
function fx(m) {
  if (m.kind === 'hot') floater(m.x, 2.6, m.z, 'Hot! Hot!', '#ff8a3c'); if (m.kind === 'ouch') { floater(m.x, 2.6, m.z, 'OW!', '#ff6a5c'); burst(m.x, 1.5, m.z, ['#ff6a1f', '#ffb02e'], 14, 4, .6); sfxAt('burn', m.x, m.z); } if (m.kind === 'poof') burst(m.x, 1.2, m.z, ['#8a5be0', '#fffaf0', '#e85fae'], 26, 5, .8);
  if (m.kind === 'zap') { burst(m.x, 2.2, m.z, ['#ffd23f', '#3f7de8', '#fffaf0'], 16, 4, .5); floater(m.x, 3.6, m.z, pick(['Bzzt.', 'Kzzt!', 'Unplug me. I dare you.']), '#ffd23f'); }
  if (m.kind === 'plop' || m.kind === 'burn') burst(m.x, .2, m.z, m.kind === 'burn' ? ['#ff6a1f', '#ffb02e'] : ['#8fe3f2', '#ffffff'], 18, 4, .8);
  const P = { squish: ['#8bc34a', '#c5e868'], bonk: ['#ffe066', '#fffaf0'], hit: ['#ffe066'], splash: ['#5a3520', '#8a5a3b'] }[m.kind]; if (P) burst(m.x, .8, m.z, P, m.kind === 'hit' ? 4 : 12, 4, .6);
  if (m.kind === 'squish') { splat(m.x, m.z, '#8bc34a', .5); floater(m.x, 1, m.z, 'Fixed', '#b9f26b'); } if (m.kind === 'splash') splat(m.x, m.z, '#5a3520', .7); if (m.kind === 'honk') floater(m.x, 2, m.z, 'HONK', '#fffaf0');
  if (m.kind === 'crash') { floater(m.x, 2.6, m.z, 'CRASH!', '#ff6a5c'); burst(m.x, 1.6, m.z, ['#5d5a66', '#ffb02e', '#1d1a26'], 34, 5, 1.1, 1.4); audio.play('crash', clamp(1.1 - Math.hypot(m.x - me.x, m.z - me.z) / 36, .3, 1)); return; } if (m.kind === 'fixed') { floater(m.x, 2.4, m.z, 'Fixed!', '#5dff8a'); burst(m.x, 1.6, m.z, ['#5dff8a', '#fffaf0'], 22, 5, .8); sfxAt('relief', m.x, m.z); return; } if (m.kind === 'ratchet') { burst(m.x, 1.4, m.z, ['#ffe066'], 4, 3, .35); sfxAt('ratchet', m.x, m.z); return; } if (m.kind === 'compile') { sfxAt('compile', m.x, m.z); return; } if (m.kind === 'part') { const T = TRACKS[m.track]; floater(m.x, 2.9, m.z, T.item + '!', T.color); burst(m.x, 1.6, m.z, [T.color, '#fffaf0'], 12, 4, .6); audio.play('ready', clamp(1.1 - Math.hypot(m.x - me.x, m.z - me.z) / 40, .35, 1)); return; } if (m.kind === 'slap' || m.kind === 'slapped') { floater(m.x, 2.2, m.z, m.kind === 'slap' ? '-1s' : pick(['Ow!', 'It is trying!', 'Enough!']), m.kind === 'slap' ? '#5dff8a' : '#ff9c8f'); burst(m.x, 1.7, m.z, ['#ffe066', '#fffaf0'], 9, 4, .5); sfxAt('bonk', m.x, m.z, 1.3); return; } if (m.kind === 'bugloot') floater(m.x, 1.3, m.z, pick(['Yoink!', 'Mine!', 'Borrowing this']), '#b9f26b'); if (m.kind === 'bugmad') floater(m.x, 1.2 + .5 / (m.p || 1), m.z, '!', '#ff6a5c'); if (m.kind === 'catch') floater(m.x, 2.6, m.z, 'Caught!', '#fffaf0'); if (m.kind === 'ding') { floater(m.x, 2, m.z, 'Complete!', '#5dff8a'); burst(m.x, 1.5, m.z, ['#5dff8a', '#ffe066'], 24, 5, .9); } sfxAt(m.kind, m.x, m.z, (m.p || 1) * (.9 + Math.random() * .2));
}
function ability(m) {
  const { x, z } = m, a = people.get(m.id); if (!a) return; const snd = { producer: 'mega', programmer: 'duck', artist: 'splat', sound: 'horn', pr: 'news', qa: 'dive', dev: 'dive' }[m.role]; sfxAt(snd, x, z);
  if (m.role === 'producer') { a.say(pick(['WORK FASTER BUT ALSO BETTER', 'WHO TOUCHED THE BUILD', 'WE ARE A FAMILY', 'THERE IS PIZZA (THERE IS NOT)', 'TYPE LOUDER', 'SYNERGY!!!'])); burst(x, 2, z, ['#e8483f', '#ffe066'], 20, 7); }
  if (m.role === 'programmer') { a.say('Quack. Explain your code to the duck.'); burst(x, 2, z, ['#ffd23f'], 20, 7); } if (m.role === 'artist') { for (let i = 0; i < 9; i++) { const c = pick(S.PALETTE.slice(2, 9)); splat(x + (Math.random() - .5) * 6, z + (Math.random() - .5) * 6, c, 1); } burst(x, 1.5, z, S.PALETTE.slice(2, 9), 36, 7, 1, 1.4); a.say('It is called EXPRESSION'); }
  if (m.role === 'sound') { a.say('BWAAAAAAMP'); burst(x, 1.5, z, ['#8a5be0', '#fffaf0'], 30, 10, .6); if (Math.hypot(x - me.x, z - me.z) < 9) me.shake = .5; } if (m.role === 'pr') burst(x, 3, z, S.PALETTE.slice(2, 9), 60, 7, 2); 
}

// ---------- world sync ----------
function dress3d(i) { const b = boxes.get(i.id); if (!b || i.dressed) return; i.dressed = true; const n = boxModel(b.title, b.cover); i.g.userData.free?.(); i.g.clear(); i.g.add(...n.children); i.g.userData.free = n.userData.free; }
function sync(map, list, make, set) { const seen = new Set(); for (const a of list) { seen.add(a[0]); let o = map.get(a[0]); if (!o) { o = make(a); map.set(a[0], o); scene.add(o.g); } set(o, a); } for (const [id, o] of map) if (!seen.has(id)) { o.g.removeFromParent(); o.g.userData.free?.(); boxes.delete(id); map.delete(id); } }
const mover = g => ({ g, tx: 0, ty: 0, tz: 0, tr: 0, fresh: true, pos: () => ({ x: g.position.x, z: g.position.z }) });
function snap(m) {
  for (const [id, x, y, z, r, a] of m.p) { const p = people.get(id); if (!p || id === myId) continue; Object.assign(p, { tx: x, ty: y, tz: z, tr: r }); p.anim = a; if (!p.placed) { p.placed = true; p.g.position.set(x, y, z); } }
  sync(items, m.i, a => Object.assign(mover(itemModel(a[1])), { kind: a[1] }), (o, a) => { o.id = a[0]; if (o.kind === 'box') dress3d(o); o.tx = a[2]; o.ty = a[3]; o.tz = a[4]; o.stolen = a[6]; if (o.holder !== a[5]) { o.holder = a[5]; const p = people.get(a[5]); if (p) { p.hand.add(o.g); o.g.position.set(0, -.15, 0); o.g.rotation.set(0, 0, 0); } else { scene.add(o.g); o.g.position.set(a[2], a[3], a[4]); } } });
  me.holding = [...items.values()].find(i => i.holder === myId) || null;
  sync(bugs, m.b, () => mover(bugModel()), (o, a) => { o.tx = a[1]; o.tz = a[2]; o.tr = a[3]; o.stun = a[4]; o.size = a[5]; o.g.scale.setScalar(a[5]); }); sync(npcs, m.n, a => Object.assign(mover(npcModel(a[1])), { kind: a[1] }), (o, a) => { if (a[1] === 'smile' && a[5] && !(o.alpha > .05)) o.g.position.set(a[2], 0, a[3]); o.tx = a[2]; o.tz = a[3]; o.tr = a[4]; o.angry = a[5]; });
}
function state(m) {
  const old = st; st = m; stAt = performance.now(); { const o = m.now - stAt; clockOff = clockOff === null || Math.abs(o - clockOff) > 1500 ? o : Math.max(clockOff - .5, o); } if (m.level !== L.n || !old) { loadLevel(m.level); if (me.home) { const [x, z, r] = me.home; Object.assign(me, { x, z, y: 0, yaw: r, ry: r }); flush(); } } me.home = null; const ids = new Set(m.players.map(p => p.id));
  for (const [id, a] of people) if (!ids.has(id)) { for (const o of items.values()) if (o.holder === id) { scene.add(o.g); o.holder = 0; } a.dispose(); people.delete(id); voice.drop(id); }
  for (const p of m.players) { let a = people.get(p.id); if (!a) { a = new Avatar(scene, p.id, p.name, p.role, p.look); a.placed = p.id === myId; a.g.position.set(me.x, 0, me.z); people.set(p.id, a); voice.link(p.id); } if (p.id !== myId || $('#dress').hidden) a.setLook(p.look, p.role); if (a.painted !== p.paint) a.setPaint(p.paint); a.info = p; if (p.id === myId) role = p.role; }
  world.setEvent(m.event); world.setGloom(m.active === 'dark'); world.setUpgrades(m.upgrades); world.setBenches(m); world.setJobs(m); if (old?.phase !== m.phase || (m.phase === 'crunch' && stAt - (clock.board || 0) > 450)) { clock.board = stAt; world.setBoard(m); }
  if (me.seat && m.phase !== 'crunch' && old?.phase === 'crunch') stand(true);
  if (m.phase === 'launch') drawShop(); else $('#launch').hidden = true;
  if (m.phase === 'crunch' && old?.phase !== 'crunch') { pendingLock = true; lock(); if (!document.pointerLockElement) note('Click the office to look around'); }
  if (unwire && m.event?.kind !== 'outage') closeWires(m.phase === 'crunch');
  drawLevels(); hud(); if (me.seat && game) $('#deskbar i').style.width = Math.min(100, (m.prog[me.seat.id] || 0) * 100) + '%'; drawRel();
}

// ---------- HUD ----------
$('#keys').append(...[['WASD', 'move'], ['Space', 'jump'], ['Click', 'bonk / throw'], ['E', 'pick up / use'], ['R', 'sit at a desk'], ['Q', 'drop'], ['1-4', 'emotes'], ['T', 'chat'], ['V', 'voice'], ['M', 'music'], ['Esc', 'free mouse'], ['Tab', 'menu']].map(([k, t]) => h('span', {}, h('kbd', { textContent: k }), t)));
const left = () => Math.max(0, st.left - (performance.now() - stAt)), mmss = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const icon = (k, done) => { const e = h('span', { className: 'ic' + (done ? ' done' : ''), style: `--c:${TRACKS[k].color}`, title: TRACKS[k].name }); e.innerHTML = `<svg viewBox="0 0 24 24" aria-label="${TRACKS[k].name}"><path d="${TRACKS[k].icon}"/></svg>`; return e; };
// Which of an order's parts are already sitting on the bench that is building it
const checked = o => { const on = [...(st.benches.find(b => b.order === o.id)?.parts || [])]; return o.need.map(k => { const i = on.indexOf(k); if (i >= 0) on.splice(i, 1); return [k, i >= 0]; }); };
const tix = new Map();
function hud() {
  const cr = st.phase === 'crunch', open = cr ? st.orders : [];
  $('#dayno').textContent = cr ? `${L.name}\nDay ${st.day} of ${DAYS}${st.streak > 1 ? `, ${st.streak} in a row` : ""}` : { lobby: L.name, launch: 'Day over' }[st.phase]; if (!cr) $('#clock').textContent = { lobby: 'Hi!', launch: 'Phew' }[st.phase];
  $('#cash').textContent = cr ? `${usd(st.money)} of ${usd(st.rent)} rent` : `${usd(st.money)} in the bank`; const b = $('#daycard .bar i'); b.style.width = (cr ? Math.max(0, Math.min(100, st.money / st.rent * 100)) : 0) + '%'; b.className = st.money < st.rent ? 'short' : '';
  for (const [id, e] of tix) if (!open.some(o => o.id === id)) { e.remove(); tix.delete(id); }
  for (const o of open) { let e = tix.get(o.id); if (!e) { e = h('div', { className: 'tick', title: o.about }, h('u', {}, h('i')), h('b', { textContent: o.title }), h('div', { className: 'icons' })); tix.set(o.id, e); $('#tickets').append(e); } const c = checked(o), k = JSON.stringify(c); if (e.dataset.k !== k) { e.dataset.k = k; e.lastChild.replaceChildren(...c.map(([t, d]) => icon(t, d))); } }
  $('#dare').hidden = !cr || !st.active; if (st.active) { $('#dare').textContent = `${S.DARES[st.active].name} ${pct(st.active)}`; $('#dare').title = S.DARES[st.active].desc; }
  $('#people').replaceChildren(h('div', { className: 'studio', textContent: st.studio }), h('div', { className: 'tally', style: 'margin-top:4px' }, 'Loose bugs', h('span', { className: st.bugs > 3 ? 'bad' : '', textContent: st.bugs ? `${st.bugs} (-${Math.min(30, st.bugs * 3)}% pay)` : 'none' })), ...st.players.map(p => h('div', { className: 'pp' }, h('i', { style: `background:${ROLES[p.role].color}` }), h('span', { textContent: p.name + (p.voice ? ' (mic)' : '') }), h('small', { textContent: p.coffee > 0 ? 'caffeinated' : p.yell > 0 ? 'yelled at' : ROLES[p.role].name.split(' ').pop() }))), (Object.keys(st.jobs).length || st.ready.length) ? h('div', { className: 'jobs' }, ...st.ready.map(k => h('span', { className: 'rdy' }, icon(k), 'ready')), ...Object.values(st.jobs).sort((a, b) => a.left - b.left).map(j => h('span', {}, icon(j.track), `${Math.ceil(j.left / 1000)}s`))) : '', h('div', { className: 'roomcode' }, 'Room code', h('b', { textContent: roomCode })));
  $('#event').hidden = !st.event; if (!me.seat) $('#event').style.top = $('#bar').offsetHeight + 26 + 'px'; else $('#event').style.top = ''; const a = $('#ability'); a.style.setProperty('--c', ROLES[role].color); a.children[1].textContent = ROLES[role].ability; hint();
}
// Early-days coaching: says the next useful thing to do
function hint() {
  const e = $('#hint'), H = me.holding, show = st.phase === 'crunch' && (st.level === 0 || st.day === 1); e.hidden = !show; if (!show) return; let k;
  if (H?.kind === 'box') k = [L.halls ? 'Follow the red signs to SHIP IT' : L.belts.length ? 'Drop it on the conveyor belt, or run it to SHIP IT' : 'Slam it on the SHIP IT button in the middle of the room']; else if (H?.kind.startsWith('part:')) k = ['Put it on a yellow bench, or throw it to someone']; else if (st.broken.length) k = [H?.kind === 'wrench' ? 'Hold E at the crashed desk to fix it' : 'A desk crashed! Someone grab the wrench']; else if (st.benches.some(b => b.done)) k = ['A game is finished! Box it up at the green bench'];
  else if (st.ready.length) k = [icon(st.ready[0]), `is ready on a tray beside its desk. Grab it!`];
  else { const cooking = Object.values(st.jobs).map(j => j.track), need = [...st.orders].sort((a, b) => a.left - b.left).flatMap(o => checked(o).filter(c => !c[1]).map(c => c[0])).filter(t => { const i = cooking.indexOf(t); if (i >= 0) cooking.splice(i, 1); return i < 0; }); k = !need.length && Object.keys(st.jobs).length ? ['Everything is compiling. Bonk some bugs, or make a spare part'] : need.length ? ['Next up, make', ...[...new Set(need)].slice(0, 3).map(t => icon(t)), 'at the matching desks'] : ['Waiting for orders. The coffee is getting cold']; }
  const key = k.map(x => x.title || x).join(); if (e.dataset.k !== key) { e.dataset.k = key; e.replaceChildren(...k); }
}
// The task is done, so the desk takes over. Show that for a moment, then get up.
let leaving = 0, fixing = null;
function drawRel() { if (!me.seat || !st.rel) return; const r = st.broken.includes(me.seat.id) ? 0 : st.rel[me.seat.id]; $('#rel i').style.width = r + '%'; $('#rel').className = r < 30 ? 'bad' : r < 70 ? 'meh' : ''; $('#rel b').textContent = r + '%'; $('#rel span').textContent = st.broken.includes(me.seat.id) ? 'Crashed' : r < 30 ? 'About to blow' : r < 70 ? 'Making a noise' : 'Reliability'; }
function leaveCrash() {
  game?.stop(); game = null; $('#rel i').style.width = '0%'; $('#rel b').textContent = '0%'; $('#rel span').textContent = 'Crashed'; $('#rel').className = 'bad';
  $('#game').replaceChildren(h('div', { className: 'bsod' }, h('b', { textContent: ':(' }), h('p', { textContent: pick(['This desk ran into a problem it could not laugh off.', 'Something went wrong. We are not saying who.', 'Error 418: the desk would like to be a teapot.', 'This desk has stopped. It is considering its options.']) }), h('p', { textContent: 'Your progress is safe. Find the wrench to fix it.' }))); clearTimeout(leaving); leaving = setTimeout(() => stand(), 1900);
}
function leaveCompiling(m) {
  game?.stop(); game = null; $('#made').hidden = false; $('#made').textContent = `${TRACKS[m.track].item}: compiling`; $('#deskbar i').style.width = '100%'; audio.play('coin');
  $('#game').replaceChildren(h('div', { className: 'compile' }, h('div', { className: 'spin' }), h('b', { textContent: pick(['Compiling...', 'Rendering...', 'Thinking...', 'Installing updates...', 'Asking the cloud...']) }), h('p', { textContent: `About ${Math.round(m.ms / 1000)} seconds. The part will land on the tray beside this desk. Go make something else!` }))); clearTimeout(leaving); leaving = setTimeout(() => stand(), 1500);
}

// ---------- launch ----------
let launchT = [], lastDay = null;
function showLaunch(r, late) {
  lastDay = r;  stand(true); unlock(); audio.tempo(1); launchT.forEach(clearTimeout); launchT = []; const box = $('#launch'); box.hidden = false; box.scrollTop = 0; box.classList.remove('show'); $('#dress').hidden = true; $('#menu').hidden = true;
  const cards = r.games.map(g => { const cv = h('canvas', { width: 300, height: 375 }); drawCover(cv.getContext('2d'), 300, 375, g.cover, g.title); return h('div', { className: 'gcard' }, cv, h('span', { className: 'n ' + (g.score >= 75 ? 'hi' : g.score >= 50 ? 'mid' : ''), textContent: g.score }), h('small', { textContent: `sold for ${usd(g.pay)}` }), h('p', { textContent: g.review.text }), h('small', { textContent: g.review.who })); });
  const sum = (t, v, c) => h('div', {}, t, h('b', { className: c || '', textContent: v }));
  box.replaceChildren(h('div', { className: 'mh' }, h('h2', { textContent: r.last ? 'You escaped The Back Office!' : r.level === SECRET - 1 && r.won ? 'You beat the whole game!' : r.won ? `${LEVELS[r.level].name}: beaten!` : r.broke ? `Day ${r.day}: could not pay rent` : `Day ${r.day} of ${DAYS} survived` }), h('button', { type: 'button', textContent: 'Skip', className: 'mini skip', onclick: all })), r.won ? h('div', { className: 'won' }, h('span', { className: 'stars', textContent: starText(r.stars) }), h('p', { textContent: `${r.run.shipped} terrible games shipped, ${r.run.missed} ${r.run.missed === 1 ? 'order' : 'orders'} lost. ${r.stars === 3 ? 'The customers are suspicious.' : r.stars === 2 ? 'Lose fewer orders for three stars.' : 'It counts. Nobody can take it away.'}` }), h('p', { textContent: r.last ? 'Nobody will believe you. The expenses claim has been denied. Every level is open if you want more stars.' : r.level === SECRET - 1 ? 'Five buildings, one volcano, no lessons learned. Take a bow! Mind that bit of floor, it looks a little soft.' : `Next stop: ${LEVELS[r.level + 1].name}. ${LEVELS[r.level + 1].tag} Your upgrades are coming with you.` })) : '', cards.length ? h('div', { className: 'games' }, ...cards) : h('p', { className: 'verdict', textContent: 'Nothing shipped today. The internet did not notice.' }),
    h('div', { className: 'sums late' }, sum('Games shipped', r.shipped), sum('Orders lost', r.missed, r.missed ? 'bad' : ''), sum('Earned', usd(r.earned), r.earned > 0 ? 'good' : 'bad'), ...(r.early ? [sum('Closed early', '+' + usd(r.early), 'good')] : []), ...(r.dare ? [sum(`Dare: ${S.DARES[r.dare.id].name}`, '+' + usd(r.dare.extra), 'good')] : []), sum('Rent', usd(-r.rent)), sum('In the bank', usd(r.money), r.broke ? 'bad' : '')), h('div', { className: 'awards late' }, ...r.awards.map(a => h('div', {}, h('b', { textContent: a.name }), `${a.who}: ${a.n} ${a.unit}`))),
    ...(r.broke ? [h('p', { className: 'verdict late', style: 'margin-bottom:14px', textContent: `You keep your spot. Try ${LEVELS[r.level].name} again with the money and upgrades you walked in with.` })] : r.won ? [h('div', { className: 'late', id: 'shopwrap' })] : [h('p', { className: 'verdict late', style: 'display:flex;gap:7px;align-items:center;margin-bottom:14px;flex-wrap:wrap' }, `Tomorrow's rent is ${usd(r.next.rent)}. ${r.next.fresh.length ? '' : 'Orders get bigger and less patient.'}`, ...(r.next.fresh.length ? ['Customers will start asking for', icon(r.next.fresh[0]), TRACKS[r.next.fresh[0]].name + '.'] : [])), h('div', { className: 'late', id: 'shopwrap' })]), h('div', { className: 'late row' }, h('button', { type: 'button', className: 'go', id: 'readyb', onclick() { send({ t: 'ready' }); } })));
  const at = (ms, f) => launchT.push(setTimeout(f, ms));
  function all() { launchT.forEach(clearTimeout); launchT = []; cards.forEach(e => e.classList.add('on')); box.classList.add('show'); box.querySelector('.skip')?.remove(); drawShop(); }
  if (r.won && !late) { store.set('level', Math.max(reached(), Math.min(LEVELS.length - 1, r.level + 1))); const s = myStars(); s[r.level] = Math.max(s[r.level] || 0, r.stars); store.set('stars', JSON.stringify(s)); }
  if (late) return all(); audio.play('alarm'); cards.forEach((e, i) => at(700 + i * 1100, () => { e.classList.add('on'); audio.play('slam'); audio.play(r.games[i].score >= 60 ? 'good' : 'wrong'); })); at(900 + cards.length * 1100, () => { all(); audio.play(r.broke ? 'sad' : 'fanfare'); });
}
// Geese stack. You can let one go, but nobody will pay you for it
function gooseCard(u) {
  const n = S.geese(st.upgrades), cost = S.priceOf('goose', st.upgrades), full = n >= S.MAX_GEESE;
  return h('div', { className: 'buy own flock' }, h('b', {}, n === 1 ? u.name : `${n} office geese`, h('span', { textContent: `+${Math.round((S.gooseTip(st.upgrades) - 1) * 100)}% tips` })), h('p', { textContent: n < 3 ? u.desc : n < 6 ? 'This is a flock now. They have started holding meetings.' : 'You work for them.' }), h('div', { className: 'row' }, h('button', { type: 'button', disabled: full || st.money < cost, textContent: full ? 'No more geese exist' : `Buy another ${usd(cost)}`, onclick() { send({ t: 'buy', id: 'goose' }); } }), h('button', { type: 'button', className: 'free', textContent: 'Let one go ($0 back)', onclick() { send({ t: 'sell', id: 'goose' }); } })));
}
// How the desks will be when the doors open tomorrow
function deskNews() { const v = Object.values(st.rel), lo = Math.min(...v), hi = Math.max(...v); return h('p', { className: 'verdict desks' + (lo < 70 ? ' bad' : '') }, `Desks tomorrow: ${lo === hi ? lo : `${lo} to ${hi}`}% reliable. `, st.upgrades.crew ? 'The night crew is on it.' : lo < 70 ? 'Below 70% they crash. Bring the wrench.' : 'They should behave.'); }
function drawShop() {
  const r = lastDay, n = st.players.filter(p => p.ready).length, b = $('#readyb'); if (b) { b.textContent = (mine()?.ready ? 'Waiting' : r?.last ? 'Go home' : r?.won && r.level === SECRET - 1 ? 'Take a bow' : r?.won ? `On to ${LEVELS[r.level + 1].name}` : r?.broke ? 'Try this level again' : `Open for day ${st.day + 1}`) + ` (${n}/${st.players.length})`; b.disabled = !!mine()?.ready; }
  const w = $('#shopwrap'); if (!w) return; const where = r?.won && !r.last ? LEVELS[r.level + 1] : L, useful = u => (!u.kind || where.kinds.includes(u.kind)) && (!u.event || where.events[u.event]) && (!u.when || !!u.when(where)), k = JSON.stringify([st.dare, st.dares, st.rel, st.upgrades, st.money, st.players.map(p => p.ready)]); if (w.dataset.k === k) return; w.dataset.k = k;
  w.replaceChildren(...(r?.won || r?.broke || st.day >= DAYS ? [] : [h('h3', { textContent: 'Dare for tomorrow? Pick one, or be sensible' }), dareCards(), deskNews()]), h('h3', { textContent: st.money < 0 ? 'The company card was declined.' : `Spend the money? ${usd(st.money)} left` }), h('div', { className: 'shop' }, ...Object.entries(UPGRADES).filter(([id, u]) => st.upgrades[id] || ((!u.needs || st.upgrades[u.needs]) && useful(u))).map(([id, u]) => id === 'goose' && S.geese(st.upgrades) ? gooseCard(u) : (() => { const got = S.owned(id, st.upgrades), done = S.full(id, st.upgrades), cost = S.priceOf(id, st.upgrades); return h('button', { type: 'button', className: 'buy' + (done ? ' own' : got ? ' some' : ''), disabled: done || st.money < cost, onclick() { send({ t: 'buy', id }); } }, h('b', {}, u.name, h('span', { textContent: done ? 'Owned' : usd(cost) })), u.max ? `${u.desc} Bought ${got} of ${u.max}.` : u.desc); })())));
}

// ---------- menu ----------
function toggleMenu(show = $('#menu').hidden) {
  const b = $('#menu'); b.hidden = !show; if (!show) return lock(); unlock(); const link = location.href;
  b.replaceChildren(h('div', { className: 'mh' }, h('h2', { textContent: 'Break room' }), h('button', { type: 'button', textContent: 'Back to work', className: 'go', onclick: () => toggleMenu(false) })), h('p', { textContent: 'Invite friends with this link:' }), h('div', { className: 'row' }, h('input', { value: link, readOnly: true, style: 'flex:1', ariaLabel: 'Invite link', onfocus(e) { e.target.select(); } }), h('button', { type: 'button', className: 'mini', textContent: 'Copy', async onclick(e) { const btn = e.currentTarget; try { await navigator.clipboard.writeText(link); } catch { b.querySelector('input').select(); document.execCommand('copy'); } btn.textContent = 'Copied'; } })), ...(st.phase === 'lobby' && st.unlocked ? [h('p', { textContent: 'Level:' }), h('div', { className: 'row' }, ...LEVELS.filter((_, i) => i < SECRET || st.unlocked >= SECRET).map((l, i) => h('button', { type: 'button', className: 'mini' + (i === st.level ? ' go' : ''), disabled: i > st.unlocked, title: l.name, textContent: i > st.unlocked ? `${i + 1}. Locked` : `${i + 1}. ${l.name.replace('The ', '')}`, onclick() { send({ t: 'level', n: i }); toggleMenu(false); } })))] : []), h('button', { type: 'button', className: 'mini wide', style: 'margin-top:12px', textContent: 'Wardrobe: hats, mustaches, regrets', onclick: () => dress(true) }), h('label', {}, 'Volume', h('input', { type: 'range', min: 0, max: 100, value: +(store.get('vol') ?? 70), oninput(e) { audio.volume(e.target.value / 100); store.set('vol', e.target.value); } })), h('div', { className: 'row', style: 'margin-top:12px' }, h('button', { type: 'button', textContent: 'Graphics: ' + (store.get('quality') || 'high'), onclick(e) { const v = (store.get('quality') || 'high') === 'high' ? 'low' : 'high'; store.set('quality', v); quality(v); e.currentTarget.textContent = 'Graphics: ' + v; } }), h('button', { type: 'button', textContent: voice.on ? 'Turn microphone off' : 'Turn microphone on', onclick: async e => { const btn = e.currentTarget; await mic(); btn.textContent = voice.on ? 'Turn microphone off' : 'Turn microphone on'; } })));
}
async function mic() { try { note(await voice.toggle(st.players.map(p => p.id)) ? 'Microphone on. People nearby can hear you.' : 'Microphone off.'); } catch (e) { note(e.name === 'NotAllowedError' ? 'The browser blocked the microphone.' : e.name === 'NotFoundError' ? 'No microphone found.' : e.message); } }

// ---------- wardrobe ----------
function drawDress() {
  const set = l => { look = S.cleanLook(l); store.set('look', JSON.stringify(look)); send({ t: 'look', look }); (joined ? people.get(myId) : extras[0])?.setLook(look, role); drawDress(); }, step = (i, d) => { const n = S.WARDROBE[S.SLOTS[i]].list.length, l = [...look]; l[i] = (l[i] + d + n) % n; audio.start(); audio.play('tick'); set(l); };
  $('#slots').replaceChildren(...S.SLOTS.map((k, i) => { const w = S.WARDROBE[k]; return h('div', { className: 'slot' }, h('b', { textContent: w.name }), i === 0 ? h('div', { className: 'cols12' }, ...w.list.map((c, j) => h('button', { type: 'button', className: 'sw' + (j === look[0] ? ' on' : ''), style: 'background:' + c, ariaLabel: 'Body color ' + (j + 1), onclick() { const l = [...look]; l[0] = j; set(l); } }))) : h('div', { className: 'step' }, h('button', { type: 'button', textContent: '<', ariaLabel: 'Previous ' + w.name, onclick: () => step(i, -1) }), h('span', { textContent: w.list[look[i]] }), h('button', { type: 'button', textContent: '>', ariaLabel: 'Next ' + w.name, onclick: () => step(i, 1) }))); }), h('button', { type: 'button', className: 'go wide', style: 'margin:4px 0 0', textContent: 'Surprise me', onclick() { audio.start(); audio.play('jump'); set(S.randomLook()); } }));
}
function dress(show) { $('#menu').hidden = true; $('#dress').hidden = !show; if (show) { stand(); unlock(); if (joined) me.yaw = Math.atan2(-me.x, -me.z); drawDress(); } else { send({ t: 'look', look }); lock(); } }
$('#dressb').onclick = () => dress($('#dress').hidden); $('#dressx').onclick = () => dress(false);

// ---------- the breaker box ----------
let unwire = null;
function openWires() { if (unwire) return; $('#wires').hidden = false; unlock(); keys.clear(); me.vx = me.vz = 0; unwire = wiring($('#wirebox'), () => { flush(); send({ t: 'breaker' }); closeWires(); }); }
function closeWires(relock = true) { if (!unwire) return; unwire(); unwire = null; $('#wires').hidden = true; if (relock) lock(); }
$('#wiresx').onclick = () => closeWires();

// ---------- sitting ----------
const deskDown = k => { const e = st.event?.kind; return e === 'outage' || (e === 'fire' && k === 'code') || (e === 'printer' && k === 'pr'); };
let tried = 0;
function sit(id, n) { tried = performance.now(); const s = L.stations.find(s => s.id === id); if (!s) return; me.seat = s; me.x = s.seat[0]; me.z = s.seat[1]; me.y = 0; me.ry = me.yaw = s.ry; role = S.roleFor(s.kind); me.vx = me.vz = 0; unlock(); keys.clear(); const d = $('#desk'); d.hidden = false; d.style.setProperty('--c', ROLES[Object.keys(ROLES).find(r => ROLES[r].kind === s.kind)].color); game = startGame(s.kind, $('#game'), r => { if (deskDown(s.kind)) note('This desk is down. Fix the disaster first.'); send({ t: 'work', ...r }); if (L.dev) { note(`${r.bad ? 'Failed. ' : ''}Quality ${Math.round((r.q ?? 1) * 100)}%, ${((performance.now() - tried) / 1000).toFixed(1)} seconds`); tried = performance.now(); } }, () => { const o = [...st.orders].sort((a, b) => a.left - b.left).find(o => checked(o).some(c => c[0] === 'art' && !c[1])); return { day: Math.max(1, Math.round(st.heat)), title: o?.title || 'Something for the portfolio', topic: o?.about.split(' about ')[1] }; }, n); d.querySelector('h2').textContent = game.title; $('#made').hidden = true; drawRel(); clearTimeout(leaving); $('#deskbar i').style.width = Math.min(100, (st.prog?.[id] || 0) * 100) + '%'; if (st.phase !== 'crunch' && !L.dev) note('Practice only. Work counts once the day starts.'); }
function stand(forced) { clearTimeout(leaving); if (!me.seat) return; game?.stop(); game = null; $('#desk').hidden = true; $('#game').replaceChildren(); const s = me.seat; me.seat = null; me.x -= s.dir[0] * .5; me.z -= s.dir[1] * .5; if (!forced) { send({ t: 'unseat' }); lock(); } else if (!modal()) pendingLock = true; }
$('#leave').onclick = () => stand();

// ---------- controls ----------
const view = $('#view'); let dragging = false;
function lock() { if (modal() || me.seat || !joined) return; try { view.requestPointerLock()?.catch?.(() => { pendingLock = true; }); } catch { pendingLock = true; } }
function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
// The browser grants the lock a moment later, so let go again if a menu opened meanwhile.
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement && (modal() || me.seat || !$('#chat').hidden)) document.exitPointerLock(); });
const flush = () => send({ t: 'm', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +me.ry.toFixed(3), a: animOf() });
view.addEventListener('pointerdown', e => {
  if (!joined) return; audio.start(); if (me.seat || modal()) return; if (!document.pointerLockElement) { dragging = true; lock(); if (pendingLock) { pendingLock = false; return; } } if (e.button !== 0) return; attack();
});
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', e => { if ((document.pointerLockElement === view || dragging) && !me.seat) { me.yaw -= clamp(e.movementX, -200, 200) * .0026; me.pitch = clamp(me.pitch + clamp(e.movementY, -200, 200) * .0022, -.35, 1.15); } });
function attack() { if (me.down > performance.now()) return; me.ry = me.yaw; me.face = performance.now() + 350; flush(); if (me.holding) { if (me.holding.kind === 'extinguisher' && st.event?.kind === 'fire') return send({ t: 'spray' }); send({ t: 'throw', r: me.yaw, up: clamp(.12 - me.pitch * .4 + .1, -.4, .6) }); people.get(myId)?.doSwing(); return; } if (performance.now() - (me.lastB || 0) < 400) return; me.lastB = performance.now(); send({ t: 'bonk' }); people.get(myId)?.doSwing(); audio.play('swing'); }
addEventListener('keydown', e => {
  if (!joined) return; const chat = $('#chat'); if (!chat.hidden) { if (e.key === 'Escape') { chat.hidden = true; view.focus(); lock(); } return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (unwire && ['Escape', 'Tab', 'e', 'E'].includes(e.key)) { e.preventDefault(); return closeWires(); }
  if (e.key === 'Escape' && me.seat) return stand(); if (e.key === 'Escape' && !$('#dress').hidden) return dress(false); if (e.key === 'Escape' && !$('#menu').hidden) return toggleMenu(false);
  if (me.seat) { if (e.code === 'KeyR' && me.sitKey) return; if (e.key === 'Tab') { e.preventDefault(); return stand(); } if (document.activeElement?.tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key) && me.seat.kind !== 'code') return; return game?.key(e); }
  if (typing()) return; if (e.key === 'Tab') { e.preventDefault(); if (!$('#dress').hidden) return dress(false); if ($('#launch').hidden) toggleMenu(); return; }
  if (e.code === 'KeyT' && !e.repeat) { e.preventDefault(); chat.hidden = false; chat.firstElementChild.value = ''; chat.firstElementChild.focus(); keys.clear(); unlock(); return; }
  if (e.code === 'KeyM' && !e.repeat) return note(audio.toggleMusic() ? 'Elevator music on' : 'Elevator music off'); if (e.code === 'KeyV' && !e.repeat) return mic(); if (modal()) return;
  if (e.key === 'Enter' && st?.phase === 'lobby') return send({ t: 'start' }); if (st?.phase === 'lobby' && !e.repeat && e.code === 'KeyC' && !L.dev) return nextDare(); if (st?.phase === 'lobby' && !e.repeat && (e.code === 'KeyZ' || e.code === 'KeyX')) return pickLevel(e.code === 'KeyZ' ? -1 : 1);
  keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (/^Digit[1-4]$/.test(e.code)) send({ t: 'emote', n: +e.code[5] - 1 }); if (e.code === 'KeyQ') send({ t: 'drop' });
  if (e.code === 'KeyF' && performance.now() > me.cdEnd && me.down < performance.now()) { if (role === 'qa' || role === 'dev') { me.ry = me.yaw; me.dive = performance.now() + 480; me.vx = Math.sin(me.yaw) * 13; me.vz = Math.cos(me.yaw) * 13; me.vy = 3.4; } flush(); send({ t: 'ability' }); }
  if (e.code === 'KeyE') { const a = target(); if (a) a.go(); else if (sitTarget()) note('Press R to sit down.'); }
  if (e.code === 'KeyR') { const a = sitTarget(); if (a) { me.sitKey = true; a.go(); } }
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyE' && fixing) { fixing = null; send({ t: 'fix', on: false }); } if (e.code === 'KeyR' && me.sitKey) { me.sitKey = false; return; } if (me.seat) game?.up?.(e); });
addEventListener('blur', () => { keys.clear(); me.sitKey = false; }); addEventListener('contextmenu', e => { if (e.target === view) e.preventDefault(); });
$('#chat').onsubmit = e => { e.preventDefault(); const i = e.target.firstElementChild; if (i.value.trim()) send({ t: 'chat', text: i.value }); e.target.hidden = true; i.blur(); lock(); };

// What R would do right now: sit at the desk in front of you
function sitTarget() {
  if (!st || me.seat || me.down > performance.now()) return null; const msg = (t, x) => ({ text: t, go: () => { flush(); send(x); } });
  const c = L.stations.map(s => [Math.hypot(s.seat[0] - me.x, s.seat[1] - me.z), s]).filter(a => a[0] < 1.5 && !st.players.some(p => p.seat === a[1].id)).map(([k, s]) => { const T = TRACKS[WORK[s.kind].track]; const j = st.jobs[s.id]; if (st.broken.includes(s.id)) return [k + .4, { text: `${T.name} desk crashed. Needs the wrench`, go: () => note('Find the wrench, then hold E here.') }]; if (j) return [k + .5, { text: `Compiling ${T.name}, ${Math.max(1, Math.ceil((j.left - (performance.now() - stAt)) / 1000))}s`, go: () => note('It is thinking. Go make something else.') }]; return [k, msg(L.dev ? `Play ${gameName(s.kind, +s.id.at(-1) - 1)}` : `Make ${T.name}${deskDown(s.kind) ? ' (desk is down!)' : st.rel[s.id] < 70 ? ` (${st.rel[s.id]}% reliable)` : ''}`, { t: 'seat', id: s.id })]; });
  return c.sort((a, b) => a[0] - b[0])[0]?.[1] || null;
}
// What E would do right now
function target() {
  if (!st || me.seat || me.down > performance.now()) return null; const d = o => Math.hypot(o.x - me.x, o.z - me.z), near = k => L.spots[k] && d(L.spots[k]) < L.spots[k].r, H = me.holding, msg = (t, x) => ({ text: t, go: () => { flush(); send(x); } });
  if (H?.kind === 'coffee') { const o = [...people.values()].filter(a => a.id !== myId).map(a => [a, d(a.g.position)]).filter(a => a[1] < 2.6).sort((a, b) => a[1] - b[1])[0]; return o ? msg(`Give coffee to ${o[0].name}`, { t: 'give', id: o[0].id }) : msg('Drink the coffee yourself', { t: 'give', id: myId }); }
  if (H?.kind === 'extinguisher' && (st.event?.kind === 'fire' && L.spots.server && d(L.spots.server) < 5.5)) return { text: 'Spray the fire', go: () => { me.ry = me.yaw; flush(); send({ t: 'spray' }); } };
  if (H?.kind === 'wrench') { const f = L.stations.map(s => [Math.min(d({ x: s.seat[0], z: s.seat[1] }), d(s)), s]).filter(([k, s]) => k < 2.3 && (st.broken.includes(s.id) || st.rel[s.id] <= 95)).sort((a, b) => a[0] - b[0])[0]?.[1]; if (f) return { fix: f.id, text: `Hold to ${st.broken.includes(f.id) ? 'fix' : 'service'} ${TRACKS[WORK[f.kind].track].name} (${st.broken.includes(f.id) ? 'crashed' : st.rel[f.id] + '%'})`, go: () => { fixing = f.id; flush(); send({ t: 'fix', id: f.id, on: true }); } }; }
  if (st.event?.kind === 'outage' && near('breaker')) return { text: 'Open the breaker box', go: openWires };
  if (H?.kind === 'box' && d(L.spots.button) < 3) return msg('SHIP IT!', { t: 'ship' });
  const bn = L.benches.map(b => [d(b), b, st.benches[b.id]]).filter(a => a[0] < 2.7).sort((a, b) => a[0] - b[0])[0];
  if (bn && st.phase === 'crunch') { const [, b, s] = bn, go = t => msg(t, { t: 'bench', id: b.id }); if (H?.kind.startsWith('part:')) return go(`Put the ${TRACKS[H.kind.slice(5)].item.toLowerCase()} here`); if (H?.kind === 'box' && !s.parts.length) return go('Unpack this game'); if (!H && s.done) return go('Box up the finished game'); if (!H && s.parts.length) return go(`Take back the ${TRACKS[s.parts.at(-1)].item.toLowerCase()}`); }
  const c = [];
  if (!H) for (const i of items.values()) if (!i.holder) { const k = d(i.g.position); if (k < 1.8 && Math.abs(i.g.position.y - me.y) < 1.8) c.push([k + (/part|box/.test(i.kind) ? -.4 : .3), msg(`${i.stolen === 1 ? 'Snatch' : 'Pick up'} ${i.kind.startsWith('part:') ? 'the ' + TRACKS[i.kind.slice(5)].item.toLowerCase() : i.kind === 'box' ? 'the finished game' : i.kind === 'extinguisher' || i.kind === 'wrench' ? 'the ' + i.kind : i.kind === 'fish' ? 'the fish (why?)' : i.kind}`, { t: 'grab', id: i.id })]); }
  if (!H && near('coffee')) c.push([.9, msg('Pour a coffee', { t: 'coffee' })]); if (near('board') && st.phase === 'lobby' && !L.dev) c.push([0, msg('Open for business', { t: 'start' })]);
  c.sort((a, b) => a[0] - b[0]); return c[0]?.[1] || (H ? msg(H.kind.startsWith('part:') ? `Drop the ${TRACKS[H.kind.slice(5)].item.toLowerCase()} (click to throw)` : `Put down the ${H.kind === 'box' ? 'game' : H.kind}`, { t: 'drop' }) : null);
}
const animOf = () => { const n = performance.now(); return me.down > n ? 3 : me.seat ? 2 : me.dive > n ? 4 : !me.ground ? 5 : Math.hypot(me.vx, me.vz) > .8 ? 1 : 0; };

// Look at the grin for too long and your legs give up
let stare = 0, stareAt = 0; function watchGrin(dt, now) {
  let g = null; if (!me.seat && me.down < now && !modal()) for (const o of npcs.values()) { if (o.kind !== 'smile' || !(o.alpha > .5) || !o.angry) continue; const p = o.g.position; if (Math.hypot(p.x - me.x, p.z - me.z) > 18 || !sees(L, me.x, me.z, p.x, p.z) || !sees(L, cam.position.x, cam.position.z, p.x, p.z)) continue; V.set(p.x, 1.9, p.z).project(cam); if (V.z < 1 && Math.abs(V.x) < .4 && Math.abs(V.y) < .75) g = o; }
  stare = clamp(stare + (g ? dt * 1000 / STARE : -dt * 1.3), 0, 1); if (g && now > stareAt) { stareAt = now + 330 - stare * 200; audio.play('whisper', .3 + stare * .7, 1 + stare); } if (stare >= 1 && g) { stare = 0; send({ t: 'stare', id: [...npcs].find(e => e[1] === g)[0] }); }
  const e = $('#stare'); e.hidden = stare < .03; e.style.opacity = stare; const f = 62 - stare * 12; if (Math.abs(cam.fov - f) > .05) { cam.fov = f; cam.updateProjectionMatrix(); }
}
function move(dt) {
  if (me.seat) return; const n = performance.now(), free = me.down < n && me.dive < n; let mx = 0, mz = 0;
  if (free && !modal() && $('#chat').hidden) { const f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')), r = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')), l = (Math.hypot(f, r) || 1) * (st?.active === 'opposite' ? -1 : 1); mx = (Math.sin(me.yaw) * f - Math.cos(me.yaw) * r) / l; mz = (Math.cos(me.yaw) * f + Math.sin(me.yaw) * r) / l; if (keys.has('Space') && me.ground && me.y > -.2) { me.vy = 7.4; me.ground = false; audio.play('jump'); } }
  const heavy = me.holding ? 1 - (S.ITEMS[me.holding.kind.split(':')[0]].mass - .5) * .16 : 1, sp = 6.4 * heavy * (mine()?.coffee > 0 ? 1.28 : 1) * (st?.upgrades.sneakers ? 1.25 : 1) * (st?.active === 'legs' ? .75 : 1), T = serverNow(), low = me.y < .3 && me.ground, icy = low && st?.active === 'ice', wet = low && slick(L, me.x, me.z), G = S.gravity(st?.active), fly = me.fly > n, k = fly ? 0 : 1 - Math.exp(-dt * (wet ? 1.1 : icy ? 2 : free ? me.ground ? 13 : 4 : 2.3)); me.vx += (mx * sp - me.vx) * k; me.vz += (mz * sp - me.vz) * k;
  if (mx || mz) { const a = Math.atan2(mx, mz); if (!(me.face > n)) me.ry += Math.atan2(Math.sin(a - me.ry), Math.cos(a - me.ry)) * Math.min(1, dt * 14); }
  me.x += me.vx * dt; me.z += me.vz * dt; me.vy -= G * dt; me.y += me.vy * dt; if (L.halls && me.y > 2.4 && me.vy > 0) { me.y = 2.4; me.vy = 0; }
  if (low) { const c = carry(L, me.x, me.z, T); if (c) { me.x += c.x * dt; me.z += c.z * dt; } const tip = swayAt(L, T); if (Math.abs(tip) > .25) me.z += tip * L.sway.force * (wet || !free ? .55 : .2) * dt; }
  if (low && free) for (const s of L.springs) if (Math.hypot(me.x - s.x, me.z - s.z) < .8) { s.popped = n; me.vy = G * .6; me.vx = (s.to[0] - me.x) / 1.2; me.vz = (s.to[1] - me.z) / 1.2; me.fly = n + 1150; me.ground = false; audio.play('boing'); }
  if (me.y < -3) { me.y = Math.max(-7, me.y); fall(n); if (!me.fell) return; }
  const fl = floorAt(L, me.x, me.z, me.y + .25, T); if (me.y <= fl) { me.y = fl; me.vy = me.down > n && me.vy < -3 ? 3 : 0; me.ground = true; me.fly = 0; } else if (me.y > fl + .05) me.ground = false;
  for (const o of npcs.values()) if (o.kind === 'wires') { const p = o.g.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), r = WIRES_R + .45; if (d < r && d > .01) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); } }
  const x = me.x, z = me.z; collide(L, me); if (Math.abs(me.x - x) > .001) me.vx *= me.down > n ? -.6 : 0; if (Math.abs(me.z - z) > .001) me.vz *= me.down > n ? -.6 : 0;
  for (const a of people.values()) if (a.id !== myId && Math.abs(a.g.position.y - me.y) < 1.5) { const dx = me.x - a.g.position.x, dz = me.z - a.g.position.z, d = Math.hypot(dx, dz); if (d < (st?.active === 'heads' ? 1.6 : .9) && !a.info?.seat && a.anim !== 3 && free && !(me.bumped > n) && d > .01 && -(me.vx * dx + me.vz * dz) / d > S.BUMP_SPEED) { me.bumped = n + 250; flush(); send({ t: 'bump', id: a.id }); } const wide = st?.active === 'heads' ? 1.5 : .8; if (d < wide && d > .01 && !a.info?.seat) { me.x += dx / d * (wide - d) * .5; me.z += dz / d * (wide - d) * .5; } }
}

// ---------- frame ----------
const X1 = new THREE.Vector3(1, 0, 0), camAt = new THREE.Vector3(0, 1.6, 0), camPos = new THREE.Vector3(14, 9, 13), T = new THREE.Vector3(), clock = { last: performance.now(), sent: 0, tick: 0 }; const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const punches = [], extras = []; const hireExtras = () => Object.keys(ROLES).slice(0, 6).forEach((r, i) => { const l = S.randomLook(); if (i % 2) l[1] = 0; const a = new Avatar(scene, i + 20, 'You', r, i ? l : look); a.g.position.set(...(i ? [[1.2, 0, 4.6], [4.2, 0, 3], [6.8, 0, 3.6], [2.6, 0, 1.2], [8.6, 0, 1.6]][i - 1] : [5, 0, 6.6])); a.tag.visible = !i; a.g.rotation.y = i ? .3 : .45; extras.push(a); }); hireExtras();
// Pull the camera in when a wall, a desk or the ceiling is between it and you
function squeeze() {
  let f = 1; const lim = (a, b, m) => { if (Math.abs(b) > m) f = Math.min(f, (m - Math.abs(a)) / Math.max(.01, Math.abs(b) - Math.abs(a))); }; lim(T.x, V.x, L.room.x - .35); lim(T.z, V.z, L.room.z - .35); if (L.halls && V.y > 4.2) f = Math.min(f, Math.max(0, (4.2 - T.y) / (V.y - T.y)));
  const n = L.halls ? 32 : 16; for (let i = 1; i <= n; i++) { const q = i / n; if (q < .22 && !L.halls) continue; const x = T.x + (V.x - T.x) * q, yy = T.y + (V.y - T.y) * q, z = T.z + (V.z - T.z) * q; if (L.solids.some(o => yy < o.h + .3 && Math.abs(x - o.x) < o.w / 2 + .25 && Math.abs(z - o.z) < o.d / 2 + .25)) { f = Math.min(f, (i - 1.5) / n); break; } } V.lerpVectors(T, V, clamp(f, L.halls ? .03 : .12, 1));
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - clock.last) / 1000), t = now / 1000; clock.last = now;
  if (!joined && !people.size) {
    if (!extras.length) hireExtras();
    extras.forEach((a, i) => { a.g.visible = true; if (Math.random() < .004) a.doEmote(i % 4); a.anim = 0; a.update(dt, false); }); const d = !$('#dress').hidden, w = innerWidth > 700 ? 1 : 0; extras[0].tag.visible = !d; extras[0].g.rotation.y = d ? angle(extras[0].g.rotation.y, .1 + Math.sin(t * .8) * .7, .08) : .45; const ck = 1 - Math.exp(-dt * 5); if (!clock.began) { clock.began = 1; camPos.set(6.8, 3.5, 13); camAt.set(2.6, 1.3, 4.6); } camPos.lerp(d ? V.set(5.6, 2.1, 11.6) : V.set(6.8 + Math.sin(t * .15) * .6, 3.5, 13), ck); camAt.lerp(d ? T.set(5 - w * .55, 1.35, 6.6) : T.set(4.2 - w * 2.2, 1.3, 4.6), ck); cam.position.copy(camPos); cam.lookAt(camAt);
  } else {
    if (extras.length) extras.splice(0).forEach(a => a.dispose()); for (let left = dt; left > 0; left -= .02) move(Math.min(.02, left)); const k = 1 - Math.exp(-dt * 14);
    for (const a of people.values()) {
      if (a.id === myId) { a.anim = animOf(); a.g.position.set(me.x, me.y - (me.seat ? .05 : 0), me.z); a.g.rotation.y = angle(a.g.rotation.y, me.ry, Math.min(1, dt * 18)); }
      else if (a.tx !== undefined) { const p = a.g.position; if (Math.hypot(a.tx - p.x, a.tz - p.z) > 6 || Math.abs(a.ty - p.y) > 5) p.set(a.tx, a.ty, a.tz); p.x += (a.tx - p.x) * k; p.y += (a.ty - p.y) * k; p.z += (a.tz - p.z) * k; a.g.rotation.y = angle(a.g.rotation.y, a.tr, k); a.voiceLevel = voice.level(a.id, Math.hypot(p.x - me.x, p.z - me.z)); }
      { const w = st?.active === 'heads' ? 2.1 : 1, q = a.head.scale; q.setScalar(q.x + (w - q.x) * Math.min(1, dt * 6)); }
      a.update(dt, [...items.values()].some(i => i.holder === a.id));
    }
    for (const i of items.values()) if (!i.holder) { const p = i.g.position, d = Math.hypot(i.tx - p.x, i.tz - p.z); if (i.fresh) { p.set(i.tx, i.ty, i.tz); i.fresh = false; } p.x += (i.tx - p.x) * k; p.y += (i.ty - p.y) * k; p.z += (i.tz - p.z) * k; if (i.stolen === 2) { i.g.rotation.set(0, t * 1.6, 0); p.y = i.ty + Math.abs(Math.sin(t * 3 + i.tx)) * .14; } else if (i.stolen) { i.g.rotation.x = 0; i.g.rotation.z = Math.sin(t * 13) * .16; } else if (i.ty > .15 && d > .08) { i.g.rotation.x += dt * 11; i.g.rotation.z += dt * 7; } else { i.g.rotation.x = angle(i.g.rotation.x, 0, k); i.g.rotation.z = angle(i.g.rotation.z, 0, k); } }
    for (const o of [...bugs.values(), ...npcs.values()]) { const p = o.g.position; if (o.fresh) { p.set(o.tx, 0, o.tz); o.fresh = false; } const d = Math.hypot(o.tx - p.x, o.tz - p.z); p.x += (o.tx - p.x) * k; p.z += (o.tz - p.z) * k; o.g.rotation.y = angle(o.g.rotation.y, o.tr, k); p.y = Math.min(1, d * 6) * Math.abs(Math.sin(t * 14 + o.tx)) * .12; o.g.rotation.z = o.stun ? Math.PI : Math.sin(t * 13) * Math.min(1, d * 6) * .08; if (o.stun) p.y = .5 * (o.size || 1); if (o.hop > now) p.y += Math.sin((o.hop - now) / 450 * Math.PI) * .7; o.g.legs?.forEach((l, i) => { l.rotation.y = Math.sin(t * 22 + i * 2) * .5 * (o.stun ? 2 : 1); }); }
    for (const o of npcs.values()) {
      if (o.kind === 'robot') { o.g.jets.visible = !!st?.upgrades.boosters; o.g.jets.children.forEach((f, i) => { if (i % 2) f.scale.z = .7 + Math.abs(Math.sin(t * 30 + i)) * .6; }); const k = o.angry === 1 ? 1.75 : -.35; o.g.hammer.rotation.x += (k - o.g.hammer.rotation.x) * Math.min(1, dt * (o.angry === 1 ? 26 : 5)); }
      if (o.kind === 'wires') { const g = o.g, wob = o.angry === 2 ? 16 : 7, amp = o.angry ? .22 : .1; g.rotation.z = 0; g.position.y = 0; g.limbs.forEach((l, i) => { l.rotation.set(Math.sin(t * wob + i * 2.1) * amp, 0, Math.cos(t * wob * .8 + i) * amp); }); g.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * ((o.angry === 1 ? .35 : -.25) + Math.sin(t * 5 + i * 2) * .18); }); g.head.rotation.z = Math.sin(t * 2.2) * .14; g.head.position.x = Math.sin(t * 1.7) * .1; }
      if (o.kind === 'smile') { o.alpha = clamp((o.alpha || 0) + (o.angry ? dt / 1.1 : -dt / .7), 0, 1); const g = o.g, p = g.position; if (o.alpha < .02) p.set(o.tx, 0, o.tz); g.fade(o.alpha * (.9 + Math.sin(t * 17) * .06)); g.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0); p.y = Math.sin(t * 1.4) * .15; g.puffs.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * 2 + i) * .12)); g.pup.forEach((q, i) => { const a = t * (i ? 2.3 : -1.9) + i, w = .3 + stare * .12, j = stare * .16; q.p.position.x = q.x + (Math.cos(a) * w + Math.sin(t * 43 + i) * j) * q.r; q.p.position.y = q.y + (Math.sin(a * 1.3) * w - .08 + Math.cos(t * 37 + i) * j) * q.r; }); }
    }
    watchGrin(dt, now);
    // camera
    const y = me.yaw, cp = Math.cos(me.pitch); if (me.seat) { const s = me.seat, rx = -Math.cos(s.ry), rz = Math.sin(s.ry), w = innerWidth > 900 ? 1.25 : 0; T.set(me.x + s.dir[0] * .6 + rx * w, 1.5, me.z + s.dir[1] * .6 + rz * w); V.set(me.x - s.dir[0] * 3.4 - rx * 2, 3.1, me.z - s.dir[1] * 3.4 - rz * 2); if (L.halls) squeeze(); }
    else { { let w = .95; while (w > 0 && L.halls && L.solids.some(o => o.look === 'maze' && Math.abs(me.x - Math.cos(y) * w - o.x) < o.w / 2 + .3 && Math.abs(me.z + Math.sin(y) * w - o.z) < o.d / 2 + .3)) w -= .1; w = Math.max(0, w); T.set(me.x - Math.cos(y) * w, Math.max(-.4, me.y) + (st?.active === 'heads' ? 2.7 : 1.9), me.z + Math.sin(y) * w); } V.set(T.x - Math.sin(y) * cp * 5.4, T.y + Math.sin(me.pitch) * 5.4 + .3, T.z - Math.cos(y) * cp * 5.4); squeeze(); V.y = Math.max(.35, V.y); }
    if (!$('#dress').hidden) { me.ry = me.yaw; const s = Math.sin(t * .8) * .5, w = innerWidth > 700 ? .9 : 0; T.set(me.x - Math.cos(y) * -w, me.y + 1.4, me.z + Math.sin(y) * -w); V.set(T.x + Math.sin(y + s) * 4.6, me.y + 2, T.z + Math.cos(y + s) * 4.6); V.x = clamp(V.x, .4 - L.room.x, L.room.x - .4); V.z = clamp(V.z, .4 - L.room.z, L.room.z - .4); if (L.halls) squeeze(); }
    const ck = 1 - Math.exp(-dt * (me.seat || !$('#dress').hidden ? 7 : 20)); camPos.lerp(V, ck); camAt.lerp(T, ck); cam.position.copy(camPos); if (me.shake > 0) { me.shake -= dt; cam.position.x += (Math.random() - .5) * me.shake * .7; cam.position.y += (Math.random() - .5) * me.shake * .7; } cam.lookAt(camAt); { const tip = world.tilt(serverNow()); if (tip) cam.quaternion.premultiply(Q.setFromAxisAngle(X1, -tip * .6)); } const self = people.get(myId); if (self) { self.g.visible = camPos.distanceTo(T) > (st?.active === 'heads' ? 3.6 : me.seat && L.halls ? 2.6 : 1.1); self.tag.visible = false; }
    if (now - clock.sent > 62) { clock.sent = now; flush(); } if (keys.has('KeyE') && me.holding?.kind === 'extinguisher' && st?.event?.kind === 'fire' && now - (me.sp || 0) > 380) { me.sp = now; target()?.go(); }
    if (now - clock.tick > 100 && st) {
      clock.tick = now; const a = modal() ? null : target(), p = $('#prompt'), rest = left(); const sitter = modal() || fixing ? null : sitTarget(); p.hidden = !a && !sitter; if (a || sitter) { if (fixing && (a?.fix !== fixing || !st.fixing.includes(fixing)) && now - (clock.fix || 0) > 700) { fixing = null; } const key = [a?.text, sitter?.text, !!fixing].join('|'); if (p.dataset.k !== key) { p.dataset.k = key; if (fixing) clock.fix = now; p.replaceChildren(...(a ? [h('kbd', { textContent: 'E' }), a.text] : []), ...(sitter ? [h('kbd', { className: 'sit' + (a ? ' two' : ''), textContent: 'R' }), sitter.text] : []), ...(fixing ? [h('u', { className: 'fixbar' })] : [])); } } else p.dataset.k = '';
      const c = $('#clock'); if (st.phase === 'crunch') c.textContent = mmss(rest); c.className = st.phase === 'crunch' && rest < 20000 ? 'hot' : ''; if (st.phase === 'crunch') { audio.tempo(rest < 30000 ? 1.55 : 1); const s = Math.ceil(rest / 1000); if (s <= 5 && s !== clock.s) { clock.s = s; audio.play('tick'); } } for (const o of st.orders) { const e = tix.get(o.id); if (!e) continue; const f = Math.max(0, (o.left - (now - stAt)) / o.wait); e.firstChild.firstChild.style.width = f * 100 + '%'; e.classList.toggle('warn', f < .5 && f >= .25); e.classList.toggle('urgent', f < .25); } hint();
      $('#hud').classList.toggle('seated', !!me.seat); $('#hud').classList.toggle('modal-on', modal() && !unwire);
      $('#ability i').style.transform = `scaleX(${clamp((me.cdEnd - now) / me.cdMax, 0, 1)})`; $('#cross').hidden = !!me.seat || modal(); $('#feed').hidden = !!me.seat && innerWidth < 900; if (st.event?.kind === 'standup') $('#event span').textContent = `${lastEventText} ${Math.max(0, Math.ceil((st.event.left - (now - stAt)) / 1000))}`;
    }
  }
  { const w = [...items.values()].find(i => i.kind === 'wrench'); world.setWrench(w && !w.holder && st?.broken?.length ? w.g.position : null); }
  if (joined) for (const [i, g] of L.gloves.entries()) { const n = Math.floor((serverNow() - g.at - 700) / g.every); if (punches[i] !== n) { punches[i] = n; sfxAt('punch', g.x, g.z); } }
  world.update(t, dt, [...npcs.values()], cam.position, serverNow());
  for (let i = 0; i < FXN; i++) { const b = bit[i]; if (b.life > 0) { b.life -= dt; b.v.y -= 13 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .06) { b.p.y = .06; b.v.multiplyScalar(.5); } E.set(b.life * 9, b.life * 7, i); M4.compose(b.p, Q.setFromEuler(E), V.setScalar(b.life > 0 ? b.s * Math.min(1, b.life * 4) : 0)); } else M4.makeScale(0, 0, 0); bits.setMatrixAt(i, M4); } bits.instanceMatrix.needsUpdate = true;
  if (L.halls) audio.buzz(world.light); renderer.render(scene, cam);
}
requestAnimationFrame(frame);

// ---------- title screen ----------
$('#name').value = store.get('name') || ''; audio.volume(+(store.get('vol') ?? 70) / 100); 
const invited = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (invited) { $('#code').value = invited; $('#create').textContent = 'Join the studio'; }
$('#join').onsubmit = e => { e.preventDefault(); connect($('#code').value.trim()); }; $('#enter').onclick = () => { if ($('#code').value.trim().length !== 4) { $('#err').textContent = 'Room codes are 4 letters.'; return; } connect($('#code').value.trim()); };
$('#code').oninput = e => { $('#create').textContent = e.target.value.trim() ? 'Join the studio' : 'Found a studio'; };
drawSaves();
window.__dop = { me, voice, get st() { return st; }, get game() { return game; }, people, items, bugs, npcs, send, sit, stand, flush, target, renderer, cam, serverNow, get L() { return L; }, get world() { return world; } }; // handy in the console
