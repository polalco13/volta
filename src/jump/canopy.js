// The parachute: a round canopy of sixteen gores, its lines, the risers and the pack on her back. All of it is made here, and its cloth is bent anew for each picture.
// The group stands where she does (feet, facing -z), so that she and all of it are lifted by the same land.
import * as THREE from 'three';
import { clamp, lerp } from '../data.js';
import { H, whole } from '../land.js';
import { rbox, box, cyl, tube, merge } from '../shapes.js';
import { REST, SIDE } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { DEPLOY } from './flight.js';

const GORES = 16, RINGS = 13, ACROSS = [0, .055, .2, .36, .5, .64, .8, .945, 1], RIM = 3.9, DOME = 2.9, LINE = 5.7; // metres: half the mouth, the height of the cloth, shoulders to mouth
const RED = 0xb71d26, GOLD = 0xe3a21a, TAPE = 0xf6ead0; // red and gold, like the flags on the balconies
const SEG = 6, ROPES = GORES + 3, TAU = Math.PI * 2;
/** Seconds after she has landed: the cloth has come down, it is gathered up, it is gone. */
export const COLLAPSE = { down: 1.7, lie: 6, gone: 7 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const CHEST = REST[INDEX.chest], BUCKLE = V(.125, 1.475, .02), UP = V(0, 1, 0), SIDES = [['L', -1], ['R', 1]];
const A = V(), B = V(), C = V(), D = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1), ACROSS_PALM = new THREE.Quaternion().setFromUnitVectors(UP, V(1, 0, 0));

/** The cloth: where each point of it is, for how far it is open, drawn into `out`. All in the frame of the mouth, y up. */
function cloth(out, { wide, tall, fold, flap, t, brake, turn }) {
  let i = 0;
  for (let g = 0; g < GORES; g++) for (let r = 0; r < RINGS; r++) {
    const u = r / (RINGS - 1), a = .06 + u * 1.64, ring = Math.sin(a) * RIM, high = Math.cos(a) * DOME + .16;
    for (const s of ACROSS) {
      const th = (g + s) / GORES * TAU, belly = Math.sin(s * Math.PI);
      // between its tapes the full cloth swells; half shut it hangs in deep folds that beat in the wind
      const beat = flap * Math.sin(t * 41 + g * 2.4 + u * 7) * u, R = ring * wide * (1 + .055 * belly * u * (1 - fold) - fold * belly * .62 + beat);
      const lift = belly * .26 * u ** 5 * (1 - fold), ripple = .035 * Math.sin(t * 9 + th * 5) * u ** 6 * (1 - fold);
      const x = Math.sin(th) * R, z = -Math.cos(th) * R, side = x / RIM;
      // both hands down draw the back edge in; one hand draws in its own side
      const pull = u ** 4 * (brake * clamp(z / RIM, 0, 1) * .55 + Math.max(0, side * turn) * .5);
      out[i++] = x * (1 - pull * .12); out[i++] = high * tall + lift + ripple - pull * .7; out[i++] = z * (1 - pull * .12);
    }
  }
  return out;
}
/** The same cloth on the ground, in the frame of her feet: heaps along the gores, the tapes lower than the cloth between them. at: its middle. */
function heap(out, at, t, k) {
  let i = 0;
  for (let g = 0; g < GORES; g++) for (let r = 0; r < RINGS; r++) {
    const u = r / (RINGS - 1), long = 1.9 + 1.1 * Math.sin(g * 2.9) + .5 * Math.sin(g * 5.3 + 1);
    for (const s of ACROSS) {
      const th = (g + s) / GORES * TAU, belly = Math.sin(s * Math.PI), R = u * long * (1 + .1 * belly) * k, wrinkle = Math.sin(u * 9 + g * 1.7) * Math.sin(s * 7 + g);
      out[i++] = at.x + Math.sin(th) * R; out[i++] = .03 + k * (.32 * (1 - u) ** 1.4 + belly * (.2 + .12 * Math.sin(g * 3.1)) * Math.sin(Math.min(1, u * 1.15) * Math.PI) + .035 * wrinkle * u + .012 * Math.sin(t * 5 + g + u * 6)); out[i++] = at.z - Math.cos(th) * R;
    }
  }
  return out;
}

