// What is in the water round a swimmer: the sandy bottom, a few fish, dust, bubbles, spray and rings. All made in code; the bottom and the fish go along with her, so there is never more than one patch of sea.
import * as THREE from 'three';
import { U } from '../../data.js';
import { lies } from '../../land.js';
import { WATER } from '../../road/sand.js';

const { sin, cos, min, max, hypot, atan2, floor, random, PI } = Math,
  TAU = PI * 2,
  smooth = THREE.MathUtils.smoothstep;
/** What a surface tells the finishing pass, which wants to know of everything drawn (src/light/motion.js): no mirror, and nothing to look for. */
const OUT = `
#ifdef MANY_OUT
pc_face = vec4(0., 0., -1., 1.);
#endif
`;
const day = 'uniform float uNight; float hour() { return mix(1., .045, uNight); }';

const dice = (i, j) => {
  const s = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - floor(s);
};
/** Smooth noise, 0 to 1, one hill a metre. */
function noise(x, z) {
  const i = floor(x),
    j = floor(z),
    a = smooth(x - i, 0, 1),
    b = smooth(z - j, 0, 1),
    l = THREE.MathUtils.lerp;
  return l(l(dice(i, j), dice(i + 1, j), a), l(dice(i, j + 1), dice(i + 1, j + 1), a), b);
}

/** Rippled sand, seamless: its colour and which way it leans. */
function sandTile(n = 256) {
  const high = new Float32Array(n * n),
    soft = (k) => {
      const grid = new Float64Array(k * k);
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) grid[j * k + i] = dice(i + k * 17, j + k * 29);
      const sample = (i, j) => grid[(j % k) * k + (i % k)];
      return (x, y) => {
        const u = (x / n) * k,
          v = (y / n) * k,
          i = floor(u),
          j = floor(v),
          a = smooth(u - i, 0, 1),
          b = smooth(v - j, 0, 1),
          l = THREE.MathUtils.lerp;
        return l(l(sample(i, j), sample(i + 1, j), a), l(sample(i, j + 1), sample(i + 1, j + 1), a), b);
      };
    },
    bend = soft(4),
    wide = soft(8),
    grain = soft(128);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // crests that run across, bent, sharp above and wide below
      const ridge = (y / n) * 13 + 1.5 * bend(x, y) + 0.45 * wide(x, y),
        w = 0.5 + 0.5 * sin(ridge * TAU);
      high[y * n + x] = w ** 1.6 * (0.3 + 0.9 * wide(y, x)) + 0.14 * grain(x, y);
    }
  const colour = new Uint8Array(n * n * 4),
    lean = new Uint8Array(n * n * 4),
    at = (x, y) => high[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4,
        h = at(x, y),
        c = 0.82 + 0.1 * h + 0.1 * (dice(x, y) - 0.5),
        gx = (at(x + 1, y) - at(x - 1, y)) * 1.5,
        gy = (at(x, y + 1) - at(x, y - 1)) * 1.5,
        l = 1 / hypot(gx, gy, 1);
      colour[k] = 214 * c;
      colour[k + 1] = 196 * c;
      colour[k + 2] = 160 * c;
      lean[k] = (0.5 - 0.5 * gx * l) * 255;
      lean[k + 1] = (0.5 - 0.5 * gy * l) * 255;
      lean[k + 2] = (0.5 + 0.5 * l) * 255;
      colour[k + 3] = lean[k + 3] = 255;
    }
  return [colour, lean].map((d, i) => {
    const t = new THREE.DataTexture(d, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    if (!i) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });
}

const CELLS = 84,
  CELL = 1.1,
  STEP = 4; // it moves on by whole cells, four at a time
