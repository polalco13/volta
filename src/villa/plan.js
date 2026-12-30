// The plan of Vil·la Lorda: an invented house on a real, empty plot above Pedralbes. docs/VILLA.md
// Everything is counted in the frame of the house: u metres along the avenue, w metres uphill, heights above the foot of the steps. No three.js here: model, game and node tools share it.
import { Floors } from '../transit/floor.js';

/** Which way the avenue runs here, and where u = w = 0 lies: the edge of the pavement at the lower left. */
const R = [0.714740, -0.699391];
export const ORIGIN = [-5357.81, -1250.81];
/** The turn of the frame as three.js counts it; Floors counts the other way round. */
export const TURN = Math.atan2(-R[1], R[0]);
/** The model stands on the lowest corner of the plot, so that the hill never needs a footing. The foot of the steps is this much higher. */
export const CORNER = [44, 0];
export const RISE = 2.52;

export const toWorld = (u, w) => [ORIGIN[0] + R[0] * u + R[1] * w, ORIGIN[1] + R[1] * u - R[0] * w];
export const toHouse = (x, z) => {
  const a = x - ORIGIN[0], b = z - ORIGIN[1];
  return [a * R[0] + b * R[1], a * R[1] - b * R[0]];
};

export const PLOT = [[-0.2, 0], [44, 0], [44.6, 10], [55, 50], [-10, 50]];
export const plotLeft = w => -0.2 * w;
export const plotRight = w => 42 + 0.26 * w;
export const inPlot = (u, w) => w > 0 && w < 50 && u > plotLeft(w) && u < plotRight(w);

/** Garden terrace over the street, main terrace, ceiling of the hall, bedrooms, their ceiling, roof. */
export const LEVEL = { garden: 5.6, main: 12.6, ceil: 16.6, beds: 17.1, top: 20.4, roof: 21.1 };
export const HALL = { u0: 6, u1: 38, w0: 19, w1: 36 };
export const WING = { u0: 2, u1: 44, w0: 15, w1: 36 };
export const STEPS = { u0: 0.5, u1: 3.5, foot: 0.3, land: 8.3, turn: 10.8, top: 26.3 };
export const INNER = { u0: 24, u1: 36, w0: 33.8, w1: 35.6 };
export const POOL = { u0: 8, u1: 40, w0: 10.4, w1: 15.6, water: LEVEL.main - 0.14, floor: LEVEL.main - 1.25, steps: 9.9 };
export const POND = { u0: 8, u1: 40, w0: 7.4, w1: 10, water: LEVEL.garden + 0.22 };
/** The glass of the bedrooms stands back behind a balcony. Its open doors, and those to the corridor. */
export const GLASS = 16.2;
export const BALCONY = [[7, 9], [19.6, 21.6], [36.6, 38.6]];
export const DOORS = [[11.5, 12.7], [25.5, 26.7], [29, 30.2]];
export const PAVEMENT = 0.12;

/** The ground before the house was there, in tenths of a metre: every 5 m from u = -15 and w = -5. Read off public/data/land.json. */
const HILL = [
  [2, -2, -3, -4, -5, -6, -7, -9, -12, -14, -18, -23, -29, -37, -45, -52],
  [7, 5, -1, -1, -3, -5, -5, -8, -7, -13, -14, -21, -26, -33, -41, -46],
  [20, 12, 10, 6, 4, 2, -1, 1, -3, -2, -10, -12, -18, -25, -32, -40],
  [33, 28, 22, 19, 16, 14, 13, 12, 12, 9, 5, 0, -5, -13, -20, -28],
  [50, 44, 39, 35, 33, 31, 30, 29, 28, 25, 22, 17, 10, 3, -6, -14],
  [68, 61, 57, 53, 51, 50, 48, 48, 46, 43, 39, 34, 27, 19, 10, 0],
  [86, 80, 75, 72, 70, 69, 68, 66, 64, 61, 57, 52, 45, 36, 27, 17],
  [104, 98, 94, 91, 89, 87, 86, 83, 81, 78, 74, 69, 62, 54, 44, 34],
  [122, 116, 112, 108, 106, 104, 102, 100, 97, 94, 90, 85, 79, 71, 62, 51],
  [138, 133, 128, 126, 123, 121, 118, 116, 113, 109, 106, 101, 95, 88, 79, 68],
  [154, 148, 145, 141, 139, 136, 133, 131, 127, 124, 121, 117, 111, 104, 95, 85],
  [167, 163, 159, 156, 153, 150, 148, 145, 142, 138, 135, 131, 126, 120, 111, 101],
  [180, 175, 173, 169, 167, 164, 161, 158, 155, 152, 149, 145, 141, 135, 127, 117],
];
export function hill(u, w) {
  const a = Math.max(0, Math.min(14.999, (u + 15) / 5)), b = Math.max(0, Math.min(11.999, (w + 5) / 5));
  const i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, h = (p, q) => HILL[q][p] / 10;
  return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t;
}

