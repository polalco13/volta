// The people of the Festa Major: whoever dances, plays, carries fire or only watches. They borrow the bodies of the street through the crowd of Cal Figarot (figarot-people.js) and get here what the feast wears.
// Clothes after photographs on Wikimedia Commons (links in docs/CITIES.md): devils in sackcloth with a hood, two red horns, a painted cape and a fork on a pole of red and black; stick dancers in white with a red or blue sash and a short red skirt with a gold hem; those round the dragon in shirt, black trousers and a flat cap; everybody with the red kerchief with white spots. Nobody is a real person; faces and places are drawn by lot.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H, aloof } from '../land.js'; import { CAST, palette } from '../people/cast.js'; import { NB } from '../people/pose.js'; import { Colla, rnd, spots, GREEN } from './figarot-people.js'; import { gralla, timbal, watch } from './figarot-poses.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, c = new THREE.Color(), lin = (h, k = 1) => { c.set(h); return [c.r * k, c.g * k, c.b * k]; }, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SACK = 0xb08a50, WHITE = 0xf0ede4, SASH = { black: 1, red: 2, blue: 3, sack: 4 };
const MEN = ['office_man', 'chore_man', 'dad', 'polo_man', 'student_m', 'teen'], BOTH = ['office_man', 'linen_woman', 'chore_man', 'student_f', 'dad', 'student_m', 'polo_man', 'linen_woman'], TOWN = ['office_man', 'linen_woman', 'dress_woman', 'chore_man', 'student_f', 'old_man', 'dad', 'shopper_woman', 'polo_man', 'mum', 'old_woman', 'student_m', 'teen', 'tourist_man', 'tourist_woman', 'office_woman', 'biker_woman'];
/** What each of them puts on: top, low and shoes as colours, the sash by name, what is worn (thing, bone) and which bodies it fits. */
const DRESS = {
  bastoner: n => ({ top: WHITE, low: WHITE, shoes: WHITE, sash: n % 2 ? 'red' : 'blue', hat: n % 3 ? 'band' : null, wear: [['kilt', 0], ['bastoR', 13], ['bastoL', 9]], who: BOTH }),
  cercolet: n => ({ top: WHITE, low: n % 2 ? WHITE : 0x2c5a94, shoes: WHITE, sash: n % 2 ? 'red' : 'blue', hat: 'band', wear: [['arch', 3]], who: BOTH }),
  diable: () => ({ top: SACK, low: SACK, shoes: 0x3a2418, sash: 'sack', hat: 'hood', wear: [['cape', 3], ['forca', 13]], who: MEN }),
  tabaler: () => ({ top: SACK, low: SACK, shoes: 0x3a2418, sash: 'sack', hat: 'hood', wear: [['timbal', 0], ['stickR', 13], ['stickL', 9]], who: MEN }),
  carrier: () => ({ top: WHITE, low: 0x191a1d, shoes: 0x17181a, sash: 'black', hat: 'gorra', wear: [], who: MEN }),
  geganter: () => ({ top: WHITE, low: WHITE, shoes: WHITE, sash: 'red', hat: null, wear: [['neck', 4]], who: BOTH }),
  graller: () => ({ top: WHITE, low: 0xe2ddd0, shoes: 0x6b4a2c, sash: 'red', hat: null, wear: [['neck', 4], ['gralla', 5]], who: BOTH }),
  timbaler: () => ({ top: WHITE, low: 0xe2ddd0, shoes: 0x6b4a2c, sash: 'red', hat: null, wear: [['neck', 4], ['timbal', 0], ['stickR', 13], ['stickL', 9]], who: BOTH }),
  casteller: () => ({ top: GREEN, low: 0xe9e6dd, shoes: 0xd9d5ca, sash: 'black', hat: 'band', wear: [], who: BOTH }),
  nan: n => ({ top: [0x2d6a4a, 0xb3322c, 0x2f3e66, 0xd39a2c][n % 4], low: [0x2b2622, 0x2c4a80, 0x3a332b, 0x6d2347][n % 4], shoes: 0x2a2018, sash: 'red', hat: null, wear: [], who: MEN }),
  sile: () => ({ top: 0x3a0f0a, low: 0x1c0c0a, shoes: 0x120806, sash: 'black', hat: 'sile', wear: [['mane', 3], ['torxaR', 13], ['torxaL', 9]], who: ['student_m', 'office_man'] }),
  public: n => ({ plain: true, hat: rnd(n, 21) < .1 ? 'band' : null, wear: rnd(n, 22) < .62 ? [['neck', 4]] : [], who: TOWN }),
  fired: n => ({ plain: true, hat: rnd(n, 23) < .72 ? 'straw' : 'band', wear: [['neck', 4]], who: ['student_f', 'student_m', 'teen', 'chore_man', 'linen_woman', 'biker_woman', 'polo_man', 'dad'] }),
};
export class Folk extends Colla {
  constructor(G, scene, max = 200) {
    super(G, scene, max); this.W = NB * 3 + 14; const cam = G.camera; this.R = G; this.G = { camera: cam, get renderer() { return G.renderer; }, foot: { get lift() { return H(cam.position.x, cam.position.z); }, get pos() { return G.bike.pos; } } }; // out in the street the eye is counted from the street, the people from the sea
    // the sash takes the colour that stands in the last number of its row
    for (const [m, colour] of [[this.C.material, true], [this.C.customDepthMaterial, false]]) { if (!colour) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was(s, r); const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('festa: the shader of the people has changed near ' + a); s[k] = s[k].replace(a, () => b); }, V = 'varying vec4 vSash;'; for (const k of ['vertexShader', 'fragmentShader']) put(k, V, V + ' flat varying vec3 vSashC;'); put('vertexShader', 'vSash = vec4(y,', 'vSashC = sB.a < 1.5 ? vec3(.013, .013, .016) : sB.a < 2.5 ? vec3(.36, .018, .022) : sB.a < 3.5 ? vec3(.02, .055, .26) : vec3(.33, .2, .07); vSash = vec4(y,'); put('fragmentShader', 'diffuseColor.rgb = vec3(.013, .013, .016)', 'diffuseColor.rgb = vSashC'); }; m.customProgramCacheKey = () => key + '-festa'; }
    const mat = o => aloof(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o })), many = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.castShadow = false; scene.add(o); return o; }, both = { side: THREE.DoubleSide }, plain = mat({}), two = mat(both);
    for (const [k, n] of [['band', 90], ['timbal', 14], ['stickR', 14], ['stickL', 14], ['gralla', 14]]) { const o = this.hats[k]; o.removeFromParent(); this.hats[k] = many(o.geometry, o.material, n); o.dispose(); }
    Object.assign(this.hats, { neck: many(neck(), mat({ vertexColors: false, map: spots(), roughness: .85, ...both }), 110), hood: many(hood(), two, 26), cape: many(cape(), two, 20), forca: many(forca(), mat({ roughness: .55 }), 20), kilt: many(kilt(), two, 10), bastoR: many(basto(), plain, 10), bastoL: many(basto(), plain, 10), arch: many(arch(), plain, 10), gorra: many(gorra(), plain, 8), straw: many(straw(), two, 40), sile: many(sile(), mat({ roughness: .6, ...both }), 1), mane: many(mane(), mat({ roughness: .9, ...both }), 1), torxaR: many(torxa(), plain, 1), torxaL: many(torxa(), plain, 1) });
  }
  /** Lets the graphics card see everything once before it is needed. */
  async ready() { const F = this.R.firsts, S = this.R.scene; await F.ready(this.C, S); for (const k in this.hats) await F.ready(this.hats[k], S); this.hide(); return this; }
  /** Somebody of the feast. o: as in Colla.add, with as: a name of DRESS, and x, z in the street; y is found. */
  add(o) {
    const row = this.free.pop(); if (row === undefined) return null; const n = o.n ?? (this.count = (this.count || 0) + 1), D = DRESS[o.as || 'public'](n), L = D.who.filter(k => this.B[k]), id = o.who && this.B[o.who] ? o.who : L[Math.floor(rnd(n, 3) * L.length)], b = this.B[id], K = b.H / 1.75, sets = CAST[id].pal, own = sets[Math.floor(rnd(n, 4) * sets.length)];
    const pal = palette(id, own, Math.floor(rnd(n, 5) * 997)), slot = (i, h, k = 1) => pal.splice(i * 4, 4, ...lin(h, k), 2.92), shade = .92 + .14 * rnd(n, 6); if (!D.plain) { slot(3, D.top, shade); slot(4, 'jacket' in own && 'top' in own ? D.top : D.low, shade); if ('jacket' in own && !('top' in own)) slot(4, D.top, shade); slot(5, D.low, shade); for (const i of [7, 8]) pal[i * 4 + 3] = -1; slot(6, D.shoes); }
    pal.splice(40, 4, D.plain ? 0 : 1, b.J[0][1] + .055 * K, .12 * K, SASH[D.sash] || 1); this.C.colours(row, pal);
    const p = { seed: rnd(n, 9) * 10, t: rnd(n, 10) * 50, ph: rnd(n, 11), tick: n & 7, yaw: 0, y: 0, x: 0, z: 0, fresh: 1, low: 1, hat: D.hat, wear: D.wear, ...o, n, row, b, id, K, tall: o.tall ?? 1.6 + .24 * rnd(n, 12) }; p.scale = p.tall / b.H; p.wide = .97 + .07 * rnd(n, 13); p.u = p.tall / 1.75; p.s = { ph: p.ph, v: 0, go: 0, t: p.t, seed: p.seed, scale: p.scale, gait: 1, stoop: 0, sway: 1, L: null, R: null, lean: 0, look: 0, nod: 0, twist: 0, sip: 0, tilt: 0, run: 0, sit: 0, eye: 0, eyeUp: 0, up: 1, gest: 0, skew: 0 };
    this.L.push(p); this.put(p, p.x, p.z, p.yaw); return p;
  }
  /** Sets somebody down in the street. */
  put(p, x, z, yaw) { p.x = x; p.z = z; if (yaw !== undefined) p.yaw = yaw; p.y = this.R.streets.height(x, z) + H(x, z); }
  /** Where the top of a fork, or of a torch, was in the last picture: world metres counted from the street, as the sparks want them. */
  crown(p, what, bone = 5) { super.crown(p, what, bone); const T = TIPS[what]; if (!T) return; const h = this.hats[what], i = (h.count - 1) * 16, M = h.instanceMatrix.array; if (i < 0) return; const t = (p.tips ||= {})[what] ||= [0, 0, 0]; for (let a = 0; a < 3; a++) t[a] = M[i + a] * T[0] + M[i + 4 + a] * T[1] + M[i + 8 + a] * T[2] + M[i + 12 + a]; t[1] -= H(p.x, p.z); p.tipAt = this.turn; }
  /** Whoever stands right before the lens is left out of the picture. */
  draw(dt, near) { const c = this.R.camera.position, L = this.L.filter(p => !p.gone && Math.hypot(p.x - c.x, p.z - c.z) < 1.5); for (const p of L) p.gone = true; super.draw(dt, near); for (const p of L) p.gone = false; }
  dispose() { super.dispose(); this.C.dispose?.(); }
}
const TIPS = { forca: [0, -.08, -1.32], torxaR: [0, -.08, -.72], torxaL: [0, -.08, -.72] };

