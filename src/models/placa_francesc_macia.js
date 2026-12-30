import { lies } from '../land.js';
import { project } from '../city.js';

export const meta = {
  id: 'placa_francesc_macia', name: 'Plaça de Francesc Macià', kind: 'landmark',
  about: 'The pool in the middle of the roundabout traces Menorca, the island where the garden’s designer, Nicolau Rubió i Tudurí, was born.',
  at: [41.392745, 2.144505], covers: [],
};

const [east, south] = project(...meta.at);
const cx = -.61, cz = 1.49;
export const onIsland = (x, z) => (x - east - cx) ** 2 + (z - south - cz) ** 2 < 34 ** 2;

const bank = [[7.58, -1.89], [4.89, -4.13], [1.07, -5.25], [-.9, -4.4], [-2.21, -3.08], [-3.19, -.78], [-2.97, 1], [.62, 3.01], [4.22, 3.47], [6.01, 5.48], [6.23, 7.71], [7.53, 9.86], [9.73, 10.5], [11.34, 10.1], [12.06, 7.93], [12.41, 3.51], [10.83, -.56]];
const tau = Math.PI * 2;
const polar = (r, a, y) => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
let garden;

function lawn(k, far, pieces) {
  const inside = [];
  for (const [i, [x, z]] of bank.entries()) {
    const [u, v] = bank[(i + 1) % bank.length], n = far ? 3 : 8;
    for (let j = 0; j < n; j++) {
      const p = x + (u - x) * j / n, q = z + (v - z) * j / n;
      inside.push([p, .19, q]);
    }
  }
  const outside = inside.map((_, j) => polar(32.38, -.93 - tau * j / inside.length, .185));
  const steps = far ? 12 : 22;
  const rows = Array.from({ length: steps + 1 }, (_, i) => inside.map(([x, y, z], j) => {
    const [u, , v] = outside[j], f = 1 - i / steps;
    return [x + (u - x) * f, y - .005 * f + .074 * Math.sin(Math.PI * f), z + (v - z) * f];
  }));
  const turf = k.skin(rows, 0x65793e, { closeU: true });
  pieces.push(k.shade(turf, (x, y, z, c) => {
    const edge = Math.hypot(x - cx, z - cz);
    c.multiplyScalar(.85 + .08 * Math.cos(x * .75 + z * .33) + .09 * Math.sin(z * .65) + .13 * k.hash(Math.round(x * 3), Math.round(z * 3)) - .18 * Math.max(0, edge - 31));
  }));
  const pool = (scale, y) => inside.map(([x, , z]) => [5.1 + (x - 5.1) * scale, y, 2.1 + (z - 2.1) * scale]);
  pieces.push(k.skin([pool(1.055, .245), pool(1, .24), pool(1, .12)], 0x9b9680, { closeU: true, smooth: false }));
  const n = far ? 80 : 200;
  const rim = (r, y) => Array.from({ length: n }, (_, j) => polar(r, tau * j / n, y));
  pieces.push(k.skin([rim(32.35, .19), rim(32.36, 0)], 0x6a643e, { closeU: true }));
  for (let i = 0; i < n; i++) {
    const joint = (r, y) => [polar(r, tau * i / n, y), polar(r, tau * (i + .987) / n, y)];
    pieces.push(k.skin([joint(32.33, .199), joint(32.64, .199), joint(32.68, .16), joint(32.68, 0)], i % 4 ? 0xb9ad96 : 0xada18d, { smooth: false }));
  }
}

