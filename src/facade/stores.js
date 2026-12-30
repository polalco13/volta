// Shops everybody knows, one file each in src/stores: placing them on the front of the house they stand in. See docs/STORES.md.
// A store takes the wall away over its width; its own front, glass and lit room (2.5 m deep) stand in the hole.
import * as THREE from 'three';
import { STORES } from '../stores/index.js'; import { BCN } from '../city.js';
import { compile, FINISH, uber } from '../kit.js';
import { project, clamp } from '../data.js';
import { H as groundAt } from '../land.js';
import { settle } from './shader.js'; import { premisesBy } from './chains.js';

const PAVE = .12, NEAR = 84, FAR = 210, LIST = BCN ? Object.values(STORES) : [], at = {};
/** Another city brings its own shops, and what the nameless ones sell, before the first house is built; those of Barcelona stay at home. */
export async function loadStores() { if (BCN) return; const [a, b] = await Promise.all([import('../vila/storefronts.js'), import('../vila/premises.js')]); LIST.push(...Object.values(a.STORES)); premisesBy(b.premises); }
export const stats = { placed: [], built: 0 };
const note = q => { if (!stats.placed.some(p => p[0] === q[0] && p[1] === q[1] && p[2] === q[2])) stats.placed.push(q); }; // a cell may come back
/** The fixed places of all stores: { m, x, z, nx, nz }. A third number after lat, lon is the compass direction the front faces. */
let spots; const places = () => spots ??= LIST.filter(m => m.meta.on !== 'landmark').flatMap(m => (m.meta.at || []).map(([lat, lon, face]) => { const [x, z] = project(lat, lon), a = face * Math.PI / 180; return { m, x, z, nx: face === undefined ? 0 : Math.sin(a), nz: face === undefined ? 0 : -Math.cos(a) }; }));
const NAMED = LIST.filter(m => !m.meta.at && m.meta.names?.length);
/** The store with this shop name that may stand anywhere. */
export const storeOf = name => name ? NAMED.find(m => m.meta.names.some(r => r.test(name))) : undefined;

/** Looks whether a store stands on front f, whose layout is L. It then gets f.gaps = [[from, to, top], ...] and the wall is left open there.
 *  called(i): the name over opening i of the ground floor. Returns the sites. */
