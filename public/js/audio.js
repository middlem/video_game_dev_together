// Every sound is synthesised, including the elevator music.
const BUZZ = .17;          // how loud the lights are in the secret level
let hum = null, hush = false, ctx, master, musicBus, noiseBuf, musicOn = true, tempo = 1, vol = .7;
export const audio = {
  start() {
    if (ctx) return ctx.resume(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
    master = ctx.createGain(); master.gain.value = vol; const c = ctx.createDynamicsCompressor(); master.connect(c).connect(ctx.destination); musicBus = ctx.createGain(); musicBus.gain.value = musicOn && !hush ? .2 : 0; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ctx.currentTime + .1; setInterval(muzak, 90);
  },
  get ctx() { return ctx; }, volume(v) { vol = v; if (master) master.gain.value = v; },
  // The lights in the secret level. The music stops while they buzz
  hum(on) { hush = on; if (musicBus) musicBus.gain.value = musicOn && !hush ? .2 : 0; if (hum) { hum.stop(); hum = null; } if (!on || !ctx) return; const g = ctx.createGain(), a = [[120, .05], [240, .022], [361, .009]].map(([f, v]) => { const o = ctx.createOscillator(), k = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; k.gain.value = v * BUZZ; o.connect(k).connect(g); o.start(); return o; }); g.connect(master); hum = { g, stop() { a.forEach(o => o.stop()); g.disconnect(); } }; },
  // The buzz drops out with the lights, and crackles as they go
  buzz(v) { if (!hum || hum.v === v) return; if (v < (hum.v ?? 1) && v > 0) noise(.05, .05, 3200, 'highpass'); hum.v = v; hum.g.gain.setTargetAtTime(v, ctx.currentTime, .02); },
  toggleMusic() { musicOn = !musicOn; if (musicBus) musicBus.gain.value = musicOn && !hush ? .2 : 0; return musicOn; }, tempo(t) { tempo = t; },
  play(name, v = 1, p = 1) { if (ctx && FX[name] && v > .02) FX[name](Math.min(1, v), p); },
  // A mouth noise that goes on until you call the returned function
  sustain(lane) {
    if (!ctx) return () => {}; const o = ctx.createOscillator(), w = ctx.createOscillator(), wg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), [type, hz, wob, rate, lp, v] = [['sawtooth', 84, 14, 23, 420, .38], ['sine', 330, 130, 7, 3000, .26], ['sawtooth', 620, 95, 6, 1500, .16], ['square', 880, 240, 15, 2200, .08]][lane];
    o.type = type; o.frequency.value = hz; w.frequency.value = rate; wg.gain.value = wob; f.type = 'lowpass'; f.Q.value = 6; f.frequency.value = lp; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(v, ctx.currentTime + .02); w.connect(wg).connect(o.frequency); o.connect(f).connect(g).connect(master); o.start(); w.start();
    let on = true; return () => { if (!on) return; on = false; const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); o.frequency.setTargetAtTime(hz * .6, t, .05); o.stop(t + .25); w.stop(t + .25); };
  },
  // A held voice whose pitch you can bend while it plays
  glide() { if (!ctx) return null; const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.Q.value = 7; f.frequency.value = 900; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.15, ctx.currentTime + .04); o.connect(f).connect(g).connect(master); o.start(); return { set(hz) { o.frequency.setTargetAtTime(hz * (1 + Math.sin(ctx.currentTime * 34) * .02), ctx.currentTime, .03); f.frequency.setTargetAtTime(500 + hz * 1.6, ctx.currentTime, .03); }, stop() { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); o.stop(t + .2); } }; },
  // One piano key. sour: the wrong one
  piano(n, sour) { if (!ctx) return; const f = 261.63 * 2 ** (n / 12); tone('triangle', f, f, .55, .34); tone('sine', f * 2, f * 2, .3, .1); if (sour) tone('triangle', f * 1.06, f * 1.05, .4, .22); },
  // A crowd shouting one word
  hey(i) { if (!ctx) return; const f = [196, 220, 196, 247][i % 4]; for (const d of [1, 1.01, 1.5, .5]) tone('sawtooth', f * d * 1.12, f * d, .2, .07, Math.random() * .02, 1100); noise(.12, .16, 900); },
  mouth(lane) { if (ctx) MOUTH[lane](); },
  gibber(id, n) { if (!ctx) return; const b = 140 + (id * 53) % 260; for (let i = 0; i < Math.min(14, n / 3); i++) tone('sawtooth', b * (1 + Math.random() * .7), b * (.8 + Math.random() * .6), .08, .07, i * .085, 900 + Math.random() * 900); },
};
function tone(type, f0, f1, dur, v, at = 0, lp = 0, bus = master) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); let n = o; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6; f.frequency.value = lp; n.connect(f); n = f; } n.connect(g).connect(bus); o.start(t); o.stop(t + dur + .03);
}
function noise(dur, v, freq, type = 'bandpass', at = 0, q = 1) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur); }
const FX = {
  zap: v => { for (let i = 0; i < 4; i++) noise(.04, .4 * v, 2600, 'highpass', i * .07); tone('sawtooth', 110, 90, .3, .16 * v, 0, 900); },
  grin: v => { tone('sine', 520, 500, .9, .1 * v); tone('sine', 551, 530, .9, .1 * v, .05); },
  whisper: (v = 1, p = 1) => { noise(.22, .16 * v, 1900 * p, 'bandpass', 0, 5); tone('sine', 300 * p, 340 * p, .22, .05 * v); },
  grinned: () => { [784, 659, 523, 392].forEach((f, i) => tone('triangle', f, f * .97, .2, .2, i * .1)); noise(.4, .3, 600, 'lowpass', .1); },
  plop: v => { tone('sine', 240, 70, .25, .5 * v); noise(.45, .5 * v, 900, 'lowpass', .04); tone('sine', 300, 620, .12, .2 * v, .35); tone('sine', 380, 760, .1, .16 * v, .5); },
  burn: v => { noise(.9, .5 * v, 3200, 'highpass'); tone('sine', 500, 90, .5, .3 * v); },
  boing: (v = 1) => { for (let i = 0; i < 4; i++) tone('triangle', 180 + i * 90, 420 + i * 120, .11, .28 * v, i * .08); },
  punch: v => { noise(.09, .5 * v, 500, 'lowpass'); tone('triangle', 160, 420, .16, .3 * v); },
  bonk: v => { tone('sine', 420, 110, .22, .5 * v); tone('triangle', 900, 300, .07, .3 * v); noise(.06, .4 * v, 1800); }, swing: v => noise(.14, .18 * v, 900, 'bandpass', 0, 2),
  squish: v => { noise(.16, .5 * v, 500, 'lowpass', 0, 8); tone('sine', 300, 700, .1, .25 * v, .05); }, hit: v => tone('square', 700, 300, .07, .15 * v),
  splash: v => { noise(.35, .4 * v, 1200); tone('triangle', 1400, 1800, .06, .15 * v); }, thud: v => { tone('sine', 130, 50, .16, .5 * v); noise(.05, .2 * v, 300, 'lowpass'); }, throw: v => tone('triangle', 260, 620, .16, .15 * v),
  type: () => { noise(.025, .12, 2600 + Math.random() * 1500); }, wrong: v => { tone('sawtooth', 190, 120, .16, .16 * v); }, good: v => { tone('triangle', 660, 660, .09, .2 * v); tone('triangle', 990, 990, .16, .2 * v, .08); }, tick: () => tone('square', 900, 900, .03, .05),
  coin: () => { for (let i = 0; i < 3; i++) tone('square', 900 + i * 300, 900 + i * 300, .09, .07, i * .06); }, pour: v => noise(.7, .2 * v, 700, 'bandpass', 0, 3), sip: v => { for (let i = 0; i < 4; i++) tone('sine', 400 + i * 80, 700 + i * 90, .07, .2 * v, i * .08); },
  jump: v => tone('sine', 240, 480, .13, .12 * v), honk: v => { tone('sawtooth', 330, 280, .2, .3 * v, 0, 1300); tone('sawtooth', 300, 240, .22, .3 * v, .22, 1200); }, spray: v => noise(.3, .3 * v, 3200, 'highpass'),
  horn: v => { for (const f of [466, 470, 587, 592]) { tone('sawtooth', f, f * .98, .8, .13 * v, 0, 2600); } for (let i = 0; i < 3; i++) tone('sawtooth', 466, 460, .1, .1 * v, .85 + i * .13, 2600); },
  mega: v => { for (let i = 0; i < 5; i++) tone('square', 200 + Math.random() * 180, 170, .13, .16 * v, i * .14, 1500); }, duck: v => { tone('sawtooth', 700, 1100, .1, .16 * v, 0, 2400); tone('sawtooth', 1000, 500, .14, .16 * v, .12, 2000); }, splat: v => { noise(.25, .5 * v, 380, 'lowpass', 0, 5); }, news: v => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, .12, .08 * v, i * .09, 2600)), dive: v => tone('sine', 500, 160, .4, .2 * v),
  ding: v => { tone('sine', 1320, 1318, .5, .22 * (v || 1)); tone('sine', 1760, 1758, .6, .16 * (v || 1), .11); }, clunk: v => { tone('triangle', 240, 120, .09, .4 * v); noise(.04, .25 * v, 900); }, boxed: v => { noise(.12, .3 * v, 700); tone('triangle', 320, 640, .14, .2 * v, .08); }, catch: v => tone('triangle', 500, 900, .1, .25 * v),
  // a squeaky headbutt, a boing, then a tiny giggle
  bugbump: (v, p = 1) => { tone('square', 620 * p, 1500 * p, .07, .13 * v, 0, 3600); tone('sine', 210 * p, 760 * p, .16, .4 * v, .05); tone('sine', 760 * p, 260 * p, .15, .22 * v, .2); for (let i = 0; i < 4; i++) tone('square', (1250 - i * 90 + (i % 2) * 240) * p, (1500 - i * 90) * p, .055, .075 * v, .4 + i * .085, 3800); },
  bugloot: (v, p = 1) => { for (let i = 0; i < 3; i++) tone('square', (520 + i * 210) * p, (760 + i * 230) * p, .06, .09 * v, i * .075, 3200); },
  bugmad: (v, p = 1) => { tone('square', 340 * p, 980 * p, .16, .09 * v, 0, 2600); tone('square', 980 * p, 1250 * p, .07, .09 * v, .17, 3000); },
  cough: () => { for (const t of [0, .17]) { noise(.11, .5, 620, 'bandpass', t, 1.4); tone('sawtooth', 210, 120, .1, .2, t, 800); } },
  crash: v => { tone('sawtooth', 900, 60, .55, .26 * v, 0, 2600); noise(.35, .4 * v, 700); tone('square', 98, 96, .5, .18 * v, .45, 900); tone('square', 92, 90, .6, .18 * v, .45, 900); },
  ratchet: v => { for (let i = 0; i < 4; i++) { noise(.025, .3 * v, 3200, 'bandpass', i * .055, 3); tone('square', 1500, 1200, .02, .06 * v, i * .055); } },
  compile: v => { for (let i = 0; i < 9; i++) tone('square', 300 + Math.random() * 900, 300 + Math.random() * 900, .045, .05 * v, i * .06, 2400); },
  ready: v => { tone('triangle', 784, 784, .1, .22 * v); tone('triangle', 1175, 1175, .26, .22 * v, .1); },
  blob: (v, p = 1) => { tone('sine', 150 * p, 420 * p, .09, .34 * v); tone('sine', 420 * p, 190 * p, .13, .24 * v, .08); noise(.05, .12 * v, 500, 'lowpass', 0, 5); },
  alarm: () => { for (let i = 0; i < 4; i++) tone('square', i % 2 ? 620 : 820, i % 2 ? 620 : 820, .2, .1, i * .22, 2400); }, relief: () => [523, 659, 880].forEach((f, i) => tone('triangle', f, f, .2, .16, i * .1)), slam: () => { tone('sine', 110, 38, .5, .7); noise(.18, .35, 400, 'lowpass'); },
  drum: () => { for (let i = 0; i < 18; i++) noise(.05, .06 + i * .012, 1500, 'bandpass', i * .055); }, fanfare: () => [392, 523, 659, 784, 1047].forEach((f, i) => { tone('sawtooth', f, f, .3 + (i === 4 ? .7 : 0), .1, i * .13, 2600); tone('sawtooth', f * 1.26, f * 1.26, .3 + (i === 4 ? .7 : 0), .06, i * .13, 2200); }), sad: () => [392, 370, 349, 330].forEach((f, i) => tone('sawtooth', f, i === 3 ? f * .85 : f, i === 3 ? 1.1 : .32, .15, i * .36, 900)),
};
const MOUTH = [
  () => tone('sawtooth', 95 + Math.random() * 20, 62, .28, .4, 0, 420), // burp
  () => { tone('sine', 170, 640, .22, .32); tone('sine', 640, 220, .2, .16, .16); }, // boing
  () => { tone('sawtooth', 480, 880, .13, .2, 0, 1500); tone('sawtooth', 880, 380, .26, .2, .12, 1300); }, // meow
  () => { noise(.05, .5, 900, 'bandpass', 0, 3); tone('square', 1500, 180, .22, .12, .02, 2600); }, // pew
];
// Bossa-ish elevator loop
let next = 0, step = 0; const CH = [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 58, 62]], MEL = [72, 0, 76, 74, 0, 72, 69, 0, 0, 69, 72, 0, 74, 0, 0, 0, 70, 0, 74, 77, 0, 74, 70, 0, 0, 67, 70, 0, 72, 0, 64, 0], hz = m => 440 * 2 ** ((m - 69) / 12);
function muzak() {
  if (ctx.state !== 'running') return; if (next < ctx.currentTime - .5) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .22) {
    const at = next - ctx.currentTime, c = CH[Math.floor(step / 8) % 4], s = step % 8;
    if (musicOn) { if (s === 0 || s === 5) tone('sine', hz(c[0] - 12), hz(c[0] - 12), .34, .8, at, 0, musicBus); if ([0, 3, 6].includes(s)) c.slice(1).forEach(n => tone('triangle', hz(n), hz(n), .16, .26, at, 0, musicBus)); const m = MEL[step % 32]; if (m && Math.floor(step / 64) % 3 !== 2) tone('sine', hz(m), hz(m) * 1.004, .3, .42, at, 0, musicBus); if (s % 2) tone('square', 6000, 5000, .02, .05, at, 0, musicBus); }
    next += .19 / tempo; step++;
  }
}
