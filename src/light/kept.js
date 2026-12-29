import * as THREE from 'three';
import { sunMap } from '../lean.js';
import { L } from './chunks.js'; import { U } from '../data.js'; import { H } from '../land.js'; import { G } from '../green/mat.js';

const NEAR = 0, FAR = 2, LEAVES = 3, ALL = [0, 1, 2, 3], SLOTS = 9, SOFT = .6, TURN = 4;
const LEVELS = [{ half: 38, go: .2, lead: .6 }, { half: 132, go: .22, lead: 2 }, { half: 620, go: .21, lead: 0 }, { half: 38, go: .23, lead: .6 }];
const CLIMB = [[14, 1], [34, 2], [75, 4], [1e9, 6]];
const TRIS = 14e4, DRAWS = 22, ROWS = 23, HOME = 56;

const stands = o => { while (o.parent) o = o.parent; return !!o.isScene; };
/** What stands in for the kept pictures until there are any: one dot of sunshine. Every renderer that draws lit things with shadows needs it once. */
export function shadeless(r) { const { tex, fbs } = stack(r, 1, 1), g = r.getContext(), P = r.properties.get(L.lKept.value); wipe(r, fbs[0]); P.__webglTexture = tex; P.block = g.createBuffer(); g.bindBuffer(g.UNIFORM_BUFFER, P.block); g.bufferData(g.UNIFORM_BUFFER, ROWS * 16, g.DYNAMIC_DRAW); g.bindBufferBase(g.UNIFORM_BUFFER, 0, P.block); }
function stack(r, size, n) {
  const g = r.getContext(), s = r.state, tex = g.createTexture(), T = g.TEXTURE_2D_ARRAY; s.bindTexture(T, tex); g.texStorage3D(T, 1, g.DEPTH_COMPONENT16, size, size, n);
  for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) g.texParameteri(T, g['TEXTURE_' + k], g[v]);
  const fbs = Array.from({ length: n }, (_, i) => { const f = g.createFramebuffer(); s.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, tex, 0, i); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return f; }); s.bindFramebuffer(g.FRAMEBUFFER, null); return { tex, fbs };
}
function wipe(r, fb) { const g = r.getContext(); r.state.bindFramebuffer(g.FRAMEBUFFER, fb); r.state.setScissorTest(false); r.state.buffers.depth.setMask(true); r.state.buffers.depth.setClear(1); g.clear(g.DEPTH_BUFFER_BIT); r.state.bindFramebuffer(g.FRAMEBUFFER, null); }

class View {
  constructor(dir, x, y, z, half, size, top = 450 + 1.2 * half, far = top + 1.5 * half) {
    Object.assign(this, { x, y, z, half, top, far, size }); this.d = dir; this.r = new THREE.Vector3(0, 1, 0).cross(dir).normalize(); this.u = new THREE.Vector3().crossVectors(dir, this.r); const p = new THREE.Vector3(x, y, z), dot = this.dot = 2 * half / size;
    this.cx = Math.round(p.dot(this.r) / dot) * dot; this.cy = Math.round(p.dot(this.u) / dot) * dot; this.cz = Math.round(p.dot(dir) / 16) * 16; this.at = new THREE.Vector3().addScaledVector(this.r, this.cx).addScaledVector(this.u, this.cy).addScaledVector(dir, this.cz);
    this.home = [Math.round(x / HOME) * HOME, Math.round(z / HOME) * HOME]; const l = Math.hypot(dir.x, dir.z) || 1; this.hx = dir.x / l; this.hz = dir.z / l; this.up = dir.y; this.flat = l;
  }
  nearHome(x, z, margin) { return Math.max(Math.abs(x - this.home[0]), Math.abs(z - this.home[1])) < HOME / 2 + margin; }
  /** How far a place is from the middle, as a share of half the width: 1 is the rim. */
  off(x, y, z) { const { at: c, r, u } = this, a = x - c.x, b = y - c.y, d = z - c.z; return Math.max(Math.abs(a * r.x + b * r.y + d * r.z), Math.abs(a * u.x + b * u.y + d * u.z), Math.hypot(a, b, d) * .75) / this.half; }
  /** Where to look for things up to `high` metres tall that may throw their shadow into it: a circle [x, z, radius]. */
  round(high) { const e = Math.min(this.top * this.flat, (high + 12 + this.half * .1) * this.flat / Math.max(this.up, .03)), R = this.half * 1.42; return [this.at.x + this.hx * e / 2, this.at.z + this.hz * e / 2, R + e / 2]; }
  /** Does a thing of radius rad and height high, standing at x, y, z, throw its shadow into it? */
  holds(x, y, z, rad, high) {
    const { at: c, r, u, d, half } = this, a = x - c.x, b = y + high / 2 - c.y, e = z - c.z, R = half + Math.hypot(rad, high / 2); if (Math.abs(a * r.x + e * r.z) > R || Math.abs(a * u.x + b * u.y + e * u.z) > R) return false;
    const t = a * d.x + b * d.y + e * d.z; return t > -1.4 * R && t < this.top + R && y + high - Math.max(0, t - 1.4 * half) * d.y > c.y - 14 - half * .1;
  }
}

