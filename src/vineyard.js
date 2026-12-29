// The vineyards of the Penedès: rows of trained vines on wires, field by field, as public open data draws the fields (tools/town.py) and in the direction their longer side suggests.
//   within 34 m    whole vines: a crooked stock, shoots along the wires, a post now and then
//   to 84 m        the same, thinned
//   to 210 m       a leafy strip of 9.6 m at a time, on the lie of the land
//   beyond         the ground itself, painted in rows of the same width and place: vineOf() in src/green/woods.js, near and on the horizon
import * as THREE from 'three';
import { hash, U } from './data.js';
import { KERB } from './ground.js';
import { lies } from './land.js';
import { reachFrom } from './sticky.js';
import { Green, TILE } from './green/grow.js';
import { Copies } from './green/forest.js';
import { ROW } from './green/woods.js';

const SIDE = 24, PIECE = 2.4, STRIP = 9.6, NEAR = 34, MID = 84, FAR = 210; // side of a square of the plan; metres of row in a piece and in a strip; how far each is drawn
const LEAF = [[.62, .72, .34], [.78, .8, .36], [.52, .64, .33]];

/** Two vines and the wire between them, along x. v: 0 to 2, and one of them has the post. */
function piece(v) {
  const b = new Green(1217 + v);
  for (const x of [-.6, .6]) {
    const a = b.r(-.07, .07), c = b.r(-.07, .07), h = b.r(.62, .74), bark = { seg: 6, bark: 'ridged', tile: .35, far: 2, tint: p => [.62, .5, .42, .35 + .5 * Math.min(1, p[1])] };
    b.tube([[x, -.08, 0], [x + a, .26, c], [x - a * .6, .5, c * .4], [x, h, 0]], [.052, .04, .036, .042], bark);
    for (const s of [-1, 1]) b.tube([[x, h - .02, 0], [x + s * .24, h + .07, b.r(-.03, .03)], [x + s * .58, h + .05, 0]], [.03, .021, .012], { ...bark, seg: 4, far: 0 }); // the two arms, tied along the wire
  }
  if (!v) b.box(.07, 1.78, .07, -1.18, -.1, 0, 0x8d7c66);
  for (const y of [.76, 1.12, 1.5]) b.box(PIECE, .006, .006, 0, y, 0, 0x9a9a96, { far: 0 });
  for (let i = 0; i < 118; i++) { // shoots grow up between the wires and lean out at the top; the lowest leaves hang
    const x = b.r(-1.24, 1.24), t = b.r() ** .8, y = .66 + t * 1.02 + .1 * Math.sin(x * 5 + v), w = .1 + .17 * Math.sin(Math.PI * Math.min(1, t + .16)), z = b.r(-1, 1) * w, side = z < 0 ? -1 : 1, up = .55 - 1.2 * (1 - t) * b.r(), k = LEAF[Math.floor(b.r() * 3)], m = b.r(.84, 1.16);
    b.card([x, y, z], [b.r(-.7, .7), up, side * b.r(.2, 1)], [b.r(-.5, .5), .5, side], b.r(.2, .33), { tile: TILE[['planeA', 'planeB', 'planeC'][i % 3]], tint: k.map(q => q * m), n: [b.r(-.3, .3), .35 + t * .6, side * .8], sky: .3 + .7 * t, sway: .12 + .3 * t, flutter: .8 });
  }
  return b.done({ h: 1.8, girth: 0 });
}

