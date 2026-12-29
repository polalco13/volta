import * as THREE from 'three';
import { hash, clamp } from '../../data.js';
import { hurt } from '../damage.js';
import { boxes } from './block.js';
import { isReady } from '../../outline.js';
import { lies } from '../../land.js';

const SEEN = 300, FORGET = 420, SPEED = 5, LIES = 75, CRUSH = 3.2, FALL = 3.6, HEAVY = 30, G = 9.81, LANE = 1.9, TRIP = .9, ROOM = 9, ALONG = 80;
const rnd = (a, b) => hash(a * 31 + 7, b * 17 + 3), mid = (a, b) => (hash(a * 13 + 1, b * 29 + 5) - .5) * 2;

/**
 * Things beside the road that come down when a car goes through their feet, on whoever drives behind it. Each kind says how it is built and how it falls, in its own frame: x to the right along the kerb seen from the road, y up, z towards the middle of the road; 0, 0, 0 is on the edge of the parking lane, in its middle.
 * parts: { shape: which geometry, at: [x, y, z], turn: [x, y, z], scale } ; feet: [half length along the kerb, half depth]; fall(part, i): { v: [x, y, z], spin: [x, y, z], wait }: metres a second, radians a second, seconds until it lets go.
 */
const KINDS = {
  scaffold: {
    feet: [6, .7], parts: () => {
      const L = [], add = (shape, at, turn = [0, 0, 0], scale = [1, 1, 1]) => L.push({ shape, at, turn, scale }); for (let i = 0; i < 6; i++) for (const z of [-1.7, -.5]) for (let j = 0; j < 4; j++) add('pole', [-6 + i * 2.4, 1 + j * 2, z]);
      for (let j = 1; j < 5; j++) for (let i = 0; i < 5; i++) { add('plank', [-4.8 + i * 2.4, j * 2, -1.1]); add('rail', [-4.8 + i * 2.4, j * 2 + .95, -.48]); if ((i + j) % 2) add('brace', [-4.8 + i * 2.4, j * 2 - 1, -.46], [0, 0, i % 4 < 2 ? .7 : -.7]); } for (let j = 1; j < 4; j++) for (let i = 0; i < 5; i += 2) add('net', [-4.8 + i * 2.4, j * 2 + 1, -.42]); for (let i = 0; i < 7; i++) add('bag', [-5 + i * 1.6, (i % 3 + 1) * 2 + .3, -1.1], [0, i, 0]); return L;
    }, fall: (p, i) => ({ v: [mid(i, 1) * 1.4, -.5 + rnd(i, 2), 2.6 + p.at[1] * .75 + rnd(i, 3) * 2.2], spin: [2 + mid(i, 4) * 3, mid(i, 5) * 2.4, mid(i, 6) * 2.4], wait: .1 + p.at[1] * .045 + rnd(i, 7) * .16 }),
  },
  pipes: {
    feet: [3.2, .6], parts: () => { const L = []; for (const [n, y] of [[4, .48], [3, 1.31], [2, 2.14], [1, 2.97]]) for (let i = 0; i < n; i++) L.push({ shape: 'pipe', at: [0, y, -2.4 + (4 - n) * .48 + i * .96], turn: [0, 0, 0], scale: [1, 1, 1] }); for (const x of [-2.2, 2.2]) for (const z of [-3, .95]) L.push({ shape: 'post', at: [x, 1.1, z], turn: [0, 0, 0], scale: [1, 1, 1] }); return L; },
    fall: (p, i) => p.shape === 'post' ? { v: [mid(i, 1) * 2, 3, 5], spin: [7, 0, mid(i, 2) * 4], wait: 0 } : { v: [mid(i, 1) * .6, .4, 3.4 + i * .62], spin: [6, mid(i, 3) * .55, 0], wait: .06 + (10 - i) * .05, rolls: .47 },
  },
  barrels: { // wine barrels of 500 litres, three stacks of six
    feet: [2.7, .6], parts: () => { const L = []; for (const c of [-1.55, 0, 1.55]) for (const [n, y] of [[3, .5], [2, 1.36], [1, 2.22]]) for (let i = 0; i < n; i++) L.push({ shape: 'barrel', at: [c, y, -2 + (3 - n) * .5 + i], turn: [(i * 1.7 + c + y) % 3, 0, 0], scale: [1, 1, 1] }); for (const x of [-2.1, 2.1]) for (const z of [-2.62, .62]) L.push({ shape: 'post', at: [x, 1.1, z], turn: [0, 0, 0], scale: [1, 1, 1] }); return L; },
    fall: (p, i) => p.shape === 'post' ? { v: [mid(i, 1) * 2, 3, 5], spin: [7, 0, mid(i, 2) * 4], wait: 0 } : { v: [mid(i, 1) * 1.3, .6 + rnd(i, 5), 3 + rnd(i, 2) * 4.2], spin: [6, mid(i, 3) * .9, 0], wait: .05 + rnd(i, 4) * .45, rolls: .5 },
  },
  ensaimada: {
    feet: [2.6, .6], parts: () => [{ shape: 'pastry', at: [0, 6.6, -.7], turn: [0, Math.PI / 2, 0], scale: [1, 1, 1] }, { shape: 'mast', at: [0, 2.1, -2.2], turn: [0, 0, 0], scale: [1, 1, 1] }, { shape: 'mast', at: [0, 2.1, .7], turn: [0, 0, 0], scale: [1, 1, 1] }, { shape: 'board', at: [0, 3.4, -.72], turn: [0, Math.PI / 2, 0], scale: [1, 1, 1] }],
    fall: (p, i) => p.shape === 'pastry' ? { v: [0, -3.5, 5.5], spin: [0, 0, 0], wait: .02, wheel: 2.5 } : { v: [mid(i, 1), .5, 3 + rnd(i, 2) * 2], spin: [2.4, mid(i, 3), mid(i, 4)], wait: .05 * i },
  },
};
/** Half sizes of a piece that lies in the way of cars: [along x, up, along z]. */
const SOLID = { plank: [1.15, .05, .6], pipe: [2.7, .47, .47], barrel: [.6, .5, .5], pastry: [2.4, 2.4, .5], net: null, bag: [.3, .3, .3], pole: null, rail: null, brace: null, post: null, mast: [.1, 2.1, .1], board: [1.8, .5, .06] };