export function claim(f, L, called) {
  const q = L.floors[0], want = [], out = []; if (!q || f.y0 > .5 || f.W < 1.6) return out;
  const test = typeof window !== 'undefined' && window.STORE; if (test) { f.at(f.W / 2, at); if (Math.abs(at.x) < 2 && at.z < 0) want.push([STORES[test], f.W / 2, true]); }
  else {
    for (const s of places()) { if (Math.abs(s.x - f.pts[0]) > f.W + 8 || Math.abs(s.z - f.pts[1]) > f.W + 8) continue; const p = f.pts; for (let i = 1; i < f.S.length; i++) { const l = f.S[i] - f.S[i - 1]; if (l < 1.5) continue; const tx = (p[i * 2] - p[i * 2 - 2]) / l, tz = (p[i * 2 + 1] - p[i * 2 - 1]) / l, dx = s.x - p[i * 2 - 2], dz = s.z - p[i * 2 - 1], t = dx * tx + dz * tz, o = -dx * tz + dz * tx; if (t < -.5 || t > l + .5 || Math.abs(o) > (s.nx || s.nz ? 9 : 5) || (s.nx || s.nz) && s.nx * -tz + s.nz * tx < .75) continue; want.push([s.m, f.S[i - 1] + clamp(t, 0, l), true]); break; } }
    if (q.openings && NAMED.length) q.openings.forEach((o, i) => { const m = !o.cont && storeOf(called?.(i)); if (m) want.push([m, o.x, false]); });
  }
  for (const [m, X] of want) {
    if (m.meta.open) { const s = within(f, L, q, m, X); if (s) { out.push(s); note([m.meta.id, Math.round(s.x), Math.round(s.z), +s.W.toFixed(1), +s.H.toFixed(1)]); } continue; }
    let k = 1; while (k < f.S.length - 1 && X > f.S[k]) k++; const lo = f.S[k - 1], hi = f.S[k], [w0, w1] = m.meta.width || [4, 8], full = hi - lo; let W = Math.min(w1, full), a, b; // a store stands on one straight stretch of wall
    if (q.openings?.length > 1) { // whole openings with half the piers beside them, so that no shop is cut in two
      const O = q.openings, cut = i => i <= 0 ? 0 : i >= O.length ? f.W : (O[i - 1].x + O[i - 1].w / 2 + O[i].x - O[i].w / 2) / 2, need = Math.min(w0, full) - .05; let i = O.findIndex((o, i) => X < cut(i + 1)), j = i + 1; if (i < 0) i = O.length - 1, j = O.length; while (cut(j) - cut(i) < need && (i > 0 || j < O.length)) { const l = i > 0 ? X - cut(i - 1) : 1e9, r = j < O.length ? cut(j + 1) - X : 1e9; if (l < r) i--; else j++; } a = cut(i); b = cut(j); }
    else if (q.n > 0 && q.bw > .8 && !q.openings) { // whole bays of windows
      const n = clamp(Math.round(Math.min(W, Math.max(w0, (w0 + w1) / 2)) / q.bw), 1, q.n), i = clamp(Math.round((X - q.x0) / q.bw - n / 2), 0, q.n - n); a = i ? q.x0 + i * q.bw : 0; b = i + n < q.n ? q.x0 + (i + n) * q.bw : f.W; } else { a = X - W / 2; b = X + W / 2; }
    a = Math.max(a, lo); b = Math.min(b, hi); if (a - lo < .5) a = lo; if (hi - b < .5) b = hi; if (out.some(s => a < s.b - .05 && b > s.a + .05) || f.gaps?.some(g => a < g[1] && b > g[0])) continue;
    W = Math.min(w1, b - a); let H = 0; for (let i = 0; i < (m.meta.floors || 1) && i < L.floors.length; i++) H += L.floors[i].h; H = Math.min(H, f.H - .3); const c = clamp(X, a + W / 2, b - W / 2); f.at(c, at);
    out.push({ m, a, b, W, H: H - PAVE, x: at.x, z: at.z, nx: at.nx, nz: at.nz, off: c - (a + b) / 2, seed: f.seed, wall: L.bare ?? L.color, base: f.base, group: [null, null], d: 1e9 }); (f.gaps ??= []).push([a, b, H]); note([m.meta.id, Math.round(at.x), Math.round(at.z), +W.toFixed(1), +H.toFixed(1)]);
  }
  return out;
}

/** A shop that keeps to the openings its house has, and leaves the wall round them alone. meta.open: how many more openings than the one with the door are its own, to the left and to the right. */
function within(f, L, q, m, X) {
  const O = q.openings; if (!O?.length) return; let i = 0; O.forEach((o, j) => { if (Math.abs(o.x - X) < Math.abs(O[i].x - X)) i = j; }); const [l, r] = m.meta.open, P = O.slice(Math.max(0, i - l), i + r + 1), z = P[P.length - 1], a = P[0].x - P[0].w / 2, b = z.x + z.w / 2, c = (a + b) / 2; if (f.gaps?.some(g => a < g[1] && b > g[0])) return; f.at(c, at); for (const o of P) (f.gaps ??= []).push([o.x - o.w / 2, o.x + o.w / 2, o.h]);
  return { m, a, b, W: b - a, H: Math.max(...P.map(o => o.h)) - PAVE, x: at.x, z: at.z, nx: at.nx, nz: at.nz, off: 0, seed: f.seed, wall: q.base?.color ?? L.color, base: f.base, group: [null, null], d: 1e9, own: { holes: P.map(o => ({ x: o.x - c, w: o.w, h: o.h - PAVE, head: o.head, deep: o.recess })), left: a, right: f.W - b, wall: q.base?.color ?? L.color } };
}