function canopy() {
  const n = GORES * RINGS * ACROSS.length, g = new THREE.BufferGeometry(), col = new Float32Array(n * 3), ix = [], c = new THREE.Color(), W = ACROSS.length;
  for (let q = 0, i = 0; q < GORES; q++) for (let r = 0; r < RINGS; r++) for (let s = 0; s < W; s++, i++) {
    c.set(s === 0 || s === W - 1 || r === 0 || r === RINGS - 1 ? TAPE : q % 2 ? GOLD : RED); c.toArray(col, i * 3);
    if (r < RINGS - 1 && s < W - 1) ix.push(i, i + W, i + 1, i + 1, i + W, i + W + 1);
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.577), 3).setUsage(THREE.DynamicDrawUsage)); // there from the start: a shader made for a shape without normals stays faceted
  g.boundingSphere = new THREE.Sphere(V(0, 5, 0), 13); g.boundingBox = new THREE.Box3(V(-9, -4, -9), V(9, 14, 9)); return g;
}
/** Thin cloth: the sun on its other side shines through. */
function nylon() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }); m.name = 'canopy';
  m.onBeforeCompile = s => { s.uniforms.uThin = m.userData.thin; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uThin;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uThin * (gl_FrontFacing ? .2 : 1.);'); };
  m.customProgramCacheKey = () => 'canopy'; m.userData.thin = { value: .15 }; return m;
}

/** Lines as ribbons that face the eye and are never thinner than a dot of the screen: real ones would break up from a few metres off. */
class Ropes {
  constructor() {
    const n = ROPES * (SEG + 1) * 2, ix = [], g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); const up = new Float32Array(n * 3); for (let i = 1; i < up.length; i += 3) up[i] = 1;
    for (let r = 0; r < ROPES; r++) for (let s = 0; s < SEG; s++) { const a = (r * (SEG + 1) + s) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(0, 5, 0), 13);
    const m = new THREE.MeshStandardMaterial({ color: 0x38332c, roughness: .9, side: THREE.DoubleSide }); m.name = 'chute-lines'; this.mesh = new THREE.Mesh(g, m);
  }
  /** Rope i from a to b. wide: half its breadth in metres. */
  set(i, a, b, eye, dot, sag = 0, wide = .007) {
    for (let s = 0; s <= SEG; s++) {
      const k = s / SEG; C.lerpVectors(a, b, k); C.y -= 4 * sag * k * (1 - k); D.subVectors(b, a).cross(B.subVectors(eye, C)); const l = D.length() || 1, w = Math.max(wide, dot * B.length()) / l; let o = (i * (SEG + 1) + s) * 6;
      for (const m of [-1, 1]) { this.p[o++] = C.x + D.x * w * m; this.p[o++] = C.y + D.y * w * m; this.p[o++] = C.z + D.z * w * m; }
    }
  }
  none(i) { const o = i * (SEG + 1) * 6; this.p.fill(0, o, o + (SEG + 1) * 6); }
}

