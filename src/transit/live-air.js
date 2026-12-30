// The living city from the air: when the eye is high above the roofs the town pales a little, the lines shine through the ground in their colours, and every train and bus is a small body at its true place and depth.
// It is drawn over the finished picture, so that its colours are those of the map.
import * as THREE from 'three';
import { SANS } from '../type.js';
import { net, T, runs, place } from './timetable.js';
import { now } from './clock.js'; import { density } from '../screen.js';
import { drawn, halts, sign, pill, says, Room, Card, style } from './live.js';
import { H, lift, lower } from '../land.js'; import { U } from '../data.js'; import { emit, on } from '../play/bus.js';

const LOW = 55, HIGH = 120, REACH = 5200, CARS = 1100; // metres above the ground where it begins and where it is whole; how far trains are drawn; how many cars at most
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, SAME = { S3: 'S8', S4: 'S8', S9: 'S8', R50: 'R5', R53: 'R5', R60: 'R6', R63: 'R6' };

/** What is right before the eye, such as the bird one flies as, stays in front of the map. frame: near and far of the lens, size of a pixel. */
const FRONT = { depth: { value: null }, frame: { value: new THREE.Vector4() } }, BEHIND = `uniform highp sampler2D depth; uniform vec4 frame; float behind() { float d = texture2D(depth, gl_FragCoord.xy * frame.zw).r * 2. - 1.; return smoothstep(5., 9., 2. * frame.x * frame.y / (frame.y + frame.x - d * (frame.y - frame.x))); }
`;

