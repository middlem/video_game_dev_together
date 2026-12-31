// The employees: two soft blocks, stubby limbs, googly eyes, and a wardrobe of bad decisions.
import * as THREE from 'three';
import { ROLES, WARDROBE, cleanLook } from '../shared.js';
import { mat, mesh, box, cyl, ball, canvasTex, wrap, softBox } from './world.js';

const INK = '#1d1a26', ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), PI = Math.PI;
const outline = (m, s = 1.05) => { const o = new THREE.Mesh(m.geometry, ink); o.scale.setScalar(s); m.add(o); return m; };
const cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n), torus = (r, t, a = PI * 2) => new THREE.TorusGeometry(r, t, 8, 24, a);
const at = (geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const m = mesh(geo, c, x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s); return m; };
const G = (...k) => { const g = new THREE.Group(); if (k.length) g.add(...k); return g; }, two = f => [-1, 1].map(f), orb = new THREE.SphereGeometry(1, 18, 14);
const blob = (c, x, y, z, a, b, d, rz = 0) => at(orb, c, x, y, z, 0, 0, rz, [a, b, d]);
// curved row of blobs, used for most mustaches
const swoop = (c, y, w, thick, curl, n = 7) => G(...two(s => G(...Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return blob(c, s * (.03 + t * w), y - Math.sin(t * PI * .8) * thick * .8 + t * t * curl, .47 - t * t * .1, thick * (1.15 - t * .8), thick * (1.05 - t * .75), thick * .7); }))));