const off = L => L.map(g => g.translate(-CHEST.x, -CHEST.y, -CHEST.z)); // drawn where she stands upright, carried by her chest
/** What she wears: the pack over her rucksack, and the webbing over both shoulders. */
function harness(m) {
  const BLACK = 0x23272d, WEB = 0x343a42, L = [rbox(.37, .53, .2, .05, BLACK, 0, 1.27, .3), rbox(.3, .4, .06, .03, 0x2f353c, 0, 1.26, .405), box(.32, .05, .14, BLACK, 0, 1.55, .25), box(.04, .3, .3, BLACK, -.17, 1.25, .16), box(.04, .3, .3, BLACK, .17, 1.25, .16)];
  for (const [, s] of SIDES) L.push(tube([[s * .12, 1.5, .2], [s * .125, 1.535, .06], [s * .125, 1.5, -.06], [s * .13, 1.38, -.135], [s * .135, 1.2, -.14], [s * .16, 1.05, -.08], [s * .17, 1.02, .1], [s * .14, 1.08, .24]], .013, WEB, 30, 5), box(.035, .05, .018, 0xb9bec2, s * .128, 1.33, -.152));
  L.push(tube([[-.13, 1.31, -.148], [0, 1.305, -.165], [.13, 1.31, -.148]], .01, WEB, 8, 5), box(.05, .035, .016, 0xb9bec2, 0, 1.305, -.172));
  const g = new THREE.Mesh(merge(off(L)), m), flap = new THREE.Mesh(merge(off([rbox(.25, .33, .02, .02, RED, 0, 1.26, .44)])), m); for (const q of [g, flap]) q.castShadow = q.receiveShadow = true; return [g, flap];
}