function tripTime(p, body) {
  const x = body.x - p.x, z = body.z - p.z, deep = x * p.nx + z * p.nz, along = z * p.nx - x * p.nz, [l, d] = KINDS[p.kind].feet;
  const reach = Math.abs(body.fx * p.nx + body.fz * p.nz) * body.hl + Math.abs(body.fz * p.nx - body.fx * p.nz) * body.hw;
  let enter = 0, leave = Infinity;
  const cross = (at, v, lo, hi) => {
    if (!v) return at > lo && at < hi;
    const a = (lo - at) / v, b = (hi - at) / v;
    enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b)); return enter < leave;
  };
  return cross(along, body.vz * p.nx - body.vx * p.nz, -l - 1, l + 1) && cross(deep, body.vx * p.nx + body.vz * p.nz, -d - LANE - reach, d + TRIP + reach) ? enter : Infinity;
}

const radius = q => q.wheel ? 4.2 : 2.6;
const floor = q => q.wheel || q.rolls || .06;
const direction = (p, by) => Math.sign(by.vz * p.nx - by.vx * p.nz) || 1;
function release(p, q) {
  const f = KINDS[p.kind].fall(q, q.i);
  q.v = new THREE.Vector3(...f.v); q.w = new THREE.Vector3(...f.spin); q.wait = f.wait; q.rolls = f.rolls; q.wheel = f.wheel;
}
function advance(p, q, run, age, dt) {
  q.v.y -= G * dt; q.p.addScaledVector(q.v, dt);
  if (q.p.z > p.wide - 1.2 && q.v.z > 0) q.v.z *= -.2;
  const low = floor(q); if (q.p.y >= low) return false;
  q.p.y = low; const bounce = q.v.y < -3; q.v.y = bounce ? q.v.y * -.22 : 0;
  if (q.wheel) {
    if (!q.on && q.p.z > p.wide * .22) { q.on = true; q.v.set(run * 11, 0, 0); }
    q.v.z *= Math.exp(-dt * (q.on ? 6 : .4)); q.v.x *= Math.exp(-dt * .34);
    if (age > 3.9) q.tip = Math.min(1.35, (q.tip || 0) + dt * 2.2);
  } else if (q.rolls) {
    q.v.z *= Math.exp(-dt * .5); q.v.x *= Math.exp(-dt * 1.5); q.w.x = q.v.z / q.rolls; q.w.y *= Math.exp(-dt * 2);
  } else { q.v.multiplyScalar(Math.exp(-dt * 7)); q.w.multiplyScalar(Math.exp(-dt * 7)); }
  return bounce;
}
const settled = (q, age) => q.p.y <= floor(q) + .02 && q.v.lengthSq() < .02 && age > 2.2 && !(q.wheel && (q.tip || 0) < 1.3);

