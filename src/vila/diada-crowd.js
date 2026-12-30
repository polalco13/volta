// A square full of people: up to two thousand who stand, look up, clap and make way for her. The nearest are people of Cal Figarot's kind with bones of their own (figarot-people.js); all others are figures cast from the same bodies in one pose, a few drawings for hundreds.
// A figure holds two poses, at rest and arms up, and the shader goes from one to the other, bends the neck to look up the tower and lets everybody breathe. Whoever comes near the eye changes into the living one at the same place, in the same clothes.
import * as THREE from 'three'; import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { H, owns, under } from '../land.js'; import { NB, shape } from '../people/pose.js'; import { dressed, rnd } from './figarot-people.js'; import { REST, cheer } from './diada-poses.js'; import { push } from './figarot-poses.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SLOTS = 11, WIDE = SLOTS + 1; // a row of the sheet of clothes: eleven colours, then what else is told of a person
/** Who comes to look: bodies of the street, how often. The two poses of each differ from the next one's. */
export const LOOKERS = ['student_f', 'office_man', 'linen_woman', 'dad', 'dress_woman', 'polo_man', 'mum', 'chore_man', 'tourist_woman', 'old_man', 'shopper_woman', 'student_m', 'old_woman', 'teen'];
const HANDS = ['office_man', 'linen_woman', 'chore_man', 'student_f', 'dad', 'polo_man'], PUSH = { up: 1.6, far: .4, bow: .6, side: .1, lean: .16 }; // those who press into the pinya, and how
const FAR = [4.6, 11, 21], LIVE = 4, ROOM = .82; // metres from the eye: where the finer figures end; within which they live; how far they step aside for her

const HEAD = `
  #define MOVE_OWN
  uniform sampler2D cPal; uniform float cT; attribute vec3 aP1, aN1, aNeck; attribute vec2 aUv; attribute vec4 aS, iP, iA; varying vec2 vP; flat varying vec4 vTint, vLow; flat varying float vLayer; varying float vFace, vBand, vShut;
  vec3 cN, cP; void figure(vec3 p, vec3 n) {
    int row = int(iA.x + .5), slot = int(aS.y + .5); vec4 q = texelFetch(cPal, ivec2(${SLOTS}, row), 0); vTint = texelFetch(cPal, ivec2(slot, row), 0); vLow = vec4(texelFetch(cPal, ivec2(5, row), 0).rgb, q.x); vP = aUv; vLayer = aS.x; vFace = aS.y; vBand = aS.z;
    float k = iA.z * (q.w > .5 ? 1. : .84 + .16 * sin(cT * 8.6 + q.y * 40.)); cP = mix(p, aP1, k); cN = normalize(mix(n, aN1, k));
    float a = iA.w * aNeck.z, c = cos(a), s = sin(a); vec2 h = cP.yz - aNeck.xy; cP.yz = aNeck.xy + vec2(h.x * c - h.y * s, h.x * s + h.y * c); cN.yz = vec2(cN.y * c - cN.z * s, cN.y * s + cN.z * c);
    cP.x += sin(cT * .7 + q.y * 63.) * .011 * cP.y; cP.y += (1. - q.w) * iA.z * .055 * abs(sin(cT * 5.1 + q.y * 9.)); vShut = mix(1., .3 + .7 * smoothstep(.35, 1.3, cP.y), q.z);
    c = cos(iP.w); s = sin(iP.w); cP *= iA.y; cP = vec3(c * cP.x - s * cP.z, cP.y, s * cP.x + c * cP.z) + iP.xyz; cN = vec3(c * cN.x - s * cN.z, cN.y, s * cN.x + c * cN.z);
  }`, CUT = `
  uniform mediump sampler2DArray cCol, cAux; varying vec2 vP; flat varying vec4 vTint, vLow; flat varying float vLayer; varying float vFace, vBand, vShut;
  vec4 cloth() { vec4 x = texture(cAux, vec3(vP, vLayer)); if (x.b < .5 || vTint.a < 0.) discard; return x; }`;
