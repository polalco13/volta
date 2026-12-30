// The house itself, as the city sees it and as one sees it from within: slabs, glass fronts, terrace, pool, and the door in the street.
import { CylinderGeometry } from 'three';
import { DOOR, FLAT, GATE, LIFT, PLINTH, POOL, ROOF, STAIR } from './place.js';

export const INK = {
  stone: 0xe6ddcd,
  white: 0xf4efe6,
  ceiling: 0xf1ebe0,
  bronze: 0x3b2c25,
  black: 0x1c1a19,
  brass: 0xc39a55,
  walnut: 0x7a5038,
  dark: 0x4a3328,
  teak: 0xb98a5c,
  oak: 0xcfa87c,
  slate: 0x5b6063,
};
const { x: X, z: Z, upper: UP, top: TOP, roof: HIGH } = FLAT;
const FOLD = new CylinderGeometry(1, 1, 1, 7, 1, true);

/** One glass front from a to b, seen from outside with its columns; put it in place with b.at(): it stands on z = 0 and looks along +z. gate: [from, to] of the way out. */
function front(b, wide, bays, clear, floor, gate) {
  const glass = clear ? 'glass' : 'pane',
    ink = clear ? 0xe4f2f2 : 0x33434a,
    step = wide / bays,
    pane = (x0, x1, y0, y1) => b.sheet(glass, ink, (x0 + x1) / 2, (y0 + y1) / 2, -0.04, x1 - x0, y1 - y0, true);
  for (let i = 0; i <= bays; i++) b.slab('plain', INK.stone, -wide / 2 + i * step - 0.17, 0, -0.2, -wide / 2 + i * step + 0.17, TOP, 0.24);
  for (let i = 0; i < bays; i++) {
    const x0 = -wide / 2 + i * step + 0.17,
      x1 = x0 + step - 0.34,
      way = gate && gate[0] > x0 && gate[1] < x1,
      frame = (x, y0, y1) => b.box('metal', INK.bronze, x, (y0 + y1) / 2, 0, 0.07, y1 - y0, 0.13);
    frame(x0 + 0.035, 0, TOP);
    frame(x1 - 0.035, 0, TOP);
    for (const y of [0.03, GATE.high + 0.04, TOP - 0.05]) if (!way || y > 1) b.box('metal', INK.bronze, (x0 + x1) / 2, y, 0, x1 - x0, 0.075, 0.12);
    if (way) {
      for (const [p, q] of [[x0, gate[0]], [gate[1], x1]]) {
        b.box('metal', INK.bronze, (p + q) / 2, 0.03, 0, q - p, 0.075, 0.12);
        pane(p, q, 0.06, GATE.high);
      }
      for (const x of gate) frame(x, 0, GATE.high);
      // the leaf, slid open in front of its neighbour
      const [p, q] = [gate[1] - 0.1, x1 - 0.02];
      for (const x of [p, q]) b.box('metal', INK.bronze, x, GATE.high / 2, 0.12, 0.06, GATE.high, 0.05);
      b.sheet(glass, ink, (p + q) / 2, GATE.high / 2, 0.12, q - p, GATE.high, true);
    } else pane(x0, x1, 0.06, GATE.high);
    pane(x0, x1, GATE.high + 0.08, floor ? UP - 0.3 : TOP);
    if (floor) {
      pane(x0, x1, UP, TOP);
      b.slab('plain', INK.stone, x0, UP - 0.36, -0.16, x1, UP + 0.03, 0.2);
      b.box('metal', INK.bronze, (x0 + x1) / 2, UP + 0.07, 0, x1 - x0, 0.06, 0.12);
    }
  }
}