function fallZone(p, parts, run) {
  const samples = [], dt = 1 / 24;
  for (const part of parts) {
    const q = { ...part, p: part.p.clone() }; release(p, q);
    for (let age = dt; age < FALL; age += dt) {
      if (age < q.wait) continue;
      advance(p, q, run, age, dt); if (settled(q, age)) break;
      if (q.p.y > CRUSH || !SOLID[q.shape] && q.v.y >= -2) continue;
      samples.push(age, q.p.x, q.p.z, radius(q) ** 2);
    }
  }
  return new Float32Array(samples);
}

/** The traps of the city: built when the player comes near, sprung once, swept up later. */
export class Traps {
  /** places: [{ id, kind, x, z, name, side }]. */
  constructor({ scene, streets, traffic, obstacles, street, sound, extras, prepare }, places) { Object.assign(this, { scene, streets, traffic, obstacles, street, sound, extras, prepare }); this.places = places; this.live = new Map(); this.used = new Map(); this.shapes = null; }
  /** Puts a place into the parking lane of its street, once the map is there. */
  settle() {
    if (this.set) return; this.set = true; const S = this.streets; this.places = this.places.filter(p => { const q = S.nearest(p.x, p.z, 60, 5); if (!q || S.len[q.e] < 30) return false; p.e = q.e; this.stand(p, clamp(q.s, 14, S.len[q.e] - 14), p.side); return true; });
  }
  stand(p, s, side) { const S = this.streets, o = S.at(p.e, s, {}), w = S.w[p.e] / 2 - LANE; Object.assign(p, { s, side, x: o.x - o.dz * side * w, z: o.z + o.dx * side * w, nx: o.dz * side, nz: -o.dx * side, wide: S.w[p.e] - LANE }); }
  /** Now that the street is built: along the same street to where no tree, post or motorcycle is in the way of a car, and the parked cars there make room. */
  clear(p) {
    const S = this.streets, s0 = p.s, sd = p.side, [l] = KINDS[p.kind].feet, posts = () => { let n = 0; const c = { x: p.x + p.nx * .6, z: p.z + p.nz * .6 }; for (const [x, z] of S.posts.near(c.x, c.z, l + ROOM)) { const dx = x - p.x, dz = z - p.z, deep = dx * p.nx + dz * p.nz, along = Math.abs(dx * p.nz - dz * p.nx); if (along < l + ROOM && deep > -.9 && deep < 4) n += deep > -.2 ? 3 : 1; } for (const b of S.parking?.boxes.near(c.x, c.z, l + 4) || []) if (!b[7] && Math.hypot(b[0] - p.x, b[1] - p.z) < l + 7) n += 4; return n; };
    let best = [Infinity, s0, sd]; for (const side of [sd, -sd]) for (let d = 0; d <= ALONG; d += 8) for (const s of d ? [s0 + d, s0 - d] : [s0]) { if (s < 14 || s > S.len[p.e] - 14) continue; this.stand(p, s, side); const n = posts() * 10 + d * .05 + (side === sd ? 0 : 1); if (n < best[0]) best = [n, s, side]; } this.stand(p, best[1], best[2]);
    for (const q of S.parking?.stood?.near(p.x, p.z, l + ROOM + 3) || []) { const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx * p.nz - dz * p.nx) < l + ROOM && Math.abs(dx * p.nx + dz * p.nz) < 3) S.parking.take(q); } p.moved?.();
  }
  /** The one a car at body goes through now. */
  hit(body) { if (body.speed < SPEED) return null; for (const [p, t] of this.live) if (!t.sprung && t.home.visible && tripTime(p, body) === 0) return p; return null; }
  forecast(p, body, units) {
    const t = this.live.get(p), delay = tripTime(p, body);
    if (body.speed < SPEED || delay > 4) return 0;
    const run = direction(p, body);
    if (!t.zone || p.kind === 'ensaimada' && run !== t.zoneRun) { t.zone = fallZone(p, t.parts, run); t.zoneRun = run; }
    const a = t.zone; let count = 0;
    for (const u of units) {
      if (u.dead) continue;
      const b = u.body, x = b.x + b.vx * delay - p.x, z = b.z + b.vz * delay - p.z;
      const along = x * p.nz - z * p.nx, deep = x * p.nx + z * p.nz, vx = b.vx * p.nz - b.vz * p.nx, vz = b.vx * p.nx + b.vz * p.nz;
      for (let i = 0; i < a.length; i += 4) {
        const dx = along + vx * a[i] - a[i + 1], dz = deep + vz * a[i] - a[i + 2];
        if (dx * dx + dz * dz <= a[i + 3]) { count++; break; }
      }
    }
    return count;
  }
  /** A red triangle over each trap that is still up, while somebody can use it. */
  point(on, t) { const L = on ? [...this.live].filter(([, q]) => !q.sprung) : []; if (!this.arrows) { if (!L.length) return; const s = new THREE.Shape([[0, -.62], [.62, .46], [-.62, .46]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }).translate(0, 0, -.06), m = lies(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .012, .006), fog: false })); m.name = 'trap arrow'; this.arrows = new THREE.InstancedMesh(g, m, 11); this.arrows.frustumCulled = false; this.arrows.castShadow = false; this.scene.add(this.arrows); } const M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion().setFromAxisAngle(Y, t * 2.2), one = new THREE.Vector3(1.25, 1.25, 1.25); L.forEach(([p], i) => this.arrows.setMatrixAt(i, M.compose(new THREE.Vector3(p.x + p.nx * 1.1, 4.7 + Math.sin(t * 3.4) * .25, p.z + p.nz * 1.1), Q, one))); this.arrows.count = L.length; this.arrows.visible = L.length > 0; this.arrows.instanceMatrix.needsUpdate = true; }

  make() {
    const M = (name, o) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; }, steel = M('trap steel', { color: 0xb9bcbf, roughness: .42, metalness: .75 }), wood = M('trap wood', { color: 0xa07a4c, roughness: .85 }), net = M('trap net', { color: 0x2f7d4a, roughness: .95, transparent: true, opacity: .62, side: THREE.DoubleSide }), sack = M('trap sack', { color: 0xcfc6b2, roughness: .95 }), concrete = M('trap pipe', { color: 0xa9a59c, roughness: .9 }), dough = M('trap pastry', { vertexColors: true, roughness: .74 }), sign = this.sign(), pipe = new THREE.CylinderGeometry(.47, .47, 5.4, 22, 1, true).rotateZ(Math.PI / 2), inner = new THREE.CylinderGeometry(.38, .38, 5.4, 22, 1, true).rotateZ(Math.PI / 2).scale(1, -1, 1);
    const cap = new THREE.RingGeometry(.38, .47, 22), join = L => { const P = [], N = [], I = []; for (const g of L) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); I.push(...[...g.index.array].map(i => i + o)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
    this.shapes = { pole: [new THREE.CylinderGeometry(.03, .03, 2, 8), steel], rail: [new THREE.CylinderGeometry(.022, .022, 2.4, 6).rotateZ(Math.PI / 2), steel], brace: [new THREE.CylinderGeometry(.018, .018, 2.9, 6), steel], plank: [new THREE.BoxGeometry(2.36, .06, 1.15), wood], net: [new THREE.PlaneGeometry(2.4, 1.95, 4, 4), net], bag: [new THREE.SphereGeometry(.34, 10, 7).scale(1.2, .7, .9), sack], pipe: [join([pipe, inner, cap.clone().rotateY(Math.PI / 2).translate(2.7, 0, 0), cap.clone().rotateY(-Math.PI / 2).translate(-2.7, 0, 0)]), concrete], barrel: [barrel(), M('trap barrel', { vertexColors: true, roughness: .72 })], post: [boxes([[.12, 2.2, .12, 0, 0, 0, 0xffffff]]), steel], pastry: [pastry(), dough], mast: [new THREE.CylinderGeometry(.09, .11, 4.2, 12), steel], board: [new THREE.BoxGeometry(3.7, 1.05, .1), sign] };
  }
  sign() { const c = document.createElement('canvas'); c.width = 1024; c.height = 288; const g = c.getContext('2d'); g.fillStyle = '#7a1f1c'; g.fillRect(0, 0, 1024, 288); g.strokeStyle = '#f3dca2'; g.lineWidth = 10; g.strokeRect(16, 16, 992, 256); g.fillStyle = '#f8e9c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 132px Georgia, serif'; g.fillText('Forn l’Espiral', 512, 118); g.font = 'italic 52px Georgia, serif'; g.fillText('les ensaïmades més grans de Barcelona', 512, 222); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5 }); m.name = 'trap sign'; return m; }
  build(p) {
    if (!this.shapes) this.make(); const home = new THREE.Group(), K = KINDS[p.kind], parts = K.parts().map((q, i) => ({ ...q, i, p: new THREE.Vector3(...q.at), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...q.turn)), done: false })), by = new Map(); home.name = 'trap ' + p.id; home.position.set(p.x, 0, p.z); home.rotation.y = Math.atan2(p.nx, p.nz);
    for (const q of parts) (by.get(q.shape) || by.set(q.shape, []).get(q.shape)).push(q); const meshes = [...by].map(([shape, L]) => { const [g, m] = this.shapes[shape], o = new THREE.InstancedMesh(g, m, L.length); o.frustumCulled = false; o.castShadow = shape !== 'net'; o.receiveShadow = true; home.add(o); return { o, L }; });
    const t = { home, parts, meshes, sprung: 0, t: 0, heaps: [], hits: new Set() }; this.place(t); home.visible = false; Promise.resolve(this.prepare?.(home)).then(() => { if (this.live.get(p) !== t) return; /* given up while it was made ready */ this.scene.add(home); home.visible = true; }); return t;
  }
  place(t) { const M = new THREE.Matrix4(), s = new THREE.Vector3(); for (const { o, L } of t.meshes) { L.forEach((q, i) => o.setMatrixAt(i, M.compose(q.p, q.q, s.set(...q.scale)))); o.instanceMatrix.needsUpdate = true; } }

  /** Down it comes. by: the body that went through it. */
  spring(p, by) {
    const t = this.live.get(p); if (!t || t.sprung) return; t.sprung = 1; t.t = 0; t.by = by; this.used.set(p.id, 0); for (const q of t.parts) release(p, q); t.run = direction(p, by); t.zone = null;
    this.sound.one('crash', .8, { rate: .55, send: .5 }); this.sound.one('knock', .7, { rate: .5, send: .4 }); for (const a of [.25, .5, .8, 1.15]) this.sound.one(a > .6 ? 'crash' : 'knock', .45, { rate: .5 + a * .3, at: a, send: .5 });
    const { people } = this.traffic; for (const q of people.p) { const x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z); if (l < 15 && !q.sit) this.street.bodies.start(q, 1, [-z / (l || 1), x / (l || 1)]); }
  }
  /** units: police cars. tell(what, p, body): 'crushed' for each car the thing falls on. */
  step(dt, eye, tell, body) {
    this.settle(); for (const p of this.places) { const d = Math.hypot(p.x - eye.x, p.z - eye.z), t = this.live.get(p); if (!t && d < SEEN && isReady(p.x, p.z) && !(this.used.get(p.id) !== undefined && this.used.get(p.id) < 240)) { this.clear(p); this.live.set(p, this.build(p)); } else if (t && d > FORGET) this.drop(p, t); } for (const [id, s] of this.used) this.used.set(id, s + dt);
    for (const [p, t] of this.live) { if (!t.sprung) continue; t.t += dt; if (t.t < 5) this.move(p, t, dt, tell, body); if (t.t > LIES && Math.hypot(p.x - eye.x, p.z - eye.z) > 60) this.drop(p, t); }
  }
  drop(p, t) { this.live.delete(p); this.scene.remove(t.home); for (const { o } of t.meshes) o.dispose(); this.obstacles.heap = this.obstacles.heap.filter(q => !t.heaps.includes(q)); }
  move(p, t, dt, tell, own) {
    const Q = new THREE.Quaternion(), A = new THREE.Vector3(), W = [];
    for (const q of t.parts) {
      if (q.done) { if (SOLID[q.shape]) W.push(q); continue; } if (t.t < q.wait) continue;
      const low = floor(q); if (advance(p, q, t.run, t.t, dt)) this.puff(p, q);
      if (q.wheel) { q.roll = (q.roll || 0) - (q.on ? q.v.x * dt / q.wheel : 0); const turn = Math.max(0, 1 - t.t / .55); q.q.setFromEuler(new THREE.Euler(q.tip || 0, turn * turn * Math.PI / 2, q.roll, 'YXZ')); if (q.tip) q.p.y = Math.max(.55, q.wheel * Math.cos(q.tip)); } else { const l = q.w.length(); if (l > .01) q.q.premultiply(Q.setFromAxisAngle(A.copy(q.w).divideScalar(l), l * dt)); if (!q.rolls && q.p.y <= low + .01) { A.set(0, 1, 0).applyQuaternion(q.q); const long = q.shape === 'pole' || q.shape === 'brace' || q.shape === 'mast' || q.shape === 'post'; if (long && Math.abs(A.y) > .05 || !long && Math.abs(A.y) < .95) { const to = long ? new THREE.Vector3(A.x, 0, A.z).normalize() : new THREE.Vector3(0, Math.sign(A.y) || 1, 0); if (to.lengthSq() > .5) q.q.premultiply(Q.setFromUnitVectors(A, to).slerp(new THREE.Quaternion(), 1 - Math.min(1, dt * 9))); } } }
      if (settled(q, t.t)) q.done = true; if (SOLID[q.shape] || q.v.y < -2) W.push(q);
    }
    this.place(t); if (t.t < FALL) this.crush(p, t, W, tell, own); if (!t.lies && t.t > 3) { t.lies = true; this.lay(p, t); }
  }
  /** From the frame of a trap to the street. */
  world(p, x, z) { return [p.x + p.nx * z + p.nz * x, p.z + p.nz * z - p.nx * x]; }
  puff(p, q) { const { smoke } = this.extras()?.air || {}; if (!smoke || Math.random() < .35) return; const [x, z] = this.world(p, q.p.x, q.p.z); smoke.add(1, x, .2, z, (Math.random() - .5) * 3, 1 + Math.random() * 1.6, (Math.random() - .5) * 3, .5 + Math.random() * .5, .55, 2.4 + Math.random() * 1.6, 1.1 + Math.random() * .6, .1, .66, .62, .55); }
  /** Whatever has wheels and is under a piece on its way down is finished, but for the car that brought it down. */
  crush(p, t, W, tell, own) {
    const T = this.traffic, all = [...T.police.map(v => v.loose), ...T.loose.map(v => v.loose), ...T.v.filter(v => T.types[v.t].L < 7)];
    for (const c of all) { if (c === own || t.hits.has(c) || Math.abs(c.x - p.x) > 45 || Math.abs(c.z - p.z) > 45) continue; for (const q of W) { if (q.done || q.p.y > CRUSH) continue; const [x, z] = this.world(p, q.p.x, q.p.z), r = radius(q); if (Math.hypot(c.x - x, c.z - z) > r) continue; t.hits.add(c); let b = c; if (!c.mass) b = this.obstacles.loosen(c); hurt(b, 9, x, z); if (b.police) { b.damage.wear = 1; b.damage.dents.fill(.7); b.damage.feel(b); } b.vx *= .3; b.vz *= .3; if (q.wheel) { b.vx += p.nz * t.run * 5; b.vz -= p.nx * t.run * 5; b.spin += (Math.random() - .5) * 3; } tell('crushed', p, b); break; } }
  }
  /** What lies there now is in the way, for everybody. */
  lay(p, t) { for (const q of t.parts) { const s = SOLID[q.shape]; if (!s || q.shape === 'plank' && q.i % 4 || q.shape === 'bag') continue; const A = new THREE.Vector3(1, 0, 0).applyQuaternion(q.q), l = Math.hypot(A.x, A.z) || 1, ax = A.x / l, az = A.z / l, [x, z] = this.world(p, q.p.x, q.p.z); if (q.p.z < .8 && !q.wheel) continue; t.heaps.push({ x, z, fx: p.nx * az + p.nz * ax, fz: p.nz * az - p.nx * ax, hl: q.wheel ? 2.3 : s[0], hw: q.wheel ? 2.1 : s[2] * .8, mass: HEAVY }); } this.obstacles.heap.push(...t.heaps); }
}