// ---------- what they wear and hold: metres of somebody 1.75 m tall, from the joint named in DRESS, as the body stands at rest
const tint = (g, f) => { const P = g.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) a.set(lin(typeof f === 'function' ? f(P.getX(i), P.getY(i), P.getZ(i), i) : f), i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }, join = L => { const g = mergeGeometries(L); g.computeBoundingSphere(); return g; };
const tube = (P, r, hex, n = 12, m = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, m), hex), cyl = (a, b, l, hex, n = 10) => tint(new THREE.CylinderGeometry(a, b, l, n), hex);
/** A sheet through rows of points. */
const sheet = (R, f) => { const m = R[0].length, P = R.flat(2), I = []; for (let i = 1; i < R.length; i++) for (let j = 1; j < m; j++) { const a = (i - 1) * m + j - 1, b = a + 1, d = i * m + j - 1, e = d + 1; I.push(a, d, b, b, d, e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return tint(g, f); };
/** The kerchief: a roll round the neck and its corner down the back. */
function neck() {
  const n = 20, m = 6, P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * 2 * PI, b = j / m * 2 * PI, r = .017, R = 1 + r * cos(b) / .075; P.push(sin(a) * .079 * R, .012 - cos(a) * .024 + r * sin(b), .004 - cos(a) * .082 * R); U.push(i / n * 5, j / m * .5); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const o = P.length / 3; P.push(-.12, .02, .1, .12, .02, .1, 0, -.2, .135, 0, .01, .125); U.push(0, 0, 2, 0, 1, 2, 1, 0); I.push(o, o + 3, o + 2, o + 3, o + 1, o + 2); for (const s of [-1, 1]) { const q = P.length / 3; P.push(0, -.01, -.1, s * .02, -.015, -.112, s * .045, -.095, -.125, s * .01, -.085, -.13); U.push(0, 0, .4, 0, .5, 1, 0, 1); I.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** The hood of the devils, open for the face, and two red horns. */
function hood() {
  const R = []; for (let i = 0; i <= 10; i++) { const t = i / 10, L = []; for (let j = 0; j <= 22; j++) { const a = .62 + (2 * PI - 1.24) * j / 22, fr = cos(a); /* 1 in front */ const y = lerp(.25, -.11, t ** .9), w = t < .5 ? Math.sqrt(1 - (1 - t * 2) ** 2 * .98) : lerp(1, 1.36, (t - .5) * 2), pull = t < .3 ? 0 : .02 * Math.max(0, fr); L.push([sin(a) * (.118 * w + pull), y + (t < .02 ? .02 * -fr : 0), .02 - fr * .138 * w]); } R.push(L); }
  const seam = sheet(R, (x, y, z) => z < -.085 ? 0x8f1f1a : Math.abs(sin(x * 90 + y * 70)) > .93 ? 0x9a7742 : SACK), horn = s => { const P = [[s * .06, .19, -.05], [s * .1, .25, -.065], [s * .125, .31, -.1], [s * .12, .36, -.15]]; return P.slice(1).map((p, i) => { const a = new THREE.Vector3(...P[i]), b = new THREE.Vector3(...p), d = b.clone().sub(a), g = new THREE.CylinderGeometry([.026, .017, .003][i], [.033, .026, .017][i], d.length() * 1.06, 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a.add(b).multiplyScalar(.5).toArray()); return tint(g, 0xc3201a); }); }; return join([seam, ...horn(-1), ...horn(1)]);
}
/** The cape: from the shoulders to the calves, with a hem of flames and a painted eye of fire on the back. */
function cape() {
  const R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, L = []; for (let j = 0; j <= 46; j++) { const a = lerp(.95, 2 * PI - .95, j / 46), w = lerp(.19, .44, t ** .8), d = lerp(.13, .36, t ** .9), f = .035 * t * sin(a * 9), jag = t === 1 ? .07 * (j % 2) : 0; L.push([sin(a) * (w + f), .12 - t * 1.02 + jag - .03 * cos(a * 2) * (1 - t), .02 - cos(a) * (d + f)]); } R.push(L); }
  return sheet(R, (x, y, z) => { if (y < -.8 + .06 * sin(x * 28)) return 0xb8231b; const r = Math.hypot(x, (y + .34) * .9); if (z > .1 && r < .17 && r > .125) return 0x2f6f8f; if (z > .1 && r < .1) return r < .05 ? 0xe0a02c : 0xb8231b; if (z > .1 && Math.abs(Math.atan2(x, y + .34) * 3 % 1) < .3 && r > .17 && r < .25) return 0x3f7a3a; return sin(x * 60) * sin(y * 47) > .8 ? 0x9a7742 : SACK; });
}
/** The fork: a pole of red and black, three prongs, and the holders for the carretilles. Held in a fist it points up along the thumb. */
function forca() { const L = [], up = (g, z) => { g.rotateX(-PI / 2); g.translate(0, -.08, z); return g; }; for (let i = 0; i < 9; i++) L.push(up(cyl(.0165, .0165, .2, i % 2 ? 0x17120f : 0xb3201a, 9), .52 - i * .2 - .1)); L.push(up(cyl(.024, .024, .05, 0x3a3a3c), -1.24)); for (const s of [-1, 0, 1]) { L.push(tube([[0, -.08, -1.22], [s * .07, -.08, -1.24], [s * .085, -.08, -1.33], [s * .08, -.08, -1.42]], .008, 0x2b2b2d, 8, 5)); L.push(up(cyl(.016, .016, .1, 0xd8c9a0, 8).translate(0, 0, 0), -1.34).translate(s * .085, .022, 0)); } return join(L); }
function kilt() { const R = []; for (let i = 0; i <= 5; i++) { const t = i / 5; R.push(Array.from({ length: 41 }, (_, j) => { const a = j / 40 * 2 * PI, k = 1 + .05 * t * sin(a * 10); return [sin(a) * lerp(.172, .235, t) * k, .05 - t * .27, .004 - cos(a) * lerp(.132, .2, t) * k]; })); } return sheet(R, (x, y) => y < -.19 ? 0xe0a93a : 0xb01c20); }
const basto = () => { const g = join([cyl(.019, .021, .42, 0xc99a58, 9), cyl(.0215, .0215, .03, 0xa81d22, 9).translate(0, .16, 0), cyl(.0225, .0225, .03, 0xa81d22, 9).translate(0, -.16, 0)]); return g.rotateX(-PI / 2).translate(0, -.08, -.12); };
/** The hoop of flowers and ribbons over the head of a cercolet. */
function arch() { const L = [], n = 26, r = .5; for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n, p = t => [cos(t) * r, .2 + sin(t) * r * 1.05, -.34]; L.push(tube([p(a), p((a + b) / 2), p(b)], .021, i % 3 === 0 ? 0xb8231b : i % 3 === 1 ? 0xf2ead2 : 0xe0ac34, 2, 7)); if (i % 2) { const g = new THREE.IcosahedronGeometry(.04, 0); g.translate(...p(a)); L.push(tint(g, [0xc22a35, 0xf0ead8, 0x3f7a3a, 0xe3a32c][(i >> 1) % 4])); } } return join(L); }
function gorra() { const g = new THREE.SphereGeometry(1, 16, 8, 0, 2 * PI, 0, PI / 2); g.scale(.122, .075, .142); g.translate(0, .145, .012); const v = new THREE.CylinderGeometry(.1, .1, .008, 14, 1, false, PI / 2 + .25, PI - .5); v.scale(1, 1, 1.1); v.translate(0, .15, -.065); return join([tint(g, 0x1c1d20), tint(v, 0x141517)]); }
/** Straw against the sparks. */
function straw() { const g = new THREE.LatheGeometry([[0, .272], [.07, .268], [.1, .245], [.112, .17], [.116, .145], [.175, .132], [.225, .142]].map(p => new THREE.Vector2(...p)), 26); g.scale(1, 1, 1.12); g.translate(0, 0, .01); return tint(g, (x, y) => y > .146 && y < .185 && Math.hypot(x, 0) < .13 ? 0xa81d22 : 0xd9bd80); }
// the Silè: how the real one looks is the devils' own work; this beast of flames and horns is INVENTED here
function flame(at, h, w, lean, hex) { const [x, y, z] = at, P = [[x - w, y, z], [x + w, y, z], [x + lean * .6 + w * .5, y + h * .55, z + .02], [x + lean, y + h, z + .04], [x + lean * .3 - w * .55, y + h * .5, z + .02]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 4, 2, 3, 4]); g.computeVertexNormals(); return tint(g, (a, b) => b > y + h * .5 ? 0xffb52e : hex); }
function sile() { const L = [], s0 = new THREE.SphereGeometry(1, 20, 14); s0.scale(.125, .165, .15); s0.translate(0, .1, .005); L.push(tint(s0, (x, y, z) => z < -.08 ? (Math.abs(x) < .025 && y > .06 ? 0xe0761c : y < .04 ? 0x7a130c : 0xb5281a) : 0x4a120c)); for (const s of [-1, 1]) { L.push(tube([[s * .09, .2, -.03], [s * .22, .3, -.02], [s * .25, .44, -.06], [s * .17, .55, -.12]], .026, 0x2a1712, 14, 8), tube([[s * .17, .55, -.12], [s * .13, .59, -.15]], .014, 0xe8c26a, 4, 6)); const e = new THREE.SphereGeometry(.024, 10, 8); e.translate(s * .048, .125, -.137); L.push(tint(e, 0xffd34a)); } for (let i = 0; i < 13; i++) { const a = -1.5 + 3 * i / 12; L.push(flame([sin(a) * .11, .17 + .06 * cos(a), .03], .2 + .1 * rnd(i, 2), .03, sin(a) * .09, 0xd6401a)); } return join(L); }
function mane() { const L = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const a = -2.1 + 4.2 * i / 12, w = .2 + r * .02; L.push(flame([sin(a) * w, .13 - r * .16, .02 + cos(a) * (.13 + r * .02)], -(.3 + .1 * rnd(i, r)), .045, sin(a) * .1, [0xc23416, 0xe0691c, 0x8f1c10, 0xe89a2a][(i + r) % 4])); } return join(L); }
function torxa() { return join([cyl(.016, .016, .8, 0x2a1712, 8).rotateX(-PI / 2).translate(0, -.08, -.3), cyl(.05, .024, .12, 0x7a5a2c, 12).rotateX(-PI / 2).translate(0, -.08, -.68)]); }

