// What stands in the two floors. Places agree with floors.js, which says what she walks into: change both.
import { CircleGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { FLAT, LIFT, STAIR } from './place.js';
import { INK } from './shell.js';
import { flowers, olive } from './plants.js';

const { x: X, z: Z, upper: UP, top: TOP } = FLAT,
  pi = Math.PI,
  WARM = 0xffd9a0,
  LINEN = 0xe9e1d2,
  SLATE = 0x5d686c,
  SAGE = 0x98a38a,
  RUST = 0xb5674a;

const DISC = new CylinderGeometry(1, 1, 1, 36).rotateX(pi / 2);
const tub = () => new LatheGeometry([[0, 0], [0.72, 0], [0.86, 0.2], [1, 0.58], [0.96, 0.6], [0.92, 0.57], [0.78, 0.2], [0.66, 0.12], [0, 0.12]].map(p => new Vector2(...p)), 32);


/** Faces +z; one seat for each cushion. */
export function sofa(b, x, y, z, yaw, ink, long, pillows = [SAGE, RUST]) {
  b.at(x, y, z, yaw, () => {
    const n = Math.max(2, Math.round((long - 0.4) / 0.85)),
      w = (long - 0.4) / n;
    b.shade(0, 0, long + 0.5, 1.6);
    b.box('wood', INK.dark, 0, 0.09, 0, long - 0.16, 0.06, 0.84);
    b.soft('cloth', ink, 0, 0.23, 0, long, 0.24, 0.98, 0.05);
    b.soft('cloth', ink, 0, 0.52, -0.41, long, 0.5, 0.17, 0.06);
    for (const s of [-1, 1]) b.soft('cloth', ink, s * (long / 2 - 0.1), 0.42, 0, 0.2, 0.36, 0.98, 0.06);
    for (let i = 0; i < n; i++) {
      const c = (i - (n - 1) / 2) * w;
      b.soft('cloth', ink, c, 0.4, 0.07, w - 0.015, 0.15, 0.78, 0.06);
      b.soft('cloth', ink, c, 0.62, -0.25, w - 0.03, 0.38, 0.17, 0.07, -0.17);
      b.seat('sofa', c, 0.47, 0.1);
    }
    b.soft('cloth', pillows[0], -long / 2 + 0.44, 0.6, -0.1, 0.42, 0.4, 0.13, 0.06, -0.3);
    b.soft('cloth', pillows[1], long / 2 - 0.46, 0.59, -0.1, 0.4, 0.36, 0.13, 0.06, -0.3);
  });
}

function armchair(b, x, y, z, yaw, ink) {
  b.at(x, y, z, yaw, () => {
    b.shade(0, 0, 1.25, 1.2);
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) b.box('wood', INK.walnut, i * 0.36, 0.28, j * 0.3, 0.045, 0.56, 0.045);
      b.box('wood', INK.walnut, i * 0.36, 0.575, 0, 0.065, 0.035, 0.74);
      b.box('wood', INK.walnut, i * 0.36, 0.23, 0, 0.035, 0.05, 0.62);
    }
    for (let i = -3; i <= 3; i++) b.box('wood', INK.walnut, i * 0.1, 0.56, -0.37, 0.022, 0.62, 0.022, 0, -0.2);
    b.box('wood', INK.walnut, 0, 0.86, -0.43, 0.76, 0.05, 0.03, 0, -0.2);
    b.soft('cloth', ink, 0, 0.34, 0.02, 0.66, 0.15, 0.7, 0.05);
    b.soft('cloth', ink, 0, 0.64, -0.29, 0.62, 0.5, 0.13, 0.05, -0.2);
    b.seat('armchair', 0, 0.42, 0.08);
  });
}

function lamp(b, x, y, z) {
  b.drum('metal', INK.black, x, y + 0.01, z, 0.085, 0.02);
  b.lathe('china', 0x2b2a2c, [[0, 0], [0.07, 0.01], [0.105, 0.09], [0.09, 0.19], [0.03, 0.27], [0.02, 0.36]], x, y + 0.02, z);
  b.drum('lamp', WARM, x, y + 0.53, z, 0.15, 0.22);
}

