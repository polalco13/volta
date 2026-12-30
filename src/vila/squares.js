// Puts the squares of the old town in order: squares-data.js says what lies and stands where. props.js asks furnish() for each cell; the floors are laid once.
import { KERB } from '../ground.js'; import { CELL, cellOf } from '../pack.js'; import { Still } from '../still.js'; import { hash } from '../data.js'; import { SQUARES, THINGS, KEEP } from './squares-data.js';
export const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) on = !on; } return on; };
const boxOf = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))], within = (B, x, z) => x >= B[0] && x <= B[2] && z >= B[1] && z <= B[3];
const OUT = SQUARES.map(q => ({ q, P: q.out, B: boxOf(q.out) })), HIGH = SQUARES.filter(q => q.up).map(q => ({ P: q.up.poly, B: boxOf(q.up.poly), h: q.up.h }));
/** Height of the promenade and the terrace for wheels, feet and trees; null everywhere else. */
export const deck = (x, z) => { for (const q of HIGH) if (within(q.B, x, z) && inside(q.P, x, z)) return KERB + q.h(x, z); return null; };
/** Ground that is another in truth than on the map: { to: 1 paving, 2 lawn, 3 sand }. The last one that lies there counts. */
const SOIL = SQUARES.flatMap(q => q.floors).filter(f => f.soil).map(f => ({ P: f.poly, B: boxOf(f.poly), to: f.soil })), soilAt = (x, z) => SOIL.findLast(q => within(q.B, x, z) && inside(q.P, x, z))?.to;
/** No lawn grows and nothing is planted where the map has a lawn and the town has paving or sand. */
export const bare = (x, z) => (soilAt(x, z) ?? 2) !== 2;
const squareAt = (x, z) => OUT.find(o => within(o.B, x, z) && inside(o.P, x, z))?.q;