/** A strip of row from farther off: a ragged ridge of leaves, open below. */
function strip() {
  const N = 6, R = [[.12, .58], [.3, .95], [.26, 1.4], [.02, 1.72], [-.26, 1.4], [-.3, .95], [-.12, .58]], P = [], I = [], S = [];
  for (let i = 0; i <= N; i++) R.forEach(([z, y], j) => { const h = hash(i % N, j * 7 + 3) - .5; P.push((i / N - .5) * STRIP, y + (j === 3 ? h * .3 : h * .12), z * (1 + h * .5)); S.push(.25 + .75 * (y - .58) / 1.14); });
  for (let i = 0; i < N; i++) for (let j = 0; j < R.length - 1; j++) { const a = i * R.length + j, b = a + R.length; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aSky', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function stripMat() {
  const m = lies(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide })); m.name = 'vines';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSky; varying float vSky; varying vec3 vVine;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSky = aSky; vVine = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vSky; varying vec3 vVine; float vh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = mix(mix(vh(i), vh(i + vec3(1., 0., 0.)), f.x), mix(vh(i + vec3(0., 1., 0.)), vh(i + vec3(1., 1., 0.)), f.x), f.y), b = mix(mix(vh(i + vec3(0., 0., 1.)), vh(i + vec3(1., 0., 1.)), f.x), mix(vh(i + vec3(0., 1., 1.)), vh(i + 1.), f.x), f.y); return mix(a, b, f.z); }`)
      .replace('#include <color_fragment>', `float n1 = vn(vVine * 6.5), n2 = vn(vVine * 2.1 + 7.), n3 = vn(vVine * .09); if (n1 * .7 + n2 * .3 < .3 + .2 * (1. - vSky)) discard;
      diffuseColor.rgb = mix(vec3(.05, .075, .018), vec3(.15, .185, .05), n1 * .7 + n3 * .3) * (.45 + .75 * vSky) * (.8 + .4 * n2);`);
  };
  return m;
}

const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

export class Vineyards {
  constructor(scene, streets) { this.scene = scene; this.s = streets; this.squares = new Map(); this.fields = new Map(); this.last = null; }
  async load(url = './data/vines.json') {
    const { fields } = await fetch(url).then(r => r.json());
    for (const { yaw, rings } of fields) { // which fields touch which square
      const f = { c: Math.cos(yaw), s: Math.sin(yaw), rings }, X = rings[0].filter((_, i) => !(i & 1)), Z = rings[0].filter((_, i) => i & 1), cell = v => Math.floor(v / SIDE);
      for (let i = cell(Math.min(...X)); i <= cell(Math.max(...X)); i++) for (let j = cell(Math.min(...Z)); j <= cell(Math.max(...Z)); j++) { const k = i * 65536 + j; if (!this.fields.has(k)) this.fields.set(k, []); this.fields.get(k).push(f); }
    }
    this.near = [0, 1, 2].map(v => { const g = piece(v), c = [new Copies(this.scene, g, g.userData.a, 420, 'vine' + v), new Copies(this.scene, g, g.userData.b2, 1500, 'vine mid' + v)]; c[1].m.castShadow = false; return c; });
    const m = this.far = new THREE.InstancedMesh(strip(), stripMat(), 7000); m.name = 'vines far'; m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return this;
  }
  /** The pieces and strips whose middle lies in one square, [x, z, yaw, ...] each. */
  square(i, j) {
    const k = i * 65536 + j, had = this.squares.get(k); if (had) return had; const L = this.fields.get(k), out = { a: [], b: [] }; if (!L) return out;
    const x0 = i * SIDE, z0 = j * SIDE;
    for (const f of L) {
      const { c, s, rings } = f, on = (x, z) => rings.reduce((q, r) => q !== inside(r, x, z), false), C = [[x0, z0], [x0 + SIDE, z0], [x0, z0 + SIDE], [x0 + SIDE, z0 + SIDE]], A = C.map(([x, z]) => x * c + z * s), D = C.map(([x, z]) => z * c - x * s);
      for (let r = Math.ceil(Math.min(...D) / ROW); r * ROW < Math.max(...D); r++) for (const [step, to, half] of [[PIECE, out.a, 1.1], [STRIP, out.b, 4.4]]) for (let q = Math.ceil(Math.min(...A) / step); q * step < Math.max(...A); q++) {
        const u = q * step, v = r * ROW, x = u * c - v * s, z = u * s + v * c; if (x < x0 || x >= x0 + SIDE || z < z0 || z >= z0 + SIDE) continue;
        if (!on(x - c * half, z - s * half) || !on(x + c * half, z + s * half) || !on(x + s * 1.2, z - c * 1.2) || !on(x - s * 1.2, z + c * 1.2) || hash(q, r * 13 + 5) < (step === PIECE ? .03 : 0)) continue; /* here and there a vine has died */ const g = this.s.surface(x, z); if (g === 0 || g === 1) continue; to.push(x, z, Math.atan2(s, c));
      }
    }
    if (this.squares.size > 2400) this.squares.clear(); this.squares.set(k, out); return out;
  }
  update(x, z, rise = 0) {
    if (this.last && Math.hypot(x - this.last[0], z - this.last[1]) < 3 && Math.abs(rise - this.last[2]) < 3) return; this.last = [x, z, rise];
    const far = reachFrom(FAR, rise), mid = reachFrom(MID, rise), near = reachFrom(NEAR, rise), all = this.near.flat(), M = this.far.instanceMatrix.array; let n = 0; for (const c of all) c.begin();
    const R = Math.ceil(far / SIDE), I = Math.floor(x / SIDE), J = Math.floor(z / SIDE), o = { y: KERB - .02, sx: 1 };
    if (far) for (let i = I - R; i <= I + R; i++) for (let j = J - R; j <= J + R; j++) {
      const away = Math.hypot((i + .5) * SIDE - x, (j + .5) * SIDE - z); if (away > far + SIDE * .71 || !this.fields.has(i * 65536 + j)) continue; const { a, b } = this.square(i, j);
      if (away < mid + SIDE * .71) for (let q = 0; q < a.length; q += 3) { const d = Math.hypot(a[q] - x, a[q + 1] - z); if (d >= mid) continue; const h = hash(Math.round(a[q] * 5), Math.round(a[q + 1] * 5)); o.x = a[q]; o.z = a[q + 1]; o.yaw = a[q + 2] + (h > .5 ? Math.PI : 0); o.sy = .88 + .24 * h; o.tint = h; o.phase = h; this.near[Math.floor(h * 97) % 3][d < near ? 0 : 1].add({ ...o }, 0, 1e4); }
      if (away > mid - SIDE * .71 - STRIP / 2) for (let q = 0; q < b.length && n < 7000; q += 3) { const d = Math.hypot(b[q] - x, b[q + 1] - z); if (d < mid - 2 || d > far) continue; const c = Math.cos(b[q + 2]), s = Math.sin(b[q + 2]), k = n++ * 16; M[k] = c; M[k + 1] = 0; M[k + 2] = s; M[k + 3] = 0; M[k + 4] = 0; M[k + 5] = Math.min(1, (far - d) / 24 + .15); M[k + 6] = 0; M[k + 7] = 0; M[k + 8] = -s; M[k + 9] = 0; M[k + 10] = c; M[k + 11] = 0; M[k + 12] = b[q]; M[k + 13] = KERB; M[k + 14] = b[q + 1]; M[k + 15] = 1; }
    }
    for (const c of all) c.end(); this.far.count = n; this.far.visible = n > 0; this.far.instanceMatrix.needsUpdate = true;
  }
}