function living(b) {
  b.box('cloth', 0xd9d0bf, -0.9, 0.009, 3.35, 5.7, 0.018, 4.3);
  sofa(b, 1.75, 0.01, 3.4, -pi / 2, SLATE, 3, [LINEN, RUST]); // its back to the stairs, the sea in front
  sofa(b, -1.25, 0.01, 1.35, 0, LINEN, 3.4);
  for (const z of [2.75, 4.35]) armchair(b, -3.55, 0.01, z, pi / 2, 0xc9b79a);
  b.drum('wood', INK.walnut, -3.6, 0.46, 3.55, 0.24, 0.03);
  b.drum('metal', INK.bronze, -3.6, 0.23, 3.55, 0.022, 0.44);
  b.drum('metal', INK.bronze, -3.6, 0.02, 3.55, 0.15, 0.02);
  lamp(b, -3.6, 0.475, 3.55);
  // two low tables
  b.shade(-1.1, 3.45, 2.1, 1.6, 0.022);
  b.soft('marble', 0x5a5450, -1.25, 0.32, 3.55, 1.3, 0.07, 0.85, 0.02);
  for (const s of [-1, 1]) b.box('metal', INK.bronze, -1.25 + s * 0.5, 0.15, 3.55, 0.05, 0.28, 0.6);
  b.drum('wood', INK.walnut, -0.35, 0.39, 3.05, 0.36, 0.04);
  b.drum('metal', INK.bronze, -0.35, 0.19, 3.05, 0.03, 0.36);
  b.drum('metal', INK.bronze, -0.35, 0.03, 3.05, 0.2, 0.02);
  for (const [i, ink] of [0xd9c8a8, 0x59706c, 0xf0e8da].entries()) b.box('plain', ink, -1.5, 0.37 + i * 0.028, 3.6, 0.32 - i * 0.03, 0.026, 0.23, 0.2 + i * 0.25);
  for (const [x, z] of [[-0.95, 3.4], [-0.86, 3.52]]) {
    b.drum('metal', INK.brass, x, 0.4, z, 0.032, 0.09);
    b.ball('light', 0xffefc0, x, 0.475, z, 0.011, 0.026, 0.011);
  }
  flowers(b, -0.35, 0.41, 3.05);
  // little globes under the high ceiling, each on its own wire
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.28 + 0.95 * Math.sqrt(i / 13),
      y = 4.15 + ((i * 7) % 13) * 0.14,
      x = -0.95 + r * Math.cos(a),
      z = 3.5 + r * Math.sin(a);
    b.drum('metal', INK.bronze, x, (y + TOP) / 2, z, 0.009, TOP - y);
    b.drum('metal', INK.brass, x, y + 0.14, z, 0.03, 0.07);
    b.ball('lamp', 0xffdfae, x, y, z, 0.125);
  }
  b.drum('plain', INK.ceiling, -0.95, TOP - 0.03, 3.5, 1.3, 0.05);
  b.drum('metal', INK.brass, -0.95, TOP - 0.012, 3.5, 1.33, 0.02);
  olive(b, -5.45, 7.45, 2.5, 3);
  // the wall behind the stairs: slats, and lights that stand on them
  for (let z = STAIR.head + 0.1; z < LIFT.z - 0.95; z += 0.135) b.slab('wood', INK.walnut, X - 0.07, 0, z, X, TOP, z + 0.075);
  b.slab('wood', INK.dark, X - 0.02, 0, STAIR.head, X, TOP, LIFT.z - 0.85);
  for (const [z, y] of [[1.2, 5.6], [2.6, 5.1], [4, 4.5], [5.4, 3.9]]) {
    b.box('metal', INK.brass, X - 0.1, y, z, 0.05, 0.75, 0.06);
    b.box('light', WARM, X - 0.13, y, z, 0.02, 0.66, 0.03);
  }
  b.sheet('pool', 0xffffff, -1, 0.03, 3.3, 7, 7);
}

