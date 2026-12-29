import * as THREE from 'three';
import { grid, H, FLAT, kind, HEIGHT_KIND, screen } from './land.js';
import { TILE, SPAN, FINE, NEAR, OUT, CLOSE, REACHES, OPEN, STRIDE, MOST, SECTORS } from './seen-grid.js';

const MAX_HEIGHT_ABOVE_GROUND = 150;
const AT = new THREE.Vector3(), BALL = new THREE.Sphere(), BOX = new THREE.Box3(), M = new THREE.Matrix4(), copy = a => a && a.slice(), held = a => a?.array?.length ? a.array : null;

export class Seen {
  /** camera: only what it sees is thinned out; the shadows of the sun still get everything. */
  constructor(scene, camera, renderer) {
    this.camera = camera; this.on = !/[?&]film/.test(location.search); this.now = false; this.frame = this.count = this.turn = this.since = 0; this.answer = this.next = null; this.spare = []; this.busy = false; this.dirty = true; this.asked = { x: 1e9, y: 0, z: 0, t: 0, reach: 0 }; this.pace = new THREE.Vector3(); this.wait = 30; this.stats = { asked: 0, frames: 0, blind: 0 };
    if (!this.on) return;
    try {
      const w = this.worker = new Worker(new URL('./seen-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = e => this.hear(e.data);
      w.onerror = () => this.stop();
      w.postMessage({ land: grid() });
    } catch { this.stop(); return; }
    const shadows = renderer.shadowMap, draw = shadows.render; shadows.render = (...a) => { const { now, main } = this; this.now = this.main = false; try { return draw.apply(shadows, a); } finally { this.now = now; this.main = main; } };
    scene.onBeforeRender = (r, s, eye) => { this.main = this.on && eye === camera; this.now = this.main ? this.look() : this.on && eye === this.twin && this.again(); };
    scene.onAfterRender = () => { this.now = this.main = false; }; screen.ask = (o, view) => this.passes(o, view);
  }

  stop() { this.on = this.now = false; this.worker?.terminate(); this.worker = null; screen.ask = null; }

  /** A thing that stands still, before its numbers are let go. userData.spots: where its copies stand (x, top in true height, z, how wide); userData.box: [x0, y0, z0, x1, y1, z1] in true heights. */
  know(o) {
    if (!this.worker || o.seenId !== undefined) return; o.seenId = -1; const g = o.geometry, m = [].concat(o.material)[0]; if (!g || !m || m.depthTest === false || m.polygonOffset && m.polygonOffsetFactor < 0 || o.isSkinnedMesh) return; const k = FLAT ? HEIGHT_KIND.absolute : kind(o.material), e = o.matrixWorld.elements, lift = k ? 0 : H(e[12], e[14]), said = { id: this.count, matrix: Float64Array.from(e), lift, lies: k === HEIGHT_KIND.each, town: !!o.userData.town };
    const { position: P, aLand } = g.attributes, solid = g.userData.solid, own = k === HEIGHT_KIND.own && !aLand || g.isInstancedBufferGeometry, plain = !own && P?.isBufferAttribute && !P.isInterleavedBufferAttribute && P.itemSize === 3 && P.array instanceof Float32Array && held(P), spots = o.userData.spots || (o.isInstancedMesh ? copiesOf(o, k) : o.isBatchedMesh ? partsOf(o) : null);
    if (g.fixedSpots && o.userData.n) Object.assign(said, g.fixedSpots(o)); else if (spots) { said.spots = spots; o.userData.spots = null; } else if (o.userData.box) said.box = o.userData.box; else if (plain && (!g.index || held(g.index))) Object.assign(said, { p: copy(plain), ix: copy(held(g.index)), base: copy(held(aLand)), raisedFloors: o.userData.raisedFloors }); else if (solid?.q && !own && solid.step === 3) Object.assign(said, { q: copy(solid.q), at: solid.at, k: solid.k, ix: copy(solid.ix) }); else if (!(said.box = boxOf(o, k, lift))) return;
    o.seenId = this.count++; this.dirty = true; this.worker?.postMessage(said, [said.p, said.q, said.ix, said.base, said.spots].filter(Boolean).map(v => v.buffer)); const off = () => { g.removeEventListener('dispose', off); this.forget(o); }; g.addEventListener('dispose', off);
  }
  forget(o) { const id = o.seenId; o.seenId = undefined; if (id >= 0) this.worker?.postMessage({ forget: id }); }
  /** A solid that always stands and hides what is behind it, for landmarks, which no cell brings: a convex outline of [x, z] in game metres and the height of its top over the ground. Keep it inside the walls and leave out whatever one can see through. */
  hide(outline, high) {
    if (!this.worker) return; const area = outline.reduce((s, [x, z], i) => { const [u, v] = outline[(i + 1) % outline.length]; return s + x * v - u * z; }, 0), ring = area > 0 ? [...outline].reverse() : outline, id = this.count++, y = H(...ring[0]) + high;
    this.worker.postMessage({ id, matrix: new THREE.Matrix4().elements, lift: 0, p: Float32Array.from(ring.flatMap(([x, z]) => [x, y, z])), ix: Uint32Array.from(ring.slice(2).flatMap((_, i) => [0, i + 1, i + 2])), base: new Float32Array(ring.length * 2) }); this.worker.postMessage({ stand: [id], key: 'landmarks' }); this.dirty = true;
  }
  /** The houses of a cell are in the picture from now on, and hide what is behind them. */
  stand(c) { this.worker?.postMessage({ stand: numbers(c.meshes), key: c.key }); this.dirty = true; }
  /** They will be taken away soon: from now on nothing counts on them. */
  leave(c) { this.worker?.postMessage({ leave: numbers(c.meshes), key: c.key }); c.leftAt = this.turn + 1; this.dirty = true; }
  /** Is there still a picture that counts on the houses of this cell? */
  leans(c) { return this.on && performance.now() - this.then < 100 && this.answer?.turn < c.leftAt; }
  /** Houses are being taken away: what the worker said while they stood holds no longer. */
  gone(c) { if (!c.leftAt) this.leave(c); this.drop(c.leftAt); for (const o of c.meshes) this.forget(o); }

  /** Lets go of every answer to a question before this one. */
  drop(turn) { for (const k of ['answer', 'next']) if (this[k]?.turn < turn) { this.spare.push(this[k].maps); this[k] = null; } this.since = Math.max(this.since, turn); }

  hear(m) { this.busy = false; this.wait += (performance.now() - this.asked.t - this.wait) * .2; this.ms = m.ms; this.more = m.more; if (m.turn < this.since) { this.spare.push(m.maps); return; } if (this.next) this.spare.push(this.next.maps); this.next = m; }
  /** Does this answer hold for an eye at p? */
  holds(m, p) { if (!m || this.near > m.eye.near) return false; const { places, reach: r } = m.eye, up = OPEN(r); for (const [x, y, z] of places) if (Math.abs(p.x - x) <= r && Math.abs(p.z - z) <= r && Math.abs(p.y - y) <= up) return true; return false; }
  /** Once a picture, with the camera where it will be drawn from. True if there is an answer for this place. */
  look() {
    const p = AT.setFromMatrixPosition(this.camera.matrixWorld), t = performance.now(), dt = Math.min(.2, (t - (this.then || t)) / 1000), was = this.was ??= p.clone(); this.then = t; this.frame++;
    const height = p.y - H(p.x, p.z);
    if (height < 0 || height > MAX_HEIGHT_ABOVE_GROUND) return false;
    this.near = this.camera.near * 2.5; if (dt > 0) { this.pace.lerp(was.sub(p).multiplyScalar(-1 / dt), Math.min(1, dt * 6)); if (this.pace.length() > 60) this.pace.set(0, 0, 0); } was.copy(p);
    if (this.next && (this.holds(this.next, p) || !this.holds(this.answer, p))) { if (this.answer) this.spare.push(this.answer.maps); this.answer = this.next; this.next = null; } const ok = this.holds(this.answer, p); this.stats.frames++; if (!ok) this.stats.blind++; this.view = this.ahead(); this.ask(p, t, ok); return ok;
  }
  /** For the eye in the water (src/road/reflection.js), which looks the same way from below: what the camera cannot see is taken as hidden from it too. */
  again() { const ok = this.holds(this.answer, AT.setFromMatrixPosition(this.camera.matrixWorld)); this.frame++; if (ok) this.view = this.ahead(); return ok; }
  /** The parts of the round view that lie in the picture, as bits; all of them if it holds the point straight above or below. */
  ahead() {
    const c = this.camera, w = c.matrixWorldInverse.elements, u = c.projectionMatrix.elements, x = Math.abs(w[4] * u[0]), y = Math.abs(w[5] * u[5]), z = Math.abs(w[6]); if (x <= z && y <= z) return -1; const M = c.matrixWorld.elements, mid = Math.atan2(-M[10], -M[8]); let lo = 0, hi = 0;
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const a = i / u[0], b = j / u[5], d = Math.atan2(M[2] * a + M[6] * b - M[10], M[0] * a + M[4] * b - M[8]) - mid, e = Math.atan2(Math.sin(d), Math.cos(d)); lo = Math.min(lo, e); hi = Math.max(hi, e); }
    const k = SECTORS / (Math.PI * 2); let bits = 0; for (let s = Math.floor((mid + lo) * k - .2); s <= Math.floor((mid + hi) * k + .2); s++) bits |= 1 << (s & SECTORS - 1); return bits;
  }
  /** Asks for this place and the next ones on the way, as far as the eye may come before another answer is there. */
  ask(p, t, ok) {
    if (this.busy) return; const a = this.asked, { x, y, z } = this.pace, v = this.pace.length(), reach = REACHES[v < 3 ? 0 : 1], away = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z); if (ok && !this.more && away < reach * .6 && !(this.dirty && t - a.t > 150)) return;
    const ahead = v < .1 ? 0 : v * ((this.wait + 20) / 1000 + .12), n = Math.min(MOST, 1 + Math.ceil(ahead / (reach * STRIDE))), places = Array.from({ length: n }, (_, i) => { const s = n < 2 ? 0 : i * reach * STRIDE / v; return [p.x + x * s, p.y + y * s, p.z + z * s]; }), mid = [0, 1, 2].map(k => (places[0][k] + places[n - 1][k]) / 2), maps = this.spare.pop(); this.asked = { x: p.x, y: p.y, z: p.z, t }; this.dirty = false; this.busy = true; this.stats.asked++;
    this.worker?.postMessage({ eye: { x: mid[0], y: Math.min(places[0][1], places[n - 1][1]), z: mid[2], spare: (n - 1) * reach * STRIDE / 2, places, reach, near: this.near }, turn: ++this.turn, count: this.count, maps }, maps ? maps.map(q => q.buffer) : []);
  }

