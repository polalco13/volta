// The people of Cal Figarot: a crowd of its own that borrows the bodies of the street (src/people/crowd.js), in the green shirt, white trousers and black sash, with a red spotted scarf, and the children with a helmet.
// They are nobody: faces, colours and places are drawn by lot. The sash is not a thing that is held but a band of the body itself, pushed out a finger's width and dyed, so it fits every waist.
import * as THREE from 'three';
import { Crowd } from '../people/crowd.js'; import { CAST, palette } from '../people/cast.js'; import { NB, shape, solve, stride } from '../people/pose.js'; import { H, aloof, under } from '../land.js'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PI = Math.PI, W = NB * 3 + 14, PAL = NB * 3 + 2; // the row of a person, as in crowd.js
export const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export const GREEN = 0x1a6b5b; // the shirt, a green that leans to blue: photographs of the group
const c = new THREE.Color(), lin = (h, k = 1) => { c.set(h); return [c.r * k, c.g * k, c.b * k]; };
/** Bodies that wear a shirt over trousers. */
export const MEN = ['office_man', 'chore_man', 'dad', 'polo_man', 'student_m', 'old_man', 'teen'], WOMEN = ['linen_woman', 'student_f'], GROWN = ['office_man', 'linen_woman', 'chore_man', 'student_f', 'dad', 'polo_man', 'linen_woman', 'student_f', 'old_man'], YOUNG = ['student_f', 'teen', 'linen_woman', 'student_m'];

const SASH_V = `
  { vec4 sB = bt(${PAL} + 10, pI); float w = 0., g = 0.; for (int i = 0; i < 4; i++) { float b = aB[i]; if (b < 3.5 || b == 14. || b == 18.) w += aW[i]; if (b == 14. || b == 15. || b == 18. || b == 19.) g += aW[i]; } float y = (position.y - sB.g) / max(sB.b, .001);
    vLow = vec4(bt(${PAL} + 5, pI).rgb, sB.r); vSash = vec4(y, step(.5, w), atan(position.x, position.z), 0.); vec3 out1 = normalize(normal) * sB.r; if (pSl == 1. && g > .5) { vSash.w = 1.; transformed += out1 * .012 * smoothstep(.10, .16, position.y); } else transformed += out1 * step(.5, w) * .017 * smoothstep(1.12, .86, abs(y)); }`;
const SASH_F = `
  { vec3 cw = texture2D(pWeave, vP * 23.).rgb - .5; float nap = 1. + cw.r * .24 + cw.g * .1 + cw.b * .15; bool low = vLow.a > .5 && ((vFace > 2.5 && vFace < 4.5 && vSash.y > .5 && vSash.x < -.9) || vSash.w > .5);
    if (vFace > 2.5 && vFace < 5.5) { pX.a = 1.; gCloth = 1.; diffuseColor.rgb = vTint.rgb * nap; } // one plain colour, whatever pattern the cloth of the street has
    if (low) { diffuseColor.rgb = vLow.rgb * nap; gSoft = 0.; gCloth = 1.; } // the shirt is tucked in, and nobody goes in shorts
    if (vLow.a > .5 && vSash.y > .5 && vSash.w < .5 && abs(vSash.x) < 1. && vFace > 2.5 && vFace < 5.5) { float s = vSash.x * 3.4 + vSash.z * .16 + .35 * sin(vSash.z * 2. + vSash.x * 3.), e = abs(fract(s) - .5) * 2.; diffuseColor.rgb = vec3(.013, .013, .016) * (.75 + 1.3 * smoothstep(.96, .5, e)) * (.8 + .5 * texture2D(pWeave, vP * 17.).r); } }`;
/** Teaches the crowd's own shader the sash. */
function sashed(m, colour) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    was(s, r); const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('colla: the shader of the people has changed near ' + a); s[k] = s[k].replace(a, () => b); };
    put('vertexShader', '#include <common>', '#include <common>\nvarying vec4 vSash; flat varying vec4 vLow;'); put('vertexShader', '#include <begin_vertex>', '#include <begin_vertex>' + SASH_V); if (!colour) return;
    put('fragmentShader', '#include <common>', '#include <common>\nvarying vec4 vSash; flat varying vec4 vLow;'); put('fragmentShader', '#include <color_fragment>', '#include <color_fragment>' + SASH_F);
  }; const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '-colla';
}