export class Air {
  /** G: window.LDN. */
  constructor(G) {
    this.G = G; this.scene = new THREE.Scene(); this.k = 0; this.on = false; this.whole = null; this.card = null; this.room = new Room(); this.seen = new Map(); this.hits = []; this.v = new THREE.Vector3(); this.p = {}; this.shade = new Map();
    const c = this.c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; c.hidden = true; G.ui.root.prepend(c); this.g = c.getContext('2d'); this.box = document.createElement('div'); this.box.className = 'gps-card live-air off'; G.ui.root.append(this.box); style();
    this.listen(); on('clock', () => this.seen.clear());
  }
  async start() { await net(); T.ground ??= H; this.build(); this.on = true; return this; }
  build() {
    const pale = this.pale = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...FRONT, c: { value: new THREE.Color() }, a: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: BEHIND + 'uniform vec3 c; uniform float a; void main() { gl_FragColor = vec4(c, a * behind()); }' })); pale.frustumCulled = false; pale.renderOrder = 0; this.scene.add(pale);
    // the lines: ribbons that never get thinner than a hair on the screen
    this.ribbons = []; const mat = c => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...FRONT, c: { value: new THREE.Color(c).convertLinearToSRGB() }, a: { value: 1 }, px: { value: 1 } },
      vertexShader: 'attribute vec3 nor; attribute float side; uniform float px; varying float s, w; void main() { vec4 v = viewMatrix * vec4(position, 1.); w = max(4.6, -v.z * px * 4.4); s = side; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(nor.x, 0., nor.y) * (side * w * .5 + nor.z * max(7.5, w * 1.15)), 1.); }',
      fragmentShader: BEHIND + 'uniform vec3 c; uniform float a; varying float s, w; void main() { float e = fwidth(s); gl_FragColor = vec4(c, a * behind() * (1. - smoothstep(max(0., 1. - 1.6 * e), 1., abs(s)))); }' });
    for (const q of drawn()) {
      const P = q.P, n = q.to - q.from + 1, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), side = new Float32Array(n * 2), ix = new Uint32Array((n - 1) * 6);
      for (let i = 0; i < n; i++) { const j = q.from + i; for (let b = 0; b < 2; b++) { const o = (i * 2 + b) * 3; pos[o] = P.x[j]; pos[o + 1] = P.y[j]; pos[o + 2] = P.z[j]; nor[o] = -P.tz[j]; nor[o + 1] = P.tx[j]; nor[o + 2] = q.off[j]; side[i * 2 + b] = b ? 1 : -1; } if (i < n - 1) ix.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('nor', new THREE.BufferAttribute(nor, 3)); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const m = new THREE.Mesh(g, mat(q.line.color)); m.frustumCulled = false; m.renderOrder = 1; m.userData.q = q; this.scene.add(m); this.ribbons.push(m);
    }
    // the cars: one rounded box, coloured by its line, lit a little from above
    const box = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), M = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...FRONT, a: { value: 1 } }, vertexShader: 'varying vec3 n, q; varying vec3 c; void main() { n = normalize(mat3(instanceMatrix) * normal); q = position; c = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: BEHIND + 'uniform float a; varying vec3 n, q; varying vec3 c; void main() { float up = n.y * .5 + .5; vec3 k = c * mix(.62, 1.06, up); if (n.y < .5 && abs(n.y) < .5 && q.y > .02 && q.y < .3) k = mix(k, vec3(.1, .12, .15), .62); gl_FragColor = vec4(k, a * behind()); }' });
    this.cars = new THREE.InstancedMesh(box, M, CARS); this.cars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CARS * 3), 3); this.cars.frustumCulled = false; this.cars.renderOrder = 3; this.cars.count = 0; this.scene.add(this.cars); this.m4 = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.quat = new THREE.Quaternion(); this.size = new THREE.Vector3(); this.pos = new THREE.Vector3();
  }
  color(line) { let c = this.shade.get(line); if (!c) this.shade.set(line, c = new THREE.Color(line.color).convertLinearToSRGB()); return c; }

  /** After the picture: draws all this over it. */
  after(dt, camera) {
    if (!this.on) return; const G = this.G, up = camera.position.y, want = !G.foot.nearest /* she is up a tower or under a canopy, which the map would lie over */ && (G.mode === 'ride' || G.mode === 'aloft') || this.always ? clamp((up - LOW) / (HIGH - LOW), 0, 1) : 0; this.k += clamp(want - this.k, -dt * 2, dt * 1.2); const k = this.k; if (k <= .002) { if (!this.c.hidden) { this.c.hidden = true; this.pick(null); } return; } this.c.hidden = false;
    const night = U.uNight.value > .5, r = G.renderer, clock = now(), held = lift(camera), eye = camera.position, L = [], B = []; let n = 0; camera.updateMatrixWorld();
    this.pale.material.uniforms.c.value.setRGB(...(night ? [.055, .075, .12] : [.955, .945, .915])); this.pale.material.uniforms.a.value = k * (night ? .34 : .3); const px = 2 * Math.tan(camera.fov * Math.PI / 360) / innerHeight / camera.zoom, W = this.whole;
    for (const m of this.ribbons) { const mine = !W || !W.bus && m.userData.q.id === W.id; m.material.uniforms.px.value = px; m.material.uniforms.a.value = k * (mine ? .8 : .1); }
    for (const t of runs(clock)) { const bus = t.pattern.bus; if (W && (W.bus ? t.line !== W.line : bus || (SAME[t.line.id] || t.line.id) !== W.id)) continue; const p = place(t, 0, this.p), d = Math.hypot(p.x - eye.x, p.z - eye.z); if (d > (bus ? 2600 : REACH)) continue; t.inAir ??= {}; t.inAir.d = d; t.inAir.ax = p.x; t.inAir.ay = p.y + (bus ? 4 : 5); t.inAir.az = p.z; (bus ? B : L).push(t); }
    const far = (a, b) => b.inAir.d - a.inAir.d; L.sort(far); B.sort(far); for (const t of [...B, ...L]) { const bus = t.pattern.bus, N = bus ? 1 : Math.max(1, Math.round(t.line.length / 17.3)), len = t.line.length / N, c = this.color(t.line), fat = Math.max(1, t.inAir.d * px * (bus ? 1.6 : 2)); for (let i = N - 1; i >= 0 && n < CARS; i--) { const p = place(t, (i + .5) * len, this.p); this.e.set(p.pitch, -p.yaw, 0); this.quat.setFromEuler(this.e); this.pos.set(p.x, p.y + 1.8 * fat, p.z); this.size.set(2.75 * fat, 3.4 * fat, len - .9); this.cars.setMatrixAt(n, this.m4.compose(this.pos, this.quat, this.size)); this.cars.instanceColor.setXYZ(n++, c.r, c.g, c.b); } }
    this.cars.count = n; this.cars.instanceMatrix.needsUpdate = this.cars.instanceColor.needsUpdate = true; this.cars.instanceMatrix.clearUpdateRanges(); this.cars.instanceMatrix.addUpdateRange(0, n * 16); this.cars.instanceColor.clearUpdateRanges(); this.cars.instanceColor.addUpdateRange(0, n * 3); this.cars.material.uniforms.a.value = k * .95;
    const auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(null); FRONT.depth.value = G.finish.rt.depthTexture; FRONT.frame.value.set(camera.near, camera.far, 1 / r.domElement.width, 1 / r.domElement.height); r.render(this.scene, camera); r.autoClear = auto; r.shadowMap.autoUpdate = sh; this.signs(dt, camera, L, B, night, clock); lower(camera, held);
  }

  signs(dt, camera, L, B, night, clock) {
    const d = density(3), w = innerWidth, h = innerHeight, c = this.c, g = this.g, v = this.v, held = new Map(), R = this.room; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); R.clear(); this.hits = [];
    const at = (x, y, z) => { v.set(x, y, z).project(camera); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 ? [(v.x * .5 + .5) * w * d, (.5 - v.y * .5) * h * d] : null; }, chosen = this.card?.run, ease = (id, ok) => { const q = clamp((this.seen.get(id) || 0) + (ok ? 1 : -1) * dt * 4.5, 0, 1); held.set(id, q || .0001); return q; }, W = this.whole;
    // stations that are near enough to be read
    g.textBaseline = 'middle'; g.textAlign = 'left'; const names = []; for (const s of halts()) { const D = Math.hypot(s.x - camera.position.x, s.z - camera.position.z); if (D > (s.rank > 1 ? 3400 : 2100) || W && !s.lines.includes(W.id)) continue; const q = at(s.x, (s.y ??= H(s.x, s.z)) + 2, s.z); if (!q) continue; const r = clamp(2600 / D, 2.2, 5) * d; this.hits.push([s, q[0] / d, q[1] / d, 11, D]); g.globalAlpha = this.k * clamp((3400 - D) / 500, 0, 1); g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.7 * d; g.strokeStyle = '#16181c'; g.stroke(); names.push([D, s, q, r]); }
    L.sort((a, b) => (b === chosen) - (a === chosen) || ((this.seen.get(b.id) || 0) > .5) - ((this.seen.get(a.id) || 0) > .5) || a.inAir.d - b.inAir.d); const shown = []; let far = 0;
    for (const t of L) { const main = t === chosen, q = at(t.inAir.ax, t.inAir.ay, t.inAir.az); if (!q) continue; this.hits.push([t, q[0] / d, q[1] / d, 15, t.inAir.d]); const s = sign(t.line, Math.round((main ? 19 : t.inAir.d < 900 ? 17 : t.inAir.d < 2200 ? 14 : 11.5) * d), night), y = q[1] - s.height * .95, ok = (main || far < 60) && R.take(q[0], y, s.width + 4 * d, s.height + 4 * d, main); if (ok) far++; const a = ease(t.id, ok); if (a) shown.push([t, q[0], y, s, a, q[1]]); }
    for (const [t, x, y, s, a, foot] of shown.slice().reverse()) { g.globalAlpha = this.k * a; g.strokeStyle = night ? '#dfe5f2' : '#fff'; g.lineWidth = 1.6 * d; g.beginPath(); g.moveTo(x, y + s.height / 2 - 2 * d); g.lineTo(x, foot); g.stroke(); g.drawImage(s, x - s.width / 2, y - s.height / 2); }
    let n = 0; for (const [t, x, y, s, a] of shown) { if (t.inAir.d > 1500 && t !== chosen || n > 9 || a < .9) continue; const [p, q] = says(t); g.quiet = true; const wd = pill(g, 0, 0, p, q, d); g.quiet = false; const Y = y - s.height / 2 - 14 * d, b = ease(t.id + '/', R.take(x, Y, wd + 6 * d, 23 * d, t === chosen)); if (!b) continue; n++; g.globalAlpha = this.k * b; pill(g, x, Y, p, q, d, night, t.line.color); }
    let m = 0; for (const t of B.reverse()) { const q = at(t.inAir.ax, t.inAir.ay, t.inAir.az); if (!q) continue; this.hits.push([t, q[0] / d, q[1] / d, 9, t.inAir.d]); if (t.inAir.d > 620 && t !== chosen || m > 22) continue; const s = sign(t.line, Math.round(12.5 * d), night), a = ease(t.id, R.take(q[0], q[1] - 13 * d, s.width + 3 * d, s.height + 3 * d, t === chosen)); if (!a) continue; m++; g.globalAlpha = this.k * a; g.drawImage(s, q[0] - s.width / 2, q[1] - 13 * d - s.height / 2); }
    names.sort((a, b) => a[0] - b[0]); let k = 0; for (const [D, s, q, r] of names) { if (k > 22) break; g.font = `700 ${(D < 1100 ? 14 : 12) * d}px ${SANS}`; const wd = g.measureText(s.label).width, a = ease('s' + s.s.id, R.take(q[0] + r + 5 * d + wd / 2, q[1], wd + 6 * d, 16 * d)); if (!a) continue; k++; g.globalAlpha = this.k * a; g.lineJoin = 'round'; g.lineWidth = 3.4 * d; g.strokeStyle = night ? 'rgba(12,17,28,.9)' : 'rgba(255,253,248,.92)'; g.strokeText(s.label, q[0] + r + 5 * d, q[1]); g.fillStyle = night ? '#fff' : '#16181c'; g.fillText(s.label, q[0] + r + 5 * d, q[1]); }
    g.globalAlpha = 1; this.seen = held; this.t = (this.t || 0) + dt; if (this.t > .25) { this.t = 0; this.card?.fresh(clock); }
  }

  // ---- the hand: a short click on a train, a bus or a station; a press that moves still steers the bird
  listen() {
    let down = null; const c = this.G.renderer.domElement; addEventListener('pointerdown', e => { down = e.target === c && this.k > .5 && !e.button ? [e.clientX, e.clientY, performance.now()] : null; }, true);
    addEventListener('pointerup', e => { if (!down || performance.now() - down[2] > 350 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; let b = null, bd = 1; for (const [q, x, y, r] of this.hits) { const D = Math.hypot(x - e.clientX, y - e.clientY) / r; if (D < bd) { bd = D; b = q; } } if (b) this.pick(b.live ? b : { live: 'run', run: b, label: '' }); }, true);
  }
  pick(b) { this.box.classList.toggle('off', !b); this.card = b ? new Card(b, this.box, this) : null; if (!b) this.whole = null; else if (b.run && this.whole?.line !== b.run.line) this.whole = null; }
  close() { this.pick(null); }
  goal(b) { this.G.gps.set({ x: b.x, z: b.z, name: b.label }); this.pick(null); }
  turn(r) { this.whole = this.whole ? null : { id: SAME[r.line.id] || r.line.id, line: r.line, bus: r.pattern.bus }; return !!this.whole; }
  ride(r) { this.whole = null; r.aboard = false; emit('ridealong', r); if (r.aboard) this.pick(null); }
}