// Tapered hair tube through a list of [x, y, z] points, mirrored left and right. fat(t) is its thickness from middle to tip.
const hair = (c, pts, fat) => G(...two(s => {
  const path = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), N = 44, R = 10, g = new THREE.TubeGeometry(path, N, 1, R), p = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { path.getPointAt(i / N, o); for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(i === N ? .001 : fat(i / N)).add(o); p.setXYZ(k, v.x, v.y, v.z); } }
  return mesh(g, c);
}));
const curl = (cx, cy, r0, r1, turns, z, n = 14) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = -PI / 2 + t * turns * PI * 2, r = r0 + (r1 - r0) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; });
// Head space: about 1 wide, top at y = .45, front of the face at z = .45
const WORK = {
  dev: () => G(mesh(softBox(1.1, .4, .98, .19), '#1f9c93', 0, .42, -.02), at(softBox(.74, .08, .42, .04), '#17766f', .06, .34, -.62, -.1), blob('#ffd23f', 0, .63, 0, .08, .05, .08)),
  producer: () => G(mesh(softBox(.86, .42, .8, .14), '#e8483f', 0, .62, 0), cyl(.74, .74, .08, '#e8483f', 0, .44, 0, 24), box(.88, .12, .82, '#ffe066', 0, .54, 0)),
  programmer: () => G(mesh(softBox(1.1, .46, .98, .2), '#3f7de8', 0, .42, -.02), mesh(softBox(1.16, .2, 1.04, .09), '#2f5fb8', 0, .3, -.02), ball(.15, '#fffaf0', 0, .74, 0)),
  artist: () => G(at(softBox(1.24, .3, 1.1, .14), '#e85fae', .1, .52, -.02, 0, 0, -.16), cyl(.05, .05, .18, '#e85fae', .14, .72, 0)),
  sound: () => G(at(torus(.58, .08, PI), INK, 0, .02, 0), ...two(s => mesh(softBox(.26, .5, .5, .11), '#8a5be0', s * .59, 0, 0))),
  pr: () => G(at(softBox(1.08, .5, .98, .22), '#2a1f2d', 0, .5, .06, -.18), blob('#2a1f2d', .1, .72, .4, .4, .2, .22)),
  qa: () => { const p = box(.9, .05, .16, '#ffe066', 0, .84, 0), g = G(mesh(softBox(1.1, .42, .96, .2), '#35a853', 0, .42, -.02), mesh(softBox(.8, .08, .5, .04), '#35a853', 0, .32, .62), cyl(.03, .03, .22, INK, 0, .72, 0), p); g.prop = p; return g; },
};
const HATS = [null, () => G(),
  () => G(cyl(.42, .38, .85, INK, 0, .88, 0, 22), cyl(.68, .68, .07, INK, 0, .46, 0, 24), cyl(.4, .4, .14, '#e8483f', 0, .58, 0, 22)),
  () => G(at(cone(.42, 1.15, 22), '#ff6a1f', 0, 1.02, 0), cyl(.27, .34, .2, '#fffaf0', 0, .92, 0, 22), mesh(softBox(1, .1, 1, .04), '#ff6a1f', 0, .46, 0)),
  () => G(blob('#a0622d', 0, .62, 0, .42, .34, .46), blob('#a0622d', 0, .46, 0, .72, .06, .6), ...two(s => at(softBox(.12, .36, .9, .05), '#a0622d', s * .72, .58, 0, 0, 0, -s * .5)), cyl(.44, .44, .08, '#5a3520', 0, .53, 0, 22)),
  () => G(cyl(.46, .44, .4, '#fffaf0', 0, .58, 0, 20), blob('#fffaf0', -.25, .92, .1, .36, .3, .36), blob('#fffaf0', .28, .95, .05, .36, .32, .36), blob('#fffaf0', 0, .95, -.2, .38, .34, .36), blob('#fffaf0', .02, 1.02, .16, .32, .28, .3)),
  () => G(at(cone(.36, .95, 20), '#ff8fc0', 0, .9, 0, 0, 0, -.12), at(torus(.27, .04), '#ffe066', .03, .7, 0, PI / 2), at(torus(.16, .04), '#45c9d6', .05, .98, 0, PI / 2), ball(.13, '#ffe066', .06, 1.4, 0)),
  () => G(blob('#fffdf6', 0, .48, 0, .64, .07, .56), blob('#fffdf6', .46, .4, .3, .26, .06, .24), blob('#fffdf6', -.4, .42, -.3, .28, .06, .26), blob('#ffb11f', .05, .56, .05, .25, .17, .25)),
  () => G(at(new THREE.SphereGeometry(.42, 20, 10, 0, PI * 2, 0, PI / 2), '#d4452f', 0, .42, 0), cyl(.05, .05, 1, '#c99a5b', 0, 1.3, 0), ball(.07, '#c99a5b', 0, 1.8, 0)),
  () => G(cyl(.4, .78, .8, '#ffe9b0', 0, .62, 0, 22), at(torus(.78, .04), '#e8483f', 0, .22, 0, PI / 2), at(torus(.4, .04), '#e8483f', 0, 1.02, 0, PI / 2), cyl(.02, .02, .5, INK, .5, .02, .45), ball(.05, INK, .5, -.24, .45)),
  () => G(at(new THREE.SphereGeometry(.56, 20, 10, 0, PI * 2, 0, PI / 2), '#8d93a8', 0, .28, 0), at(torus(.56, .07), '#c99a5b', 0, .3, 0, PI / 2), ...two(s => at(cone(.15, .5), '#fff4e0', s * .68, .6, 0, 0, 0, -s * .5)), ...two(s => at(cone(.09, .35), '#fff4e0', s * .8, .95, 0, 0, 0, s * .12))),
  () => G(cyl(.46, .42, .26, '#ffd23f', 0, .56, 0, 20), ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * PI * 2; return G(at(cone(.13, .3, 8), '#ffd23f', Math.sin(a) * .4, .82, Math.cos(a) * .4), ball(.06, ['#e8483f', '#4d8df5', '#4cc26a'][i % 3], Math.sin(a) * .4, .99, Math.cos(a) * .4)); })),
  () => G(at(softBox(1.08, .26, .9, .12), '#8a4b2a', .1, .5, 0, 0, .15, -.12), at(softBox(.5, .16, .3, .07), '#a55c34', -.2, .56, .42, .3, 0, .3)),
  () => G(...Array.from({ length: 6 }, (_, i) => at(cone(.16, .62 - Math.abs(i - 2) * .06, 8), ['#ff4fa3', '#45c9d6'][i % 2], 0, .72 - Math.abs(i - 2) * .05, .38 - i * .19, .3 - i * .22))),
  () => G(at(orb, '#5aa9c9', 0, .66, .04, 0, .5, 0, [.72, .26, .24]), at(cone(.26, .36, 4), '#3f86a8', .72, .68, -.36, 0, .5, PI / 2), ball(.09, '#fff', -.4, .74, .42), ball(.045, INK, -.42, .75, .5), blob('#ff8fc0', -.6, .62, .4, .07, .05, .07)),
  () => G(at(new THREE.CylinderGeometry(.72, .72, .1, 3), '#ffc93f', 0, .52, .05, .12, PI), ...[[0, -.2], [.2, -.12], [-.18, -.05], [.02, .22]].map(([x, z]) => at(new THREE.CylinderGeometry(.11, .11, .04, 14), '#d8392c', x, .6 - z * .12, z + .05, .12)), at(softBox(1.3, .18, .18, .08), '#c9823c', 0, .56, -.34)),
];
const FACES = [() => G(), () => { const g = swoop('#5a3520', -.17, .4, .085, .1, 9); g.add(...two(s => at(torus(.1, .032, PI * 1.5), '#5a3520', s * .43, -.03, .42, 0, 0, s > 0 ? -PI / 2 : 0))); return g; },
  () => G(...two(s => blob('#8d8a96', s * .15, -.22, .47, .2, .2, .12, s * .35)), ...two(s => blob('#8d8a96', s * .28, -.34, .42, .1, .16, .1, s * .2))),
  () => swoop(INK, -.13, .24, .03, -.02), () => G(mesh(softBox(.52, .17, .14, .06), '#7a4522', 0, -.14, .47)),
  () => G(mesh(softBox(.24, .3, .16, .07), INK, 0, -.42, .42), swoop(INK, -.14, .18, .035, -.14)),
  () => G(at(cone(.4, 1.15, 14), '#f3f0ea', 0, -.72, .4, PI + .15, 0, 0, [1, 1, .5]), swoop('#ffffff', -.14, .34, .1, -.1)),
  () => G(...two(s => G(mesh(softBox(.14, .5, .4, .06), '#c9612f', s * .5, -.16, .14), at(softBox(.3, .16, .14, .06), '#c9612f', s * .36, -.33, .42)))),
  () => G(blob('#ff9d86', 0, -.04, .56, .2, .18, .2), swoop(INK, -.22, .1, .035, 0, 4)), () => G(ball(.17, '#ff2d2d', 0, -.05, .56)),
  () => G(cyl(.2, .2, .06, '#45c9d6', 0, -.22, .5).rotateX(PI / 2), at(torus(.11, .03), '#ffe066', 0, -.27, .6, .4), ball(.07, '#ffe066', 0, -.22, .55)),
  () => G(swoop('#ffffff', -.13, .2, .055, .04), blob('#ffffff', .1, -.3, .45, .04, .1, .03)),
  () => hair('#7a4522', [[0, -.08, .5], [.22, -.2, .56], [.5, -.27, .54], ...curl(.86, .1, .36, .1, 1.15, .5)], t => t < .3 ? .15 + t * .27 : .231 * (1 - (t - .3) / .7 * .8)),
  () => hair('#e0a83f', [[0, -.13, .49], [.18, -.13, .5], [.29, -.2, .48], [.31, -.4, .46], [.31, -.62, .45]], t => .085 + .035 * t),
  () => hair(INK, [[0, -.12, .48], [.2, -.14, .5], [.33, -.3, .5], [.36, -.7, .5], [.33, -1.15, .52], [.38, -1.4, .52]], t => .055 * (1 - t * .6)),
  () => hair(INK, [[0, -.14, .48], [.22, -.17, .5], [.5, -.08, .48], [.72, .14, .46], ...curl(.72, .38, .17, .05, 1.3, .46).slice(3)], t => .06 * (1 - t * .7)),
  () => G(hair('#c9612f', [[0, -.06, .5], [.2, -.09, .52], [.44, -.02, .46]], t => .085 * (1 - t * .7)), hair('#8a3d1a', [[0, -.2, .5], [.28, -.24, .52], [.62, -.12, .42]], t => .1 * (1 - t * .7))),
  () => G(mesh(softBox(.9, .12, .2, .05), '#c9823c', 0, -.08, .5), ...Array.from({ length: 9 }, (_, i) => at(softBox(.085, .3 + (i % 2) * .05, .14, .03), i % 2 ? '#e0b04a' : '#cf9a35', (i - 4) * .1, -.25, .5, 0, 0, (i - 4) * .04))),
  () => G(...['#e8483f', '#ff9a2e', '#ffd23f', '#4cc26a', '#4d8df5', '#b07cf0'].map((c, i) => hair(c, [[0, -.02 - i * .045, .5], [.25, -.04 - i * .05, .53], [.52, .02 - i * .055, .47], [.7, .14 - i * .06, .4]], () => .032))),
  () => G(blob('#ff8fc0', 0, -.1, .5, .08, .055, .06), ...[-1, 0, 1].map(k => hair('#fffaf0', [[.1, -.14 + k * .03, .49], [.45, -.13 + k * .09, .52], [.85, -.15 + k * .17, .46]], t => .022 * (1 - t * .5)))),
  () => G(...two(s => G(blob('#a0562d', s * .17, -.16, .5, .17, .11, .12, s * -.2), blob('#c4743f', s * .45, -.08, .44, .2, .14, .13, s * .7), ball(.09, '#a0562d', s * .06, -.1, .58), ball(.022, INK, s * .06, -.08, .665), at(cone(.03, .08, 6), '#a0562d', s * .09, .01, .57)))),
];
const TAU = '#ffd23f';
const OUTFITS = [c => G(mesh(softBox(.42, .12, .08, .04), '#fffaf0', 0, .28, .35), at(softBox(.17, .46, .06, .03), c, 0, 0, .37)), () => G(),
  () => G(...two(s => at(cone(.16, .28, 4), '#e8483f', s * .16, .28, .38, 0, 0, s * PI / 2)), ball(.08, '#b8322b', 0, .28, .4)),
  () => { const m = at(softBox(1, 1.15, .06, .03), '#e8483f', 0, -.12, -.44, .16); const g = G(m, at(softBox(1, .14, .82, .06), '#ffe066', 0, .4, 0)); g.flap = m; return g; },
  () => G(mesh(softBox(1.02, .22, .84, .1), '#4cc26a', 0, .38, 0), at(softBox(.22, .55, .1, .05), '#4cc26a', .22, .08, .4, 0, 0, .1), at(softBox(.23, .1, .11, .04), '#fffaf0', .2, -.04, .41, 0, 0, .1)),
  c => G(at(torus(.3, .05, PI), TAU, 0, .3, .38, 0, 0, PI), at(new THREE.CylinderGeometry(.17, .17, .06, 20), TAU, 0, -.06, .42, PI / 2)),
  () => G(at(torus(.62, .19), '#ffd23f', 0, -.16, 0, PI / 2), ball(.21, '#ffd23f', 0, .14, .72), at(cone(.09, .2, 10), '#ff7a1f', 0, .1, .95, PI / 2), ...two(s => ball(.035, INK, s * .1, .2, .88))),
  () => G(mesh(softBox(.74, .72, .07, .03), '#fffaf0', 0, -.06, .37), mesh(softBox(.96, .09, .74, .04), '#e8483f', 0, .02, 0), mesh(softBox(.34, .2, .06, .02), '#e8483f', 0, -.2, .41)),
  () => G(mesh(softBox(.72, .78, .36, .14), '#4d8df5', 0, .04, -.5), mesh(softBox(.46, .3, .14, .06), '#2f5fb8', 0, -.12, -.7), ...two(s => mesh(softBox(.12, .8, .74, .05), '#2f5fb8', s * .29, .06, 0))),
  () => G(mesh(softBox(1, .17, .78, .07), '#8a5a3b', 0, -.2, 0), mesh(softBox(.18, .18, .06, .02), TAU, 0, -.2, .41), at(softBox(.09, .42, .09, .03), '#c99a5b', .46, -.32, .22), mesh(softBox(.22, .13, .13, .04), '#8d93a8', .46, -.12, .22), mesh(softBox(.2, .22, .16, .05), '#5a3520', -.42, -.26, .26)),
  () => G(...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return at(orb, i % 2 ? '#ff8fc0' : '#ffc4de', Math.sin(a) * .54, -.26, Math.cos(a) * .46, 0, 0, 0, [.24, .1, .24]); })),
];