/** Who number n is and what is worn: the body and its palette. dress: 'green', 'plain', 'staff', or the colour of the shirt of another colla. */
export function dressed(B, o, n) {
  const L = (o.young ? YOUNG : GROWN).filter(k => B[k]), id = o.who && B[o.who] ? o.who : L[Math.floor(rnd(n, 3) * L.length)], b = B[id], K = b.H / 1.75, sets = CAST[id].pal, own = sets[Math.floor(rnd(n, 4) * sets.length)];
  const pal = palette(id, own, Math.floor(rnd(n, 5) * 997)), slot = (i, h, k = 1) => pal.splice(i * 4, 4, ...lin(h, k), 2.92), shade = .92 + .14 * rnd(n, 6), J = b.J; if (o.dress !== 'plain') { const S = o.dress === 'staff' ? 0x1b1c1f : typeof o.dress === 'number' ? o.dress : GREEN; slot(3, S, shade); slot(4, 'jacket' in own && 'top' in own ? S : 0x1a1b1e, shade); if ('jacket' in own && !('top' in own)) slot(4, S, shade); slot(5, o.dress === 'staff' ? 0x202227 : rnd(n, 7) < .86 ? 0xe9e6dd : 0x3c4656, shade); for (const i of [7, 8]) pal[i * 4 + 3] = -1; } if (o.dress !== 'plain' || o.sash) slot(6, rnd(n, 8) < .5 ? 0xd9d5ca : 0x2a2c30);
  const y0 = J[0][1] + .055 * K; pal.splice(40, 4, o.sash === false || o.dress === 'staff' || o.dress === 'plain' && !o.sash ? 0 : 1, y0, (o.young ? .12 : .135) * K, 1); return { id, b, K, pal };
}

