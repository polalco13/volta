// What stands on the terrace. Places agree with floors.js.
import { ConeGeometry } from 'three';
import { FLAT, GATE, POOL, ROOF } from './place.js';
import { INK } from './shell.js';
import { crown, hedge, olive, palm } from './plants.js';
import { sofa } from './rooms.js';

const X = ROOF.x,
  { z0 } = ROOF,
  out = -FLAT.z,
  pi = Math.PI,
  LINEN = 0xeee6d6,
  SAGE = 0x98a38a,
  CONE = new ConeGeometry(1.45, 0.5, 8, 1, true);

function lantern(b, x, z, h) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.box('metal', INK.bronze, x + i * 0.09, h / 2, z + j * 0.09, 0.014, h, 0.014);
  for (const y of [0.012, h]) b.box('metal', INK.bronze, x, y, z, 0.21, 0.022, 0.21);
  b.drum('light', 0xffd894, x, h * 0.3, z, 0.035, h * 0.42);
  b.sheet('pool', 0xffffff, x, 0.026, z, 2.2, 2.2);
}

function sunbed(b, x, z) {
  b.at(x, 0, z, 0, () => { // feet towards the pool
    b.shade(0, 0, 1.1, 2.5, 0.02);
    b.box('wood', INK.teak, 0, 0.22, 0, 0.72, 0.06, 1.95);
    for (const i of [-1, 1]) for (const j of [-0.8, 0.8]) b.box('wood', INK.teak, i * 0.3, 0.1, j, 0.06, 0.2, 0.06);
    b.soft('cloth', LINEN, 0, 0.3, 0.32, 0.68, 0.1, 1.24, 0.04);
    b.soft('cloth', LINEN, 0, 0.5, -0.6, 0.68, 0.1, 0.78, 0.04, 0.62);
    b.soft('cloth', SAGE, 0, 0.7, -0.83, 0.46, 0.12, 0.24, 0.05, 0.62);
    b.seat('sunbed', 0, 0.36, 0.1);
  });
}

function parasol(b, x, z) {
  b.drum('marble', INK.stone, x, 0.05, z, 0.3, 0.1);
  b.drum('wood', INK.teak, x, 1.35, z, 0.025, 2.6);
  b.put(CONE, 'canvas', 0xf4ecdc, x, 2.5, z);
  for (let i = 0; i < 8; i++) b.at(x, 0, z, ((i + 0.5) * pi) / 4, () => b.box('canvas', 0xf4ecdc, 0, 2.2, 1.335, 1.11, 0.12, 0.012));
  b.ball('wood', INK.teak, x, 2.78, z, 0.035, 0.05, 0.035);
}

function chair(b, x, z, turn) {
  b.at(x, 0, z, turn, () => {
    b.shade(0, 0, 0.95, 0.95, 0.02);
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.box('wood', INK.teak, i * 0.24, 0.22, j * 0.22, 0.04, 0.44, 0.04);
    b.soft('cloth', LINEN, 0, 0.46, 0, 0.52, 0.07, 0.5, 0.03);
    b.box('wood', INK.teak, 0, 0.82, -0.25, 0.54, 0.06, 0.03);
    for (let i = -2; i <= 2; i++) b.box('wood', INK.teak, i * 0.115, 0.65, -0.25, 0.022, 0.36, 0.02);
    b.seat('garden chair', 0, 0.5, 0.04);
  });
}

function lounge(b) {
  b.box('cloth', 0xcfc6b4, 4.75, 0.012, -10.8, 3.1, 0.024, 3.7);
  sofa(b, 6.1, 0.02, -10.85, -pi / 2, LINEN, 3.9, [SAGE, 0xc99a6b]);
  b.shade(4.25, -10.85, 1.6, 2, 0.03);
  b.soft('wood', INK.teak, 4.25, 0.33, -10.85, 0.8, 0.07, 1.35, 0.02);
  for (const s of [-1, 1]) b.box('wood', INK.teak, 4.25, 0.16, -10.85 + s * 0.5, 0.7, 0.3, 0.06);
  b.drum('metal', INK.brass, 4.25, 0.375, -11.1, 0.18, 0.014);
  for (const s of [-1, 1]) b.drum('light', 0xffd894, 4.2 + s * 0.06, 0.42, -11.1 + s * 0.07, 0.025, 0.08);
  // two chairs with a small table between, turned to the sea
  for (const s of [-1, 1])
    b.at(0.8, 0, -12.2 + s * 0.95, -pi / 2, () => {
      b.shade(0, 0, 1.3, 1.25, 0.02);
      b.box('wood', INK.teak, 0, 0.2, 0, 0.8, 0.07, 0.76);
      for (const i of [-1, 1]) {
        b.box('wood', INK.teak, i * 0.4, 0.3, 0, 0.05, 0.6, 0.7);
        b.box('wood', INK.teak, i * 0.4, 0.61, 0, 0.08, 0.03, 0.78);
      }
      b.soft('cloth', LINEN, 0, 0.33, 0.02, 0.7, 0.16, 0.74, 0.06);
      b.soft('cloth', LINEN, 0, 0.66, -0.32, 0.7, 0.56, 0.16, 0.06, -0.22);
      b.soft('cloth', SAGE, 0.06, 0.6, -0.17, 0.4, 0.32, 0.12, 0.05, -0.3);
      b.seat('garden armchair', 0, 0.42, 0.1);
    });
  b.drum('marble', INK.stone, 0.8, 0.22, -12.2, 0.06, 0.44);
  b.drum('marble', INK.stone, 0.8, 0.455, -12.2, 0.27, 0.03);
  b.lathe('china', 0x26382a, [[0, 0], [0.036, 0], [0.037, 0.19], [0.013, 0.25], [0.013, 0.31]], 0.74, 0.47, -12.26);
  for (const s of [-1, 1]) b.drum('glass', 0xffffff, 0.88, 0.53, -12.2 + s * 0.08, 0.03, 0.1);
}

