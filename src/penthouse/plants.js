// Leaves for the terrace and the rooms: small folded blades, no pictures.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { INK } from './shell.js';

const POT = 0x34302e;

/** Two triangles folded along the middle, a metre long along +z. */
const BLADE = new BufferGeometry();
BLADE.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0.24, 0.09, 0.45, 0, 0, 1, 0, 0, 0, 0, 0, 1, -0.24, 0.09, 0.45], 3));
BLADE.setAttribute('uv', new Float32BufferAttribute(new Array(12).fill(0), 2));
BLADE.computeVertexNormals();

function dice(seed) {
  let s = (seed * 7919 + 13) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const tint = (ink, k) => new Color(ink).multiplyScalar(k);

/** n leaves of a length spread over a ball with half axes r. */
export function crown(b, x, y, z, r, n, long, ink, seed) {
  const q = dice(seed);
  for (let i = 0; i < n; i++) {
    const v = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + q() * 0.5,
      w = Math.sqrt(1 - v * v),
      k = 0.55 + 0.45 * Math.sqrt(q());
    b.put(BLADE, 'leaf', tint(ink, 0.72 + q() * 0.5), x + r[0] * k * w * Math.sin(a), y + r[1] * k * v, z + r[2] * k * w * Math.cos(a), [long, long, long * (0.8 + q() * 0.5)], -v * 1.1 + (q() - 0.4) * 0.9, a + (q() - 0.5));
  }
}

const pot = (b, x, y, z, w, h) => {
  b.shade(x, z, w * 1.7, w * 1.7, y + 0.016);
  b.soft('plain', POT, x, y + h / 2, z, w, h, w, 0.03);
  b.box('plain', 0x4b3a2c, x, y + h + 0.002, z, w - 0.09, 0.008, w - 0.09);
};

/** A small tree in a square pot, h metres to the middle of its crown. */
export function olive(b, x, z, h, seed, y = 0) {
  const q = dice(seed),
    s = h / 1.9;
  pot(b, x, y, z, 0.62, 0.52);
  const top = [x + (q() - 0.5) * 0.2, y + h - 0.35 * s, z + (q() - 0.5) * 0.2];
  b.tube('wood', 0x8b7a66, [[x, y + 0.5, z], [x + 0.05, y + 0.5 + (h - 0.9) * 0.45, z - 0.04], top], 0.034);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + seed;
    b.tube('wood', 0x8b7a66, [top, [top[0] + Math.sin(a) * 0.17, top[1] + 0.16, top[2] + Math.cos(a) * 0.17], [top[0] + Math.sin(a) * 0.33 * s, top[1] + 0.4 * s, top[2] + Math.cos(a) * 0.33 * s]], 0.014);
  }
  crown(b, x, y + h, z, [0.52 * s, 0.4 * s, 0.52 * s], 230, 0.115, 0x74825e, seed);
  crown(b, x + 0.05, y + h, z, [0.27, 0.32, 0.27], 80, 0.12, 0x5f6e4c, seed + 1);
}

/** Arching fronds from a square pot. */
export function palm(b, x, z, h, seed) {
  const q = dice(seed);
  pot(b, x, 0, z, 0.6, 0.55);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + q() * 0.4,
      reach = (0.5 + 0.35 * q()) * (i < 4 ? 0.55 : 1),
      high = h * (0.72 + 0.28 * (1 - i / 13)),
      way = t => [reach * t, 0.55 + (high - 0.55) * (1.9 * t - 1.05 * t * t)],
      sa = Math.sin(a),
      ca = Math.cos(a);
    b.tube('leaf', 0x7d8a55, [0, 0.5, 1].map(t => [x + way(t)[0] * sa, way(t)[1], z + way(t)[0] * ca]), 0.009);
    for (let k = 3; k <= 13; k++) {
      const t = k / 13,
        [r, y] = way(t),
        long = 0.3 * Math.sin(Math.PI * Math.min(0.97, t * 0.85 + 0.12)) + 0.05;
      for (const s of [-1, 1]) b.put(BLADE, 'leaf', tint(0x5d7a45, 0.8 + q() * 0.4), x + r * sa, y, z + r * ca, [0.1, 0.1, long], 0.25 + t * 0.35, a + s * (1.15 - t * 0.5));
    }
  }
}

/** A clipped hedge along z in a long planter. */
export function hedge(b, x, z, long) {
  b.shade(x, z, 1, long + 0.4, 0.016);
  b.box('plain', POT, x, 0.27, z, 0.5, 0.54, long);
  b.soft('leaf', 0x394a30, x, 0.8, z, 0.26, 0.42, long - 0.24, 0.12);
  const n = Math.round(long * 2);
  for (let i = 0; i < n; i++) crown(b, x, 0.83, z + ((i + 0.5) / n - 0.5) * (long - 0.35), [0.23, 0.31, 0.3], 96, 0.1, 0x66794f, i + 20);
}

export function flowers(b, x, y, z, ink = 0xf1e3d6, n = 11) {
  b.lathe('china', INK.black, [[0, 0], [0.06, 0], [0.1, 0.08], [0.09, 0.17], [0.045, 0.24], [0.055, 0.27]], x, y, z);
  crown(b, x, y + 0.4, z, [0.17, 0.13, 0.17], 46, 0.13, 0x66794f, 5);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 0.05 + 0.13 * Math.sqrt(i / n);
    b.ball('plain', ink, x + Math.cos(a) * r, y + 0.52 - r * 0.5, z + Math.sin(a) * r, 0.034, 0.028, 0.034);
  }
}