class Bed {
  constructor(sea) {
    this.sea = sea;
    const n = CELLS + 1,
      g = new THREE.BufferGeometry(),
      a = (k, size) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * n * size), size).setUsage(THREE.DynamicDrawUsage)),
      I = [];
    a('position', 3);
    a('normal', 3);
    a('color', 3);
    a('uv', 2);
    for (let j = 0; j < CELLS; j++)
      for (let i = 0; i < CELLS; i++) {
        const k = j * n + i;
        I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
    g.setIndex(I);
    const [map, normalMap] = (this.maps = sandTile());
    this.mesh = new THREE.Mesh(g, lies(new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 1, vertexColors: true, fog: false })));
    this.mesh.name = 'sea bottom';
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  height(x, z, y) {
    const deep = WATER - y;
    // under the beach's own sand and its shallows (src/beach/surf.js) it keeps out of sight; further out it lies in long low waves
    return y - 0.05 - 0.3 * smooth(-deep, -0.4, 0.1) + 0.3 * (noise(x * 0.13, z * 0.13) - 0.6) * smooth(deep, 1.6, 2.6);
  }
  follow(x, z) {
    const s = CELL * STEP,
      cx = Math.round(x / s) * s,
      cz = Math.round(z / s) * s;
    if (this.x === cx && this.z === cz) return;
    this.x = cx;
    this.z = cz;
    const { position: P, normal: N, color: C, uv: T } = this.mesh.geometry.attributes,
      n = CELLS + 1,
      half = (CELLS * CELL) / 2,
      edges = this.sea.near(cx, cz, half * 1.5);
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        const u = cx - half + i * CELL,
          w = cz - half + j * CELL,
          bed = this.sea.bed(u, w, edges),
          weed = smooth(noise(u * 0.085 + 40, w * 0.085) * 0.75 + noise(u * 0.4, w * 0.4) * 0.25, 0.52, 0.68) * smooth(WATER - bed, 2, 3),
          pale = 0.85 + 0.25 * noise(u * 0.21, w * 0.21 + 70);
        P.setXYZ(k, u, this.height(u, w, bed), w);
        T.setXY(k, u / 2.3 + 0.9 * noise(u * 0.11, w * 0.11 + 30), w / 2.3 + 1.6 * noise(u * 0.09 + 9, w * 0.09)); // the ripples bend, and never line up over the whole bottom
        C.setXYZ(k, pale * (1 - 0.62 * weed), pale * (1 - 0.54 * weed), pale * (1 - 0.66 * weed));
      }
    const y = (i, j) => P.getY(max(0, min(n - 1, j)) * n + max(0, min(n - 1, i)));
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        const a = (y(i - 1, j) - y(i + 1, j)) / (2 * CELL),
          b = (y(i, j - 1) - y(i, j + 1)) / (2 * CELL),
          l = 1 / hypot(a, 1, b);
        N.setXYZ(k, a * l, l, b * l);
      }
    P.needsUpdate = N.needsUpdate = C.needsUpdate = T.needsUpdate = true;
  }
}