/** Where one can sit: u, w, the way one looks in quarter turns from uphill towards the right, height of the seat, name, and whether it is upstairs. */
export const SEATS = [
  ...[23.7, 24.9, 26.1].map(w => [14.15, w, 3, 0.43, 'on the sofa']), ...[10, 11, 12].map(u => [u, 27.7, 2, 0.43, 'on the sofa']), [9.9, 21.9, 0, 0.43, 'in the armchair'], [12.4, 21.9, 0, 0.43, 'in the armchair'],
  ...[12.45, 13.75, 15.05, 16.35].map(u => [u, 30.28, 0, 0.68, 'at the island']),
  ...[-2, -1, 0, 1, 2].flatMap(d => [[30.1 + d, 25.49, 0, 0.46, 'at the table'], [30.1 + d, 27.21, 2, 0.46, 'at the table']]), [26.95, 26.35, 1, 0.46, 'at the table'], [33.25, 26.35, 3, 0.46, 'at the table'],
  ...[10.5, 13, 15.5, 27.5, 30, 32.5, 35].map(u => [u, 17.4, 2, 0.36, 'in the sun']), [5.4, 13.4, 2, 0.36, 'in the shade'], [6.7, 13.4, 2, 0.36, 'in the shade'],
  ...[40.9, 42.1].flatMap(u => [[u, 25.3, 2, 0.43, 'by the fire'], [u, 20.7, 0, 0.43, 'by the fire']]), ...[-0.92, 0, 0.92].flatMap(d => [[42.26, 31.4 + d, 3, 0.46, 'at the summer table'], [40.54, 31.4 + d, 1, 0.46, 'at the summer table']]),
  ...[8, 21, 35].flatMap((u, i) => { const w = i === 2 ? 21.9 : 20.4; return [[u - 0.9, w + 1.2, 2, 0.43, 'on the sofa', true], [u + 0.9, w + 1.2, 2, 0.43, 'on the sofa', true], [u - 1.1, w - 1.5, 0, 0.43, 'in the armchair', true], [u + 1.1, w - 1.5, 0, 0.43, 'in the armchair', true], [u, 29.05, 2, 0.48, 'on the bench', true]]; }),
  [12.92, 20.4, 1, 0.46, 'at the desk', true], [26.92, 20.4, 1, 0.46, 'at the desk', true],
];
export const PIANO = { u: 33.35, w: 21.45, look: 3, high: 0.48 };

