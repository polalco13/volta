// A room behind a door of Vilafranca. It is made with the kit of the stations, stands deep under its true place, and is drawn while she is in it, as a station is.
// o: { id, name, hood, door: [x, z, yaw] in the world (yaw: the way one goes in), frame (where the room has its origin, if not in the door), reach, enter, leave (words), depth, build(S, tools) -> { start: [x, y, z, yaw], out: [x, z] }, people(S) -> [{ id, x, y, z, yaw }] }
import * as THREE from 'three';
import { H } from '../land.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
/** One flat piece of four corners, turned so that it looks towards a point. */
export function face(s, q, to, f, o) { A.set(...q[1]).sub(B.set(...q[0])); C.set(...q[2]).sub(B); A.cross(C); const m = [0, 1, 2].map(i => (q[0][i] + q[2][i]) / 2); if (A.x * (to[0] - m[0]) + A.y * (to[1] - m[1]) + A.z * (to[2] - m[2]) < 0) { q = [q[0], q[3], q[2], q[1]]; if (o?.uv) o = { ...o, uv: [o.uv[0], o.uv[3], o.uv[2], o.uv[1]] }; } return s.quad(...q, f, o); }
/** A curved sheet through rows of points, smooth, looking towards a point (or towards what `to(p)` says). */
export function skin(s, R, to, f, k = 1) {
  const n = R.length, m = R[0].length, at = typeof to === 'function' ? to : () => to, id = [], len = R.map(r => { let l = 0; return r.map((p, j) => l += j ? Math.hypot(p[0] - r[j - 1][0], p[1] - r[j - 1][1], p[2] - r[j - 1][2]) : 0); }), up = R[0].map((_, j) => { let l = 0; return R.map((r, i) => l += i ? Math.hypot(...r[j].map((v, a) => v - R[i - 1][j][a])) : 0); }); let side = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = R[Math.max(0, i - 1)][j], b = R[Math.min(n - 1, i + 1)][j], c = R[i][Math.max(0, j - 1)], d = R[i][Math.min(m - 1, j + 1)]; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(d[0] - c[0], d[1] - c[1], d[2] - c[2]); C.crossVectors(A, B); if (C.lengthSq() < 1e-12) C.set(0, -1, 0); C.normalize(); const p = R[i][j], t = at(p); if ((t[0] - p[0]) * C.x + (t[1] - p[1]) * C.y + (t[2] - p[2]) * C.z < 0) { C.negate(); side--; } else side++; id.push(s.point(p, [C.x, C.y, C.z], len[i][j], up[j][i], f, k)); }
  for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { const a = id[(i - 1) * m + j - 1], b = id[(i - 1) * m + j], c = id[i * m + j], d = id[i * m + j - 1]; if (side > 0) s.i.push(a, d, c, a, c, b); else s.i.push(a, b, c, a, c, d); } return s;
}
/** A finished three.js geometry (a statue, a piece of a model) as part of the room: it takes the finish and the light of the room, and keeps the colours of its corners if tint is set. */
export function pour(s, g, f, { at = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, scale = 1, tint = false, k = 1 } = {}) {
  const M = new THREE.Matrix4().compose(A.set(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, -yaw, roll, 'YXZ')), B.set(scale, scale, scale)), N = new THREE.Matrix3().getNormalMatrix(M), P = g.attributes.position, Q = g.attributes.normal, c = tint && g.attributes.color, was = s.tint, i0 = []; const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); if (c) s.tint = [c.getX(i), c.getY(i), c.getZ(i)]; i0.push(s.point([p.x, p.y, p.z], [n.x, n.y, n.z], p.x + p.z, p.y, f, k)); } s.tint = was;
  if (g.index) for (let i = 0; i < g.index.count; i++) s.i.push(i0[g.index.getX(i)]); else for (const i of i0) s.i.push(i); return s;
}
/** Something turned on a lathe: [[radius, height], ...] about an upright line. */
export const turn = (s, L, f, { at = [0, 0, 0], n = 14, pitch = 0, yaw = 0, roll = 0 } = {}) => pour(s, new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n), f, { at, pitch, yaw, roll });
/** The height of a pointed or (sharp 0) round arch over half a span of 1, from 0 at its foot (t 1) to 1 at its crown (t 0). */
export const bow = (sharp = .14) => { const h = Math.sqrt((1 + sharp) ** 2 - sharp ** 2); return t => Math.sqrt(Math.max(0, (1 + sharp) ** 2 - (Math.min(1, Math.abs(t)) + sharp) ** 2)) / h; };