/** A sea bream as long as one metre, head to -z: rounds along the body, then flat fins. */
function bream() {
  const rounds = [
      [-0.5, 0.012, 0.02, -0.01],
      [-0.44, 0.045, 0.075, 0],
      [-0.34, 0.07, 0.14, 0.015],
      [-0.18, 0.082, 0.19, 0.02],
      [0, 0.075, 0.18, 0.015],
      [0.16, 0.05, 0.12, 0.005],
      [0.28, 0.025, 0.06, 0],
      [0.35, 0.012, 0.04, 0],
    ],
    m = 10,
    P = [],
    C = [],
    I = [],
    put = (x, y, z, c) => (P.push(x, y, z), C.push(...c), P.length / 3 - 1);
  for (const [z, w, h, y] of rounds)
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU,
        up = cos(a),
        c = up > 0.55 ? [0.2, 0.25, 0.27] : up > -0.1 ? [0.55, 0.58, 0.55] : [0.86, 0.85, 0.78];
      put(sin(a) * w, y + up * h, z, z < -0.36 ? c.map((v) => v * 0.72) : z > 0.24 && z < 0.3 ? [0.16, 0.17, 0.18] : c); // the dark ring before the tail
    }
  for (let r = 0; r < rounds.length - 1; r++)
    for (let i = 0; i < m; i++) {
      const a = r * m + i,
        b = r * m + ((i + 1) % m);
      I.push(a, a + m, b, b, a + m, b + m);
    }
  const fin = (points, c) => {
    // each side has corners of its own, or their normals would cancel out
    for (const s of [-1, 1]) {
      const k = points.map(([y, z]) => put(s * 0.002, y, z, c));
      for (let i = 1; i < k.length - 1; i++) I.push(k[0], ...(s > 0 ? [k[i], k[i + 1]] : [k[i + 1], k[i]]));
    }
  };
  const grey = [0.34, 0.36, 0.34];
  fin([[0, 0.33], [0.17, 0.5], [0.03, 0.41]], grey); // prettier-ignore
  fin([[0, 0.33], [-0.03, 0.41], [-0.17, 0.5]], grey); // prettier-ignore
  fin([[0.19, -0.22], [0.27, -0.1], [0.24, 0.06], [0.1, 0.2]], grey); // prettier-ignore
  fin([[-0.12, 0.04], [-0.08, 0.2], [-0.2, 0.08]], grey); // prettier-ignore
  for (const s of [-1, 1]) {
    const e = [-1, 0, 1, 2].map((i) => put(s * 0.066, 0.045 + 0.022 * sin((i * PI) / 2), -0.41 + 0.022 * cos((i * PI) / 2), [0.02, 0.02, 0.02]));
    I.push(...(s > 0 ? [e[0], e[2], e[1], e[0], e[3], e[2]] : [e[0], e[1], e[2], e[0], e[2], e[3]]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** Schools: how many, and how big beside a hand's length. */
const SCHOOLS = [[18, 1.15], [16, 0.8], [8, 1.75]]; // prettier-ignore
class Fish {
  constructor(sea) {
    this.sea = sea;
    this.schools = SCHOOLS.map(([n, size], k) => ({ n, size, k, far: true }));
    this.all = this.schools.flatMap((q) => Array.from({ length: q.n }, () => ({ q, a: random() * TAU, r: 0.4 + 1.5 * random() ** 0.7, up: random() - 0.5, s: 0.75 + 0.5 * random(), beat: random() * TAU, x: 0, y: 0, z: 0, yaw: 0, fresh: true })));
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, fog: false }),
      wag = new THREE.InstancedBufferAttribute(new Float32Array(this.all.length), 1).setUsage(THREE.DynamicDrawUsage),
      g = bream();
    this.wag = wag;
    g.setAttribute('wag', wag);
    material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wag;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(wag - position.z * 5.) * .075 * smoothstep(-.35, .5, position.z);');
    };
    material.customProgramCacheKey = () => 'sea-bream';
    this.mesh = new THREE.InstancedMesh(g, material, this.all.length);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.name = 'fish';
    this.mesh.frustumCulled = false;
    this.o = new THREE.Object3D();
    this.o.rotation.order = 'YXZ';
  }
  /** A school that has fallen behind turns up again before her, at the edge of what she can see; the first time close by. */
  place(q, her) {
    const s = random(),
      a = her.yaw + (random() - 0.5) * 2.2,
      r = q.far ? 5 + 2.5 * s : 14;
    q.x = her.x + sin(a) * r;
    q.z = her.z - cos(a) * r;
    q.way = random() * TAU;
    q.far = false;
    q.fresh = true;
  }
  /** her: x, y, z, yaw and the eye. Schools wander, keep off the sand and the surface, and part before her. */
  update(dt, t, her) {
    for (const q of this.schools) {
      if (q.x === undefined || hypot(q.x - her.x, q.z - her.z) > 17) this.place(q, her);
      const v = 0.42;
      q.way += (0.5 * sin(t * 0.21 + q.k * 2) + 0.35 * sin(t * 0.077 + q.k)) * dt;
      q.x += sin(q.way) * v * dt;
      q.z -= cos(q.way) * v * dt;
      q.deep = WATER - this.sea.bed(q.x, q.z);
      const want = WATER - q.deep * (0.45 + 0.13 * q.k) + 0.25 * sin(t * 0.3 + q.k);
      q.y = q.fresh ? want : q.y + (want - q.y) * min(1, dt);
    }
    this.all.forEach((f, i) => {
      const { q } = f,
        a = f.a + t * (0.16 + 0.05 * sin(f.beat)) + 0.4 * sin(t * 0.5 + f.beat),
        tx = q.x + sin(a) * f.r * q.size,
        tz = q.z - cos(a) * f.r * q.size,
        ty = min(q.y + f.up * 0.9, WATER - 0.35);
      if (q.fresh) Object.assign(f, { x: tx, y: ty, z: tz, vx: 0, vz: 0 });
      const dx = f.x - her.x,
        dy = f.y - her.y,
        dz = f.z - her.z,
        eye = hypot(f.x - her.eye.x, f.y - her.eye.y, f.z - her.eye.z),
        near = min(eye, hypot(dx, dy, dz)) || 1;
      // a fish that is startled darts off to the side it is on
      const fright = max(0, 1 - near / 1.9),
        l = hypot(dx, dz) || 1;
      let vx = (tx - f.x) * 0.9 + (dx / l) * fright * 5,
        vz = (tz - f.z) * 0.9 + (dz / l) * fright * 5;
      const v = hypot(vx, vz),
        most = 0.7 + fright * 3;
      if (v > most) [vx, vz] = [(vx / v) * most, (vz / v) * most];
      const k = min(1, dt * (2 + fright * 8));
      f.vx += (vx - f.vx) * k;
      f.vz += (vz - f.vz) * k;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      const y = f.y;
      f.y += (ty - f.y) * min(1, dt * 0.8);
      const go = hypot(f.vx, f.vz),
        turn = atan2(f.vx, -f.vz) - f.yaw;
      if (go > 0.05) f.yaw += atan2(sin(turn), cos(turn)) * (q.fresh ? 1 : min(1, dt * 5));
      f.beat += dt * (5 + go * 9);
      this.wag.setX(i, f.beat);
      this.o.position.set(f.x, f.y, f.z);
      this.o.rotation.set(max(-0.5, min(0.5, ((f.y - y) / max(dt, 1e-3)) * 0.6)), -f.yaw, 0);
      this.o.scale.setScalar(q.deep < 1 ? 0 : 0.24 * q.size * f.s); // no fish in the shallows
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    });
    for (const q of this.schools) q.fresh = false;
    this.mesh.instanceMatrix.needsUpdate = this.wag.needsUpdate = true;
  }
}

