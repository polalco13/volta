// The buses close by, with an inside and doors that open, in place of the ones of the crowd, which only show a picture of it. Each kind is built once, in pauses, when the first of it comes near.
import * as THREE from 'three';
import { compile, Crowd } from '../../kit.js';
import { pack } from '../../world.js';
import { bus, spec as city } from '../../models/tmb_bus.js';
import { spec as long } from '../../models/tmb_bus_long.js';
import { spec as amb } from '../../models/amb_bus.js';
import { spec as aero } from '../../models/aerobus.js';
import { inside, move, carrier, layout } from './inside.js';
/** Vilafranca puts its own bus in here (src/vila/bus.js). */
export const SPEC = { tmb_bus: city, tmb_bus_long: long, amb_bus: amb, aerobus: aero }, NEAR = 38, MOST = 3; // at NEAR its painted glass still hides the inside, see veil() in src/models/tmb_bus.js
const frame = () => new Promise(r => requestAnimationFrame(r)), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

export class Real {
  /** G: window.LDN */
  constructor(G) { this.G = G; this.kinds = new Map(); this.shown = []; this.ms = 0; }
  has(id) { return this.kinds.get(id)?.crowd; }
  /** Builds a kind beside the game. */
  need(id) { let K = this.kinds.get(id); if (K || !SPEC[id]) return K?.done; K = { crowd: null }; this.kinds.set(id, K); return K.done = this.make(id, K).catch(e => console.error('bus ' + id + ': ' + e.message, e.stack)); }
  async make(id, K) {
    const lap = []; let t1 = 0, ctx; const spec = K.spec = { ...SPEC[id], real: true, inside: c => ctx = c, move }; layout(spec); const t = performance.now(), c = await compile({ meta: { id: id + '_real', kind: 'vehicle' }, build: async (k, d) => { t1 = performance.now(); const r = bus(k, d, spec); lap.push(performance.now() - t1); await frame(); t1 = performance.now(); let most = 0; for (const _ of inside(ctx)) { const ms = performance.now() - t1; most = Math.max(most, ms); if (ms > 5) { await frame(); t1 = performance.now(); } } lap.push(most); await frame(); return r; } }, 0, frame); this.ms = Math.max(this.ms, performance.now() - t); await frame(); t1 = performance.now(); const q = pack(c); lap.push(performance.now() - t1); await frame(); this.light(q, spec.L / 2 - .32); await frame(); t1 = performance.now();
    const crowd = new Crowd(this.G.scene, q, MOST); crowd.items = [{ x: 0, y: -90, z: 0, color: 0xffffff, row: 0, state: {} }]; crowd.pose(0, true); for (const m of crowd.meshes) m.visible = false; const few = { traverse: f => crowd.meshes.forEach(f), traverseVisible() {} }; lap.push(performance.now() - t1); (this.laps ||= {})[id] = lap.map(Math.round); await this.G.world.prepare(few);
    for (const m of crowd.meshes) { m.geometry.drawRange.count = 0; m.visible = true; await frame(); await frame(); m.visible = false; m.geometry.drawRange.count = Infinity; } /* to the graphics card one by one */ crowd.items = []; crowd.pose(0, true); K.crowd = crowd;
  }
  /** By night the lamps under the ceiling light what is inside: it shines a little by itself. */
  light(c, H) { for (const p of c.list) { const A = p.geo.attributes.aM, P = p.geo.attributes.position; if (!A) continue; for (let i = 0; i < A.count; i++) { if (A.getZ(i) > 0 || A.getW(i) > .9) continue; const x = Math.abs(P.getX(i)), y = P.getY(i), z = Math.abs(P.getZ(i)); if (p.joint === 'root' && x < 1.235 && y > .33 && y < 2.67 && z < H) A.setZ(i, .042); /* A is a list of bytes, normalized */ } A.needsUpdate = true; } }
  /** Which buses are real in this frame; V: all that are about, keep: one that must stay (she is in it). */
  choose(V, x, z, keep) { const T = this.G.traffic.types, L = []; for (const v of V) { const d = Math.hypot(v.x - x, v.z - z), id = T[v.t].id; if (!SPEC[id]) continue; if (d < 70) this.need(id); v.away = v === keep ? 0 : d - (v.real ? 3 : 0); if (v.away < NEAR + T[v.t].L / 2 && this.has(id) && (v === keep || !v.hidden)) L.push(v); } L.sort((a, b) => a.away - b.away); L.length = Math.min(L.length, MOST); for (const v of this.shown) if (!L.includes(v)) { v.real = false; this.G.buses.boarding.empty(v); this.G.foot.cars.delete(v.car); v.car = null; } this.shown = L; for (const v of L) { v.real = true; if (!v.car) { v.car = carrier(this.kinds.get(T[v.t].id).spec, new THREE.Matrix4()); v.car.v = v; this.G.foot.cars.add(v.car); this.G.buses.boarding.fill(v); } } }
  /** After the buses have moved: where their floors are now, and the picture. */
  draw(t) { const T = this.G.traffic.types; for (const v of this.shown) { v.car.matrix.compose(P.set(v.x, v.y, v.z), Q.setFromEuler(E.set(0, -v.yaw, v.roll || 0)), ONE); for (const d of v.car.doors) d.open = v.open; if (v.riders) this.G.buses.boarding.carry(v); } for (const [id, K] of this.kinds) if (K.crowd) { K.crowd.items = this.shown.filter(v => T[v.t].id === id); K.crowd.pose(t, true); } }
}