function stairs(b) {
  const n = 21,
    { x, w, foot, head } = STAIR,
    run = (foot - head) / n,
    up = UP / n,
    slope = Math.atan2(UP, foot - head),
    long = Math.hypot(UP, foot - head);
  for (let i = 0; i < n; i++) b.soft('wood', INK.teak, x, up * (i + 1) - 0.03, foot - run * (i + 0.5), w - 0.1, 0.06, run + 0.03, 0.012);
  for (const s of [-1, 1]) {
    const at = x + s * (w / 2 - 0.03);
    b.box('metal', INK.bronze, at, UP / 2 - 0.1, (foot + head) / 2, 0.045, 0.24, long, 0, slope);
    b.box('metal', INK.bronze, at, UP / 2 + 1.02, (foot + head) / 2, 0.05, 0.045, long, 0, slope);
    for (let i = 0; i <= 5; i++) b.box('metal', INK.bronze, at, (UP * i) / 5 + 0.5, foot + ((head - foot) * i) / 5, 0.025, 1.02, 0.025);
  }
}

function dining(b) {
  const x = -1.35,
    z = -3.96;
  b.box('cloth', 0xcdc3b1, x, 0.008, z, 4.6, 0.016, 3.4);
  b.shade(x, z, 4.4, 2.3, 0.02);
  b.soft('wood', INK.walnut, x, 0.735, z, 3.7, 0.055, 1.1, 0.02);
  for (const s of [-1, 1]) {
    b.box('metal', INK.bronze, x + s * 1.3, 0.36, z, 0.07, 0.7, 0.75);
    b.box('metal', INK.bronze, x + s * 1.3, 0.03, z, 0.12, 0.03, 0.85);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const c = x + (i - 1.5) * 0.86;
      b.at(c, 0.01, z + s * 0.86, s > 0 ? pi : 0, () => {
        for (const p of [-1, 1]) for (const q of [-1, 1]) b.box('wood', INK.walnut, p * 0.21, 0.22, q * 0.2, 0.035, 0.44, 0.035);
        b.soft('cloth', 0xd3bd9d, 0, 0.45, 0, 0.5, 0.08, 0.48, 0.03);
        b.soft('cloth', 0xd3bd9d, 0, 0.72, -0.22, 0.48, 0.42, 0.06, 0.03, -0.1);
        b.seat('dining chair', 0, 0.49, 0.03);
      });
      b.drum('china', INK.white, c, 0.77, z + s * 0.34, 0.135, 0.012);
      b.drum('china', 0xe2d6c0, c, 0.778, z + s * 0.34, 0.09, 0.01);
      b.drum('glass', 0xffffff, c + 0.2, 0.83, z + s * 0.24, 0.033, 0.12);
    }
  flowers(b, x, 0.763, z, 0xe9a48c);
  // a lamp of glass rods
  b.box('metal', INK.brass, x, 2.25, z, 2.7, 0.03, 0.06);
  for (const s of [-1, 1]) b.drum('metal', INK.brass, x + s, 2.7, z, 0.01, 0.9);
  for (let i = 0; i < 30; i++) b.box('lamp', i % 3 ? WARM : 0xffdca6, x - 1.3 + i * 0.09, 2.1 - ((i * 5) % 7) * 0.012, z + (i % 2 ? 0.05 : -0.05), 0.045, 0.26 + ((i * 3) % 5) * 0.03, 0.045);
  b.sheet('pool', 0xffffff, x, 0.02, z, 5.5, 4.4);
}