/** One shader for all the figures. uni: what they share. */
function matter(uni) {
  const m = owns(new THREE.MeshStandardMaterial({ roughness: .86 })); m.name = 'square-people'; m.userData.noStandIn = true;
  const vert = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#ifndef CROWD_N\nfigure(position, normal);\n#endif\nvec3 transformed = cP; vec3 moveOwn = vec3(0.); float landOwn = landAt(iP.xz);').replace('#include <beginnormal_vertex>', '#define CROWD_N\nfigure(position, normal); vec3 objectNormal = cN;'); };
  m.onBeforeCompile = s => { vert(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CUT).replace('#include <map_fragment>', `
    { vec4 x = cloth(); vec3 t = texture(cCol, vec3(vP, vLayer)).rgb; bool worn = vFace > 2.5 && vFace < 5.5; diffuseColor.rgb = worn ? vTint.rgb : t * mix(vec3(1.), vTint.rgb, x.a); if (vLow.a > .5 && vBand > 1.5) diffuseColor.rgb = vLow.rgb; else if (vLow.a > .5 && vBand > .5) diffuseColor.rgb = vec3(.016); diffuseColor.rgb *= vShut; }`); };
  m.customProgramCacheKey = () => 'square-people'; return m;
}
/** The triangles I of a body in two poses. A, B: bones at rest and with the arms up. sash: where its band lies, as dressed() tells it. */
function cast(src, I, A, B, b, sash) {
  const { position: P, aN: N, aUv: T, aB: J, aW: W, aDetail: D } = src.attributes, id = new Map(), L = []; const idx = new Uint16Array(I.length); for (let i = 0; i < I.length; i++) { let k = id.get(I[i]); if (k === undefined) { id.set(I[i], k = L.length); L.push(I[i]); } idx[i] = k; }
  const n = L.length, p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), n0 = new Int8Array(n * 4), n1 = new Int8Array(n * 4), uv = new Uint16Array(n * 2), s = new Uint8Array(n * 4), nk = new Float32Array(n * 3), v = [0, 0, 0], m = [0, 0, 0], neck = b.J[4], at = [1, 2].map(r => A[48 + r * 4] * neck[0] + A[48 + r * 4 + 1] * neck[1] + A[48 + r * 4 + 2] * neck[2] + A[48 + r * 4 + 3]);
  for (let i = 0; i < n; i++) {
    const q = L[i], x = P.array[q * 3], y = P.array[q * 3 + 1], z = P.array[q * 3 + 2], a = N.array[q * 4], c = N.array[q * 4 + 1], d = N.array[q * 4 + 2]; for (const [O, p, nn] of [[A, p0, n0], [B, p1, n1]]) { v[0] = v[1] = v[2] = m[0] = m[1] = m[2] = 0; for (let j = 0; j < 4; j++) { const w = W.array[q * 4 + j] / 255; if (!w) continue; const o = J.array[q * 4 + j] * 12; for (let r = 0; r < 3; r++) { const k = o + r * 4; v[r] += w * (O[k] * x + O[k + 1] * y + O[k + 2] * z + O[k + 3]); m[r] += w * (O[k] * a + O[k + 1] * c + O[k + 2] * d); } } const l = 127 / (Math.hypot(...m) || 1); p.set(v, i * 3); for (let r = 0; r < 3; r++) nn[i * 4 + r] = m[r] * l; }
    let core = 0, head = 0, leg = 0; for (let j = 0; j < 4; j++) { const k = J.array[q * 4 + j], w = W.array[q * 4 + j] / 255; if (k < 4 || k === 14 || k === 18) core += w; if (k === 5 || k > 27) head += w; if (k === 4) head += w * .4; if (k === 14 || k === 15 || k === 18 || k === 19) leg += w; }
    const slot = N.array[q * 4 + 3], h = (y - sash[0]) / sash[1]; s[i * 4] = D.array[q * 4 + 2] || b.layer; s[i * 4 + 1] = slot; s[i * 4 + 2] = slot > 2 && slot < 6 && core > .5 && Math.abs(h) < 1 ? 1 : slot > 2 && slot < 5 && core > .5 && h < -.9 || slot === 1 && leg > .5 ? 2 : 0; uv[i * 2] = T.array[q * 2]; uv[i * 2 + 1] = T.array[q * 2 + 1]; nk[i * 3] = at[0]; nk[i * 3 + 1] = at[1]; nk[i * 3 + 2] = head;
  }
  const g = new THREE.InstancedBufferGeometry(), put = (k, a, l, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, l, norm)); put('position', p0, 3); put('normal', n0, 4, true); put('aP1', p1, 3); put('aN1', n1, 4, true); put('aUv', uv, 2, true); put('aS', s, 4); put('aNeck', nk, 3); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.instanceCount = 0; return g;
}