export class Squares {
  constructor(props) { this.p = props; this.f = new Map(); props.s.deck ??= deck; props.s.bare ??= bare; }
  async load(say, dress) { for (const [id, o] of Object.entries(THINGS)) { const f = await this.p.still(new Still(this.p.scene, id, [], { ...o, farShadow: false })); if (f) { dress(f); this.f.set(id, f); } say?.(); } }
  /** Lays the floors. */
  async lay(scene, ready) { const { floors } = await import('./paving.js'); for (const q of SQUARES) for (const m of floors(q.floors)) { await ready?.(m, scene); scene.add(m); } }
  /** The furniture that the map's rules put inside a square makes room. */
  clear(c, L, K) { this.soil(c); const free = o => !squareAt(o.x, o.z) && !KEEP.some(([x, z, r]) => Math.hypot(o.x - x, o.z - z) < r); K.lamp = L.street_lamp = (K.lamp || []).filter(o => squareAt(o.x, o.z)?.lamps ?? !squareAt(o.x, o.z)); for (const k of ['park_bench', 'bollard', 'litter_bin', 'road_works']) if (L[k]) L[k] = L[k].filter(free); for (const k in L.things) L.things[k] = L.things[k].filter(free);
    for (const t of K.tree) for (const q of SQUARES) for (const [id, x, z] of q.things) { const r = THINGS[id].keep && THINGS[id].r; if (!r) continue; const d = Math.hypot(t.x - x, t.z - z), far = r + .8; if (d < far) { const l = d || 1; t.x = x + (d ? (t.x - x) / l : 1) * far; t.z = z + (t.z - z) / l * far; } } /* a tree of the map that would grow out of a steel drum steps aside */ }
  /** The map underfoot, half a metre to a square, learns what lies there: it is what wheels, feet and the grass ask. */
  soil(c) { const T = this.p.s.g.tile; for (const [k, r] of c.rasters) { const [tx, tz] = k.split(',').map(Number), x0 = tx * T, z0 = tz * T; for (const { P, B, to } of SOIL) for (let j = Math.max(0, Math.floor((B[1] - z0) * 2)); j < Math.min(512, (B[3] - z0) * 2); j++) for (let i = Math.max(0, Math.floor((B[0] - x0) * 2)); i < Math.min(512, (B[2] - x0) * 2); i++) if (r[j * 512 + i] > 0 && inside(P, x0 + i / 2 + .25, z0 + j / 2 + .25)) r[j * 512 + i] = to; } }
  /** Cars that stand where no kerb is: { at: [x, z], yaw }. They join the fleets of src/parking.js and leave with the cell. */
  park(c, list) {
    const K = this.p.parking, S = this.p.s; if (!K || !c.parked) return; const n = c.parked.length, shade = n - 2;
    list.forEach(([x, z, yaw], i) => { if (cellOf(x) !== c.cx || cellOf(z) !== c.cz) return; const j = [0, 1, 5, 2, 0, 5, 6][Math.floor(hash(x * 7 | 0, i) * 7)], f = K.fleets[j], f2 = K.fleets[shade], y = S.height(x, z), q = { x, y, z, yaw: yaw + (hash(i, 9) - .5) * .07, color: K.constructor.BODY[Math.floor(hash(i, x | 0) * K.constructor.BODY.length)], id: i, dirt: hash(i, 5) }, s = { x, y: y + .012, z, yaw: q.yaw, scale: [2.3, 1, 4.9] }; f.join([q]); f2.join([s]); c.parked.push([f, [q]], [f2, [s]]);
      const b = [[x, z, Math.sin(yaw), -Math.cos(yaw), 2.15, .92, 0], x - 3.2, z - 3.2, x + 3.2, z + 3.2]; K.boxes.add(...b); c.boxes.push(b); });
  }
  /** Puts up what stands in the squares inside this cell. Lamps join the cell's lamps and seats its seats, so that they light up, seat people and leave with it. */
  furnish(c, L, K) {
    const S = this.p.s, all = new Map(), near = (x, z, r) => K.tree.some(t => Math.abs(t.x - x) < r && Math.abs(t.z - z) < r), put = (id, x, z, yaw, more) => { if (cellOf(x) !== c.cx || cellOf(z) !== c.cz) return; if (!all.has(id)) all.set(id, []); all.get(id).push({ x, y: S.height(x, z), z, yaw, state: {}, ...more }); };
    for (const q of SQUARES) {
      if (q.cars) this.park(c, q.cars);
      for (const [id, x, z, yaw, more] of q.things) { if (id === 'caixa_olivera' && near(x, z, 1.6)) continue; const t = THINGS[id], w = t.seat ? 1.1 : (t.r || 1) + .35; let a = 0; if (!t.keep || t.seat) for (const s of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) if (!near(x + Math.cos(yaw) * s, z + Math.sin(yaw) * s, w)) { a = s; break; } /* a tree has the first right to its place */ put(id, x + Math.cos(yaw) * a, z + Math.sin(yaw) * a, yaw, more); }
    }
    for (const [id, list] of all) {
      const f = this.f.get(id), t = THINGS[id]; if (!f) continue;
      for (const o of list) {
        const prop = t.keep ? undefined : { item: o, fleet: f }, C = Math.cos(o.yaw), N = Math.sin(o.yaw), at = (a, b) => [o.x + C * a - N * b, o.z + N * a + C * b], block = (x, z, w, d) => { const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => at(x + i * w / 2, z + j * d / 2)); P.forEach((p, i) => S.wall(...p, ...P[(i + 1) % 4], true, prop)); };
        if (t.r) S.post(o.x, o.z, t.r, prop); if (t.box) block(0, 0, ...t.box); for (const b of t.boxes || []) block(...b); if (t.arc) { const [r, half, w] = t.arc; for (let i = -6; i <= 6; i++) S.post(...at(Math.sin(i / 6 * half) * r, Math.cos(i / 6 * half) * r), w); }
        if (t.bulb && prop) prop.onBreak = () => this.p.extinguish(c, o);
      }
      f.join(list); c.crowds.push([f, list]);
      if (t.bulb) for (const o of list) { Object.assign(o, { bulb: t.bulb, lamp: t.lamp, id: Math.round(o.x * 7 + o.z * 13) }); K.lamp.push(o); this.p.lampGrid.add(o, o.x, o.z, o.x, o.z); } if (t.seat) { (L.park_bench ??= []).push(...list); (this.p.L.park_bench ??= []).push(...list); }
    }
  }
}