export class Colla {
  /** scene: where they stand; max: how many at most */
  constructor(G, scene, max = 130) {
    const P = G.traffic.people; this.G = G; this.max = max; this.L = []; this.free = Array.from({ length: max }, (_, i) => max - 1 - i); this.B = P.B; const C = this.C = new Crowd(P.crowd, [], max); sashed(C.material, true); sashed(C.customDepthMaterial, false); scene.add(C, C.under); C.visible = false; this.turn = 0; this.t = 0; this.shade = 4.4; /* how far from her they throw a shadow */
    // what sits on the head: helmets of the children, and the scarf
    const mat = o => aloof(new THREE.MeshStandardMaterial(o)), many = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.castShadow = false; scene.add(o); return o; };
    this.hats = { helmet: many(helmet(), mat({ color: 0xffffff, vertexColors: true, roughness: .5 }), 24), band: many(band(), mat({ map: spots(), roughness: .85, side: THREE.DoubleSide }), 70), gralla: many(gralla().rotateX(.72).translate(0, -.005, -.118), mat({ vertexColors: true, roughness: .4 }), 6), down: many(gralla().rotateX(-.5).translate(.0, .06, -.02), mat({ vertexColors: true, roughness: .4 }), 6), timbal: many(timbal(), mat({ vertexColors: true, roughness: .5 }), 4), stickR: many(stick(1), mat({ color: 0xc79a5c, roughness: .6 }), 4), stickL: many(stick(-1), mat({ color: 0xc79a5c, roughness: .6 }), 4) };
  }
  get parts() { return [this.C, this.C.under, ...Object.values(this.hats)]; }
  /**
   * Somebody. o: { who, tall (metres), x, y, z (true world place of the soles), yaw, dress: 'green' | 'plain' | 'staff', sash, hat: 'helmet' | 'band', young, pose(p) -> what shape() reads, in metres of a person of 1.75; or how(q, p): the same for solve(), for whoever stands or walks }
   */
  add(o) {
    const row = this.free.pop(); if (row === undefined) return null; const n = o.n ?? this.L.length + 1, { id, b, K, pal } = dressed(this.B, o, n); this.C.colours(row, pal);
    const p = { seed: rnd(n, 9) * 10, t: rnd(n, 10) * 50, ph: rnd(n, 11), tick: n & 7, yaw: 0, y: 0, x: 0, z: 0, fresh: 1, ...o, n, row, b, id, K, tall: o.tall ?? 1.6 + .24 * rnd(n, 12) }; p.scale = p.tall / b.H; p.wide = o.wide ?? .97 + .07 * rnd(n, 13); p.u = p.tall / 1.75; p.s = { ph: p.ph, v: 0, go: 0, t: p.t, seed: p.seed, scale: p.scale, gait: 1, stoop: 0, sway: 1, L: null, R: null, lean: 0, look: 0, nod: 0, twist: 0, sip: 0, tilt: 0, run: 0, sit: 0, eye: 0, eyeUp: 0, up: 1, gest: 0, skew: 0 };
    this.L.push(p); return p;
  }
  drop(p) { const i = this.L.indexOf(p); if (i < 0) return; this.L.splice(i, 1); this.free.push(p.row); }
  clear() { for (const p of this.L) this.free.push(p.row); this.L.length = 0; this.hide(); }
  hide() { for (const o of this.parts) o.visible = false; }
  /** Once a frame. near: how many may be drawn in full. */
  draw(dt, near = 6) {
    const C = this.C, cam = this.G.camera, e = cam.matrixWorld.elements, F = this.G.foot, ex = cam.position.x, ey = cam.position.y + under(cam), ez = cam.position.z, fx = -e[8], fy = -e[9], fz = -e[10], half = Math.atan(Math.tan(cam.fov * PI / 360) * Math.hypot(1, cam.aspect)) + .06, ch = Math.cos(half), sh = Math.sin(half); this.t += dt; this.turn++; C.renderer ??= this.G.renderer; C.begin(); for (const k in this.hats) this.hats[k].count = 0;
    for (const p of this.L) p.d = Math.hypot(p.x - ex, p.y + .9 * p.u - ey, p.z - ez); this.L.sort((a, b) => a.d - b.d); let fine = 0;
    for (const p of this.L) {
      p.t += dt; if (p.gone || p.d < .45) continue; const dx = p.x - ex, dy = p.y + .9 * p.u - ey, dz = p.z - ez, f = dx * fx + dy * fy + dz * fz, side = Math.sqrt(Math.max(0, p.d * p.d - f * f)), seen = f * ch >= -1.1 && side * ch - f * sh < 1.15, sun = Math.hypot(p.x - F.pos.x, p.z - F.pos.z) < this.shade; if (!seen && !sun) { p.fresh ||= p.live; continue; }
      const lod = p.d < 7.5 && fine < near ? 0 : p.d < (p.rough ?? 19) ? 1 : 2, every = p.live && p.d < 30 || p.mix < 1 ? 1 : p.d < 9 ? 1 : p.d < 18 ? 3 : 7; if (seen && !lod) fine++;
      if (p.fresh || (p.tick + this.turn) % every === 0) { const out = C.bonesOf(p.row); if (p.now !== (p.pose || 'how')) { if (p.now && !p.fresh) { (p.old ??= new Float32Array(NB * 12)).set(out); p.mix = 0; } p.now = p.pose || 'how'; } if (p.pose) shape(p.b, p.pose(p), out); else { const q = p.s; q.t = p.t; q.ph = p.ph; p.how?.(q, p, dt * every); solve(p.b, q, out); } if (p.young) this.bigHead(p, out); if (p.mix < 1) { p.mix = Math.min(1, p.mix + dt * every / .38); const k = p.mix * p.mix * (3 - 2 * p.mix); if (p.mix < 1) for (let i = 0; i < NB * 12; i++) out[i] = p.old[i] + (out[i] - p.old[i]) * k; } if (p.shear) { const [u, v] = p.shear; for (let i = 0; i < NB * 12; i += 12) for (let j = 0; j < 4; j++) { out[i + j] += u * out[i + 4 + j]; out[i + 8 + j] += v * out[i + 4 + j]; } } p.fresh = 0; }
      C.place(p.row, p.x, p.y - H(p.x, p.z), p.z, p.yaw, p.scale, p.wide, p.b.layer); if (seen) { C.add(C.main, p.b.lods[lod], p.row); if (p.low && p.d < 16) C.stand(p.row, p.b, Math.min(1, (16 - p.d) / 6)); } if (sun) C.add(C.dark, p.b.lods[2], p.row);
      if (seen && p.d < 34) { if (p.hat) this.crown(p, p.hat); if (p.wear) for (const [k, b] of p.wear) this.crown(p, k, b); }
    } C.end(); for (const k in this.hats) { const h = this.hats[k]; h.visible = h.count > 0; h.instanceMatrix.needsUpdate = true; } C.under.visible &&= C.visible;
  }
  /** A child's head is larger against the body than a grown-up's. */
  bigHead(p, o) { const J = p.b.J[5], k = p.head ?? 1.14, a = 60, h = [0, 1, 2].map(r => o[a + r * 4] * J[0] + o[a + r * 4 + 1] * J[1] + o[a + r * 4 + 2] * J[2] + o[a + r * 4 + 3]); for (const i of [5, 28, 29]) for (let r = 0; r < 3; r++) { const q = i * 12 + r * 4; for (let j = 0; j < 3; j++) o[q + j] *= k; o[q + 3] = h[r] + (o[q + 3] - h[r]) * k; } }
  /** Puts a hat, or something else that is worn, where its bone is now. */
  crown(p, what, bone = 5) {
    const h = this.hats[what]; if (h.count >= h.instanceMatrix.count) return; const o = this.C.data, a = p.row * W * 4 + bone * 12, J = p.b.J[bone], cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), k = p.scale, w = p.scale * p.wide, M = h.instanceMatrix.array, i = h.count++ * 16, K = p.K; // head bone: three rows of four
    const col = (x, y, z, v, at) => { const X = (o[a] * x + o[a + 1] * y + o[a + 2] * z + o[a + 3] * v) * w, Y = (o[a + 4] * x + o[a + 5] * y + o[a + 6] * z + o[a + 7] * v) * k, Z = (o[a + 8] * x + o[a + 9] * y + o[a + 10] * z + o[a + 11] * v) * w; M[at] = cs * X - sn * Z + (v ? p.x : 0); M[at + 1] = Y + (v ? p.y : 0); M[at + 2] = sn * X + cs * Z + (v ? p.z : 0); M[at + 3] = v; };
    col(K, 0, 0, 0, i); col(0, K, 0, 0, i + 4); col(0, 0, K, 0, i + 8); col(J[0], J[1], J[2], 1, i + 12);
  }
  /** The walk of whoever goes from place to place: v metres a second. */
  step(p, v, dt) { const q = p.s; q.v = v; q.go += ((v > .1 ? 1 : 0) - q.go) * Math.min(1, dt * 8); if (v > .02) p.ph = (p.ph + v * dt / (p.scale * p.wide) / stride(v / p.scale, p.b.H, 1)) % 1; }
  dispose() { this.C.parent?.remove(this.C, this.C.under); for (const h of Object.values(this.hats)) { h.parent?.remove(h); h.geometry.dispose(); h.material.dispose(); h.dispose(); } }
}
/** The soft helmet of the children, round the head: origin in the joint of the head, metres of a person of 1.75. */
function helmet() {
  const n = 20, m = 9, P = [], C = [], I = [], red = lin(0xb5432a), dark = lin(0x7e2c1c); for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, front = Math.cos(a), low = 1.72 + .34 * (front < 0 ? -front * .75 : 0) - .22 * Math.max(0, front) - .1 * Math.exp(-((Math.abs(Math.sin(a)) - 1) ** 2) / .02), t = i / m * low, r = Math.sin(t); P.push(Math.sin(a) * r * .105, .092 + Math.cos(t) * .131, .014 - front * r * .127); C.push(...((j % 5 === 0 && i > 1) || i === m ? dark : red)); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
/** The scarf, folded and tied round the head with its knot behind. */
function band() {
  const n = 22, P = [], U_ = [], I = []; const ring = (y, r, tilt) => { for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, front = Math.cos(a); P.push(Math.sin(a) * .088 * r, y + front * tilt, .012 - front * .107 * r); U_.push(j / n * 7, 0); } }; ring(.074, 1.0, .012); ring(.098, 1.05, .014); ring(.124, 1.02, .014); for (let k = 0; k < 3; k++) for (let j = 0; j <= n; j++) U_[(k * (n + 1) + j) * 2 + 1] = k * .5;
  for (let k = 0; k < 2; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } for (const s of [-1, 1]) { const a = P.length / 3; P.push(0, .12, .125, s * .02, .085, .14, s * .055, .015, .135, s * .012, .03, .15); U_.push(0, 0, .4, 0, .5, 1, 0, 1); I.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function spots() { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'); g.fillStyle = '#a81d22'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f2efe6'; for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const tinted = (g, hex) => { const c = lin(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }, tubeOf = (r0, r1, l, hex, n = 12) => tinted(new THREE.CylinderGeometry(r0, r1, l, n), hex);
/** A gralla, from its reed down; at the lips it hangs from the joint of the head, at rest from the right hand: a dark reed, the wooden cone, rings of metal, the bell. */
function gralla() { const g = mergeGeometries([tubeOf(.004, .006, .05, 0x2a2018).translate(0, -.02, 0), tubeOf(.012, .016, .26, 0x5a3018).translate(0, -.17, 0), tubeOf(.016, .034, .1, 0x5a3018).translate(0, -.35, 0), ...[-.05, -.3, -.4].map((y, i) => tubeOf([.0145, .0185, .036][i], [.0145, .0185, .036][i], .012, 0xc9ccd0).translate(0, y, 0))]); return g; }
/** The timbal at the hip, from the joint of the pelvis: wooden shell, two rims, pale skin. */
function timbal() { const g = mergeGeometries([tubeOf(.165, .165, .27, 0x7a2a1c, 22), tubeOf(.158, .158, .285, 0xe9e0c8, 22), ...[-.115, .115].map(y => tubeOf(.173, .173, .03, 0xb98a50, 22).translate(0, y, 0))]); return g.rotateX(.16).rotateZ(.1).translate(.02, -.04, -.33); }
const stick = s => new THREE.CylinderGeometry(.006, .009, .34, 7).rotateZ(-.1 * s).rotateX(-.25).translate(.02 * s, -.2, -.05);