/** What stands in the way: u0, u1, w0, w1, height over its floor. */
const DOWN = [
  [13.8, 15.5, 22.9, 26.9, 0.9], [9.4, 12.6, 27.4, 28.4, 0.9], [9.4, 10.4, 21.5, 22.3, 0.8], [11.9, 12.9, 21.5, 22.3, 0.8], [10.2, 11.3, 24.2, 25.2, 0.4], [11.45, 12.05, 25.15, 25.75, 0.5], [6, 6.6, 20, 30, 1.2],
  [6.95, 22.05, 35.25, 36, 3.7], [11.5, 17.3, 30.7, 32, 0.95], [27.3, 32.9, 25.3, 27.4, 0.8], [37.4, 38, 31.6, 34.2, 0.9], [29.1, 32.5, 20.9, 22.6, 1.1], [26.75, 27.25, 20.35, 20.85, 1.4],
  [10.1, 10.9, 16.7, 18.2, 0.4], [12.6, 13.4, 16.7, 18.2, 0.4], [15.1, 15.9, 16.7, 18.2, 0.4], [27.1, 27.9, 16.7, 18.2, 0.4], [29.6, 30.4, 16.7, 18.2, 0.4], [32.1, 32.9, 16.7, 18.2, 0.4], [34.6, 35.4, 16.7, 18.2, 0.4],
  [40, 43, 21.8, 24.2, 0.5], [40.2, 42.8, 25, 25.9, 0.8], [40.2, 42.8, 20.1, 21, 0.8], [40.6, 42.2, 30, 32.8, 0.8], [5, 7.1, 12.8, 14.1, 0.4], [5.85, 6.15, 12.25, 12.55, 2],
];
const UP = [
  ...[8, 21, 35].flatMap((u, i) => { const w = i === 2 ? 21.9 : 20.4; return [[u - 1, u + 1, 29.8, 31.9, 0.8], [u - 1.8, u + 1.8, 31.3, 31.9, 0.6], [u - 0.7, u + 0.7, 28.85, 29.25, 0.5], [u - 1.6, u + 1.6, w + 0.9, w + 1.8, 0.9], [u - 0.45, u + 0.45, w - 0.5, w + 0.4, 0.4]]; }),
  [2.3, 2.9, 23.2, 31.6, 3], [14.1, 14.7, 23.2, 31.6, 3], [13.2, 13.9, 19.3, 21.5, 0.8], [27.2, 27.9, 19.3, 21.5, 0.8], [28.1, 28.75, 17.4, 29.4, 3], [29.93, 30.57, 21.5, 24.1, 0.95], [31.68, 31.8, 19.3, 26.45, 3], [39.2, 39.6, 25, 27, 0.8], [39.6, 39.72, 22.2, 31.9, 3.3], [43.1, 43.7, 24.4, 27.6, 0.9], [40.7, 42.5, 17.35, 18.25, 0.6], [16.8, 19.2, 35.3, 35.7, 0.8],
];