function eyes(kind, head, body) {
  const g = new THREE.Group(), pup = [], E = (x, y, r, pr = r * .5) => { const e = ball(r, '#fff', x, y, Math.max(.37, .48 - r)), p = ball(pr, INK, 0, 0, r * .66); e.add(p); g.add(e); pup.push([p, r]); return e; };
  const lid = (s, y, r, tilt, c = body) => g.add(at(softBox(r * 2.3, r * 1.1, r * 1.9, .05), c, s * .21, y, .4, 0, 0, tilt));
  switch (kind) {
    case 1: two(s => E(s * .17, .06, .075, .045)); break;
    case 2: two(s => { E(s * .21, .06, .18); lid(s, .17, .18, 0); g.add(at(torus(.17, .025, PI), '#6b5a7a', s * .21, 0, .45, 0, 0, PI)); }); break;
    case 3: two(s => { E(s * .21, .04, .18); g.add(at(softBox(.42, .13, .16, .05), INK, s * .2, .2, .47, 0, 0, s * .42)); }); break;
    case 4: g.add(...two(s => mesh(softBox(.42, .27, .1, .05), INK, s * .23, .07, .47)), box(.2, .06, .06, INK, 0, .13, .48), ...two(s => box(.05, .06, .5, INK, s * .51, .1, .22)), ...two(s => at(softBox(.05, .16, .02, .01), '#fffaf0', s * .23 - .08, .09, .53, 0, 0, -.5))); break;
    case 5: two(s => E(s * .21, .06, .18)); g.add(at(torus(.21, .035), TAU, .21, .06, .5), cyl(.012, .012, .5, TAU, .4, -.2, .47)); break;
    case 6: E(0, .08, .29, .14); break;
    case 7: two(s => E(s * .21, .06, .15)); g.add(...two(s => mesh(new THREE.BoxGeometry(.36, .26, .04), new THREE.MeshBasicMaterial({ color: s < 0 ? '#ff3b3b' : '#22c7ff', transparent: true, opacity: .72 }), s * .22, .07, .56)), box(.9, .06, .05, '#fffaf0', 0, .22, .57), box(.09, .3, .05, '#fffaf0', 0, .07, .57), ...two(s => box(.05, .3, .5, '#fffaf0', s * .45, .07, .33))); break;
    case 8: two(s => { E(s * .21, .05, .18); for (let i = -1; i < 2; i++) g.add(at(softBox(.045, .17, .045, .02), INK, s * .21 + i * .11, .25 - Math.abs(i) * .025, .47, .3, 0, -i * .45)); }); break;
    case 9: two(s => E(s * .21, .03, .17)); g.add(mesh(softBox(.82, .13, .16, .06), '#3a2620', 0, .24, .43)); break;
    case 10: E(-.22, .08, .24, .06); E(.24, .04, .12, .08); break;
    default: two(s => E(s * .21, .06, .19));
  }
  head.add(g); return [g, pup];
}

