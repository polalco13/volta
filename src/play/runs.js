// Two minutes at a famous place, ten goals. Goals stay done; the best score is kept.
import { SANS } from '../type.js'; import { BCN } from '../city.js'; import { WORD as TOWN } from '../cities/vilafranca-missions.js';
import * as THREE from 'three'; import { LAND, landUniforms, lies } from '../land.js'; import { isReady } from '../outline.js'; import { RUNS } from './spots.js'; import { model } from '../world.js'; import { single } from '../kit.js'; import { num } from './hud.js'; import { emit } from './bus.js';
export const TIME = 120; const WORD = BCN ? 'BICING' : TOWN, MAX = new Set(['wheelie', 'combo', 'tricks', 'score']);
const plate = (c, bg, fg = '#fff') => { const q = document.createElement('canvas'); q.width = q.height = 128; const g = q.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.fillStyle = fg; g.font = `700 84px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 64, 70); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; return t; };
export class Runs {
  constructor(o) {
    Object.assign(this, o); this.now = null; this.letters = []; this.marks = []; this.t = 0; this.group = new THREE.Group(); this.group.name = 'play-runs'; this.scene.add(this.group); const disc = new THREE.CircleGeometry(.42, 40), ring = new THREE.RingGeometry(1.35, 1.7, 48).rotateX(-Math.PI / 2), beam = new THREE.CylinderGeometry(1.5, 1.5, 7, 32, 1, true).translate(0, 3.5, 0);
    for (const c of WORD) { const m = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ map: plate(c, '#d4001a'), side: THREE.DoubleSide, transparent: true, alphaTest: .4 })); m.visible = false; this.group.add(m); this.letters.push(m); }
    const glow = this.glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, ...landUniforms }, vertexShader: LAND + 'varying float h; varying float a; void main() { h = position.y; a = atan(position.z, position.x); vec4 p = modelViewMatrix * vec4(position, 1.); p.xyz += viewMatrix[1].xyz * landAt(modelMatrix[3].xz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h, a; uniform float t; void main() { gl_FragColor = vec4(vec3(1., .06, .12) * 1.5, exp(-h * .62) * (.4 + .16 * sin(a * 6. + t * 2.5))); }' }), flat = lies(new THREE.MeshBasicMaterial({ color: 0xd4001a, transparent: true, opacity: .85, depthWrite: false }));
    for (const r of RUNS) { const g = new THREE.Group(); r.x = r.at[0]; r.z = r.at[1]; const a = new THREE.Mesh(ring, flat), b = new THREE.Mesh(beam, glow); a.position.y = .03; g.add(a, b); g.visible = false; this.group.add(g); this.marks.push(g); }
  }
  /** Puts the mark of a run on a free spot, as soon as the walls and trees round it are known. Asked again whenever its cell comes back. */
  mark(r, m) { const up = isReady(r.at[0], r.at[1]); if (up && !r.set) { const p = this.settle(r.at[0], r.at[1]); r.x = p.x; r.z = p.z; m.position.set(p.x, this.streets.height(p.x, p.z), p.z); } r.set = up; return up; }
  /** The nearest free place to x, z, so that nothing hangs in a tree or a wall. */
  settle(x, z, far = 9) { const seats = (this.props.L?.park_bench || []).filter(o => Math.abs(o.x - x) < far + 3 && Math.abs(o.z - z) < far + 3); for (let i = 0; i < 120; i++) { const a = i * 2.39996, d = far * Math.sqrt(i / 120), q = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }, p = { ...q }; if (this.streets.surface(q.x, q.z) >= 0 && !this.streets.resolve(p, .8) && !this.streets.bumpPosts(p, .7) && !seats.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 2)) return q; } return { x, z }; }
  get store() { return this.saved.runs; }
  of(id) { return this.store[id] ||= { best: 0, done: [] }; }
  at() { const P = this.bike.pos; return RUNS.find(r => Math.hypot(r.x - P.x, r.z - P.z) < 3.2); }
  async start(id, landed = false) {
    const r = RUNS.find(q => q.id === id); if (!r) return; this.finish(true); if (!landed) await this.to(r.x, r.z, r.at[2]); if (!landed && !BCN) { const q = this.settle(r.at[0], r.at[1], 4); this.bike.place(q.x, q.z, r.at[2]); } /* a square of the old town: the street she is put on may end at a wall */ RUNS.forEach((q, i) => q === r && this.mark(q, this.marks[i])); this.score.items = []; this.score.special = 0; const mem = this.of(id); this.now = { r, t: TIME, n: {}, got: WORD.split('').map(() => false), from: this.score.total, mem, before: mem.done.length, fresh: [], late: 0 };
    r.letters.forEach(([x, z, h], i) => { const p = h > .5 ? { x, z } : this.settle(x, z, 5), m = this.letters[i]; m.position.set(p.x, this.streets.height(p.x, p.z) + (h > .5 ? h + .9 : 1.1), p.z); m.visible = true; }); this.hud.pop(r.name, 0, { note: '2:00. Go!' }); this.sound.ping(784, .2, .07); this.sound.ping(1175, .4, .07, 'sine', .16); emit('run', { id });
    if (!this.cag) { const c = await model('caganer', 0, false); if (c && c !== 'later') { this.cag = single(c); this.cag.visible = false; this.scene.add(this.cag); } } if (this.cag && this.now?.r === r) { const p = this.settle(...r.caganer, 7); this.cag.position.set(p.x, this.streets.height(p.x, p.z), p.z); this.cag.scale.setScalar(2.6); this.cag.rotation.y = 1; this.cag.visible = !mem.done.includes(4); this.now.cag = p; }
  }
  count(k, n, max) { const N = this.now; if (!N) return; N.n[k] = max || MAX.has(k) ? Math.max(N.n[k] || 0, n) : (N.n[k] || 0) + n; this.check(); }
  check() { const N = this.now; N.r.goals.forEach((g, i) => { if (N.mem.done.includes(i) || (N.n[g.k] || 0) < g.n) return; N.mem.done.push(i); N.fresh.push(i); this.hud.pop(g.t, 0, { gap: true, note: `Goal ${N.mem.done.length} of ${N.r.goals.length}` }); this.sound.found(); this.save(); }); }
  get points() { return this.score.total - this.now.from; }
  markers(dt, pos, enabled) {
    this.t += dt;
    this.glow.uniforms.t.value = this.t;
    let near;
    RUNS.forEach((r, i) => {
      const m = this.marks[i], d = Math.hypot(r.x - pos.x, r.z - pos.z);
      m.visible = enabled && !this.now && d < 260 && this.mark(r, m);
      m.children[1].visible = d > 6;
      if (m.visible && d < 8) near = r;
    });
    return near;
  }
  update(dt) {
    const P = this.bike.pos, N = this.now;
    this.markers(dt, P, !this.busy());
    if (!N) return;
    if (N.t > 0) N.t = Math.max(0, N.t - dt); else { N.late += dt; if (!this.score.items.length && this.tricks.mode === 'ground' || N.late > 12) return this.finish(); } // time is up, but the last chain may be landed
    const Y = this.bike.y + 1.05; this.letters.forEach((m, i) => { if (!m.visible) return; m.rotation.y = Math.atan2(this.camera.position.x - m.position.x, this.camera.position.z - m.position.z) + Math.sin(this.t * 2.6 + i) * .5; if (Math.hypot(m.position.x - P.x, m.position.z - P.z) < 1.35 && Math.abs(m.position.y - Y) < 1.15) { m.visible = false; N.got[i] = true; this.score.city(WORD[i], 50); this.count('letters', 1); this.sound.ping(660 + i * 110, .3, .06, 'triangle'); } });
    if (N.cag && this.cag?.visible) { this.cag.rotation.y += dt * .8; if (Math.hypot(N.cag.x - P.x, N.cag.z - P.z) < 2.1) { this.cag.visible = false; this.score.city('El caganer!', 300, 'He was busy'); this.count('caganer', 1); } } const s = this.points; if (s !== N.s) { N.s = s; this.count('score', s); }
  }
  finish(quiet) { const N = this.now; if (!N) return; this.now = null; for (const m of this.letters) m.visible = false; if (this.cag) this.cag.visible = false; const s = this.score.total - N.from, best = s > N.mem.best; if (best) N.mem.best = s; this.save(); if (quiet) return; const d = N.mem.done.length, medal = d >= 10 ? 'Gold' : d >= 7 ? 'Silver' : d >= 4 ? 'Bronze' : ''; this.done = { id: N.r.id, name: N.r.name, score: s, best: N.mem.best, record: best, goals: N.r.goals.map((g, i) => [g.t, N.mem.done.includes(i), N.fresh.includes(i)]), n: d, medal }; emit('runend', { id: N.r.id, score: s, done: d }); this.sound.chime?.(); this.result(this.done); }
  board() { const N = this.now; return N && { title: N.r.name, word: WORD.split('').map((c, i) => [c, N.got[i]]), list: N.r.goals.map((g, i) => { const n = Math.floor(N.n[g.k] || 0), ok = N.mem.done.includes(i); return [g.t + (!ok && n && g.n > 1 && g.k !== 'letters' ? ` (${num(n)})` : ''), ok]; }) }; }
}
export { RUNS };