function table(b) {
  b.at(-3.75, 0, -12.3, 0, () => {
    b.shade(0, 0, 3.2, 1.9, 0.02);
    b.soft('wood', INK.teak, 0, 0.735, 0, 2.5, 0.05, 1, 0.02);
    for (const i of [-1, 1]) b.box('wood', INK.teak, i * 0.95, 0.36, 0, 0.08, 0.72, 0.8);
    for (const s of [-1, 1])
      for (const x of [-0.8, 0, 0.8]) {
        chair(b, x, s * 0.85, s > 0 ? pi : 0);
        b.drum('china', 0xf3ead6, x, 0.768, s * 0.3, 0.13, 0.012);
        b.drum('glass', 0xffffff, x + 0.19, 0.82, s * 0.22, 0.032, 0.11);
      }
    b.lathe('china', 0xf3ead6, [[0, 0], [0.09, 0], [0.13, 0.07], [0.12, 0.15], [0.08, 0.2]], 0, 0.76, 0);
    crown(b, 0, 1.08, 0, [0.2, 0.17, 0.2], 60, 0.15, 0x7e8f6c, 3);
    for (const s of [-1, 1]) {
      b.drum('metal', INK.brass, s * 0.5, 0.83, 0, 0.02, 0.14);
      b.ball('light', 0xffefc0, s * 0.5, 0.925, 0, 0.01, 0.025, 0.01);
    }
  });
}

/** Little lamps on two wires, from the house over the table to two poles by the pool. */
function lamps(b) {
  for (const [ax, az, bx, bz] of [[-6.2, out - 0.25, -6.2, -14.7], [-1.3, out - 0.25, -1.3, -14.7]]) {
    b.box('metal', INK.bronze, bx, 1.4, bz, 0.04, 2.8, 0.04);
    const at = t => [ax + (bx - ax) * t, 2.95 - 0.2 * t - 0.42 * 4 * t * (1 - t) * 0.5, az + (bz - az) * t];
    b.tube('metal', INK.black, [0, 0.25, 0.5, 0.75, 1].map(at), 0.009);
    for (let i = 1; i < 12; i++) {
      const [x, y, z] = at(i / 12);
      b.ball('lamp', 0xffdca0, x, y - 0.05, z, 0.034, 0.045, 0.034);
    }
  }
  b.sheet('pool', 0xffffff, -3.75, 0.018, -11.7, 7, 6);
  b.sheet('pool', 0xffffff, 4.6, 0.03, -10.8, 5.6, 6);
}

function plants(b) {
  for (const s of [-1, 1]) {
    olive(b, GATE.x + s * 2.25, out - 1.05, 1.9, s + 2);
    palm(b, s * (X - 0.75), (POOL.z0 + POOL.z1) / 2, 1.7, s + 4);
    palm(b, s * (X - 0.85), z0 + 0.95, 1.9, s + 7);
    parasol(b, s * 3.3, z0 + 1.75);
    for (const q of [2.2, 4.4]) sunbed(b, s * q, z0 + 2.3);
    lantern(b, s * 5.3, POOL.z1 + 0.75, 0.42);
    lantern(b, GATE.x + s * 1.35, out - 0.75, 0.5);
    lantern(b, s * 0.9, z0 + 1.2, 0.4);
  }
  olive(b, 2, -9.35, 1.7, 6);
  hedge(b, -X + 0.6, -11.7, 4.6);
  hedge(b, X - 0.62, -14.05, 1.3);
}

export const garden = [lounge, table, lamps, plants];