// ---------- how they move. Every pose keeps to the beat of the band: p.beat, one step to a beat, p.v metres a second
const W = { up_: 0, clap: 0, fold: 0 }, base = p => { W.t = p.t; W.seed = p.seed; W.b = p.b; W.K = p.K; return watch(W); };
/** Steps of a march or a skip, laid over any pose that stands. skip 0..1: how high the knees come */
function legs(q, p, skip = .3) {
  const y = p.b.J[16][1] / p.K, T = 1 / (p.tempo || 2) * 2, reach = clamp((p.v || 0) * T * .56 / p.u, 0, .8), n = (p.beat || 0) / 2; let low = 0;
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, u = ((n + k * .5) % 1 + 1) % 1, f = q.foot[k], on = u < .56, t = on ? u / .56 : (u - .56) / .44, z = on ? lerp(-.5, .5, t) : lerp(.5, -.5, t * t * (3 - 2 * t)), up = on ? 0 : sin(t * PI) * (.07 + .2 * skip); f.at[0] = s * .1; f.at[1] = y + up + (on && t > .7 ? (t - .7) * .12 : 0); f.at[2] = z * reach + .01; f.sole[0] = on ? (t > .7 ? -(t - .7) * 1.1 : 0) : -.35 * (1 - t); f.sole[1] = -s * .12; f.knee[0] = s * .12; f.knee[1] = .2 + skip; f.knee[2] = -1; low += on ? 0 : 0; }
  q.hip[1] = .925 - .02 * skip + (.012 + .035 * skip) * Math.abs(sin((p.beat || 0) * PI)); q.hip[0] = .018 * sin((p.beat || 0) * PI); q.turn[2] = .03 * sin((p.beat || 0) * PI); return q;
}
const arm = (q, k, x, y, z, e, n, w, g0 = .9, g1 = 1.2) => { const s = k ? 1 : -1, h = q.hand[k]; h.at[0] = s * x; h.at[1] = y; h.at[2] = z; h.elbow[0] = s * e[0]; h.elbow[1] = e[1]; h.elbow[2] = e[2]; h.palm[0] = s * n[0]; h.palm[1] = n[1]; h.palm[2] = n[2]; h.way[0] = s * w[0]; h.way[1] = w[1]; h.way[2] = w[2]; h.grip[0] = g0; h.grip[1] = g1; h.shrug = 0; };
/** Walking with the music, arms swinging. */
export function stroll(p) { const q = legs(base(p), p, .15), b = (p.beat || 0) * PI; for (let k = 0; k < 2; k++) arm(q, k, .27, .93, -.04 + (k ? 1 : -1) * .13 * sin(b), [.5, 0, 1], [-1, 0, 0], [0, -1, -.3], .3, .4); return q; }
/** The stick dance: both sticks up, struck together before the chest or against the neighbour's. p.hit 0..1 the moment of the blow, p.cross: which way they turn to strike */
export function baston(p) {
  const q = legs(base(p), p, .8), h = p.hit || 0, c = p.cross || 0; q.turn[1] = c * .5; q.bend[2][1] = c * .35; q.bend[4][1] = c * .3; for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, out = c ? (s === Math.sign(c) ? 1 : .3) : 0; arm(q, k, lerp(.3, .06, h) - out * .1 * h, lerp(1.32, 1.42, h) + out * .16, lerp(-.26, -.44, h), [1, -.6, .1], [-1, 0, .1], [0, lerp(.35, -.1, h), -1], 1, 1.3); } return q;
}
/** The hoop held over the head. */
export function hoop(p) { const q = legs(base(p), p, .7), b = sin((p.beat || 0) * PI) * .05; for (let k = 0; k < 2; k++) arm(q, k, .47, 1.42 + (k ? b : -b), -.3, [1, -.8, .2], [-.4, -.3, -1], [.2, .9, -.35], .9, 1.2); q.turn[2] = b * .8; return q; }
/** A devil with the fork up. p.high 0..1: at rest on the ground, or over the heads; p.spin turns it */
export function devil(p) { const q = legs(base(p), p, p.skip ?? .75), h = p.high ?? 1, w = sin((p.beat || 0) * PI * .5 + p.seed) * .1; arm(q, 1, lerp(.3, .2, h) + w, lerp(1.05, 1.74, h), lerp(-.22, -.24, h), [1, -.5, .2], [-1, 0, 0], [w * 2, lerp(-.15, .1, h) - (p.tilt || 0), -1], 1.1, 1.4); arm(q, 0, lerp(.28, .5, h), lerp(.95, 1.3, h) - w, -.1, [.8, -.6, .5], [-.3, -1, 0], [-1, -.1, -.3], .2, .3); q.bend[4][0] = .1 * h; q.turn[1] = p.look || 0; return q; }
/** Dancing under the sparks: bent, one arm before the brow. */
export function under(p) { const q = legs(base(p), p, .95), j = Math.abs(sin((p.beat || 0) * PI)), d = p.duck || 0, a = p.n % 3; q.bend[1][0] = -.16 * d; q.bend[3][0] = -.18 * d; q.bend[4][0] = -.2 * d; q.hip[1] -= .07 * d; if (a === 0) for (let k = 0; k < 2; k++) arm(q, k, .24, 1.72 + .12 * j - .3 * d, -.14 - .1 * d, [1, .2, -.1], [0, -.2, -1], [0, 1, -.1], .1, .1); else { arm(q, a - 1, .08, 1.62 - .12 * d, -.2, [1, .1, -.3], [0, .2, 1], [-.9, .4, 0], .1, .1); arm(q, 2 - a, .3, 1.2 + .12 * j, -.24, [1, -.6, .1], [-1, 0, 0], [0, .4, -1], .7, .9); } return q; }
/** With both arms on the bars: whoever carries, and whoever waits to. */
export const play = p => legs(gralla(p), p, .12), drum = p => legs(timbal(p), p, .12);
/** Watching from the pavement; now and then they clap to the beat. */
export function look(p) { const q = watch(p); q.hip[0] += .012 * sin((p.beat || 0) * PI + p.seed); return q; }
export { PI, clamp, lerp };
/** Beside something carried, both hands on its bar. p.to: on which side of them it is, -1 left or 1 right */
export function bear(p) { const q = legs(base(p), p, .35), T = p.to || 1; for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; arm(q, k, s * T * .36, 1.04, k === (T > 0 ? 0 : 1) ? -.34 : -.02, [.7, -.6, .4], [0, -1, 0], [s * T, -.1, -.4], 1, 1.3); } q.bend[2][1] = -T * .22; q.turn[2] -= T * .05; return q; }
