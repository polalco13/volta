// What a boat does to the water: a band of foam that widens behind it, and the water its bow, its jet or its screw throws up. Two draw calls, for the one boat the player drives.
import * as THREE from 'three';
import { U } from '../data.js';
import { Ring } from '../drive/ring.js';
import { airy } from '../drive/lit.js';
import { WATER } from '../road/sand.js';

/** SAMPLES, GAP: the band is a row of places at least so many metres apart. LIFE: seconds until its foam is gone. DROPS: puffs of spray at once. */
const SAMPLES = 150, GAP = 1.1, LIFE = 11, DROPS = 900, spread = w => (Math.random() - .5) * w;
/** The mirror looks at the world from below the water: it must not see the foam that lies on top. */
const BELOW = `if (cameraPosition.y < landAt(cameraPosition.xz) + (${WATER.toFixed(2)})) return;`;

const foamVertex = `
attribute vec4 place, past; varying vec4 vFoam, vHaze; varying vec3 vLight, vAt;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); ${BELOW}
  float age = uNow - past.x, side = past.z, wide = past.w * .5 + 1.5 * (1. - exp(-age * .55)) * min(1., past.y * 1.4) + age * .22; if (age > ${LIFE.toFixed(1)}) return;
  vec3 p = vec3(place.x + place.z * wide * side, ${(WATER + .035).toFixed(3)}, place.y + place.w * wide * side); p.y += landAt(p.xz);
  vec3 sun, all; lit(p, ${WATER.toFixed(2)}, sun, all); vLight = sun * max(.25, lSun.y) * 1.15 + all; vHaze = haze(p); vFoam = vec4(age, past.y, side, wide); vAt = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const foamFragment = `
