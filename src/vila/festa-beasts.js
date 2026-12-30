// The beasts of the Festa Major out of their corners: the models that stand about the old town all year (beasts.js), made so that they can be carried, turned and danced. While they are out, their places on the squares are empty.
import * as THREE from 'three';
import { model } from '../world.js'; import { BEASTS } from '../cities/vilafranca-missions.js';
/** Where the dragon holds its six rockets (three in the mouth, one on each wing, one on the tail), and which way they spit: in its own frame, as the model has them. */
export const FIRE = [[[-.05, 1.13, -1.92], [-.25, -.25, -1]], [[0, 1.13, -1.94], [0, -.2, -1]], [[.05, 1.13, -1.92], [.25, -.25, -1]], [[-.72, 1.95, .08], [-1, .35, .1]], [[.72, 1.95, .08], [1, .35, .1]], [[0, 1.55, 1.95], [.05, .45, 1]]];

/** Takes a shape apart into the figures that stand side by side in it: every piece that hangs together goes to the figure whose middle is nearest. pick(piece) may turn one away. */
function split(geo, mids, pick) {
  const P = geo.attributes.position, n = P.count, ix = geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i), up = Uint32Array.from({ length: n }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; }, seen = new Map();
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`, q = seen.get(k); if (q === undefined) seen.set(k, i); else join(i, q); } for (let i = 0; i < ix.length; i += 3) { join(ix[i], ix[i + 1]); join(ix[i], ix[i + 2]); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, b = { x: 0, n: 0, lo: 1e9, hi: -1e9 }); const y = P.getY(i); b.x += P.getX(i); b.n++; b.lo = Math.min(b.lo, y); b.hi = Math.max(b.hi, y); }
  const to = new Map(); for (const [r, b] of box) { if (pick && !pick(b)) continue; const x = b.x / b.n; let best = 0; mids.forEach((m, i) => { if (Math.abs(m - x) < Math.abs(mids[best] - x)) best = i; }); to.set(r, best); }
  return mids.map((_, m) => { const I = []; for (let i = 0; i < ix.length; i += 3) if (to.get(root(ix[i])) === m) I.push(ix[i], ix[i + 1], ix[i + 2]); const old = new Map(), list = []; const J = I.map(i => { let j = old.get(i); if (j === undefined) { j = list.length; old.set(i, j); list.push(i); } return j; }); const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) { const s = a.itemSize, A = new a.array.constructor(list.length * s); list.forEach((i, j) => { for (let q = 0; q < s; q++) A[j * s + q] = a.array[i * s + q]; }); g.setAttribute(k, new THREE.BufferAttribute(A, s, a.normalized)); } g.setIndex(J); return g; });
}
/** Moves a shape so that `at` becomes its origin. */
const shift = (g, x, y, z) => { g.translate(-x, -y, -z); g.computeBoundingSphere(); return g; };

export class Entremesos {
  constructor(G) { this.G = G; this.all = {}; }
  need() { return this.built ||= this.build(); }
  async build() {
    const { G } = this, S = G.scene, one = (name, parts) => { const g = new THREE.Group(); g.name = 'festa ' + name; g.rotation.order = 'YXZ'; g.visible = false; for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); } S.add(g); return this.all[name] = g; }, whole = async id => (await model(id, 0)).list.map(p => [p.geo, p.mat]);
    one('drac', await whole('drac_vilafranca')); one('aliga', await whole('aliga_vilafranca'));
    for (const [id, mids, names, pick, up] of [['gegants_vilafranca', [-.85, .85], ['ferragut', 'elisenda'], null, 0], ['nans_vilafranca', [-.95, -.3, .42, 1.05], ['nan0', 'nan1', 'nan2', 'nan3'], b => b.lo > 1.05, 1.13]]) { const L = (await model(id, 0)).list, parts = names.map(() => []); for (const p of L) split(p.geo, mids, pick).forEach((g, i) => { if (g.index.count) parts[i].push([shift(g, mids[i], up, id[0] === 'n' ? [.1, -.25, -.2, .18][i] : 0), p.mat]); }); names.forEach((n, i) => one(n, parts[i])); }
    for (const k in this.all) for (const m of this.all[k].children) await G.firsts.ready(m, S); return this;
  }
  /** Out of their corners (true) or back in them. The walls round their places go with them. */
  out(on) {
    if (!!this.gone === on) return; this.gone = on; const { world, streets: S, vila } = this.G, B = vila.beasts; for (const f of world.fleets) if (BEASTS.some(b => b.id === f.id)) { for (const q of f.list) q.gone = on; f.dirty = true; }
    if (on) { B.near = () => null; this.walls = []; for (const b of B.all) for (const i of new Set(S.solid.near(b.x, b.z, 3))) { const w = S.side(i), r = [[w[0], w[1]], [w[2], w[3]]].map(([x, z]) => Math.hypot(x - b.x, z - b.z)); if (r[0] < 2.2 && Math.abs(r[0] - r[1]) < .01 && !S.wallProps.has(i)) { this.walls.push([i, w]); S.solid.take(i, ...w); } } } else { delete B.near; for (const [i, w] of this.walls || []) S.solid.add(i, ...w); this.walls = null; }
  }
  /** Sets one down: x, z in the street, the way it looks, how it leans forwards and to its right, how high it hops. */
  set(name, x, z, yaw, pitch = 0, roll = 0, hop = 0) { const g = this.all[name]; if (!g) return; g.visible = true; g.position.set(x, this.G.streets.height(x, z) + hop, z); g.rotation.set(-pitch, -yaw, -roll); }
  /** A big head on the shoulders of somebody of the crowd: it follows the joint of the head. */
  cap(name, folk, p) { const g = this.all[name]; const e = this.G.camera.position; if (!g || p.d > 60 || Math.hypot(p.x - e.x, p.z - e.z) < 2.1) { /* nor may a head that size stand before the lens */ if (g) g.visible = false; return; } const o = folk.C.data, W = folk.W, a = p.row * W * 4 + 60, J = p.b.J[5], v = r => o[a + r * 4] * J[0] + o[a + r * 4 + 1] * J[1] + o[a + r * 4 + 2] * J[2] + o[a + r * 4 + 3], c = Math.cos(p.yaw), s = Math.sin(p.yaw), k = p.scale, x = v(0) * k, y = v(1) * k, z = v(2) * k; g.visible = true; const X = p.x + c * x - s * z, Z = p.z + s * x + c * z; g.position.set(X, this.G.streets.height(p.x, p.z) + y - .1, Z); g.rotation.set(0, -p.yaw - .1 * Math.sin((p.beat || 0) * Math.PI / 2), .07 * Math.sin((p.beat || 0) * Math.PI)); g.scale.setScalar(.94); }
  hide() { for (const k in this.all) this.all[k].visible = false; this.out(false); }
}