function flowers(k, far, pieces) {
  const { hash, THREE } = k, positions = [], colors = [], color = new THREE.Color();
  const blade = (x, y, z, a, h, w, lean, tint) => {
    const dx = Math.cos(a), dz = Math.sin(a);
    positions.push(x - dx * w, y, z - dz * w, x + dx * w, y, z + dz * w, x - dz * lean, y + h, z + dx * lean);
    color.set(tint);
    for (const shade of [.57, .81, 1.12]) colors.push(color.r * shade, color.g * shade, color.b * shade);
  };
  const bed = (a, b, radius, width, palette, seed) => {
    const n = Math.round((b - a) * radius * (far ? .8 : 2.8));
    const line = (v, h) => Array.from({ length: n + 1 }, (_, j) => {
      const f = j / n, w = Math.sin(f * Math.PI) ** .42;
      return polar(radius + v * w * width, a + (b - a) * f, .2 + w * (h + .09 * hash(j, seed)));
    });
    pieces.push(k.skin([line(-1, 0), line(-.7, .27), line(0, .39), line(.8, .26), line(1, 0)], 0x395526));
    const count = n * (far ? 9 : 23);
    for (let i = 0; i < count; i++) {
      const f = hash(i, seed), v = hash(i, seed + 1) * 2 - 1, w = Math.sin(f * Math.PI) ** .42;
      const [x, , z] = polar(radius + v * width * w, a + (b - a) * f, 0), h = .2 + w * (.37 - .21 * v * v + .25 * hash(i, seed + 2)), t = hash(i, seed + 3);
      const angle = tau * t, tint = palette[i % palette.length], r = far ? .28 : .09 + .055 * t;
      if (!far) {
        blade(x, .23, z, angle + 1.7, h - .18, .16, .24, i % 3 ? 0x52722b : 0x798735);
        blade(x, .26, z, angle, h - .21, .14, -.18, 0x334f25);
      }
      if (i % 5 === 0) continue;
      blade(x, h, z, angle, r, r, r, tint);
      blade(x, h, z, angle + 2, r * .88, r, r, tint);
    }
  };
  bed(-.13, 1.33, 26.65, 2.13, [0xb62b30, 0xd33939, 0x8e2228, 0xe94c46], 19);
  bed(-1.32, -.81, 27.1, 1.54, [0xe3dcc0, 0xf6efde, 0xf3ecd1], 29);
  bed(1.73, 2.81, 25.8, 3.35, [0x47632c, 0x63833b, 0x7d9439], 36);
  bed(2.94, 3.55, 20.1, 2.45, [0x567333, 0x627d35, 0x788842], 46);
  for (const [x, z, r] of [[-1.6, -6.2, 1.45], [-4.3, 2.1, 1.15], [2.8, 5, 1.6], [6.9, 12.5, 1.45], [10.2, 11.6, 1.33], [12, -1, 1], [14, 2, .88]]) {
    for (let j = 0; j < (far ? 35 : 185); j++) {
      const a = j * 2.4, d = hash(j, Math.round(x * 6)), l = r * d;
      blade(x + Math.cos(a) * l * .37, .19, z + Math.sin(a) * l * .37, a - 1.57, r * (1.1 - .72 * d + .27 * hash(j, 8)), far ? .16 : .063, l, [0x557135, 0x7e8a43, 0xa2a255, 0x405e35][j % 4]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals(); pieces.push(geo);
}

function joventut(k, pieces) {
  const marble = 0xe7ded0, plinth = 0xbeb9a8;
  const figure = [k.cyl(.55, .61, .31, plinth, 12, 0, .35), k.cyl(.48, .53, .09, marble, 14, 0, .535)];
  const oval = (x, y, z, w, h, d) => figure.push(k.ball(1, marble).scale(w, h, d).translate(x, y, z));
  oval(0, .74, 0, .25, .21, .21); oval(0, 1.04, -.055, .223, .37, .167); oval(.01, 1.49, -.09, .144, .18, .15);
  figure.push(k.cyl(.081, .101, .19, marble, 9, 0, 1.33, -.07));
  for (const s of [-1, 1]) {
    const elbow = [s * .36, 1.53 + .06 * s, .05], knee = [s * .15, .69, .37];
    figure.push(k.capsule([s * .15, 1.22, -.05], elbow, .078, marble), k.capsule(elbow, [s * .08, 1.63, -.14], .063, marble),
      k.capsule([s * .1, .76, 0], knee, .126, marble), k.capsule(knee, [s * .25, .63, -.35], .09, marble));
  }
  pieces.push(k.merge(figure).rotateY(.31).translate(8.43, 0, 12.39));
}

export function build(k, detail) {
  const pieces = [];
  lawn(k, detail, pieces);
  flowers(k, detail, pieces);
  if (!detail) joventut(k, pieces);
  if (!garden) {
    garden = lies(new k.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: k.THREE.DoubleSide }));
    const leaf = k.materials().leaf;
    garden.onBeforeCompile = leaf.onBeforeCompile;
    garden.customProgramCacheKey = leaf.customProgramCacheKey;
  }
  return { extra: [{ geo: k.merge(pieces), mat: garden }] };
}