export class Avatar {
  constructor(scene, id, name, role, look) {
    this.id = id; this.scene = scene; this.t = Math.random() * 9; this.anim = 0; this.swing = 0; this.emote = null; this.tumble = 0; this.q = [new THREE.Vector2(), new THREE.Vector2()]; this.last = new THREE.Vector3(); this.name = name;
    const g = this.g = new THREE.Group(), b = this.body = new THREE.Group(); g.add(b); scene.add(g);
    const grad = mat('#fff').gradientMap, S = this.skin = new THREE.MeshToonMaterial({ gradientMap: grad }), D = this.shoe = new THREE.MeshToonMaterial({ gradientMap: grad });
    this.torso = outline(mesh(softBox(.92, .9, .72, .27), S, 0, .82, 0)); this.head = new THREE.Group(); this.head.position.y = 1.7; this.head.add(outline(mesh(softBox(1.04, .92, .9, .34), S)));
    this.mouth = mesh(softBox(.24, .07, .06, .025), '#6b2230', 0, -.26, .43); this.head.add(this.mouth);
    const limb = (x, y, foot) => { const j = new THREE.Group(); j.position.set(x, y, 0); j.add(mesh(softBox(.27, foot ? .4 : .5, .28, .12), S, 0, foot ? -.14 : -.19, 0), foot ? mesh(softBox(.34, .2, .46, .09), D, 0, -.34, .07) : mesh(softBox(.33, .31, .33, .14), S, 0, -.47, 0)); b.add(j); return j; };
    this.aL = limb(-.57, 1.12); this.aR = limb(.57, 1.12); this.lL = limb(-.23, .44, true); this.lR = limb(.23, .44, true);
    this.paper = cyl(.09, .09, .95, '#fffaf0', 0, -.6, .4); this.paper.rotation.x = 1.4; this.paper.visible = false; this.aR.add(this.paper);
    this.hand = new THREE.Group(); this.hand.position.set(0, .95, .85); b.add(this.hand, this.torso, this.head);
    const sprite = (y, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); s.position.y = y; s.renderOrder = o; g.add(s); return s; }; this.tag = sprite(3.15, 5); this.bubble = sprite(4, 6); this.bubble.visible = false;
    this.setLook(look, role);
  }
  setLook(look, role = this.role) {
    look = cleanLook(look); const k = look.join() + role; if (k === this.key) return; this.key = k; this.look = look;
    if (role !== this.role) this.drawTag(role); this.role = role; this.wear?.forEach(o => o.removeFromParent()); this.setPaint(this.painted);
    const hat = this.hat = look[1] ? HATS[look[1]]() : WORK[role](), face = FACES[look[2]](), fit = this.fit = OUTFITS[look[4]](ROLES[role].color), [eg, pup] = eyes(look[3], this.head, this.skin);
    this.beard = face; this.pup = pup; this.head.add(hat, face); this.torso.add(fit); this.wear = [hat, face, fit, eg]; this.g.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  }
  drawTag(role) {
    const t = canvasTex(320, 76, (g, w) => { g.font = '700 34px Figtree, sans-serif'; const n = this.name, tw = Math.min(250, g.measureText(n).width), x = (w - tw - 44) / 2; g.fillStyle = 'rgba(29,26,38,.82)'; g.beginPath(); g.roundRect(x - 12, 8, tw + 68, 56, 12); g.fill(); g.fillStyle = ROLES[role].color; g.beginPath(); g.arc(x + 14, 36, 12, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.fillText(n, x + 38, 48, 250); });
    this.tag.material.map?.dispose(); this.tag.material.map = t; this.tag.material.needsUpdate = true; this.tag.scale.set(2.1, .5, 1);
  }
  setPaint(c) { this.painted = c || null; this.skin.color.set(this.painted || WARDROBE.colour.list[this.look[0]]); this.shoe.color.copy(this.skin.color).multiplyScalar(.55); }
  say(text, big) {
    const t = canvasTex(512, 200, (g, w, h) => { g.font = `700 ${big ? 90 : 34}px Figtree, sans-serif`; g.textAlign = 'center'; const tw = Math.min(460, g.measureText(text).width), lines = big ? 1 : Math.min(4, Math.ceil(g.measureText(text).width / 420)), hh = lines * (big ? 100 : 40) + 28, y = h - hh - 18; g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect((w - tw) / 2 - 24, y, tw + 48, hh, 20); g.fill(); g.beginPath(); g.moveTo(w / 2 - 14, h - 20); g.lineTo(w / 2 + 14, h - 20); g.lineTo(w / 2, h - 2); g.fill(); g.fillStyle = INK; wrap(g, text, w / 2, y + (big ? 88 : 48), 440, 40, 4); });
    this.bubble.material.map?.dispose(); this.bubble.material.map = t; this.bubble.material.needsUpdate = true; this.bubble.scale.set(3.6, 1.4, 1); this.bubble.visible = true; this.bubT = 4 + text.length * .04; this.talk = Math.min(2.5, .4 + text.length * .05);
  }
  doSwing() { this.swing = 1; }
  doEmote(n) { this.emote = { n, t: 2.6 }; this.say(['Hi!', '♪ ♫', 'nooo', 'HA HA'][n], true); this.bubT = 2.2; }
  update(dt, holding) {
    this.t += dt; const t = this.t, a = this.anim, b = this.body, L = (o, x, z = 0, k = 14) => { o.rotation.x += (x - o.rotation.x) * Math.min(1, dt * k); o.rotation.z += (z - o.rotation.z) * Math.min(1, dt * k); };
    const v = this.g.position.clone().sub(this.last).divideScalar(Math.max(dt, .001)); this.last.copy(this.g.position); const sp = Math.hypot(v.x, v.z);
    let tilt = 0, y = 0, roll = 0; const walk = Math.sin(t * 13);
    if (a === 3) { this.tumble += dt * Math.min(12, v.length() * 1.4); tilt = -1.5; y = .28; L(this.aL, Math.sin(t * 17) * 1.6, -1.2); L(this.aR, Math.cos(t * 15) * 1.6, 1.2); L(this.lL, Math.sin(t * 13), -.3); L(this.lR, -Math.sin(t * 13), .3); }
    else {
      this.tumble = 0;
      if (a === 4) { tilt = 1.35; y = .35; L(this.aL, -3, 0, 25); L(this.aR, -3, 0, 25); L(this.lL, .1); L(this.lR, -.1); }
      else if (a === 2) { y = .12; L(this.lL, -1.5); L(this.lR, -1.5); L(this.aL, -1.15 + Math.sin(t * 22) * .15, .25); L(this.aR, -1.15 + Math.cos(t * 19) * .15, -.25); }
      else { const m = a === 1 ? 1 : 0; y = m * Math.abs(walk) * .13 + (m ? 0 : Math.sin(t * 2.4) * .015); roll = m * walk * .09; L(this.lL, walk * .9 * m); L(this.lR, -walk * .9 * m); L(this.aL, holding ? -1.3 : a === 5 ? -2.6 : -walk * .8 * m, holding ? .1 : a === 5 ? -.6 : -.14); L(this.aR, holding ? -1.3 : a === 5 ? -2.6 : walk * .8 * m, holding ? -.1 : a === 5 ? .6 : .14); tilt = m * .12; }
      if (this.emote) { const e = this.emote; e.t -= dt; if (e.t <= 0 || a === 2) this.emote = null; else if (e.n === 0) { this.aR.rotation.set(-2.8, 0, Math.sin(t * 14) * .5); } else if (e.n === 1) { y += Math.abs(Math.sin(t * 9)) * .3; b.rotation.y = Math.sin(t * 9) * 1.2; this.aL.rotation.x = Math.sin(t * 9) * 2.6; this.aR.rotation.x = -Math.sin(t * 9) * 2.6; } else if (e.n === 2) { this.aL.rotation.x = this.aR.rotation.x = -2.3; tilt = .4; } else { tilt = -.25 + Math.sin(t * 20) * .1; this.aL.rotation.x = -1.2; } }
    }
    if (!this.emote || this.emote.n !== 1) b.rotation.y = a === 3 ? this.tumble : b.rotation.y * .8;
    b.rotation.x += (tilt - b.rotation.x) * Math.min(1, dt * 12); b.rotation.z += (roll - b.rotation.z) * Math.min(1, dt * 14); b.position.y += (y - b.position.y) * Math.min(1, dt * 14);
    if (this.swing > 0) { this.swing -= dt * 3.2; const s = Math.max(0, this.swing); this.aR.rotation.x = -2.9 + (1 - s) * 2.6; this.paper.visible = true; } else this.paper.visible = false;
    // pupils lag behind motion
    const cy = Math.cos(this.g.rotation.y), sy = Math.sin(this.g.rotation.y), side = v.x * cy - v.z * sy, c = THREE.MathUtils.clamp;
    this.pup.forEach(([p, r], i) => { const q = this.q[i], tx = c(-side * .07 + (a === 3 ? Math.sin(t * 20 + i * 2) * .45 : Math.sin(t * .7 + i * .4) * .1), -.42, .42), ty = c(-v.y * .07 - .06 + (a === 3 ? Math.cos(t * 17 + i) * .45 : 0), -.42, .42); q.x += (tx - q.x) * Math.min(1, dt * 9); q.y += (ty - q.y) * Math.min(1, dt * 9); p.position.set(q.x * r, q.y * r, r * .62); });
    this.talk = Math.max(0, (this.talk || 0) - dt); const open = this.voiceLevel > .03 ? Math.min(4, 1 + this.voiceLevel * 18) : this.talk ? 1 + Math.abs(Math.sin(t * 24)) * 2.4 : a === 3 ? 3 : 1; this.mouth.scale.y += (open - this.mouth.scale.y) * .4;
    this.head.rotation.x = this.talk ? Math.sin(t * 24) * .05 : 0; this.hat.position.y = Math.max(0, Math.min(.35, -v.y * .04)) + (a === 1 ? Math.abs(walk) * .05 : 0);
    { const w = this.wob ||= { p: 0, v: 0 }, by = b.position.y + this.g.position.y; w.v += (-(by - (this.lastY ?? by)) * 9 / Math.max(dt, .008) * .12 - w.p * 220 - w.v * 9) * Math.min(dt, .03); w.p = c(w.p + w.v * Math.min(dt, .03), -.25, .25); this.lastY = by; this.beard.scale.y = 1 + w.p; this.beard.rotation.z = a === 1 ? walk * .07 : a === 3 ? Math.sin(t * 16) * .2 : this.beard.rotation.z * .85; }
    if (this.fit.flap) this.fit.flap.rotation.x = .16 + Math.min(1.1, sp * .13) + Math.sin(t * 9) * .05; if (this.hat.prop) this.hat.prop.rotation.y += dt * (3 + v.length() * 4);
    if (this.bubble.visible && (this.bubT -= dt) < 0) this.bubble.visible = false;
  }
  dispose() { this.scene.remove(this.g); this.skin.dispose(); this.shoe.dispose(); this.tag.material.map?.dispose(); this.bubble.material.map?.dispose(); }
}