/** Drops in the air and bubbles in the water, all in one cloud of points. */
class Dots {
  constructor(n, name) {
    this.n = n;
    this.i = 0;
    this.list = Array.from({ length: n }, () => ({ l: 0 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); // size, 1 for a bubble, how much of it is left
    this.mesh = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { tall: U.uTall, uNight: U.uNight },
        vertexShader: `uniform float tall; attribute vec3 look; varying vec2 k; void main() { k = look.yz; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x <= 0. || -p.z < .25 ? 0. : clamp(look.x * projectionMatrix[1][1] * .5 / -p.z, .0011, .05) * tall; }`,
        fragmentShader: `${day} varying vec2 k; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; ${OUT}
          float glint = smoothstep(.45, .0, length(q - vec2(-.32, -.38))), rim = smoothstep(.5, .95, r); gl_FragColor = vec4(vec3(.80, .93, .97) * hour() * (.8 + glint * 1.6), k.y * (k.x > .5 ? .16 + .5 * rim + .8 * glint : .75 * smoothstep(1., .55, r))); }`,
      })
    );
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 9;
  }
  add(x, y, z, vx, vy, vz, size, life, bubble) {
    this.list[(this.i = (this.i + 1) % this.n)] = { x, y, z, vx, vy, vz, size, l: life, life, bubble, w: random() * TAU };
  }
  /** top(x, z): height of the water there. */
  update(dt, top) {
    const { position: P, look: L } = this.mesh.geometry.attributes;
    let any = false;
    this.list.forEach((p, i) => {
      if (!(p.l > 0)) return L.setX(i, 0);
      any = true;
      p.l -= dt;
      if (p.bubble) {
        const k = 1 - Math.exp(-dt * 3);
        p.vy += (0.45 + p.size * 8 - p.vy) * k;
        p.vx += (0.09 * sin(p.l * 7 + p.w) - p.vx) * k;
        p.vz += (0.09 * cos(p.l * 6 + p.w) - p.vz) * k;
      } else p.vy -= 9.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const surface = top(p.x, p.z);
      if (p.bubble ? p.y > surface - 0.02 : p.y < surface - 0.03 && p.vy < 0) p.l = 0;
      P.setXYZ(i, p.x, p.y, p.z);
      L.setXYZ(i, p.l > 0 ? p.size : 0, p.bubble, min(1, p.l * 5));
    });
    P.needsUpdate = L.needsUpdate = true;
    this.mesh.visible = any;
  }
}