/** The floors of the house for src/play/foot.js. y: how high the foot of the steps lies above the sea. */
export function floorsOf(y) {
  const F = new Floors({ x: ORIGIN[0], z: ORIGIN[1], yaw: -TURN, y }), { garden, main, ceil, beds, top } = LEVEL, S = STEPS, P = POOL, N = INNER, H = HALL;
  F.outside = true; // the street stays in the picture: src/transit/below.js
  const flat = (u0, u1, w0, w1, h, o) => F.flat(u0, -w1, u1, -w0, h, o), along = (u0, u1, w, y0, y1) => F.wall([u0, -w], [u1, -w], y0, y1), across = (w0, w1, u, y0, y1) => F.wall([u, -w0], [u, -w1], y0, y1), block = ([u0, u1, w0, w1, h], f) => F.block(u0, -w1, u1, -w0, f, f + h);
  const gaps = (a, b, L, f) => { let u = a; for (const [p, q] of [...L, [b, b]]) { if (p > u) f(u, p); u = q; } };
  // from the pavement to the garden, and on to the pool
  flat(-1, 5, -3, S.foot, PAVEMENT); F.stair([(S.u0 + S.u1) / 2, -S.foot], [(S.u0 + S.u1) / 2, -S.land], S.u1 - S.u0, PAVEMENT, garden); flat(S.u0, 4, S.land, S.turn, garden); F.stair([(S.u0 + 4) / 2, -S.turn], [(S.u0 + 4) / 2, -S.top], 4 - S.u0, garden, main);
  across(0, S.top, S.u0, -1, main + 1); across(0, S.land, S.u1, -1, garden + 1); across(10, S.turn, 4, garden, main); across(S.turn, S.top, 4, garden, main + 1);
  flat(3.5, 44, 0.75, 10, garden, { sound: 'rubber' }); along(3.5, 44, 0.8, garden - 1, garden + 1); across(0.8, 10, 43.9, garden, garden + 1); along(4, 44.5, 10, garden, main - 0.2);
  block([POND.u0 - 0.2, POND.u1 + 0.2, POND.w0 - 0.2, 10, 0.3], garden); for (const u of [12, 20, 28, 36]) block([u - 0.4, u + 0.4, 3.8, 4.6, 0.7], garden);
  // main terrace round the pool; she wades in by the steps at its left end
  flat(4, P.u0, 10, P.w1, main); flat(P.u1, 44.5, 10, P.w1, main); flat(4, 44.5, P.w1, 38, main); flat(0.2, 4, S.top, 38, main); flat(44.5, 48.5, S.top, 38, main);
  F.run([P.u0, -13], [P.steps, -13], P.w1 - P.w0, main, P.floor, { steps: 6, sound: 'rubber' }); flat(P.steps, P.u1, P.w0, P.w1, P.floor, { sound: 'rubber' });
  along(P.u0, P.u1, P.w1, P.floor, main + 1); along(P.u0, P.u1, P.w0, P.floor, main + 1); across(P.w0, P.w1, P.u1, P.floor, main + 1);
  along(4, P.u0, 10.1, main, main + 1); along(P.u1, 44.5, 10.1, main, main + 1); across(10, S.top, 44.4, main, main + 1); along(44.5, 48.5, S.top + 0.1, main, main + 1); across(S.top, 38, 48.4, main, main + 1); along(0.2, 48.5, 37.9, main, main + 1); across(S.top, 38, 0.6, main, main + 1);
  // the hall
  const bay = (H.u1 - H.u0) / 12, a = H.u0 + bay * 5, b = H.u0 + bay * 7;
  for (const q of [[H.u0 - 0.4, H.u0, H.w0, H.w1 + 0.4], [H.u0, H.u1, H.w1, H.w1 + 0.4], [H.u1, H.u1 + 0.4, 30, H.w1 + 0.4]]) block([...q, ceil - main], main);
  along(H.u0, a, H.w0, main, ceil); along(b, H.u1, H.w0, main, ceil); across(H.w0, 30, H.u1, main, ceil); for (const q of DOWN) block(q, main);
  // the oak stairs, closed off from below
  F.stair([N.u0, -(N.w0 + H.w1) / 2], [N.u1, -(N.w0 + H.w1) / 2], H.w1 - N.w0, main, beds, { steps: 26, sound: 'rubber', top: 2.4 }); along(N.u0, N.u1, N.w0, main, beds + 1.05); across(N.w0, H.w1, N.u0 - 0.06, beds - 0.4, beds + 1.05); across(N.w0, H.w1, N.u1 + 0.02, main, beds - 0.7);
  // bedrooms, corridor, balcony
  const wood = { sound: 'rubber' }; flat(2.3, 43.7, 15, N.w0, beds, wood); flat(2.3, N.u0, N.w0, 35.7, beds, wood); flat(N.u1, 43.7, N.w0, 35.7, beds, wood);
  along(2.3, 43.7, 15.1, beds, beds + 1.1); across(15, 35.7, 2.3, beds, top); across(15, 35.7, 43.7, beds, top); along(2.3, 43.7, 35.7, beds, top); gaps(2.3, 43.7, BALCONY, (p, q) => along(p, q, GLASS, beds, top)); gaps(2.3, 43.7, DOORS, (p, q) => { along(p, q, 31.91, beds, top); along(p, q, 32.09, beds, top); });
  for (const u of [14, 28]) for (const e of [-0.09, 0.09]) across(GLASS, 32, u + e, beds, top); for (const q of UP) block(q, beds);
  return F;
}

/** The wild hill under the house becomes its garden: no trees of the woods, mown ground. f: public/data/woods.json, a: its four bytes a square. Called by src/green/woods.js before anything grows. */
export function garden(f, a, lawn) {
  const [x, z] = toWorld(22, 25), reach = 50;
  for (let j = Math.max(0, Math.floor((z - reach - f.z0) / f.step)); j < Math.min(f.nz, (z + reach - f.z0) / f.step); j++) for (let i = Math.max(0, Math.floor((x - reach - f.x0) / f.step)); i < Math.min(f.nx, (x + reach - f.x0) / f.step); i++) {
    const [u, w] = toHouse(f.x0 + (i + 0.5) * f.step, f.z0 + (j + 0.5) * f.step); if (!inPlot(u, w - 1)) continue;
    const k = (j * f.nx + i) * 4; a[k] = a[k + 1] = a[k + 3] = 0; if (a[k + 2]) a[k + 2] = lawn;
  }
}