/** clear: with glass to look through and what is behind it. Without, for the city, the panes are dark mirrors. */
export function shell(b, clear) {
  b.at(-X, 0, (STAIR.head - Z) / 2, -Math.PI / 2, () => front(b, Z + STAIR.head, 2, clear, true));
  b.at(-X, 0, (Z + STAIR.head) / 2, -Math.PI / 2, () => front(b, Z - STAIR.head, 2, clear, false));
  b.at(0, 0, Z, 0, () => front(b, 2 * X, 3, clear, false));
  b.at(0, 0, -Z, Math.PI, () => front(b, 2 * X, 3, clear, true, [-GATE.x - GATE.half, -GATE.x + GATE.half]));
  // the blind wall, with the lift let into it
  const s0 = LIFT.z - LIFT.half - 0.12,
    s1 = LIFT.z + LIFT.half + 0.12,
    shaft = LIFT.high + 0.2;
  b.slab('plain', INK.white, X, 0, -Z, X + 0.2, TOP, s0);
  b.slab('plain', INK.white, X, 0, s1, X + 0.2, TOP, Z);
  b.slab('plain', INK.white, X, shaft, s0, X + 0.2, TOP, s1);
  b.slab('plain', INK.stone, X + 0.1, 0, s0, LIFT.x1 + 0.1, shaft + 0.1, s0 + 0.1);
  b.slab('plain', INK.stone, X + 0.1, 0, s1 - 0.1, LIFT.x1 + 0.1, shaft + 0.1, s1);
  b.slab('plain', INK.stone, LIFT.x1, 0, s0, LIFT.x1 + 0.1, shaft + 0.1, s1);
  b.slab('plain', INK.stone, X, shaft, s0, LIFT.x1 + 0.1, shaft + 0.1, s1);
  // the roof over a dark gap
  b.slab('metal', INK.bronze, -X + 0.1, TOP + 0.02, -Z + 0.1, X + 0.1, TOP + 0.4, Z - 0.1);
  b.slab('plain', INK.stone, -X - 0.4, TOP + 0.36, -Z - 0.5, X + 0.45, HIGH - 0.12, Z + 0.45);
  b.slab('plain', 0xa9a49a, -X - 0.1, HIGH - 0.13, -Z - 0.2, X + 0.15, HIGH - 0.06, Z + 0.15);
  if (!clear) return;

  b.slab('boards', INK.oak, -X, -0.1, -Z, X, 0, Z);
  b.slab('plain', INK.ceiling, -X, TOP, -Z, X, TOP + 0.03, Z);
  b.slab('boards', INK.oak, -X, UP - 0.04, -Z, X, UP, STAIR.head);
  b.slab('plain', INK.ceiling, -X, UP - 0.3, -Z, X, UP - 0.03, STAIR.head - 0.02);
  b.slab('metal', INK.brass, -X, UP - 0.32, STAIR.head - 0.02, X, UP + 0.012, STAIR.head + 0.03);
  // light along the edges of both ceilings
  for (const [y, z0, z1] of [[TOP, -Z, Z], [UP - 0.3, -Z, STAIR.head]]) {
    for (const s of [-1, 1]) b.box('light', 0xffd9a0, s * (X - 0.42), y - 0.012, (z0 + z1) / 2, 0.035, 0.02, z1 - z0 - 0.84);
    for (const z of [z0 + 0.42, z1 - 0.42]) b.box('light', 0xffd9a0, 0, y - 0.012, z, 2 * X - 0.84, 0.02, 0.035);
  }
  // linen drawn over the panes that have cupboards and the bathroom behind them, and gathered at the ends of the others
  const linen = (x0, x1, y0, y1) => {
    for (let x = x0, k = 0; x < x1; x += 0.15, k++) b.put(FOLD, 'cloth', k % 2 ? 0xe6dac6 : 0xf0e7d6, x, (y0 + y1) / 2, -Z + 0.36 + 0.03 * (k % 2), [0.1, y1 - y0, 0.06]);
  };
  linen(0.5, 6.36, 0.02, UP - 0.32);
  linen(1.65, 6.36, UP + 0.02, TOP - 0.05);
  linen(-6.05, -5.5, UP + 0.02, TOP - 0.05);
  linen(0.6, 1.4, UP + 0.02, TOP - 0.05);
  for (const z of [-7.85, -0.35, 0.65, 7.85])
    for (let k = 0; k < 4; k++) b.put(FOLD, 'cloth', k % 2 ? 0xe6dac6 : 0xf0e7d6, -X + 0.38 + 0.03 * (k % 2), z < STAIR.head ? (UP - 0.3) / 2 : TOP / 2, z + (k - 1.5) * 0.14, [0.06, z < STAIR.head ? UP - 0.34 : TOP - 0.04, 0.1]);
  // the edge of the upper floor, and the walls of the bathroom
  for (const [x0, x1] of [[-X + 0.2, STAIR.x - STAIR.w / 2], [STAIR.x + STAIR.w / 2, X]]) {
    b.sheet('glass', 0xe4f2f2, (x0 + x1) / 2, UP + 0.53, STAIR.head - 0.05, x1 - x0, 0.98, true);
    b.box('metal', INK.bronze, (x0 + x1) / 2, UP + 1.04, STAIR.head - 0.05, x1 - x0, 0.045, 0.06);
  }
  b.slab('plain', INK.white, 1.5, UP, -Z + 0.2, 1.62, TOP, -1.8);
  b.slab('plain', INK.white, 1.5, UP, -1.92, 2.35, TOP, -1.8);
  b.slab('plain', INK.white, 3.35, UP, -1.92, X, TOP, -1.8);
  b.slab('plain', INK.white, 2.35, UP + 2.25, -1.92, 3.35, TOP, -1.8);
  for (const x of [2.33, 3.37]) b.box('metal', INK.brass, x, UP + 1.13, -1.86, 0.04, 2.26, 0.16);
  b.box('metal', INK.brass, 2.85, UP + 2.27, -1.86, 1.08, 0.04, 0.16);
}

