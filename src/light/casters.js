import * as THREE from 'three';
import { Crowd } from '../kit.js'; import { matrix } from '../still.js'; import { Copies, SHADE } from '../green/forest.js'; import { WOOD, FAR } from '../green/mat.js'; import { CAT } from '../models/index.js'; import { H } from '../land.js';

const NOWHERE = { add() {} }, MANY = 48, LEAVES = 32, STAND = 'still';
const corners = o => (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3;
class Key { constructor() { this.v = 17; } add(n) { this.v = Math.imul(this.v, 31) + (n | 0) | 0; } at(q) { this.add(q.x * 8); this.add(q.z * 8); } }

export class Casters {
  constructor({ scene, cells, houses, world, props, traffic }) { Object.assign(this, { scene, cells, relief: houses.relief, world, props, traffic, out: [], off: new Set(), turn: 0 }); this.pools = [new Map(), new Map()]; }
  get forest() { return this.props.green.forest; }
  /** Marks what stands still, so that the picture of what moves leaves it out. */
  mark() {
    const still = o => { if (o) o.userData[STAND] = true; }, F = this.forest; for (const c of this.cells.live.values()) still(c.group); [this.relief.group, this.relief.seed, this.relief.stores.group, this.props.clutter.a, F.woods?.canopy.m, this.scene.userData.horizon?.air].forEach(still);
    for (const k of F.kinds) for (const c of k.all) still(c.m); for (const k of F.stands || []) { still(k.near.m); still(k.mid.m); } for (const f of this.fleets()) for (const c of [f.a, f.b]) c?.meshes.forEach(still);
    for (const q of this.world.marks) { still(q.near); still(q.far); for (const [b] of q.ids) still(b); }
    for (const T of this.traffic.types) for (const m of T.fleet?.b?.meshes || []) if (m.joint !== T.fleet.b.root) still(m);
  }
  /** Placed crowds; people that dance or play on one spot are none of them. */
  *fleets() { for (const f of this.world.fleets) if (f.grid && f.a?.c && !f.o.live && !CAT[f.id]?.meta.place?.moves) yield f; }
  /** What throws a shadow and may move. x, z, r: where the picture lies; vehicles beyond it are left out. */
  moving(x, z, r) { if (this.turn++ % 20 === 0) this.mark(); const L = this.out, off = this.off; L.length = 0; off.clear(); for (const T of this.traffic.types) for (const c of [T.fleet?.a, T.fleet?.b]) if (c && !c.items.some(q => Math.hypot(q.x - x, q.z - z) < r)) for (const m of c.meshes) off.add(m); for (const o of this.scene.children) if (o.visible && !o.userData[STAND] && !off.has(o)) L.push(o); for (const q of this.world.marks) if (q.near?.visible && q.near.userData.movers) L.push(...q.near.userData.movers); return L; }
  /** v: the View of a picture, level: 0 near without the leaves, 1 middle, 3 the leaves near by. -> { list: [{ o, n: triangles, ready(), done() }], key } */
  list(v, level) { const L = [], K = new Key(); if (level < 3) { this.houses(v, level, L, K); this.marks(v, level, L, K); this.street(v, level, L, K); this.clutter(v, level, L, K); } if (level) this.green(v, level === 1, L, K); return { list: L, key: K.v }; }
  houses(v, level, L, K) {
    const [x, z, r] = v.round(40); for (const c of this.cells.live.values()) if (c.state === 'ready' && Math.hypot(Math.max(0, Math.abs(c.x - x) - 256), Math.max(0, Math.abs(c.z - z) - 256)) < r) for (const o of c.meshes) if (o.castShadow) { L.push({ o, n: corners(o) }); K.add(o.id); }
    for (const c of this.relief.near || []) { const [a, b] = c.m, A = a?.geometry && a, B = b?.geometry && b, o = level ? B || A : A || B; if (!o?.big || !v.holds(c.x, H(c.x, c.z), c.z, 24, 30)) continue; L.push({ o, n: corners(o) * .4 }); K.at(c); if (!level) K.add(o === A); }
    for (const s of this.relief.stores.on) { const g = s.group[0]; if (!g || !v.holds(s.x, H(s.x, s.z), s.z, s.W, 6)) continue; for (const o of g.children) if (o.castShadow) { L.push({ o, n: corners(o) }); K.add(o.id); } }
  }
  marks(v, level, L, K) {
    const far = new Set(); for (const q of this.world.marks) { const g = q.near?.visible ? q.near : q.on && q.far; if (!g && !(q.on && q.ids.length) || !v.holds(q.cx, H(q.cx, q.cz), q.cz, q.r, q.h)) continue; const part = o => { if (o.isMesh && o.castShadow && o.visible) { L.push({ o, n: corners(o) }); K.add(o.id); } };
      if (g && g === q.near) { const m = g.userData.movers; for (const o of g.meshes) if (!m || o.parent === g) part(o); } else { g && g.traverse(part); for (const [b] of q.ids) if (b.castShadow) far.add(b); K.at(q); } }
    for (const o of far) L.push({ o, n: 8000 });
  }
  /** Copies of a shape for the shadows alone, the i-th lot of them. Each level has its own, for a shape is sent to the graphics card only once a frame. */
  pool(level, k, i, make) { const M = this.pools[level]; let P = M.get(k); if (!P) M.set(k, P = []); return P[i] ??= make(); }
  street(v, level, L, K) {
    for (const f of this.fleets()) {
      if (f.o.shadow === false) continue; const S = f.size ??= size(f.a); if (level && S.high < .45) continue; const [x, z, r] = v.round(S.high), who = f.grid.near(x, z, r).filter(q => !q.gone && v.holds(q.x, H(q.x, q.z) + (q.y || 0), q.z, S.rad, S.high * (Array.isArray(q.scale) ? q.scale[1] : 1))); if (!who.length) continue;
      if (!level && f === this.props.dockBikes && f.b) {
        const near = [], far = [];
        for (const q of who) (v.nearHome(q.x, q.z, 2 * f.o.near) ? near : far).push(q);
        this.streetCrowd(f.a, near, level, L, K);
        this.streetCrowd(f.b, far, level, L, K);
      } else this.streetCrowd(level && f.b || f.a, who, level, L, K, f.fill);
    }
  }
  streetCrowd(c, who, level, L, K, fill) {
    if (!who.length) return;
    const some = c.meshes.some(m => m.castShadow); K.add(c.meshes[0].id); for (const q of who) K.at(q);
    for (let i = 0; i < who.length; i += MANY) { const lot = who.slice(i, i + MANY), p = this.pool(level, c, i / MANY, () => { const p = new Crowd(NOWHERE, c.c, MANY); p.meshes.forEach((m, j) => { const o = c.meshes[j]; m.material = o.material; m.customDepthMaterial = o.customDepthMaterial; m.tinted = false; m.casts = some ? o.castShadow : m.castShadow; }); return p; }); let laid = false;
      const lay = () => { if (laid) return; laid = true; if (fill) lot.forEach((q, i) => { const m = q.m ??= matrix(q, c.lay); for (const o of p.meshes) o.instanceMatrix.array.set(m, i * 16); }); else p.set(lot); for (const o of p.meshes) { o.count = lot.length; o.instanceMatrix.needsUpdate = true; } };
      for (const o of p.meshes) if (o.casts) L.push({ o, n: corners(o) * lot.length, ready() { lay(); return true; } }); }
  }
  clutter(v, level, L, K) {
    const C = this.props.clutter, m = level ? C.b : C.a; if (!m) return; const [x, z, r] = v.round(3), who = C.grid.near(x, z, r).filter(q => !q.gone && !q.K.place.flat && v.holds(q.x, H(q.x, q.z) + (q.y || 0), q.z, 1, 3)); if (!who.length) return; const c = v.at; for (const q of who) q.d = Math.hypot(q.x - c.x, q.z - c.z); who.sort((a, b) => a.d - b.d); for (const q of who) K.at(q);
    let was; L.push({ o: m, n: 12000, ready() { was = m.list || []; C.fill(m, who, level ? 'b' : 'a'); return true; }, done() { C.fill(m, was, level ? 'b' : 'a'); } });
  }
  /** wide: for the middle picture. Trees are whole near by, a few large cards further off, and beyond SHADE they throw none: through that much air their shade is only a haze. Near and far are measured from v.home, so that no tree changes while one rides. */
  green(v, wide, L, K) {
    const F = this.forest, by = new Map(), put = (k, o, n, r, d = 0) => { const q = k.geo.userData[r], key = r + n; let e = by.get(k); if (!e) by.set(k, e = new Map()); if (!e.has(key)) e.set(key, { q, n, d, L: [] }); e.get(key).L.push(o); }, c = v.at, [x, z, r] = v.round(20);
    for (const o of F.grid.near(x, z, r)) { const k = o.kind, q = k.o; if (q.shadow === false || !q.pic && wide && ((q.see ?? 60) <= 50 || Math.hypot(o.x - c.x, o.z - c.z) > q.see)) continue; if (v.holds(o.x, H(o.x, o.z), o.z, (k.geo.userData.crown?.r ?? 1.5) * o.sx, (k.geo.userData.h ?? 3) * o.sy)) { const d = q.pic ? Math.hypot(o.x - v.home[0], o.z - v.home[1]) : 0; if (d < SHADE) put(k, o, q.pic ? 1 : 0, d > FAR.b ? 'c' : 's', d > FAR.b ? 999 : 0); } }
    const W = F.woods;
    if (W?.by) {
      const reach = WOOD.b + (wide ? 52 : 11);
      for (const o of W.near(v.x, v.z, reach)) if (wide || v.holds(o.x, H(o.x, o.z), o.z, 4, 14)) put(o.kind, o, 2, 'c');
      if (!wide) {
        for (const o of W.bushes(v.x, v.z, 29)) if (o.kind.o.shadow !== false) put(o.kind, o, .3, 's');
        for (const o of W.wild?.near(v.x, v.z, 0) || []) if (o.kind.o.shadow !== false) put(o.kind, o, o.kind.id === 'garrigue' ? .3 : 0, 's');
      }
    }
    for (const [k, E] of by) for (const [, { q, n, d, L: all }] of E) { K.add(q[1]); for (const o of all) K.at(o); for (let i = 0; i < all.length; i += LEAVES) { const lot = all.slice(i, i + LEAVES), p = this.pool(+wide, q, i / LEAVES, () => new Copies(NOWHERE, k.geo, q, LEAVES, k.id + ':kept')); L.push({ o: p.m, n: q[1] / 3 * lot.length, ready() { p.begin(); for (const o of lot) p.add(o, n, d); p.end(); return true; } }); } }
    const m = W?.canopy.m; if (m && W.canopy.shade > 0) { L.push({ o: m, n: 60000 }); K.add(W.canopy.shade); }
  }
}
/** How far a model reaches from its middle and how high it is. */
function size(c) { let rad = .3, high = .1; for (const m of c.meshes) { const g = m.geometry; g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox, j = m.joint.position; rad = Math.max(rad, Math.hypot(Math.max(-b.min.x, b.max.x) + Math.abs(j.x), Math.max(-b.min.z, b.max.z) + Math.abs(j.z))); high = Math.max(high, b.max.y + j.y); } return { rad, high }; }