/** What throws the shadow of a figure: a body and a head in a few dozen triangles, never seen themselves. The true figures cost more in the picture of the shadows than in the picture itself. */
function shades(max) {
  const g = new THREE.InstancedBufferGeometry(), b = mergeGeometries([new THREE.CylinderGeometry(.21, .12, 1.42, 7).translate(0, .73, 0), new THREE.SphereGeometry(.115, 7, 5).translate(0, 1.6, -.01)]); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setIndex(b.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
  const vert = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#define MOVE_OWN\nattribute vec4 iP;').replace('#include <begin_vertex>', 'vec3 transformed = position * iP.w + iP.xyz, moveOwn = vec3(0.); float landOwn = landAt(iP.xz);'); }, m = owns(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), d = owns(new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking })); m.onBeforeCompile = d.onBeforeCompile = vert; m.customProgramCacheKey = () => 'square-shades'; d.customProgramCacheKey = () => 'square-shades-dark';
  const o = new THREE.Mesh(g, m); o.customDepthMaterial = d; o.frustumCulled = false; o.castShadow = true; o.cap = max; return o;
}

export class Throng {
  /** colla: who lends the living ones. */
  constructor(G, scene, colla, mid = [0, 0]) { Object.assign(this, { G, colla, mid, close: 0, shut: 0, bare: .8, /* metres squared round the eye that stay empty */ all: [], t: 0, joy: 0, gaze: 0, live: 16 }); this.group = new THREE.Group(); this.group.name = 'square-people'; this.group.visible = false; scene.add(this.group); }
  /** Casts the figures: for each body and pose a fine, a middle, a far one and one for across the square. */
  async cast(max = 2600) {
    await MeshoptSimplifier.ready; const C = this.G.traffic.people.crowd, B = this.colla.B, src = C.geometry, X = src.index.array, P = src.attributes.position.array; this.pal = new THREE.DataTexture(new Float32Array(max * WIDE * 4), WIDE, max, THREE.RGBAFormat, THREE.FloatType); this.uni = { cPal: { value: this.pal }, cT: { value: 0 }, cCol: { value: C.tex[0] }, cAux: { value: C.tex[1] } }; const m = matter(this.uni); this.kinds = []; this.group.add(this.shade = shades(620));
    for (const [i, id] of [...LOOKERS, ...HANDS].entries()) { const press = i >= LOOKERS.length;
      const b = B[id]; if (!b) continue; const part = l => X.slice(b.lods[l].start / 4, b.lods[l].start / 4 + b.lods[l].count), fine = part(1), far = part(2); const less = (I, n, e) => { let lo = Infinity, hi = 0; for (const v of I) { if (v < lo) lo = v; if (v > hi) hi = v; } return MeshoptSimplifier.simplify(I.map(v => v - lo), P.slice(lo * 3, hi * 3 + 3), 3, 3 * n, e)[0].map(v => v + lo); }, mid = less(fine, 760, .05), dot = less(far, 170, .2), sash = dressed(B, { who: id, dress: 'green' }, 1).pal.slice(41, 43);
      for (let k = 0; k < (press ? 1 : 2); k++) { const A = new Float32Array(NB * 12), Z = new Float32Array(NB * 12), p = { b, K: b.H / 1.75, u: 1, t: i * 3.1 + k, seed: i + k * .5, kind: (i + k * 4) % REST.length }; shape(b, REST[p.kind](p), A); shape(b, press ? push({ ...p, ...PUSH }) : cheer({ ...p, joy: 1 }), Z); this.kinds.push({ id, b, press, pose: p.kind, lods: [fine, mid, far, dot].map((I, l) => { const g = cast(src, I, A, Z, b, sash), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.n = 0; o.cap = l > 1 ? 260 : 90; for (const q of ['iP', 'iA']) g.setAttribute(q, new THREE.InstancedBufferAttribute(new Float32Array(o.cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); this.group.add(o); return o; }) }); }
      if (i % 3 === 2) await new Promise(r => setTimeout(r));
    }
    this.max = max; return this;
  }
  /** L: [{ x, z, up (metres above the street), yaw, dress, deep 0..1: how closely others stand round them, still, spot: [x, z] of whoever goes into the pinya }], filled in from the first row of the sheet on. */
  fill(L, B = this.colla.B) {
    const kinds = this.kinds.filter(k => !k.press), arms = this.kinds.filter(k => k.press), D = this.pal.image.data, S = this.G.streets; this.empty(); this.all = L.slice(0, this.max).map((o, i) => {
      const n = 5000 + i * 7, K = o.spot ? arms : kinds, k = K[Math.floor(rnd(n, 2) * K.length)], dress = o.dress ?? 'plain', { b, pal } = dressed(B, { who: k.id, dress }, n), tall = o.tall ?? 1.58 + .26 * rnd(n, 12), y = o.up ?? S.height(o.x, o.z), ph = rnd(n, 9); D.set(pal.slice(0, 40), i * WIDE * 4); D.set([pal[40], ph, o.deep ?? .8, o.spot ? 1 : 0], (i * WIDE + SLOTS) * 4);
      const mid = this.mid, r = Math.hypot(o.x - mid[0], o.z - mid[1]) || 1, m = o.up === undefined ? 2.35 * Math.exp(-(r - 6.4) / 7) : 0; /* the whole square presses inwards when the pinya closes */
      return { n, k, tx: o.spot ? o.spot[0] - o.x : (mid[0] - o.x) / r * m, tz: o.spot ? o.spot[1] - o.z : (mid[1] - o.z) / r * m, spot: o.spot, arms: 0, gone: 0, way: o.spot ? Math.atan2(mid[0] - o.spot[0], o.spot[1] - mid[1]) : 0, dress, x: o.x, z: o.z, y, yaw: o.yaw, tall, size: tall / b.H, ph, still: o.still || 0, row: i, joy: 0, u: 0, ox: 0, oz: 0, who: k.id, live: null };
    }); this.close = this.shut = 0; this.pal.needsUpdate = true; this.group.visible = true;
  }
  /** Those who press in put on another shirt: another colla has its turn. */
  wear(dress) { const D = this.pal.image.data; for (const p of this.all) if (p.spot && p.dress !== dress) { p.dress = dress; D.set(dressed(this.colla.B, { who: p.k.id, dress }, p.n).pal.slice(0, 40), p.row * WIDE * 4); if (p.live) { this.colla.drop(p.live); p.live = null; this.alive.splice(this.alive.indexOf(p), 1); } } this.pal.needsUpdate = true; }
  /** The pinya closed (1) or open (0) at once. */
  jump(k) { this.close = this.shut = k; for (const p of this.all) if (p.spot) p.gone = p.arms = k; }
  /** Once a frame, before colla.draw(). to: how high they look, 0..1; joy 0..1; her: { x, z } or null. */
  draw(dt, { gaze = 0, joy = 0, her = null } = {}) {
    if (!this.group.visible) return; const cam = this.G.camera, e = cam.matrixWorld.elements, ex = cam.position.x, ez = cam.position.z, ey = cam.position.y + under(cam), fx = -e[8], fy = -e[9], fz = -e[10], half = Math.atan(Math.tan(cam.fov * PI / 360) * Math.hypot(1, cam.aspect)) + .03, ch = Math.cos(half), sh = Math.sin(half), S = this.all, near = this.near ??= []; this.t += dt; this.uni.cT.value = this.t; this.joy += (joy - this.joy) * (1 - Math.exp(-dt * 3)); this.gaze += (gaze - this.gaze) * (1 - Math.exp(-dt * 1.6)); for (const k of this.kinds) for (const o of k.lods) o.n = 0; near.length = 0; const Q = this.shade, qa = Q.geometry.attributes.iP; let qn = 0;
    this.shut += clamp(this.close - this.shut, -dt / 3.4, dt / 3.4); const press = this.shut * this.shut * (3 - 2 * this.shut), k6 = 1 - Math.exp(-dt * 6), up = this.gaze * .62; const lx = her ? ex - her.x : 0, lz = her ? ez - her.z : 0, ll = lx * lx + lz * lz || 1; /* from her to the eye */ let shown = 0; for (const p of S) {
      let q = press; if (p.spot) { const g0 = p.gone; p.gone += clamp((this.close ? 1 : 0) - p.gone, -dt / 1.9, dt / 1.9) * (this.close ? this.shut > p.ph * .55 ? 1 : 0 : this.shut < 1 - p.ph * .4 ? 1 : 0); p.pace = Math.abs(p.gone - g0) / dt * Math.hypot(p.tx, p.tz); q = p.gone; p.arms += (clamp((p.gone - .8) * 5, 0, 1) - p.arms) * k6; }
      let gx = 0, gz = 0; if (her) { let dx = p.x + p.tx * q - her.x, dz = p.z + p.tz * q - her.z; const s = clamp((dx * lx + dz * lz) / ll, 0, 1); dx -= lx * s; dz -= lz * s; const d = dx * dx + dz * dz; if (d < ROOM * ROOM * 1.7) { const l = Math.sqrt(d) || .01, m = Math.max(0, ROOM - l) + .12; gx = dx / l * m; gz = dz / l * m; } } if (gx || gz || p.ox || p.oz) { p.ox += (gx - p.ox) * k6; p.oz += (gz - p.oz) * k6; if (!gx && Math.abs(p.ox) + Math.abs(p.oz) < .002) p.ox = p.oz = 0; }
      const x = p.X = p.x + p.ox + p.tx * q, z = p.Z = p.z + p.oz + p.tz * q, dx = x - ex, dz = z - ez, h = p.h ??= H(p.x, p.z), dy = p.y + h + .9 - ey, d2 = dx * dx + dy * dy + dz * dz; if (d2 < this.bare) { p.seen = false; p.d = 999; continue; } /* nobody is looked out of from inside */ const f = dx * fx + dy * fy + dz * fz, side = Math.sqrt(Math.max(0, d2 - f * f)), want = clamp(this.joy * 1.9 - p.ph * .8, 0, 1) * (1 - p.still); p.joy += (want - p.joy) * k6; p.d = d2; if (d2 < 200 && qn < Q.cap && f > -5) { const i = qn++ * 4; qa.array[i] = x; qa.array[i + 1] = p.y; qa.array[i + 2] = z; qa.array[i + 3] = p.tall / 1.75; } if (f * ch < -1.2 || side * ch - f * sh > 1.2) { p.seen = false; continue; } p.seen = true; shown++; if (d2 < LIVE * LIVE) near.push(p); if (p.live) continue;
      const D = d2 < FAR[0] * FAR[0] ? 0 : d2 < FAR[1] * FAR[1] ? 1 : d2 < FAR[2] * FAR[2] ? 2 : 3, L = p.k.lods; let o = L[D]; if (o.n >= o.cap) o = L[D === 2 ? 3 : 2]; if (o.n >= o.cap) continue; const i = o.n++ * 4, a = o.geometry.attributes.iP.array, b = o.geometry.attributes.iA.array; a[i] = x; a[i + 1] = p.y; a[i + 2] = z; a[i + 3] = p.turn = p.spot ? p.yaw + Math.atan2(Math.sin(p.way - p.yaw), Math.cos(p.way - p.yaw)) * Math.min(1, q * 3) : p.yaw; b[i] = p.row; b[i + 1] = p.size; b[i + 2] = p.spot ? Math.max(p.arms, p.joy * .9 * (1 - p.gone)) : p.joy; b[i + 3] = up;
    }
    Q.geometry.instanceCount = qn; Q.visible = qn > 0; qa.clearUpdateRanges(); qa.addUpdateRange(0, qn * 4); qa.needsUpdate = true; let tris = 0; for (const k of this.kinds) for (const o of k.lods) { o.visible = o.n > 0; const g = o.geometry; g.instanceCount = o.n; if (!o.n) continue; tris += o.n * g.index.count / 3; for (const q of [g.attributes.iP, g.attributes.iA]) { q.clearUpdateRanges(); q.addUpdateRange(0, o.n * 4); q.needsUpdate = true; } } this.count = { shown, tris, live: this.alive?.length || 0 };
    this.wake(near, dt, up);
  }
  /** The nearest live: from the next picture on they are drawn with bones. */
  wake(near, dt, up) {
    const C = this.colla, A = this.alive ??= []; near.sort((a, b) => a.d - b.d); const far = (LIVE + .8) ** 2; for (let i = A.length - 1; i >= 0; i--) { const p = A[i], q = p.live; if (p.d > far || !p.seen && p.d > 9) { C.drop(q); p.live = null; A.splice(i, 1); continue; } const S = q; S.x = p.X; S.z = p.Z; S.up_ = up / .62; S.joy = p.joy; S.yaw = p.spot ? p.yaw + Math.atan2(Math.sin(p.way - p.yaw), Math.cos(p.way - p.yaw)) * Math.min(1, p.gone * 3) : p.yaw; if (p.spot) { const go = p.pace > .1; S.pose = go ? null : p.gone > .9 ? push : look; C.step(S, go ? p.pace : 0, dt); } }
    for (const p of near) { if (p.live) continue; if (A.length >= this.live) break; const q = C.add({ n: p.n, who: p.who, dress: p.dress, tall: p.tall, wide: 1, x: p.X, y: p.y + p.h, z: p.Z, yaw: p.yaw, ...p.spot ? PUSH : {}, low: 1, live: 1, kind: p.k.pose, joy: p.joy, up_: up / .62, pose: p.gone > .9 ? push : look }); if (!q) break; p.live = q; A.push(p); }
  }
  empty() { for (const p of this.alive || []) if (p.live) { this.colla.drop(p.live); p.live = null; } if (this.alive) this.alive.length = 0; this.all = []; this.joy = this.gaze = 0; this.group.visible = false; }
}
/** The same two poses for whoever lives. */
function look(p) { return p.joy > .02 ? cheer(p) : REST[p.kind](p); }