export class Room {
  constructor(G, o) { this.G = G; this.F = G.foot; this.o = o; this.ticks = []; this.keys = []; this.people = []; this.F.more.push({ key: k => this.key(k), hint: () => this.hint(), landing: p => !this.on && Math.hypot(p.x - o.door[0], p.z - o.door[1]) < 9 ? o.name : undefined }); this.F.before.add(dt => this.step(dt)); G.below.use({ frame: dt => { if (this.lent) this.draw(dt); } }); }
  get on() { return !!this.S && this.F.floor === this.S.floors; }
  need() { return this.built ||= this.build().catch(e => { console.error('room ' + this.o.id, e); this.built = null; throw e; }); }
  async build() {
    const { station } = await import('../transit/kit/index.js'), { o } = this, [x, z, yaw] = o.frame || o.door, S = station(o.id, { x, z, yaw, y: H(x, z) - (o.depth || 60) }); this.plan = await o.build(S, this); S.group.updateMatrixWorld(true); await this.G.below.ready(S.group); this.G.below.scene.add(S.group); S.live = true; return this.S = S;
  }
  /** Where she is, in the frame of the room. */
  get at() { const { x, z, yaw } = this.S.frame, dx = this.F.pos.x - x, dz = this.F.pos.z - z, c = Math.cos(yaw), s = Math.sin(yaw); return [dx * c + dz * s, this.F.y - this.S.frame.y, -dx * s + dz * c]; }
  near(x, z, r, y) { const p = this.at; return Math.hypot(p[0] - x, p[2] - z) < r && (y === undefined || Math.abs(p[1] - y) < 1.2); }
  outside() { const F = this.F, [x, z] = this.o.door; return F.on && !F.floor && !F.away && Math.hypot(F.pos.x - x, F.pos.z - z) < (this.o.reach || 3); }
  free() { const F = this.F; return !this.busy && !this.G.vila.hours?.busy && !F.act && !F.shot && !F.ask.open && !F.sat; }
  hint() { if (!this.free()) return ''; if (this.on) { for (const q of this.keys) { const h = q.hint(); if (h) return `<kbd class="tap">E</kbd> ${h}`; } return this.near(...this.plan.out, 2.1, this.plan.start[1]) ? `<kbd class="tap">E</kbd> ${this.o.leave}` : ''; } return this.outside() ? `<kbd class="tap">E</kbd> ${this.shut?.hint || this.o.enter}` : ''; }
  /** Closed at this hour (src/vila/hours.js): what the door says and does instead. */
  get shut() { return this.G.vila.hours?.gate(this.o.id); }
  key(k) { if (k !== 'use' || !this.free()) return false; if (this.on) { for (const q of this.keys) if (q.hint()) { q.go(); return true; } if (this.near(...this.plan.out, 2.1, this.plan.start[1])) { this.leave(); return true; } return false; } if (!this.outside()) return false; const q = this.shut; if (q?.go) q.go(); else this.enter().then(() => q && this.G.vila.hours.let(this.o)); return true; }
  get veil() { return this.G.below.trains.ride.veil; }
  async shade(work) { this.busy = true; const v = this.veil, was = v.style.transition; v.style.opacity = 1; await new Promise(r => setTimeout(r, 260)); try { await work(); } finally { await new Promise(r => setTimeout(r, 160)); v.style.opacity = 0; v.style.transition = was; this.busy = false; } }
  /** at: another place in it than behind the door. */
  enter(at) {
    return this.shade(async () => { const S = await this.need(), [x, y, z, yaw] = at || this.plan.start, w = S.world(x, y, z, yaw); this.F.loss?.stop(); this.F.land(S.floors, w.x, w.z, w.y, w.yaw); this.G.bike.camYaw = this.G.walk.head = w.yaw; this.G.vila.place = { street: this.o.name, hood: this.o.hood, cross: '', two: true }; this.lend(); this.G.sound.one?.('knock', .14, { rate: .5 }); this.entered?.(); });
  }
  leave() {
    return this.shade(async () => { const [x, z, yaw] = this.o.door, d = this.o.step || 2.6, b = [x - Math.sin(yaw) * d, z + Math.cos(yaw) * d]; this.F.land(null, b[0], b[1], undefined, yaw + Math.PI); this.G.bike.camYaw = this.G.walk.head = yaw + Math.PI; this.gone(); this.G.sound.one?.('knock', .12, { rate: .5 }); });
  }
  /** Also when she got out another way: on the bike, by the map. */
  gone() { if (this.G.vila.place?.street === this.o.name) this.G.vila.place = null; this.home(); this.left?.(); }
  step(dt) { if (this.S && this.lent && !this.on && !this.busy) this.gone(); if (!this.on) return; if (this.lent) { const P = this.G.traffic.people; P.t += dt; P.ring++; } for (const f of this.S.ticks) f(dt); for (const f of this.ticks) f(dt); }
  // ---- the people of the street, lent as the stations do it (src/transit/riders.js)
  lend() { const P = this.G.traffic.people; if (!P.crowd || this.lent) return; this.lent = { p: P.p, on: P.crowd.visible }; P.p = this.people = []; P.lent = true; this.G.below.scene.add(P.crowd); P.crowd.visible = true; for (const q of this.o.people?.(this.S) || []) this.stand(q); }
  stand({ id, x, y, z, yaw = 0, how = 'metro', style, pal }) { const w = this.S.world(x, y, z, yaw), p = this.G.traffic.people.make({ id, x: w.x, z: w.z, yaw: w.yaw, mode: 'stand', how, home: [w.x, w.z, w.yaw], style, pal }); if (!p) return null; if (!this.people.includes(p)) this.people.push(p); p.true = w.y; p.y = w.y - H(p.x, p.z); p.fresh = 1; return p; }
  /** Nobody is drawn from inside their own head. */
  draw(dt) { const P = this.G.traffic.people, c = P.cam = this.G.camera, L = P.p; P.crowd.visible = true; P.p = L.filter(p => Math.hypot(p.x - c.position.x, p.z - c.position.z) > .6); P.draw(dt, this.G.bike.pos, P.clock || 0); P.p = L; }
  home() { const P = this.G.traffic.people; if (!this.lent) return; for (const p of this.people) P.free.push(p.row); P.p = this.lent.p; P.lent = false; this.people = []; this.G.below.street.add(P.crowd); this.lent = null; }
}