/** Dust that hangs in the water round the eye. It stands still in the world and comes in again on the other side. */
function motes(n = 170) {
  const g = new THREE.BufferGeometry(),
    p = new Float32Array(n * 3).map(() => random());
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tall: U.uTall, uNight: U.uNight, uTime: U.uTime, top: { value: WATER } },
      vertexShader: `uniform float tall, uTime, top; varying float k; void main() { vec3 q = position * 7. + vec3(.12 * sin(uTime * .3 + position.y * 40.), -.03 * uTime, .12 * cos(uTime * .23 + position.x * 40.)), w = cameraPosition + mod(q - cameraPosition, 7.) - 3.5; vec4 p = viewMatrix * vec4(w, 1.); k = smoothstep(.35, .9, -p.z) * smoothstep(3.6, 1.6, -p.z) * step(w.y, top); gl_Position = projectionMatrix * p; gl_PointSize = k <= 0. ? 0. : (.004 + .006 * fract(position.x * 91.)) * projectionMatrix[1][1] * .5 / -p.z * tall + 1.; }`,
      fragmentShader: `${day} varying float k; void main() { float r = length(gl_PointCoord * 2. - 1.); if (r > 1.) discard; ${OUT} gl_FragColor = vec4(vec3(.75, .88, .85) * hour(), .42 * (1. - r) * k); }`,
    })
  );
  o.name = 'dust in the sea';
  o.frustumCulled = false;
  o.visible = false;
  o.renderOrder = 8;
  return o;
}