function fire(b) {
  const x = 5.25,
    [z0, z1] = [-4.76, -0.36],
    c = (z0 + z1) / 2;
  b.slab('marble', INK.white, x, 0, z0, X, 0.42, z1);
  b.slab('marble', INK.white, x, 1.0, z0, X, UP - 0.3, z1);
  b.slab('marble', INK.white, x, 0.42, z0, X, 1.0, c - 1.35);
  b.slab('marble', INK.white, x, 0.42, c + 1.35, X, 1.0, z1);
  b.slab('plain', INK.black, x + 0.42, 0.42, c - 1.35, X, 1.0, c + 1.35);
  b.slab('plain', INK.black, x + 0.01, 0.42, c - 1.35, x + 0.42, 0.45, c + 1.35);
  b.slab('metal', INK.bronze, x - 0.02, 0.98, c - 1.38, x + 0.03, 1.02, c + 1.38);
  b.slab('metal', INK.bronze, x - 0.02, 0.4, c - 1.38, x + 0.03, 0.44, c + 1.38);
  for (let i = 0; i < 46; i++) {
    const u = (i + 0.5) / 46,
      high = (0.13 + ((i * 7) % 11) * 0.014) * (0.55 + 0.45 * Math.sin(u * pi));
    b.ball('light', i % 3 ? 0xff7a22 : 0xffb347, x + 0.16 + ((i * 5) % 7) * 0.02, 0.45 + high * 0.75, c - 1.25 + u * 2.5, 0.02, high, 0.026);
  }
  // the picture over it
  b.box('metal', INK.brass, x - 0.02, 1.98, c, 0.04, 1.3, 1.94);
  art(b, 0, x - 0.042, 1.98, c, 1.86, 1.22, -pi / 2);
  b.sheet('pool', 0xffffff, 4.3, 0.025, c, 2.6, 4);
}

/** Lays one half of the sheet of pictures on a wall. */
function art(b, which, x, y, z, w, h, yaw) {
  b.sheet('picture', 0xffffff, x, y, z, w, h, true, yaw);
  const { uv } = b.parts.get('picture');
  for (let i = uv.length - 8; i < uv.length; i += 2) uv[i] = (uv[i] + which) / 2;
}

function kitchen(b) {
  const back = -Z + 0.45,
    front = -7.42;
  // along the wall of linen: cupboards, a stone top, an oven tower
  b.slab('wood', INK.dark, 0.6, 0.1, back, 5.1, 0.88, front);
  b.slab('plain', INK.black, 0.65, 0, back, 5.05, 0.1, front - 0.06);
  b.slab('marble', INK.white, 0.58, 0.88, back, 5.1, 0.92, front + 0.03);
  b.slab('marble', 0xd9dbd8, 0.6, 0.92, back - 0.02, 5.1, 1.55, back + 0.03);
  b.slab('wood', INK.dark, 0.6, 1.55, back, 5.1, UP - 0.32, back + 0.38);
  b.slab('wood', INK.dark, 5.1, 0, back, X, UP - 0.32, front + 0.02);
  b.box('light', WARM, 2.85, 1.54, back + 0.32, 4.3, 0.015, 0.03);
  for (let x = 1.35; x < 5; x += 0.75) {
    b.box('plain', INK.black, x, 0.49, front + 0.002, 0.008, 0.76, 0.004);
    b.box('plain', INK.black, x, 2.3, back + 0.382, 0.008, 1.45, 0.004);
    b.box('metal', INK.brass, x - 0.07, 0.72, front + 0.02, 0.014, 0.2, 0.02);
  }
  for (const y of [1.15, 1.75]) {
    b.slab('plain', INK.black, 5.4, y - 0.27, front + 0.02, 6.05, y + 0.27, front + 0.04);
    b.box('metal', INK.brass, 5.72, y + 0.2, front + 0.07, 0.5, 0.02, 0.02);
  }
  b.slab('plain', INK.black, 3.3, 0.92, -7.86, 4.1, 0.93, -7.48);
  for (const [x, h, ink] of [[1, 0.2, 0xe6dccb], [1.22, 0.26, 0xb9b1a2], [1.45, 0.17, 0x6f7d70]]) b.drum('china', ink, x, 0.92 + h / 2, -7.75, 0.08, h);
  // the island, with three stools
  const x = 3.326,
    z = -5.25,
    long = 3.3;
  b.slab('wood', INK.dark, x - long / 2 + 0.06, 0, z - 0.52, x + long / 2 - 0.06, 0.88, z + 0.25);
  b.slab('marble', INK.white, x - long / 2, 0.88, z - 0.58, x + long / 2, 0.94, z + 0.58);
  for (const s of [-1, 1]) b.slab('marble', INK.white, x + s * (long / 2 - 0.06), 0, z - 0.58, x + (s * long) / 2, 0.88, z + 0.58);
  b.slab('metal', INK.bronze, x - 0.95, 0.941, z - 0.35, x - 0.35, 0.946, z + 0.05);
  b.tube('metal', INK.brass, [[x - 0.65, 0.94, z + 0.14], [x - 0.65, 1.24, z + 0.14], [x - 0.65, 1.33, z + 0.05], [x - 0.65, 1.27, z - 0.06]], 0.014);
  b.lathe('china', 0x8d8f8a, [[0, 0], [0.1, 0], [0.19, 0.08], [0.2, 0.1]], x + 0.7, 0.945, z);
  for (let i = 0; i < 7; i++) b.ball('plain', [0xe0a93a, 0xc8642e, 0x9aa644][i % 3], x + 0.7 + 0.1 * Math.cos(i * 2.4), 1.02 + (i % 2) * 0.03, z + 0.1 * Math.sin(i * 2.4), 0.045);
  for (const c of [-1, 0, 1]) {
    b.at(x + c, 0, z + 0.86, pi, () => {
      b.drum('metal', INK.bronze, 0, 0.012, 0, 0.2, 0.024);
      b.drum('metal', INK.bronze, 0, 0.32, 0, 0.026, 0.62);
      b.soft('cloth', 0xa58a68, 0, 0.66, 0, 0.42, 0.08, 0.4, 0.035);
      b.soft('cloth', 0xa58a68, 0, 0.86, -0.18, 0.42, 0.26, 0.05, 0.025);
      b.seat('stool', 0, 0.7, 0.02);
    });
    b.drum('metal', INK.brass, x + c, (1.98 + UP - 0.3) / 2, z, 0.009, UP - 0.3 - 1.98);
    b.drum('metal', INK.brass, x + c, 1.93, z, 0.045, 0.1);
    b.ball('lamp', 0xffe0b0, x + c, 1.82, z, 0.09, 0.105, 0.09);
  }
  b.sheet('pool', 0xffffff, x, 0.02, z, 5, 4);
}