export class Kept {
  /** casters: see casters.js. walls: the scene of plain walls for the far picture. whole: only that one is kept (the film). */
  constructor(r, scene, sun, casters, walls, whole = false) {
    Object.assign(this, { r, scene, sun, casters, walls, whole, size: 0, on: 0, now: null, was: null, next: null, job: null, fade: 0, tick: 0, climb: 1, dir: new THREE.Vector3(0, 1, 0), stats: { calls: 0, tris: 0, jobs: 0, soft: 0, all: 0 } });
    const lamp = this.lamp = new THREE.DirectionalLight(); lamp.castShadow = true; lamp.shadow.camera.layers.enableAll(); lamp.shadow.camera.near = 0; lamp.matrixAutoUpdate = false; this.root = { visible: true, layers: { test: () => false }, children: [] };
    this.K = new Float32Array(ROWS * 4); const S = r.shadowMap, draw = this.draw = S.render; S.render = (lights, sc, cam) => { if (lights.length) this.tell(sc === scene ? this.on : 0); if (sc !== scene || !lights.length) return draw.call(S, lights, sc, cam); if (!S.autoUpdate && !S.needsUpdate) return; if (this.whole && this.due) { this.cam = cam; this.due = false; this.begin(FAR, 'now', false); this.finish(); } if (cam.layers.mask !== 1 || this.whole) return draw.call(S, lights, sc, cam); this.frame(lights, cam); };
  }
  resizeSun(size) {
    const s = this.sun.shadow;
    s.mapSize.set(size, size); s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = sunMap(size);
    s.needsUpdate = true;
  }
  /** The pictures in a new size. Whatever was kept is lost. */
  resize(size) {
    if (size === this.size) return; const g = this.r.getContext(), P = this.r.properties.get(L.lKept.value); if (this.size) { g.deleteTexture(P.__webglTexture); for (const t of this.rts) g.deleteFramebuffer(this.r.properties.get(t).__webglFramebuffer); }
    const { tex, fbs } = stack(this.r, size, this.whole ? 2 : SLOTS); P.__webglTexture = tex; this.size = size; this.rts = fbs.map(f => { const t = new THREE.WebGLRenderTarget(size, size); this.r.setRenderTargetFramebuffer(t, f); wipe(this.r, f); return t; }); this.now = this.was = this.next = this.job = null; this.on = this.fade = 0; this.lay();
  }
  /** A picture nobody looks at and nobody is drawing. */
  free() { const S = new Set([this.now, this.was, this.next].flatMap(q => q ? q.map(v => v?.slot) : [])); if (this.job) S.add(this.job.slot); return this.rts.findIndex((_, i) => !S.has(i)); }
  /** Writes down where everything lies. */
  lay() {
    const { K } = this, row = (i, ...v) => K.set(v, i * 4); [this.now, this.was].forEach((q, n) => { const v = q?.find(Boolean), at = 1 + n * 11; if (!v) return; [v.r, v.u, v.d].forEach((a, i) => row(at + i, a.x, a.y, a.z)); q.forEach((w, i) => { if (!w) return; row(at + 3 + i * 2, w.cx, w.cy, w.cz + w.top, w.slot); row(at + 4 + i * 2, .5 / w.half, 1 / w.far, w.top, w.dot); }); });
    const f = this.was ? this.fade * this.fade * (3 - 2 * this.fade) : 0; row(0, this.over === TURN ? f : -f, U.uTime.value, U.uWind.value, this.on); this.told = false;
  }
  /** Hands it to the shaders. on: the share of the kept shadows; nought for every scene but the town. */
  tell(on) { if (this.told && this.K[3] === on) return; this.K[3] = on; this.told = true; const g = this.r.getContext(); g.bindBuffer(g.UNIFORM_BUFFER, this.r.properties.get(L.lKept.value).block); g.bufferSubData(g.UNIFORM_BUFFER, 0, this.K); }
  view(i, dir = this.dir) {
    const { p, v } = this, q = LEVELS[i], half = i === FAR ? q.half : q.half * this.climb, l = Math.hypot(v.x, v.z) * q.lead, k = l ? Math.min(l, half * .2) / l * q.lead : 0, x = p.x + v.x * k + (i === FAR ? this.ahead.x * 200 : 0), z = p.z + v.z * k + (i === FAR ? this.ahead.z * 200 : 0); return i === FAR ? new View(dir, x, H(x, z), z, half, this.size, 1200, 2400) : new View(dir, x, H(x, z), z, half, this.size);
  }
  /** Begins a picture. to: 'now', or 'next' for a new sun. */
  begin(i, to, soft) { const view = this.view(i, to === 'next' ? this.next.dir : this.now?.[0]?.d || this.dir), was = to === 'now' && !this.was && this.now[i]; if (was && i !== FAR && was.home.join() !== view.home.join()) soft = true; const got = i === FAR ? { list: this.walls.children.map(o => ({ o, n: o.geometry.index.count / 3 })), key: this.walls.userData.turn } : this.casters.list(view, i); view.slot = this.free(); view.key = got.key; this.job = { i, to, soft, view, slot: view.slot, list: got.list, at: 0 }; this.stats.jobs++; }
  /** Draws some of it; true when it is whole. tris, draws: how much. */
  work(tris, draws) {
    const J = this.job, { view: v, list } = J, first = !J.at, part = this.root.children = [], back = []; while (J.at < list.length && tris > 0 && draws > 0) { const e = list[J.at++]; if (e.ready && !e.ready()) continue; const o = e.o; if (!e.ready && !stands(o)) continue; part.push(o); back.push([o, o.visible, o.castShadow, e.done]); o.visible = o.castShadow = true; tris -= e.n; draws--; this.stats.tris += e.n; this.stats.calls++; }
    if (part.length || first) {
      const { r, lamp } = this, sh = lamp.shadow, c = sh.camera, clear = r.clear, wind = U.uWind.value; sh.map = this.rts[J.slot]; sh.mapSize.set(this.size, this.size); if (c.right !== v.half || c.far !== v.far) { c.left = c.bottom = -v.half; c.right = c.top = v.half; c.far = v.far; c.updateProjectionMatrix(); }
      lamp.matrixWorld.makeTranslation(v.at.x + v.d.x * v.top, v.at.y + v.d.y * v.top, v.at.z + v.d.z * v.top); lamp.target.matrixWorld.makeTranslation(v.at.x, v.at.y, v.at.z); if (!first) r.clear = () => {}; U.uWind.value = 0; G.uStill.value = 1;
      try { this.draw.call(r.shadowMap, [lamp], this.root, this.cam); } finally { r.clear = clear; U.uWind.value = wind; G.uStill.value = 0; for (const [o, vis, cast, done] of back) { o.visible = vis; o.castShadow = cast; done?.(); } }
    }
    return J.at >= list.length;
  }
  /** The picture is whole. */
  land() {
    const { i, to, soft, view } = this.job; this.job = null; if (to === 'next') { this.next[i] = view; return; } if (soft && this.now[i] && !this.was) { this.was = [...this.now]; this.fade = 1; this.over = SOFT; this.stats.soft++; } this.now[i] = view; this.lay();
  }
  finish() { while (this.job && !this.work(1e9, 1e9)); if (this.job) this.land(); }
  /** Everything at once, for this sun: a new place, a sudden light, the first picture. */
  all(dir = this.dir) { this.stats.all++; this.dir = dir.clone(); this.job = this.next = this.was = null; this.fade = 0; this.now = ALL.map(() => null); for (const i of ALL) { this.begin(i, 'now', false); this.finish(); } }
  /** The sun will stand there: the pictures for it are drawn beside the old ones. dark: they are not to come in by themselves, see swap(). */
  turn(dir, dark = false) { if (this.job?.to === 'next') this.job = null; this.next = Object.assign(ALL.map(() => null), { dir: dir.clone(), dark }); }
  get ready() { return !this.next || this.next.every(Boolean) || performance.now() - this.drawn > 300; }
  /** The new sun is up: from now on its pictures count. soft: over some seconds. */
  swap(soft) { const n = this.next; if (!n) return; this.next = null; if (!n.every(Boolean)) { this.dir = n.dir; this.stale = true; return; } if (this.job && this.job.to === 'now') this.job = null; this.was = soft ? this.now : null; this.fade = soft ? 1 : 0; this.over = TURN; this.now = [...n]; this.dir = n.dir; this.lay(); }
  /** From 0 to 1 how far the sun has got on its way to the new place; 1 when it is there. */
  get turned() { return this.next ? 0 : this.was && this.over === TURN ? 1 - this.fade : 1; }
  /** Once a frame, before the picture. p: the eye, or the spot it looks at, on the flat town; ahead: which way it looks; high: how high above the street. dir: where the sun stands now. */
  follow(p, ahead, high, dir, size) {
    const t = performance.now(), dt = Math.min(.1, (t - (this.last || t)) / 1000); this.last = t; this.ahead = ahead; if (this.p && dt) { const x = (p.x - this.p.x) / dt, z = (p.z - this.p.z) / dt, fast = Math.hypot(x, z) > 60, k = 1 - Math.exp(-dt * 4); this.v.x = fast ? 0 : this.v.x + (x - this.v.x) * k; this.v.z = fast ? 0 : this.v.z + (z - this.v.z) * k; } else this.v ??= { x: 0, z: 0 }; this.p = { x: p.x, z: p.z }; this.high = high; this.requestedSize = size;
    if (!this.size) this.resize(this.sun.shadow.mapSize.x);
    for (const [y, k] of CLIMB) if (high < y * (k < this.climb ? .8 : 1)) { this.climb = k; break; }
    if (this.now && !this.next && !this.was && dir.dot(this.now[NEAR].d) < .99996) this.stale = true;
    if (!this.now || this.stale || size !== this.size) this.dir = dir.clone();
    if (this.was) { this.fade = Math.max(0, this.fade - dt / (this.next?.dark ? .25 : this.over)); if (!this.fade) this.was = null; } const want = high > 150 ? 0 : 1; if (this.now) this.on += Math.min(dt / SOFT, Math.max(-dt / SOFT, want - this.on)); this.lay();
  }
  /** For the film, which keeps the far picture only: round x, z, for this sun. */
  update(x, z, dir) { const v = this.now?.[FAR]; if (v && Math.hypot(v.x - x, v.z - z) < 130 && v.d.equals(dir) && v.key === this.walls.userData.turn) return; this.resize(3072); this.p = { x, z }; this.v = this.ahead = { x: 0, z: 0 }; this.dir = dir.clone(); this.now = ALL.map(() => null); this.due = true; }
  /** What is most in need of being drawn again: [level, soft, how much: over 1 it cannot wait], or null. */
  wanted() {
    const { p, v, ahead } = this, y = H(p.x, p.z);
    let best = null, worst = 1;
    for (const i of ALL) {
      const current = this.now[i], level = LEVELS[i];
      const off = i === FAR ? current.off(p.x + ahead.x * 200, y, p.z + ahead.z * 200) : current.off(p.x + v.x * .2, y, p.z + v.z * .2);
      const resized = i !== FAR && current.half !== level.half * this.climb;
      const changed = i === FAR && current.key !== this.walls.userData.turn;
      const urgency = Math.max(off / level.go, resized ? 1.2 : 0, changed ? 1.1 : 0);
      if (urgency > worst) { worst = urgency; best = [i, resized || changed, urgency]; }
    }
    if (!best && ++this.tick % 12 === 0) { const i = [NEAR, 1, LEAVES][this.tick / 12 % 3], v = this.now[i]; if (this.casters.list(v, i).key !== v.key) best = [i, true, 1]; } return best;
  }
  /** Inside the drawing of the town: first some of what is due, then what moves. */
  frame(lights, cam) {
    this.cam = cam; this.drawn = performance.now(); const s = this.stats; s.tris = s.calls = 0; if (this.p) {
      if (this.requestedSize !== this.size) { this.resizeSun(this.requestedSize); this.resize(this.requestedSize); }
      const lost = this.now && this.high <= 150 && this.now[NEAR].off(this.p.x, H(this.p.x, this.p.z), this.p.z) > 3; if (!this.now || this.stale || lost) { this.stale = false; this.all(); this.lay(); } else {
        if (!this.job && this.free() >= 0) { const n = this.next, k = n ? [FAR, 1, LEAVES, NEAR].find(i => !n[i]) ?? -1 : -1; if (k >= 0) this.begin(k, 'next', false); else if (n && !n.dark && !this.was) this.swap(true); else if (this.high <= 175) { const w = this.wanted(); if (w && (!this.was || w[2] > 1)) { this.begin(w[0], 'now', w[1] && !this.was); this.haste = w[2]; } } }
        if (this.job) { const h = this.job.to === 'next' ? 1.6 : Math.min(4, 1 + 4 * Math.max(0, this.haste - 1.3)); if (this.work(TRIS * h, DRAWS * h)) this.land(); } } }
    this.tell(this.on); const S = this.r.shadowMap, sun = lights[0]; if (this.on < 1 || sun.shadow.autoUpdate === false && !sun.shadow.needsUpdate) return this.draw.call(S, lights, this.scene, cam);
    const c = sun.target.position; this.root.children = this.casters.moving(c.x, c.z, sun.shadow.camera.right * 1.42 + 8); this.draw.call(S, lights, this.root, cam);
  }
}