  /** For the test of what is in the picture (land.js): false hides, true shows, undefined leaves it to the usual test. */
  passes(o, view) {
    if (o.crowd) return this.now || this.main && o.crowd.placed ? !o.shade && this.crowd(o.crowd, view) : true;
    if (o.seenId === undefined && (o.userData.fixed || o.geometry?.userData.fixed || o.geometry?.fixedSpots && o.userData.n)) this.know(o);
    if (this.now && o.seenId >= 0 && o.seenId < this.answer.sight.length && !(this.answer.sight[o.seenId] & this.view)) return false;
    return undefined;
  }
  /** Many copies of one thing that come and go: they are drawn if one of them can be seen. */
  crowd(c, view) {
    if (c.seenAt === this.frame) return c.seenNow; c.seenAt = this.frame; const L = c.items, own = c.m?.instanceMatrix.array, n = own ? c.n : Math.min(L.length, c.max), size = c.size ??= sizeOf(c), at = BALL.center;
    if (this.main && c.placed) return c.seenNow = this.placed(c, view);
    for (let i = 0; i < n; i++) { let wide; if (own) { const o = i * 16; at.set(own[o + 12], own[o + 13], own[o + 14]); wide = Math.max(Math.hypot(own[o], own[o + 2]), own[o + 5]); } else { const q = L[i]; at.set(q.x, q.y ?? 0, q.z); wide = largest(q); } at.y += H(at.x, at.z); BALL.radius = size * wide; if (view.intersectsSphere(BALL) && this.open(at, BALL.radius)) return c.seenNow = true; } return c.seenNow = false;
  }
  placed(c, view) {
    const front = this.front ??= [], back = this.back ??= [];
    front.length = back.length = 0;
    let open = false, changed = false;
    for (const q of c.placed) {
      const at = BALL.center.set(q.x, H(q.x, q.z) + (q.y ?? 0), q.z);
      const radius = c.size * largest(q); BALL.radius = radius + 1;
      if (!view.intersectsSphere(BALL)) { back.push(q); continue; }
      if (c.items[front.length] !== q) changed = true;
      front.push(q);
      BALL.radius = radius;
      if (!open && view.intersectsSphere(BALL) && (!this.now || this.open(at, radius))) open = true;
    }
    if (!open) return false;
    if (c.shown === undefined) for (const m of c.meshes) {
      m.onBeforeRender = () => { if (this.main && c.seenAt === this.frame) m.count = c.shown; };
      m.onAfterRender = () => { m.count = c.items.length; };
    }
    c.shown = front.length;
    if (changed) { c.items = front.concat(back); c.pose(c.time, true); }
    return true;
  }
  /** Can something of this size at this place be seen? */
  open({ x, y, z }, r) {
    const { eye: e, maps: [free, fine] } = this.answer, top = y + r, away = Math.max(Math.abs(x - e.x), Math.abs(z - e.z)) + r; if (away > OUT - TILE) return true; const close = away < CLOSE, map = close ? fine : free, size = close ? FINE : TILE, span = close ? NEAR : SPAN, i0 = Math.floor((x - r) / size), i1 = Math.floor((x + r) / size), j0 = Math.floor((z - r) / size), j1 = Math.floor((z + r) / size);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (top >= map[(j & span - 1) * span + (i & span - 1)]) return true; return false;
  }
}