function cabin(b) {
  const { x0, x1, z, half, high, door } = LIFT;
  // the wall it is let into, with a brass frame
  const s0 = z - half - 0.12,
    s1 = z + half + 0.12;
  b.slab('wood', INK.walnut, x0, 0, s0, x0 + 0.12, high + 0.2, z - door);
  b.slab('wood', INK.walnut, x0, 0, z + door, x0 + 0.12, high + 0.2, s1);
  b.slab('wood', INK.walnut, x0, 2.15, z - door, x0 + 0.12, high + 0.2, z + door);
  for (const s of [s0, s1]) b.slab('wood', INK.walnut, x0, 0, s - 0.03, X, high + 0.2, s + 0.03);
  b.slab('plain', INK.stone, x0, high + 0.2, s0 - 0.03, X, high + 0.28, s1 + 0.03);
  for (const s of [-1, 1]) b.box('metal', INK.brass, x0 - 0.01, 1.1, z + s * (door + 0.04), 0.05, 2.2, 0.08);
  b.box('metal', INK.brass, x0 - 0.01, 2.19, z, 0.05, 0.08, 2 * door + 0.16);
  b.box('metal', INK.brass, x0 - 0.02, 1.15, z + door + 0.2, 0.02, 0.16, 0.08);
  b.box('light', 0xffe2ad, x0 - 0.012, 2.36, z, 0.02, 0.05, 0.3);
  // the cabin: wood, a mirror over a handrail, a stone floor
  b.slab('marble', 0xb8aa98, x0, -0.04, z - half, x1, 0.004, z + half);
  b.slab('plain', INK.white, x0, high, z - half, x1, high + 0.04, z + half);
  b.slab('light', 0xffe9c6, x0 + 0.35, high - 0.012, z - 0.35, x1 - 0.25, high - 0.002, z + 0.35);
  b.slab('wood', 0x9a6844, x1 - 0.03, 0, z - half, x1, high, z + half);
  for (const s of [-1, 1]) b.slab('wood', 0x9a6844, x0 + 0.12, 0, z + s * half, x1, high, z + s * (half - 0.03));
  b.sheet('mirror', 0xaeb6b4, x1 - 0.034, 1.55, z, 1.1, 1.15, true, -pi / 2);
  b.box('metal', INK.brass, x1 - 0.07, 0.92, z, 0.03, 0.04, 1.1);
  for (const s of [-1, 1]) b.box('metal', INK.brass, (x0 + x1) / 2 + 0.05, 0.92, z + s * (half - 0.07), 1, 0.04, 0.03);
}