// ---------- drawing
let one; const inner = new Map();
/** uber() with the light of the shop: whatever stands behind the front (z > 0) is lit from within, by day a little, at night fully. */
function storeMat(porch) {
  if (porch !== undefined) { let m = inner.get(porch); if (!m) { const w = storeMat(); inner.set(porch, m = w.clone()); m.onBeforeCompile = (s, r) => { w.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('smoothstep(.12, .7, kP.z)', `smoothstep(${(porch + .12).toFixed(2)}, ${(porch + .7).toFixed(2)}, kP.z)`).replace('mix(.36, .3, uNight)', 'mix(.34, .46, uNight)'); }; m.customProgramCacheKey = () => 'store2p' + porch; } return m; } // a shop between the pillars of its own house: brighter by night, and behind a porch the light begins farther in
  if (one) return one; const u = uber(), m = one = u.clone(); m.name = 'store'; m.onBeforeCompile = (s, r) => { u.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .82) * smoothstep(.12, .7, kP.z) * (.65 + .35 * smoothstep(0., 1.8, kP.y)) * mix(.36, .3, uNight);'); }; m.customProgramCacheKey = () => 'store2'; return m;
}
/** Everything one material can draw goes into one shape. */
function pack(list, porch) {
  const L = list.filter(p => FINISH[p.slot]), out = []; let n = 0; for (const p of L) n += p.geo.attributes.position.count;
  if (n) { const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), A = new Uint8Array(n * 4); let o = 0; for (const p of L) { const g = p.geo.attributes, f = FINISH[p.slot], c = g.position.count; P.set(g.position.array.subarray(0, c * 3), o * 3); for (let i = 0; i < c; i++, o++) { const j = o * 4; N[j] = g.normal.getX(i) * 127; N[j + 1] = g.normal.getY(i) * 127; N[j + 2] = g.normal.getZ(i) * 127; C[j] = Math.min(1, g.color.getX(i)) * 65535; C[j + 1] = Math.min(1, g.color.getY(i)) * 65535; C[j + 2] = Math.min(1, g.color.getZ(i)) * 65535; C[j + 3] = 65535; A[j] = f[0] * 255; A[j + 1] = f[1] * 255; A[j + 2] = (f[2] || 0) * 255; A[j + 3] = Math.round((f[3] || 0) * 255); } p.geo.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4, true)); g.computeBoundingSphere(); out.push({ geo: g, mat: storeMat(porch) }); }
  for (const p of list) if (!FINISH[p.slot]) out.push(p); return out;
}
/** On a slope the front goes down to the pavement all along, as the wall round it does (settle() in shader.js); the floor of the room is level, at the height of the pavement before the middle. */
function slant(g, s) {
  const P = g.attributes.position, a = Math.atan2(-s.nx, -s.nz), c = Math.cos(a), n = Math.sin(a), mid = groundAt(s.x, s.z) - s.base; let moved = Math.abs(mid) > .01;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = clamp((z - .1) / .9, 0, 1), d = (groundAt(s.x + x * c, s.z - x * n) - s.base) * (1 - k) + mid * k; if (Math.abs(d) < .004) continue; P.setY(i, settle(Math.max(0, y + PAVE), d) - PAVE + Math.min(0, y + PAVE)); moved = true; }
  if (moved) { P.needsUpdate = true; g.boundingBox = null; g.computeBoundingSphere(); }
}
/** Builds a store as a group that stands on its place. Asked for near (0) or far (1). */
export async function raise(s, detail, pause) {
  let t = 0; const o = { W: s.W, H: s.H, seed: s.seed, ...s.own }, c = await compile({ meta: s.m.meta, build: async (k, d) => { t = performance.now(); const r = await s.m.build(k, d, o); fill(k, r, s); return r; } }, detail, pause), g = new THREE.Group(); g.name = 'store:' + s.m.meta.id;
  g.tris = 0; for (const p of pack(c.list, s.own && (s.m.meta.porch || 0))) { if (s.base !== undefined) slant(p.geo, s); const m = new THREE.Mesh(p.geo, p.mat); m.receiveShadow = true; m.castShadow = !detail && !p.mat.userData?.noShadow; m.matrixAutoUpdate = false; g.tris += (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3; g.add(m); }
  g.position.set(s.x, PAVE + (s.base === undefined ? 0 : s.base - groundAt(s.x, s.z)), s.z); g.rotation.y = Math.atan2(-s.nx, -s.nz); g.updateMatrix(); g.matrixAutoUpdate = false; stats.built++; g.ms = +(performance.now() - t).toFixed(1); return g;
}
/** The rest of the opening, where the store is narrower than the bays of the house: wall in the colour of the house, and a ceiling over the room. */
function fill(k, r, s) { const w = s.b - s.a, P = r.parts ||= {}, L = [], l = w / 2 - s.off - s.W / 2, q = w / 2 + s.off - s.W / 2; if (l > .02) L.push(k.box(l, s.H + PAVE, .4, s.wall, -(s.W + l) / 2, (s.H - PAVE) / 2, .2)); if (q > .02) L.push(k.box(q, s.H + PAVE, .4, s.wall, (s.W + q) / 2, (s.H - PAVE) / 2, .2)); if (L.length) P.plain = [P.plain, L].flat(3).filter(Boolean); }
const shed = g => { for (const m of g.children) m.geometry.dispose(); };

/** Stores that stand before a landmark model: at their place as it is, no wall is taken away. */
function standing(known) { const L = LIST.filter(m => m.meta.on === 'landmark').flatMap(m => m.meta.at.map(([lat, lon, face], i) => { const [x, z] = project(lat, lon), a = face * Math.PI / 180, W = m.meta.width[1]; return { m, a: 0, b: W, W, H: m.meta.height, x, z, nx: Math.sin(a), nz: -Math.cos(a), off: 0, seed: i + 1, group: [null, null], d: 1e9 }; })); known.push(...L); for (const s of L) note([s.m.meta.id, Math.round(s.x), Math.round(s.z), s.W, s.H]); return L; }

/** The stores near the rider. Relief owns one and tells it which squares are near; sites hang on the squares (c.S). */
export class Stores {
  constructor(scene) { this.group = new THREE.Group(); this.group.name = 'stores'; scene.add(this.group); this.on = new Set(); this.busy = false; this.tris = 0; this.known = []; }
  /** squares: those near by, or none when the rider is up in the air. */
  update(squares, x, z) {
    const now = new Set(); let next = null; this.tris = 0; for (const c of [...squares, { S: this.free ??= standing(this.known) }]) for (const s of c.S || []) { s.d = Math.hypot(s.x - x, s.z - z) - s.W / 2; if (s.d < FAR + 20) now.add(s); }
    for (const s of this.on) if (this.keep) now.add(s); /* the film sends nobody away */ else if (!now.has(s)) { this.drop(s, 0); this.drop(s, 1); s.gone = true; } this.on = now;
    for (const s of now) { s.gone = false; const k = s.d < NEAR + 10 && !s.group[0] ? 0 : s.d > NEAR - 14 && !s.group[1] ? 1 : -1; if (k >= 0 && (!next || s.d < next[0].d)) next = [s, k]; if (s.d > NEAR + 40 && !this.keep) this.drop(s, 0); const [a, b] = s.group, A = a && (s.d < NEAR || !b); if (a) a.visible = A; if (b) b.visible = !A; this.tris += A ? a.tris : b?.tris || 0; }
    if (next && !this.busy) { const [s, k] = next; this.busy = true; raise(s, k, () => new Promise(r => setTimeout(r))).then(async g => { await this.ready?.(g); /* main.js: shaders and shapes go to the graphics card before anybody sees them */ if (s.gone || s.group[k]) { g.removeFromParent(); shed(g); } else { s.group[k] = g; g.visible = false; this.group.add(g); } }).catch(e => { console.error(`store ${s.m.meta.id}: ${e.message}`); s.group[k] = Object.assign(new THREE.Group(), { tris: 0 }); }).finally(() => { this.busy = false; }); }
    return this.busy || !!next;
  }
  /** Remembers where a store stands, once. */
  know(s) { const i = this.known.findIndex(q => q.m === s.m && Math.abs(q.x - s.x) + Math.abs(q.z - s.z) < 1); if (i < 0) this.known.push(s); else this.known[i] = s; }
  sites() { return this.known; }
  drop(s, k) { const g = s.group[k]; if (g) { this.group.remove(g); shed(g); s.group[k] = null; } }
}
