// The fire of the feast: sparks by the thousand, smoke, and the light they throw on the fronts of the houses. The sparks and the puffs are those of the cars (src/drive/bits.js, smoke.js), many more of them and in another colour; each is written once and the graphics card works out where it is.
// No lamp is added to the scene, or every shader of the town would be built anew: the glow is laid over the finished light in one pass that asks the depth of the picture how far each wall is from each fire.
import * as THREE from 'three';
import { U } from '../data.js'; import { H } from '../land.js'; import { Bits, SPARK } from '../drive/bits.js'; import { Smoke, SMOKE, FLAME } from '../drive/smoke.js'; import { AIR } from '../drive/lit.js'; import { pass, v, v4, VIEW } from '../light/pass.js'; import { FACE } from '../light/chunks.js';
const MANY = 16000, PUFFS = 420, LAMPS = 8, TAU = Math.PI * 2, R = Math.random, wide = w => (R() - .5) * w;
/** Colours of burning powder: gold for a carretilla, silver and red for the feast's own rockets. How bright they glow, not what they reflect. */
export const GOLD = [16, 8.2, 2.5], SILVER = [15, 13.5, 11], RED = [17, 2.4, 1.1], GREEN = [3.2, 14, 4], BLUE = [3, 6.5, 17];
const lamps = () => { const m = pass({ tZ: v(null), tF: v(null), P: v4(), where: v(Array.from({ length: LAMPS }, () => new THREE.Vector4())), of: v(Array.from({ length: LAMPS }, () => new THREE.Vector3())), up: v(new THREE.Vector3()) }, `uniform highp sampler2D tZ; uniform sampler2D tF; uniform vec4 where[${LAMPS}]; uniform vec3 of[${LAMPS}], up; ${VIEW} ${FACE}
  void main() { float z = texture2D(tZ, u).r; if (z > 90.) discard; vec3 p = vp(u, z), L = vec3(0.); vec4 f = texture2D(tF, u); bool known = f.b > 0.; vec3 n = known ? unocta(f.xy) : up;
    for (int i = 0; i < ${LAMPS}; i++) { vec4 a = where[i]; if (a.w <= 0.) continue; vec3 d = a.xyz - p; float r2 = dot(d, d), face = known ? .16 + .84 * max(dot(n, d) * inversesqrt(r2 + .05), 0.) : .5; L += of[i] * a.w * face / (1.1 + r2) * smoothstep(900., 200., r2); }
    L *= 1. / (1. + max(L.r, max(L.g, L.b)) * .055); gl_FragColor = vec4(L, 0.); }`); Object.assign(m, { name: 'festa-lamps', transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); return m; };

export class Fire {
  constructor(G) { this.G = G; this.lights = []; this.late = []; this.due = 0; }
  need() { return this.built ||= this.build(); }
  async build() {
    const { G } = this; this.bits = new Bits(MANY); this.smoke = new Smoke(PUFFS); const home = this.home = new THREE.Group(); home.name = 'festa-fire'; home.matrixAutoUpdate = false; home.add(this.bits.mesh, this.smoke.mesh); this.bits.mesh.name = 'festa-sparks'; this.smoke.mesh.name = 'festa-smoke'; await G.firsts.ready(home, G.scene); this.glow = lamps(); this.V = new THREE.Vector3(); return this;
  }
  start() {
    if (this.on) return; this.on = true; this.G.scene.add(this.home); const F = this.G.finish, P = F.painter, me = this;
    F.draw = function (mat, to, set) { P.draw(mat, to, set); if (mat === F.mJoin && me.shine()) P.draw(me.glow, to, { tZ: F.z.texture, tF: F.rt.textures[1], P: F.P, up: F.above }); }; // on the picture itself, before the memory of the last ones is laid under it
  }
  stop() { if (!this.on) return; this.on = false; delete this.G.finish.draw; this.home.removeFromParent(); this.bits.ring.clear(); this.smoke.ring.clear(); this.lights.length = this.late.length = 0; }
  /** Where the fires stand, seen from the eye of this picture; false if there is nothing to light. */
  shine() {
    const L = this.lights, night = U.uNight.value; if (!L.length || !this.G.finish.ao) return false; const M = this.G.camera.matrixWorldInverse, W = this.glow.uniforms.where.value, C = this.glow.uniforms.of.value, k = .06 + .94 * night, e = this.G.camera.position; for (const q of L) q.far = q.k / (30 + (q.x - e.x) ** 2 + (q.z - e.z) ** 2); L.sort((a, b) => b.far - a.far);
    for (let i = 0; i < LAMPS; i++) { const q = L[i]; if (!q || q.k <= .01) { W[i].w = 0; continue; } this.V.set(q.x, q.y + H(q.x, q.z), q.z).applyMatrix4(M); W[i].set(this.V.x, this.V.y, this.V.z, q.k * k); C[i].set(...q.c); } return true;
  }
  /** Once a step: the clock of everything that flies, and what was put off. */
  step(dt) { if (!this.on) return; if (!this.G.play.drive?.extras?.[0]?.air) { AIR.uNow.value += dt; AIR.uFrame.value = dt; } this.t = AIR.uNow.value; const L = this.late; for (let i = L.length - 1; i >= 0; i--) if ((L[i][0] -= dt) <= 0) L.splice(i, 1)[0][1](); const wet = +(U.uWet.value > .3), eq = wet ? THREE.AddEquation : THREE.ReverseSubtractEquation; this.bits.material.blendEquationAlpha = this.smoke.material.blendEquationAlpha = eq; this.lights.length = 0; }
  /** After everything has been thrown in: off to the graphics card. */
  send() { if (!this.on) return; this.bits.step(); this.smoke.step(); }
  after(sec, f) { this.late.push([sec, f]); }
  /** A fire that throws light, for this one step. x, y, z: y above the street. */
  lamp(x, y, z, k, c = [1, .56, .2]) { this.lights.push({ x, y, z, k, c, far: 0 }); }
  /** A jet of sparks out of (x, y, z) along (dx, dy, dz): n a second, v metres a second fast, open: how wide it spreads. */
  jet(dt, x, y, z, dx, dy, dz, { n = 160, v = 6, open = .5, life = 1, size = .004, c = GOLD, vx = 0, vz = 0 } = {}) { let k = n * dt + (R() < n * dt % 1 ? 1 : 0); const B = this.bits; for (k = Math.floor(k); k > 0; k--) { const s = v * (.35 + .75 * R()), h = .5 + R() * .9; B.add(SPARK, x, y, z, (dx + wide(open * 2)) * s + vx, (dy + wide(open * 2)) * s, (dz + wide(open * 2)) * s + vz, size * (.6 + .9 * R()), life * (.3 + .9 * R()), c[0] * h, c[1] * h, c[2] * h, R() * dt); } }
  /** A carretilla on the end of a pole: it spins and throws its sparks round about, and they rain down like an umbrella. a: its own angle, k 0..1 how strongly it burns. */
  wheel(dt, x, y, z, a, k, { n = 620, v = 5.2, vx = 0, vz = 0, c = GOLD } = {}) {
    const B = this.bits; for (let i = Math.floor(n * k * dt + R()); i > 0; i--) { const q = a + wide(1) + (i & 1 ? Math.PI : 0), s = v * (.35 + .8 * R()), h = .5 + R(), up = .22 + wide(.62); B.add(SPARK, x + Math.cos(q) * .07, y, z + Math.sin(q) * .07, Math.cos(q) * s + vx, up * s, Math.sin(q) * s + vz, .0026 + .003 * R() ** 2, .5 + 1.15 * R(), c[0] * h, c[1] * h, c[2] * h, R() * dt); }
    if (k > .1) { this.core(dt, x, y, z, k); this.lamp(x, y, z, 30 * k * (.8 + .35 * R())); }
  }
  /** The white-hot heart of it. */
  core(dt, x, y, z, k = 1) { for (let i = 0; i < 2; i++) this.bits.add(SPARK, x + wide(.05), y + wide(.05), z + wide(.05), wide(1), wide(1), wide(1), .03 + .035 * R() * k, .05, 30, 20, 9); }
  /** A puff. warm: how much of the light of the fire it holds; at night it has little else. */
  puff(x, y, z, vx, vy, vz, size = .2, mass = .06, life = 2.6, warm = .4) { const n = U.uNight.value, d = .78 - n * .3, w = warm * n * 5; this.smoke.add(SMOKE, x, y, z, vx, vy, vz, size, mass, life * (.7 + .6 * R()), .5 + .3 * R(), .55 + .4 * R(), d + w, d + w * .5, d + w * .2); }
  flame(x, y, z, k = 1) { this.smoke.add(FLAME, x + wide(.05), y, z + wide(.05), wide(.4), 1.1 + R(), wide(.4), .06 * k + .05 * R() * k, .16 * k, .22 + .2 * R(), -.02, 1.6, 1, .8, .5); }
  /** A bang: a ball of sparks and a flash. */
  burst(x, y, z, { n = 220, v = 9, life = 1.3, c = GOLD, size = .007, lamp = 60, smoke = 3 } = {}) { for (let i = 0; i < n; i++) { const a = R() * TAU, u = wide(2), r = Math.sqrt(1 - u * u), s = v * (.72 + .34 * R()), h = .6 + .8 * R(); this.bits.add(SPARK, x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, size * (.7 + .7 * R()), life * (.55 + .6 * R()), c[0] * h, c[1] * h, c[2] * h); } for (let i = 0; i < smoke; i++) this.puff(x + wide(.5), y + wide(.5), z + wide(.5), wide(1.4), .4 + R(), wide(1.4), .35, .1, 2.8, .5); this.flash(x, y, z, lamp, c); }
  flash(x, y, z, k, c = GOLD) { const m = Math.max(...c), q = c.map(a => a / m); for (let i = 0; i < 9; i++) this.after(i * .017, () => this.lamp(x, y, z, k * (1 - i / 9), q)); }
  /** A rocket: up with a tail, then a flower. */
  rocket(x, y, z, high = 32, c = GOLD, n = 260, bang) { const T = 1.15, vy = high / T, dx = wide(5), dz = wide(5); for (let i = 0; i < 26; i++) this.after(i * T / 26, () => { const u = i / 26, yy = y + high * (1 - (1 - u) ** 2); for (let k = 0; k < 4; k++) this.bits.add(SPARK, x + dx * u, yy, z + dz * u, wide(1.2), vy * (1 - u) * .3 - R() * 2, wide(1.2), .02, .5, 12, 7, 2.6); }); this.after(T, () => { const X = x + dx, Y = y + high, Z = z + dz; this.burst(X, Y, Z, { n, v: 15 + 5 * R(), life: 1.9, c, size: .03, lamp: 900, smoke: 2 }); bang?.(X, Z); }); }
}