function bedroom(b) {
  const y = UP;
  // the bed looks at the sea
  b.at(0.3, y, -4.7, -pi / 2, () => {
    b.box('cloth', 0xd6ccba, 0, 0.01, 0.35, 3.6, 0.02, 3.1);
    b.shade(0, 0, 2.6, 2.7, 0.024);
    b.soft('wood', INK.walnut, 0, 0.2, 0, 2.05, 0.2, 2.15, 0.03);
    b.soft('cloth', INK.white, 0, 0.42, 0.02, 1.9, 0.26, 2.05, 0.08);
    b.soft('cloth', 0xbfa88a, 0, 0.47, 0.45, 1.98, 0.21, 1.2, 0.08);
    for (const s of [-1, 1]) {
      b.soft('cloth', INK.white, s * 0.47, 0.66, -0.72, 0.8, 0.44, 0.17, 0.08, -0.4);
      b.soft('cloth', SLATE, s * 0.47, 0.64, -0.5, 0.6, 0.36, 0.14, 0.06, -0.45);
      b.box('wood', INK.walnut, s * 1.4, 0.27, -0.85, 0.5, 0.46, 0.42);
      b.box('metal', INK.brass, s * 1.4, 0.3, -0.635, 0.3, 0.015, 0.015);
      lamp(b, s * 1.4, 0.5, -0.85);
      b.seat('bed', s * 0.98, 0.5, 0.2);
    }
    b.soft('cloth', 0x8a5a43, 0, 0.6, -0.36, 0.5, 0.26, 0.12, 0.05, -0.5);
    // padded panels behind it
    for (let i = 0; i < 8; i++) b.soft('cloth', 0x6b5a50, (i - 3.5) * 0.58, 0.85, -1.13, 0.57, 1.7, 0.06, 0.025);
    b.box('metal', INK.brass, 0, 1.72, -1.13, 4.66, 0.025, 0.08);
    // a bench at its foot
    b.soft('cloth', 0x9a8d79, 0, 0.42, 1.4, 1.5, 0.1, 0.44, 0.04);
    for (const s of [-1, 1]) b.box('metal', INK.bronze, s * 0.62, 0.19, 1.4, 0.04, 0.37, 0.4);
    b.seat('bench', 0, 0.46, 1.45);
  });
  armchair(b, -4.9, y, -7.1, -pi / 4 - pi / 2, 0xc9b79a);
  b.drum('marble', INK.white, -4.2, y + 0.46, -7.5, 0.22, 0.03);
  b.drum('metal', INK.bronze, -4.2, y + 0.23, -7.5, 0.02, 0.44);
  flowers(b, -4.2, y + 0.475, -7.5, 0xe9c0a8, 7);
  olive(b, -5.5, -0.75, 1.9, 9, y);
  // slats on the wall of the bathroom, by the stairs
  b.slab('wood', INK.dark, 3.42, y, -1.81, X, TOP, -1.785);
  for (let x = 3.45; x < X; x += 0.12) b.slab('wood', INK.walnut, x, y, -1.8, x + 0.07, TOP, -1.75);
  art(b, 0, 1.94, y + 1.55, -1.785, 0.62, 0.8, 0);
  b.box('metal', INK.brass, 1.94, y + 1.55, -1.793, 0.66, 0.84, 0.01);
}