uniform sampler2D tN; varying vec4 vFoam, vHaze; varying vec3 vLight, vAt;
void main() {
  float age = vFoam.x, u = abs(vFoam.z), much = vFoam.y, old = age / ${LIFE.toFixed(1)}; vec2 q = vAt.xz;
  float a = texture2D(tN, q * .11 + .004 * age).r, b = texture2D(tN, q * .37 - .009 * age).g, c = texture2D(tN, q * 1.15).b, n = a * .4 + b * .35 + c * .25; u = clamp(u + (b - .5) * .3, 0., 1.);
  float arm = exp(-pow((u - .8) / .14, 2.)) * exp(-age * .5) * .8, core = exp(-u * u * (3.4 + 3. * old)) * exp(-age * .27), all = clamp(arm * .95 + core * 1.05, 0., 1.) * much * smoothstep(1., .55, old);
  float edge = .66 - all * .3, cover = smoothstep(edge, edge + .2, n) * smoothstep(0., .15, all); cover = max(cover, core * much * smoothstep(1.6, .0, age) * smoothstep(.3, .56, n)) * smoothstep(1., .85, abs(vFoam.z)); if (cover < .01) discard;
  // foam is white under a blue sky too: half of the tint goes
  vec3 light = mix(vLight, vec3(dot(vLight, vec3(.3, .55, .15))), .55) * (.9 + .5 * n);
  float thin = cover * (.3 + .7 * exp(-age * .3)); put(mix(vHaze.rgb, light, vHaze.a) * thin, thin, vec2(0.), 0.);
}`;

const sprayVertex = `
attribute vec4 born, launch, what; varying vec2 vQ; varying vec4 vHaze, vState; varying vec3 vLight; varying vec2 vGo; varying float vHigh;
void main() {
  float age = uNow - born.w, u = age / max(what.x, .01); vQ = position.xy; gl_Position = vec4(2., 2., 2., 1.); if (born.w <= 0. || age < 0. || u >= 1.) return; ${BELOW}
  float mist = what.y, k = mix(.7, 2.4, mist), e = exp(-k * age), reach = (1. - e) / k, fall = mix(9.8, 3.4, mist); vec3 p = born.xyz + launch.xyz * reach; p.xz += uWind * (age - reach) * mist; p.y -= .5 * fall * age * age;
  float over = p.y - (${WATER.toFixed(2)}); if (over < -.12) return; vec3 at = p + vec3(0., landAt(p.xz), 0.), go = vec3(launch.x * e, launch.y * e - fall * age, launch.z * e); vec4 v = viewMatrix * vec4(at, 1.); float z = -v.z; if (z < .5) return;
  float size = launch.w * (1. + age * mix(1.6, 3.2, mist)), turn = what.z * 6.283 + age * (what.z - .5) * 3.; vec2 q = vec2(position.x * cos(turn) - position.y * sin(turn), position.x * sin(turn) + position.y * cos(turn)) * size;
  vec2 fast = (viewMatrix * vec4(go, 0.)).xy; float l = length(fast); if (l > .2) q += fast / l * dot(q, fast / l) * min(1.5, l * mix(.16, .04, mist)); v.xy += q; vHigh = over + dot(viewMatrix[1].xy, q); gl_Position = projectionMatrix * v;
  vec3 sun, all; lit(at, p.y, sun, all); float into = max(dot(normalize(at - cameraPosition), lSun.xyz), 0.); vLight = sun * (.62 + 1.5 * pow(into, 6.)) + all * .95; vHaze = haze(at);
  vState = vec4(what.w * (1. - u) * smoothstep(0., .05, age) * smoothstep(-.1, .1, over) * smoothstep(.5, 2.2, z), z, u, what.z); vGo = went(at, go * uFrame) * (1. - mist);
}`;
const sprayFragment = `
uniform sampler2D tN; varying vec2 vQ; varying vec4 vHaze, vState; varying vec3 vLight; varying vec2 vGo; varying float vHigh;
void main() {
  float rim = 1. - dot(vQ, vQ); if (rim <= 0.) discard; vec2 own = vec2(vState.w * 7.3, vState.w * 3.1); float n = texture2D(tN, vQ * .1 + own).r * .55 + texture2D(tN, vQ * .29 + own.yx).g * .45;
  float body = smoothstep(.3 + .32 * vState.z, .72 + .2 * vState.z, n * (.55 + .75 * rim)) * smoothstep(0., .35, rim), a = clamp(body * vState.x, 0., 1.) * soft(vState.y, .35) * smoothstep(0., .22, vHigh); // thins out towards the water instead of being cut by it
  if (a < .006) discard;
  put(mix(vHaze.rgb, vLight * (.8 + .3 * n), vHaze.a) * a, a, vGo, 0.);
}`;

export class Wake {
  constructor(scene) {
    // a clock of its own: that of the car stands still while nobody drives one
    this.clock = { value: 1 }; this.frame = { value: 1 / 60 }; this.wet = { value: 0 }; const own = { uNow: this.clock, uFrame: this.frame, wetOver: this.wet };
    const g = this.band = new THREE.BufferGeometry(), index = []; this.place = new Float32Array(SAMPLES * 8); this.past = new Float32Array(SAMPLES * 8);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SAMPLES * 6), 3).setUsage(THREE.DynamicDrawUsage));
    for (const [name, a] of [['place', this.place], ['past', this.past]]) g.setAttribute(name, new THREE.BufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < SAMPLES - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(index); g.setDrawRange(0, 0);
    this.ring = new Ring(DROPS, ['born', 'launch', 'what'], [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]);
    const foam = new THREE.Mesh(g, airy('boat-foam', own, foamVertex, foamFragment)), spray = new THREE.Mesh(this.ring.geometry, airy('boat-spray', own, sprayVertex, sprayFragment));
    foam.material.polygonOffset = true; foam.material.polygonOffsetFactor = foam.material.polygonOffsetUnits = -2; foam.renderOrder = 5; spray.renderOrder = 7;
    this.meshes = [foam, spray]; for (const m of this.meshes) { m.name = m.material.name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); }
    this.scene = scene; this.trail = []; this.debt = this.wash = 0;
  }
  /** The band starts anew: the boat was put somewhere else. */
  cut() { this.trail.length = 0; }
  /** mist: 1 for a fine puff that hangs, 0 for water that falls. much: how much of it there is. */
  drop(x, y, z, vx, vy, vz, size, life, mist, much) {
    const a = this.ring.array, t = this.clock.value - Math.random() * this.frame.value, i = this.ring.take(t + life);
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = t; a[i + 4] = vx; a[i + 5] = vy; a[i + 6] = vz; a[i + 7] = size; a[i + 8] = life; a[i + 9] = mist; a[i + 10] = Math.random(); a[i + 11] = much;
  }
  /** hull: a Hull of dynamics.js that is being driven, or null: then what is there only fades. few: on slow machines. */
  step(dt, hull, few = false) {
    this.clock.value += dt; this.frame.value = Math.max(dt, 1e-3); const now = this.clock.value;
    const wet = +(U.uWet.value > .3); if (this.wet.value !== wet) { this.wet.value = wet; for (const m of this.meshes) m.material.blendEquationAlpha = wet ? THREE.AddEquation : THREE.ReverseSubtractEquation; }
    if (hull && dt > 0) { this.lay(hull, now); this.throw(dt * (few ? .5 : 1), hull); }
    while (this.trail.length && now - this.trail[0].t > LIFE) this.trail.shift();
    this.write(); this.meshes[1].visible = this.ring.until > now; this.ring.send();
  }
  lay(hull, now) {
    const s = Math.sin(hull.yaw), c = -Math.cos(hull.yaw), at = hull.length * (.3 - .22 * hull.plane), /* where the hull enters the water */ x = hull.x + s * at, z = hull.z + c * at, v = Math.hypot(hull.vx, hull.vz), T = this.trail;
    const much = Math.min(1, v / 6.5 + Math.abs(hull.gas) * .22), last = T.at(-2), head = { x, z, nx: -c, nz: s, t: now, much, wide: hull.beam * 1.12 };
    if (!last || Math.hypot(x - last.x, z - last.z) > GAP || now - last.t > 1.2) { T.push(head); if (T.length === 1) T.push({ ...head }); if (T.length > SAMPLES) T.shift(); } else T[T.length - 1] = head;
  }
  write() {
    const { trail: T, place: P, past: A } = this, n = T.length;
    for (let i = 0; i < n; i++) for (const q of [0, 1]) { const o = T[i], k = (i * 2 + q) * 4; P[k] = o.x; P[k + 1] = o.z; P[k + 2] = o.nx; P[k + 3] = o.nz; A[k] = o.t; A[k + 1] = i ? o.much : 0; A[k + 2] = q ? 1 : -1; A[k + 3] = o.wide; }
    this.band.setDrawRange(0, Math.max(0, n - 1) * 6); this.meshes[0].visible = n > 1; for (const k of ['place', 'past']) this.band.attributes[k].needsUpdate = true;
  }
  throw(dt, h) {
    const s = Math.sin(h.yaw), c = -Math.cos(h.yaw), v = Math.abs(h.speed), run = Math.min(1.3, v / 15), jet = h.kind === 'jet', half = h.beam / 2, L = h.length;
    // a: metres ahead of the middle, b: to starboard, y: above the water; va, vb, vy the same for its speed
    const out = (a, b, y, va, vb, vy, size, life, mist, much) => this.drop(h.x + s * a - c * b, WATER + y, h.z + c * a + s * b, h.vx * .5 + s * va - c * vb, vy, h.vz * .5 + c * va + s * vb, size, life, mist, much);
    this.debt = Math.min(24, this.debt + dt * (v < 2 ? 0 : (jet ? 130 : 190) * run * (1 + .7 * Math.abs(h.helm))));
    for (; this.debt > 1; this.debt--) {
      // water leaves the hull where it meets the surface: near the bow while it ploughs, further aft once it planes; more on the side it leans to
      const side = Math.random() < .5 + .32 * h.helm ? 1 : -1, a = L * (.3 - .34 * h.plane + spread(.3)), mist = Math.random() < .3 ? 1 : 0, far = (1.4 + Math.random() * 2.6) * (.5 + run);
      out(a, side * half * .86, .1, spread(1), side * far, (.6 + Math.random() * 1.6) * (.55 + run * .6), (mist ? .3 : .13) + Math.random() * .16, .55 + Math.random() * .55, mist, (mist ? .3 : .8) * Math.min(1, run + .25));
    }
    this.wash = Math.min(16, this.wash + dt * (Math.abs(h.gas) * 34 + v * (jet ? 4 : 2.4)));
    for (; this.wash > 1; this.wash--) {
      const push = Math.max(0, h.gas), plume = jet ? push * Math.min(1, .25 + run) : 0, mist = Math.random() < .4 ? 1 : 0;
      out(-L * .5 - .1, spread(jet ? .25 : .9), .05, -1.5 - 4 * push * Math.random(), spread(jet ? 1 : 2), jet ? 1 + plume * (2.2 + Math.random() * 2.6) : .5 + run * (.6 + Math.random() * 1.3), .14 + Math.random() * .2, .5 + Math.random() * .6, mist, .3 + .5 * push);
    }
  }
  /** Something was hit: a burst of water round the bow. */
  burst(h, blow) { const s = Math.sin(h.yaw), c = -Math.cos(h.yaw); for (let i = 0, n = Math.min(40, 8 + blow * 6); i < n; i++) { const a = Math.random() * 6.283; this.drop(h.x + s * h.length * .42 + Math.cos(a) * .5, WATER + .1, h.z + c * h.length * .42 + Math.sin(a) * .5, Math.cos(a) * 1.6, 1 + Math.random() * Math.min(3.4, .8 + blow * .4), Math.sin(a) * 1.6, .14 + Math.random() * .16, .5 + Math.random() * .5, i % 3 ? 0 : 1, .7); } }
  dispose() { for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }
}