export function terrace(b, clear) {
  const { x, z0, z1 } = ROOF,
    { x: P, z0: p0, z1: p1, water, deep } = POOL,
    low = -PLINTH - 0.45,
    rim = 0.42;
  // the plinth over the brick, and a dark line that lets the flat float
  for (const s of [-1, 1]) {
    b.slab('plain', INK.stone, s * x, low, z0, s * (x - 0.3), 0, z1);
    b.slab('plain', INK.stone, -x, low, s < 0 ? z0 : z1 - 0.3, x, 0, s < 0 ? z0 + 0.3 : z1);
    b.slab('metal', INK.bronze, s * (x + 0.075), -1.32, z0 - 0.07, s * x, -1.2, z1 + 0.07);
    b.slab('metal', INK.bronze, -x, -1.32, s < 0 ? z0 - 0.075 : z1, x, -1.2, s < 0 ? z0 : z1 + 0.075);
    b.slab('plain', INK.stone, s * X, -0.14, -Z, s * x, -0.01, z1); // the ledge round the flat
  }
  b.slab('plain', INK.stone, -X, -0.14, Z, X, -0.01, z1);
  const near = p1 + rim,
    far = p0 - rim;
  b.slab('paving', 0xd9cfbd, -x + 0.2, -0.12, near, x - 0.2, 0, -Z);
  for (const s of [-1, 1]) b.slab('paving', 0xd9cfbd, s * (P + rim), -0.12, far, s * (x - 0.2), 0, near);
  b.slab('boards', INK.teak, -x + 0.2, -0.12, z0 + 0.2, x - 0.2, 0, far);
  // the pool: rim, walls, bottom, a step to sit on, water
  for (const s of [-1, 1]) {
    b.slab('marble', INK.white, s * P, -0.1, far, s * (P + rim), 0.012, near);
    b.slab('tiles', 0xffffff, s * P, -deep, p0, s * (P + 0.1), -0.02, p1);
  }
  for (const [a, c] of [[far, p0], [p1, near]]) b.slab('marble', INK.white, -P, -0.1, a, P, 0.012, c);
  for (const [a, c] of [[p0 - 0.1, p0], [p1, p1 + 0.1]]) b.slab('tiles', 0xffffff, -P, -deep, a, P, -0.02, c);
  b.slab('tiles', 0xffffff, -P, -deep - 0.1, p0, P, -deep, p1);
  b.slab('tiles', 0xffffff, -P, -deep, p1 - 0.55, P, -0.45, p1);
  b.sheet('water', 0x46b8c4, 0, water, (p0 + p1) / 2, 2 * P, p1 - p0);
  // the rail
  const pane = clear ? 0xe4f2f2 : 0xc5d8d8,
    rail = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az),
        cx = (ax + bx) / 2,
        cz = (az + bz) / 2,
        along = Math.abs(bx - ax) > Math.abs(bz - az),
        w = along ? l : 0.05,
        d = along ? 0.05 : l;
      b.box('plain', INK.stone, cx, 0.07, cz, along ? l : 0.2, 0.14, along ? 0.2 : l);
      b.sheet('glass', pane, cx, 0.6, cz, l, 0.92, true, along ? 0 : Math.PI / 2);
      b.box('metal', INK.bronze, cx, 1.08, cz, w, 0.045, d);
      const n = Math.max(1, Math.round(l / 2.1));
      for (let i = 0; i <= n; i++) b.box('metal', INK.bronze, ax + ((bx - ax) * i) / n, 0.6, az + ((bz - az) * i) / n, 0.03, 0.95, 0.03);
    };
  for (const s of [-1, 1]) {
    rail(s * (x - 0.12), z0 + 0.12, s * (x - 0.12), -Z - 0.1);
    rail(s * (X + 0.1), -Z - 0.1, s * (x - 0.12), -Z - 0.1);
  }
  rail(-x + 0.12, z0 + 0.12, x - 0.12, z0 + 0.12);
  // the pergola
  const x0 = 2.8,
    x1 = 6.6,
    y = 2.6;
  for (const px of [x0, x1]) {
    for (const z of [-13.05, -8.95]) b.box('metal', INK.bronze, px, y / 2, z, 0.12, y, 0.12);
    b.box('metal', INK.bronze, px, y + 0.09, -11, 0.11, 0.2, 4.6);
  }
  for (let z = -13.2; z < -8.7; z += 0.27) b.box('wood', INK.teak, (x0 + x1) / 2, y + 0.25, z, x1 - x0 + 0.5, 0.14, 0.05);
}