export class Chute {
  constructor() {
    this.root = whole(new THREE.Group()); this.root.name = 'parachute'; this.state = 'none'; this.t = this.lean = this.roll = this.swing = this.vl = this.vr = this.vs = 0; this.breath = 0;
    const m = this.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }); m.name = 'chute-pack';
    this.cloth = new THREE.Mesh(this.g = canopy(), nylon()); this.cloth.castShadow = true; this.ropes = new Ropes(); this.pack = new THREE.Group(); this.pack.add(...harness(m)); this.flap = this.pack.children[1];
    this.handles = SIDES.map(() => { const q = new THREE.Mesh(merge([cyl(.016, .016, .13, 0xf2b61f, 8)]), m); q.castShadow = true; return q; });
    this.pilot = new THREE.Mesh(merge([new THREE.SphereGeometry(.34, 12, 6, 0, TAU, 0, 1.5)].map(g => { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(.86); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.index ? g.toNonIndexed() : g; })), m); m.side = THREE.DoubleSide;
    this.root.add(this.cloth, this.ropes.mesh, this.pack, this.pilot, ...this.handles); this.out = this.g.attributes.position.array; this.mouth = V(); this.dir = V(0, 1, 0); this.wear(false);
  }
  /** Everything in the picture once, so that the graphics card can prepare it. */
  wear(all) { for (const q of [this.cloth, this.ropes.mesh, this.pilot, this.pack, ...this.handles]) q.visible = all; }
  /** o: { state: 'pack' | 'open' | 'down' | '', deployed, body, turn, push, flare, back, eye, dot, bright }, deployed: seconds since the pull; back: how far the wind blows the cloth behind her (radians); eye: the camera in her frame; dot: half a dot of the screen, a metre off. */
  update(dt, o) {
    const was = this.state; if (o.state !== was) { if (o.state === 'down' && was !== 'open') { this.state = 'none'; this.root.visible = false; return; } this.state = o.state || 'none'; if (o.state === 'open') this.lean = this.roll = this.swing = this.vl = this.vr = this.vs = 0; if (o.state === 'down') { this.t = 0; this.from = { mouth: this.mouth.clone(), p: this.out.slice() }; } }
    this.root.visible = this.state !== 'none'; if (!this.root.visible) return; this.cloth.material.userData.thin.value = o.bright;
    if (this.state === 'down') this.fallen(dt, o); else { this.wearing(o.body); if (this.state === 'open') this.fly(dt, o); else { this.wear(false); this.pack.visible = this.flap.visible = true; } }
    if (this.cloth.visible) { this.g.attributes.position.needsUpdate = true; this.normals(); this.sew(); this.ropes.g.attributes.position.needsUpdate = true; }
  }
  normals() {
    const p = this.out, n = this.g.attributes.normal.array, ix = this.g.index.array;
    n.fill(0);
    for (let i = 0; i < ix.length; i += 3) {
      B.fromArray(p, ix[i + 1] * 3);
      C.fromArray(p, ix[i + 2] * 3).sub(B).cross(A.fromArray(p, ix[i] * 3).sub(B));
      for (let j = i; j < i + 3; j++) { const v = ix[j] * 3; n[v] += C.x; n[v + 1] += C.y; n[v + 2] += C.z; }
    }
    for (let i = 0; i < n.length; i += 3) A.fromArray(n, i).normalize().toArray(n, i);
  }
  wearing(body) { const i = INDEX.chest; this.pack.position.copy(body.p[i]); this.pack.quaternion.copy(body.q[i]); this.pack.scale.setScalar(1); this.flap.visible = this.state !== 'open'; }
  /** Two gores meet in a tape: their normals are made one, or each seam would show as an edge. */
  sew() { const n = this.g.attributes.normal, a = n.array, W = ACROSS.length; for (let g = 0; g < GORES; g++) for (let r = 0; r < RINGS; r++) { const i = (((g * RINGS + r) * W) + W - 1) * 3, j = ((((g + 1) % GORES) * RINGS + r) * W) * 3; for (let k = 0; k < 3; k++) a[i + k] = a[j + k] = (a[i + k] + a[j + k]) / 2; } n.needsUpdate = true; }

  fly(dt, o) {
    const t = this.t = o.deployed, full = S(DEPLOY.snivel - .15, DEPLOY.inflate, t), out = S(.05, DEPLOY.lines + .1, t), body = o.body; this.wear(true); this.flap.visible = false; this.breath += dt;
    // she hangs under it like a weight on a string: turning and braking tip the canopy, the pull of the opening swings her
    const spring = (x, v, to, k, c) => { let n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; while (n--) { v += ((to - x) * k - v * c) * h; x += v * h; } return [x, v]; };
    [this.lean, this.vl] = spring(this.lean, this.vl, (o.push * .16 - o.flare * .16) * full, 7, 2.3); [this.roll, this.vr] = spring(this.roll, this.vr, o.turn * .34 * full, 7, 2.2);
    if (t > DEPLOY.snivel + .35 && !this.jerk) { this.jerk = true; this.vs = 2.7; } if (t < DEPLOY.snivel) this.jerk = false; [this.swing, this.vs] = spring(this.swing, this.vs, .04 * Math.sin(this.breath * 1.1), 6.5, 1);
    const tilt = lerp(o.back, 0, full), d = this.dir.set(0, 1, 0).applyEuler(E.set(-this.lean + tilt, 0, -this.roll + .02 * Math.sin(this.breath * .9), 'YXZ'));
    // shoulders, where the webbing ends, and the mouth of the cloth
    const L = body.carry('chest', A.copy(BUCKLE).setX(-BUCKLE.x), V()), R = body.carry('chest', A.copy(BUCKLE), V()), mid = V().addVectors(L, R).multiplyScalar(.5), len = LINE * lerp(.04, 1, out); this.mouth.copy(mid).addScaledVector(d, len);
    const over = 1 + .1 * Math.exp(-((t - DEPLOY.inflate) ** 2) * 9) * (t > DEPLOY.snivel ? 1 : 0), wide = lerp(lerp(.035, .13, S(DEPLOY.lines - .1, DEPLOY.snivel, t)), 1, full) * over + .008 * Math.sin(this.breath * 2.1) * full, tall = lerp(lerp(.12, 1.65, S(DEPLOY.bag, DEPLOY.snivel - .1, t)), 1, full);
    cloth(this.out, { wide, tall, fold: 1 - S(DEPLOY.snivel, DEPLOY.inflate - .1, t), flap: lerp(.16, .004, full), t: this.breath, brake: Math.max(0, -o.push, o.flare) * full, turn: o.turn * full }); Q.setFromUnitVectors(UP, d); M.compose(this.mouth, Q, ONE); const p = this.out; for (let i = 0; i < p.length; i += 3) { A.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); p[i] = A.x; p[i + 1] = A.y; p[i + 2] = A.z; }
    // two broad risers, from which the lines fan out to the tapes
    const W = ACROSS.length, tops = [L, R].map(q => q.clone().addScaledVector(d, Math.min(.72, len * .5)).lerp(V().copy(mid).addScaledVector(d, Math.min(.72, len * .5)), -.35)); [L, R].forEach((q, i) => this.ropes.set(GORES + i, q, tops[i], o.eye, o.dot, 0, .016));
    for (let g = 0; g < GORES; g++) { const i = (g * RINGS + RINGS - 1) * W * 3, q = V(p[i], p[i + 1], p[i + 2]); this.ropes.set(g, tops[g > 0 && g <= GORES / 2 ? 1 : 0], q, o.eye, o.dot, .1 * (1 - out)); }
    // the small one that draws the big one out; it sinks to the crown afterwards
    const crown = V().copy(this.mouth).addScaledVector(d, (DOME + .16) * tall), far = 1.9 * (1 - full * .8); this.pilot.position.copy(crown).addScaledVector(d, far).add(A.set(.1 * Math.sin(this.breath * 7), 0, .1 * Math.cos(this.breath * 5.3)).multiplyScalar(1 - full)); this.pilot.quaternion.copy(Q); this.ropes.set(GORES + 2, crown, this.pilot.position, o.eye, o.dot); this.pilot.visible = full < .98; if (!this.pilot.visible) this.ropes.none(GORES + 2);
    SIDES.forEach(([s], i) => { const q = this.handles[i]; q.visible = t > .9; body.carry('hand' + s, SIDE[s].pt(6.3, .1, -3.02), q.position); q.quaternion.copy(body.q[INDEX['hand' + s]]).multiply(ACROSS_PALM); });
  }

  /** On the ground: the cloth sinks to her left before her, lies there, is drawn together and gone. The pack lies beside her. */
  fallen(dt, o) {
    const t = this.t += dt; if (t > COLLAPSE.gone) { this.state = 'none'; this.root.visible = false; return; } const k = S(0, COLLAPSE.down, t), end = 1 - S(COLLAPSE.lie, COLLAPSE.gone, t) * .97, at = V(-5.2, 0, -3.4), r = this.root, h0 = H(r.position.x, r.position.z), c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y), ground = (x, z) => H(r.position.x + x * c + z * s, r.position.z - x * s + z * c) - h0;
    this.wear(true); this.pilot.visible = this.flap.visible = false; for (const q of this.handles) q.visible = false; heap(this.out, at, t, end); const p = this.out, f = this.from.p, m = this.from.mouth;
    // it goes over sideways first, then all of it comes down
    for (let i = 0; i < p.length; i += 3) { const w = clamp(k * 1.35 - .35 * clamp((f[i + 1] - m.y) / 3, 0, 1), 0, 1), e = w * w * (3 - 2 * w); p[i + 1] += ground(p[i], p[i + 2]); p[i] = lerp(f[i], p[i], S(0, 1, k)); p[i + 2] = lerp(f[i + 2], p[i + 2], S(0, 1, k)); p[i + 1] = Math.max(lerp(f[i + 1], p[i + 1], e), ground(p[i], p[i + 2]) + .03); }
    this.pack.position.set(-.85, ground(-.85, -.1) + .17, -.1); this.pack.rotation.set(-1.35, .5, 0, 'YXZ'); this.pack.scale.setScalar(Math.max(.01, end)); const hub = V(-1, ground(-1, -.2) + .2, -.2), W = ACROSS.length;
    for (let g = 0; g < GORES; g++) { const i = (g * RINGS + RINGS - 1) * W * 3, q = V(p[i], p[i + 1], p[i + 2]); if (end < .6) this.ropes.none(g); else this.ropes.set(g, hub, q, o.eye, o.dot, -.02 + .1 * (1 - k)); } for (let i = 0; i < 3; i++) this.ropes.none(GORES + i);
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(q => { q.geometry?.dispose(); q.material?.dispose(); }); }
}