/** A barrel on its side: staves, six iron hoops, and the heads set in a little. */
function barrel() {
  const N = 24, L = .6, P = [], C = [], I = [], oak = new THREE.Color(0x9a6b3c), dark = new THREE.Color(0x6d4726), iron = new THREE.Color(0x3b3d40), k = new THREE.Color(), hoops = [-.55, -.36, -.17, .17, .36, .55], R = x => .5 - .09 * (x / L) ** 2, S = [];
  S.push([-L + .05, 0, 2], [-L + .05, R(L) - .03, 2], [-L, R(L) - .025, 0], [-L, R(L), 0]); for (const h of hoops) S.push([h - .03, R(h - .03), 0], [h - .03, R(h - .03) + .008, 1], [h + .03, R(h + .03) + .008, 1], [h + .03, R(h + .03), 0]); S.push([L, R(L), 0], [L, R(L) - .025, 0], [L - .05, R(L) - .03, 2], [L - .05, 0, 2]);
  for (const [x, r, w] of S) for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; P.push(x, Math.cos(a) * r, Math.sin(a) * r); k.copy(w === 1 ? iron : oak); if (w !== 1) k.lerp(dark, hash(j * 5, w + 3) * .8); C.push(k.r, k.g, k.b); }
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; I.push(a, b, c, b, d, c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/** A spiral of dough five metres across, dusted with sugar. */
function pastry() {
  const TURNS = 3.1, N = 150, M = 14, P = [], C = [], I = [], sugar = new THREE.Color(0xf7efe0), brown = new THREE.Color(0xb06a28), gold = new THREE.Color(0xd99a4a), k = new THREE.Color();
  for (let i = 0; i <= N; i++) { const u = i / N, a = u * TURNS * Math.PI * 2, r = .12 + 2.1 * u, fat = (.2 + .24 * Math.sqrt(u)) * (u > .96 ? (1 - u) * 22 + .12 : 1) * (1 + .05 * Math.sin(a * 5)), x = Math.cos(a) * r, y = Math.sin(a) * r; for (let j = 0; j < M; j++) { const b = j / M * Math.PI * 2, out = Math.cos(b) * fat, up = Math.sin(b) * fat * 1.12; P.push(x + Math.cos(a) * out, y + Math.sin(a) * out, up + .1 * (1 - u)); const s = Math.max(0, Math.sin(b)), n = hash(i * 7 + j, 19); k.copy(gold).lerp(brown, .5 + .5 * Math.cos(b * 2)).lerp(sugar, s * (.35 + .6 * n)); C.push(k.r, k.g, k.b); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