/** The door in the street: x along the wall, y above the pavement, z out of the wall. */
export function porch(b) {
  const { wide: w, high: h } = DOOR,
    wall = 0.17;
  b.slab('plain', 0x2e2825, -w / 2 - 0.55, 0, 0, -w / 2, 3.35, wall + 0.1);
  b.slab('plain', 0x2e2825, w / 2, 0, 0, w / 2 + 0.55, 3.35, wall + 0.1);
  b.slab('plain', 0x2e2825, -w / 2, h, 0, w / 2, 3.35, wall + 0.1);
  b.sheet('hall', 0xffffff, 0, h / 2, wall + 0.01, w, h, true);
  for (const s of [-1, 1]) b.box('metal', INK.bronze, s * (w / 2 - 0.05), h / 2, wall + 0.09, 0.12, h, 0.2);
  for (const x of [-w / 4, 0.045, -0.045, w / 4]) b.box('metal', INK.bronze, x, h / 2, wall + 0.06, 0.05, h, 0.08);
  for (const [y, t] of [[0.06, 0.12], [2.3, 0.06], [h - 0.03, 0.08]]) b.box('metal', INK.bronze, 0, y, wall + 0.06, w, t, 0.08);
  for (const s of [-1, 1]) b.box('metal', INK.brass, s * 0.13, 1.15, wall + 0.15, 0.03, 0.95, 0.03);
  // a canopy with lamps under it and the address on its edge
  b.slab('plain', 0x2e2825, -w / 2 - 0.55, 3.14, 0, w / 2 + 0.55, 3.46, 1.52);
  b.box('metal', INK.brass, 0, 3.47, 0.77, w + 1.16, 0.03, 1.58);
  b.sheet('sign', 0xffffff, 0, 3.3, 1.534, 3.5, 0.2, true);
  for (const x of [-1.2, 0, 1.2]) b.drum('light', 0xfff0cf, x, 3.135, 0.9, 0.09, 0.02);
  for (const s of [-1, 1]) {
    b.box('metal', INK.bronze, s * (w / 2 + 0.28), 1.95, wall + 0.13, 0.13, 0.66, 0.05);
    b.box('light', 0xffe2ad, s * (w / 2 + 0.28), 1.95, wall + 0.17, 0.08, 0.58, 0.05);
  }
  b.box('metal', INK.brass, w / 2 + 0.28, 1.3, wall + 0.11, 0.15, 0.24, 0.03);
  for (let i = 0; i < 9; i++) b.box('plain', INK.black, w / 2 + 0.24 + (i % 3) * 0.04, 1.24 + Math.floor(i / 3) * 0.05, wall + 0.128, 0.022, 0.026, 0.01);
  b.slab('marble', INK.white, -w / 2 - 0.1, -0.12, 0.2, w / 2 + 0.1, 0.025, 1.45);
}