function bathroom(b) {
  const y = UP,
    in0 = 1.62,
    ink = 0xa9adab;
  b.slab('marble', 0xe4dfd6, in0, y, -Z + 0.45, X, y + 0.012, -1.92);
  // stone on the walls
  b.slab('marble', ink, in0, y, -Z + 0.45, in0 + 0.03, TOP, -1.92);
  b.slab('marble', INK.white, X - 0.03, y, -Z + 0.45, X, TOP, -1.92);
  // two basins under round mirrors
  b.slab('wood', INK.walnut, 5.8, y + 0.45, -5.1, X, y + 0.78, -2.7);
  b.slab('marble', INK.white, 5.77, y + 0.78, -5.13, X, y + 0.83, -2.67);
  for (const z of [-4.5, -3.3]) {
    b.lathe('china', INK.white, [[0, 0.01], [0.09, 0.01], [0.2, 0.12], [0.215, 0.13], [0.2, 0.13], [0.08, 0.035], [0, 0.03]], 6.03, y + 0.83, z);
    b.tube('metal', INK.brass, [[6.28, y + 0.83, z], [6.28, y + 1.1, z], [6.2, y + 1.14, z], [6.12, y + 1.08, z]], 0.012);
    b.at(X - 0.05, y + 1.6, z, -pi / 2, () => {
      b.put(DISC, 'metal', INK.brass, 0, 0, 0, [0.42, 0.42, 0.03]);
      b.put(DISC, 'mirror', 0xc9d0ce, 0, 0, 0.006, [0.4, 0.4, 0.03]);
    });
    b.ball('lamp', 0xffe0b0, 6.22, y + 1.6, z + 0.62, 0.075, 0.12, 0.075);
  }
  // the tub, and a picture of the sea over it
  const tx = 2.75,
    tz = -6.9;
  b.shade(tx, tz, 1.5, 2.3, y + 0.02);
  b.put(tub(), 'china', INK.white, tx, y + 0.012, tz, [0.42, 1, 0.86]);
  b.put(new CircleGeometry(1, 32).rotateX(-pi / 2), 'water', 0x9ec9cd, tx, y + 0.44, tz, [0.36, 1, 0.74]);
  b.tube('metal', INK.brass, [[tx + 0.62, y, tz + 0.2], [tx + 0.62, y + 0.85, tz + 0.2], [tx + 0.52, y + 0.95, tz + 0.2], [tx + 0.36, y + 0.86, tz + 0.2]], 0.016);
  b.box('metal', INK.brass, in0 + 0.045, y + 1.75, tz, 0.03, 1.04, 1.9);
  art(b, 1, in0 + 0.064, y + 1.75, tz, 1.84, 0.98, pi / 2);
  b.box('wood', INK.walnut, in0 + 0.2, y + 0.9, -5.1, 0.32, 0.04, 1);
  for (let i = 0; i < 3; i++) b.soft('cloth', [INK.white, 0xcdbfa8, INK.white][i], in0 + 0.2, y + 0.97 + i * 0.08, -5.1, 0.26, 0.075, 0.44, 0.03);
  // the shower
  b.sheet('glass', 0xd8ecec, 5.55, y + 1.05, -6.1, 1.6, 2.1, true);
  b.box('metal', INK.brass, 5.55, y + 2.11, -6.1, 1.6, 0.025, 0.03);
  b.slab('marble', ink, 4.75, y + 0.012, -Z + 0.45, X - 0.03, y + 0.022, -6.1);
  b.drum('metal', INK.brass, 5.6, y + 2.3, -7.1, 0.15, 0.015);
  b.box('metal', INK.brass, 5.95, y + 2.32, -7.1, 0.74, 0.02, 0.02);
  // and behind the door the smallest room
  b.soft('china', INK.white, in0 + 0.32, y + 0.36, -3.3, 0.54, 0.16, 0.36, 0.07);
  b.box('metal', INK.brass, in0 + 0.04, y + 1.05, -3.3, 0.02, 0.15, 0.24);
}

export const rooms = [living, stairs, dining, fire, kitchen, cabin, bedroom, bathroom];