/** The copies of a thing that stands still, as spots. */
function copiesOf(o, k) {
  const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const out = new Float32Array(o.count * 4); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); BALL.copy(g.boundingSphere).applyMatrix4(M); const { center: c, radius: r } = BALL, e = M.elements; out.set([c.x, c.y + r + (k === HEIGHT_KIND.absolute ? 0 : H(e[12], e[14])), c.z, r], i * 4); } return out;
}
/** The same for the pieces of a batch. */
function partsOf(o) { const out = []; for (let i = 0; i < o.instanceCount; i++) { const g = o.getGeometryIdAt(i); if (!o.getBoundingSphereAt(g, BALL)) continue; o.getMatrixAt(i, M); BALL.applyMatrix4(M); const { center: c, radius: r } = BALL; out.push(c.x, c.y + r + H(M.elements[12], M.elements[14]), c.z, r); } return new Float32Array(out); }
/** The box round a thing of which only the outline is known, in true heights. */
function boxOf(o, k, lift) {
  const g = o.geometry, s = g.boundingSphere; if (g.boundingBox && !g.isInstancedBufferGeometry) BOX.copy(g.boundingBox).applyMatrix4(o.matrixWorld); else { if (!s || !(s.radius < 2e4)) return null; BALL.copy(s).applyMatrix4(o.matrixWorld).getBoundingBox(BOX); }
  const { min, max } = BOX; let up = lift; if (k === HEIGHT_KIND.each || k === HEIGHT_KIND.own || g.isInstancedBufferGeometry && k !== HEIGHT_KIND.absolute) { up = -1e9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) up = Math.max(up, H(min.x + (max.x - min.x) * i / 8, min.z + (max.z - min.z) * j / 8)); up += 3; } return [min.x, min.y + up, min.z, max.x, max.y + up, max.z];
}
const numbers = L => L.map(o => o.seenId).filter(id => id >= 0);
const largest = q => { const s = q.scale; return s === undefined ? 1 : typeof s === 'number' ? s : Math.max(...s); };
/** How far any part of a model reaches from the point it stands on. */
export function sizeOf(c) { let r = 0; c.root?.updateMatrixWorld(true); const from = c.root && new THREE.Vector3().setFromMatrixPosition(c.root.matrixWorld); for (const m of c.meshes) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); r = Math.max(r, g.boundingSphere.center.length() + g.boundingSphere.radius + (m.joint ? AT.setFromMatrixPosition(m.joint.matrixWorld).distanceTo(from) : 0)); } return r * 1.2 + .5; }