/** Rings of foam that run outwards where something has touched the water. */
class Rings {
  constructor() {
    const n = (this.n = 18),
      g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
    this.list = Array.from({ length: n }, () => ({ l: 0 }));
    this.i = 0;
    this.age = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('age', this.age);
    this.mesh = new THREE.InstancedMesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: { uNight: U.uNight },
        vertexShader: 'attribute vec2 age; varying vec2 q, k; void main() { q = position.xz; k = age; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
        fragmentShader: `${day} varying vec2 q, k;
          float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float mist(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y); }
          void main() { float r = length(q); if (r > 1.) discard; ${OUT}
            float a = atan(q.y, q.x), w = r + .03 * sin(a * 5. + k.y * 9.) + .02 * sin(a * 11. - k.y * 5.), ring = smoothstep(.10, .0, abs(w - .82)) + .55 * smoothstep(.09, .0, abs(w - .5)), broken = .55 + .45 * sin(a * 7. + k.y * 20.) * sin(a * 3. - k.y * 7.);
            float foam = smoothstep(.55, .1, w) * (1. - k.x) * smoothstep(.3, .75, .65 * mist(q * 5. + k.y * 40. + mist(q * 3. + 9.)) + .35 * mist(q * 14. + k.y * 70.));
            gl_FragColor = vec4(vec3(.86, .94, .95) * hour() * 1.1, (ring * broken * .3 + foam * .75) * (1. - k.x) * (1. - k.x)); }`,
      }),
      n
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.name = 'sea rings';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 7;
    this.m = new THREE.Matrix4();
  }
  add(x, z, size, life = 1.6) {
    this.list[(this.i = (this.i + 1) % this.n)] = { x, z, size, l: life, life, w: random() };
  }
  update(dt, top) {
    let any = false;
    this.list.forEach((p, i) => {
      const u = p.l > 0 ? 1 - (p.l -= dt) / p.life : 1,
        r = p.l > 0 ? p.size * (0.3 + 1.1 * Math.sqrt(u)) : 0;
      if (r) any = true;
      this.mesh.setMatrixAt(i, this.m.makeScale(r || 1e-5, 1, r || 1e-5).setPosition(p.x || 0, r ? top(p.x, p.z) + 0.035 : 0, p.z || 0));
      this.age.setXY(i, min(1, u), p.w || 0);
    });
    this.mesh.instanceMatrix.needsUpdate = this.age.needsUpdate = true;
    this.mesh.visible = any;
  }
}

export class Water {
  constructor(sea) {
    this.sea = sea;
    this.bed = new Bed(sea);
    this.fish = new Fish(sea);
    this.dots = new Dots(230, 'sea spray');
    this.rings = new Rings();
    this.dust = motes();
    this.group = new THREE.Group();
    this.group.name = 'swimming';
    this.group.add(this.bed.mesh, this.fish.mesh, this.dots.mesh, this.rings.mesh, this.dust);
  }
  /** Water thrown up at x, y, z: n drops, at up to so many metres a second. */
  spray(x, y, z, n, force, vx = 0, vz = 0) {
    for (let i = 0; i < n; i++) {
      const a = random() * TAU,
        r = force * (0.15 + 0.5 * random());
      this.dots.add(x + cos(a) * 0.08, y + 0.03, z + sin(a) * 0.08, cos(a) * r + vx, force * (0.5 + 0.6 * random()), sin(a) * r + vz, 0.012 + 0.022 * random() ** 2, 1.2, 0);
    }
  }
  bubbles(x, y, z, n, wide = 0.1) {
    for (let i = 0; i < n; i++) this.dots.add(x + (random() - 0.5) * wide, y + (random() - 0.5) * wide, z + (random() - 0.5) * wide, (random() - 0.5) * 0.5, 0.2 + random() * 0.4, (random() - 0.5) * 0.5, 0.012 + 0.03 * random() ** 2, 3 + 4 * random(), 1);
  }
  /** her: { x, y, z, yaw, eye }; swims: the bottom and the fish are wanted; under: the eye is in the water; top: the surface at the eye. */
  update(dt, t, her, swims, under, top) {
    this.bed.mesh.visible = this.fish.mesh.visible = swims;
    if (swims) {
      this.bed.follow(her.x, her.z);
      this.fish.update(dt, t, her);
    }
    const height = (x, z) => this.sea.top(x, z, t);
    this.dots.update(dt, height);
    this.rings.update(dt, height);
    this.rings.mesh.visible &&= !under;
    this.dust.visible = under;
    this.dust.material.uniforms.top.value = top;
  }
  dispose() {
    this.group.removeFromParent();
    this.bed.maps.forEach((t) => t.dispose());
    for (const o of this.group.children) {
      o.geometry.dispose();
      o.material.dispose();
      o.dispose?.();
    }
  }
}
