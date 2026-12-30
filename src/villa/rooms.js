// The inside of Vil·la Lorda and what stands on its terraces. Loaded when somebody comes near, thrown away when they leave: src/villa/index.js.
// All plain shapes become one mesh. The lamps are worked out once, corner by corner, and only shine after dark: the third number of `aM` says how much a corner glows at night (uber() in src/kit.js).
import * as THREE from 'three';
import { compile, decal, merge, single, U } from '../kit.js';
import { pack } from '../slim.js';
import { whole } from '../land.js';
import { hash } from '../data.js';
import { ORIGIN, TURN, CORNER, RISE, LEVEL, HALL, INNER, POOL, POND, PIANO, GLASS, DOORS, toWorld } from './plan.js';
import * as F from './furniture.js';
import { picture } from './picture.js';

const { WALNUT, OAK, BRASS, BRONZE, CREAM, STEEL, BLACK, RUST, PINE } = F, WALL = 0xe4d9c3, LIME = 0xc9bda8, GLOW = 0xf6c890, Q = Math.PI / 2;
const { garden, main, ceil, beds, top } = LEVEL;

/** Lamps: from [u, y, w] to [u, y, w], reach in metres, strength. */
const L = (a, b, r, k) => ({ a, b, r, k });
const LAMPS = [
  L([8.5, ceil, 21.8], [17.5, ceil, 21.8], 4.6, 0.3), L([8.5, ceil, 28.6], [17.5, ceil, 28.6], 4.6, 0.3), L([26.4, ceil, 24], [34, ceil, 24], 4.6, 0.3), L([26.4, ceil, 29], [34, ceil, 29], 4.6, 0.3),
  L([21.5, ceil, 20.5], [21.5, ceil, 33], 4.8, 0.26), L([9, main + 3.2, 34.8], [21, main + 3.2, 34.8], 4, 0.28), L([12.6, main + 2.3, 31.3], [16.2, main + 2.3, 31.3], 3, 0.3), L([28.3, main + 2.3, 26.35], [31.9, main + 2.3, 26.35], 3.2, 0.3), L([24.5, ceil, 34], [36, ceil + 1, 34], 4.4, 0.24), L([37, main + 1.4, 32], [37, main + 1.4, 34], 3, 0.25),
  ...[8, 21, 35].flatMap(u => [L([u - 1.55, beds + 1, 31.3], [u + 1.55, beds + 1, 31.3], 4, 0.3), L([u - 3, top, 21], [u + 3, top, 21], 5, 0.24), L([u - 4.5, top, 29], [u + 4.5, top, 29], 5, 0.2)]),
  L([4, top, 34], [22, top, 34], 3.6, 0.28), L([37, top, 34], [43, top, 34], 3.6, 0.28), L([29.2, top, 18], [29.2, top, 29], 3.4, 0.28), L([41.6, top, 18], [41.6, top, 30], 3.8, 0.3),
  L([41.5, main + 0.6, 22.6], [41.5, main + 0.6, 23.4], 4.5, 0.26), L([41.4, main + 2.2, 30.4], [41.4, main + 2.2, 32.4], 3.6, 0.28), L([6, ceil, 17], [42, ceil, 17], 4.6, 0.1),
];
const p = new THREE.Vector3(), q = new THREE.Vector3();
/** Light that falls on a corner at u, y, w which faces n. */
function lit(u, y, w, nx, ny, nz) {
  let s = 0; for (const { a, b, r, k } of LAMPS) {
    if (a[1] < beds && y > beds + 0.1 || a[1] > beds + 0.5 && y < beds - 0.1) continue; // no light through the floor
    q.set(b[0] - a[0], b[1] - a[1], a[2] - b[2]); p.set(u - a[0], y - a[1], a[2] - w); const t = Math.max(0, Math.min(1, p.dot(q) / (q.lengthSq() || 1))); p.addScaledVector(q, -t); const d = p.length(); if (d > r) continue;
    s += k * (1 - (d / r) ** 2) ** 2 * (0.35 + 0.65 * Math.max(0, -(p.x * nx + p.y * ny + p.z * nz) / (d || 1)));
  } return Math.min(0.2, 0.03 + s * 0.5);
}

function shell(P) {
  const H = HALL, N = INNER, up = [-Q, 0, 0], down = [Q, 0, 0], PALE = 0xefe2ca;
  const floor = (slot, u0, u1, w0, w1, y, hex) => P.sheet(slot, u1 - u0, w1 - w0, hex, (u0 + u1) / 2, y, -(w0 + w1) / 2, up), roof = (u0, u1, w0, w1, y, hex = 0xe8dcc6) => P.sheet('ceiling', u1 - u0, w1 - w0, hex, (u0 + u1) / 2, y, -(w0 + w1) / 2, down);
  const south = (u0, u1, y0, y1, w, hex = WALL) => P.sheet('plain', u1 - u0, y1 - y0, hex, (u0 + u1) / 2, (y0 + y1) / 2, -w), north = (u0, u1, y0, y1, w, hex = WALL) => P.sheet('plain', u1 - u0, y1 - y0, hex, (u0 + u1) / 2, (y0 + y1) / 2, -w, [0, Math.PI, 0]);
  const east = (w0, w1, y0, y1, u, hex = WALL) => P.sheet('plain', w1 - w0, y1 - y0, hex, u, (y0 + y1) / 2, -(w0 + w1) / 2, [0, Q, 0]), west = (w0, w1, y0, y1, u, hex = WALL) => P.sheet('plain', w1 - w0, y1 - y0, hex, u, (y0 + y1) / 2, -(w0 + w1) / 2, [0, -Q, 0]);
  // hall: limestone in large slabs, a lowered ceiling with two lit trays
  for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) { const u = H.u0 + i * 2, w = H.w0 + j * 1.889; floor('plain', u + 0.004, u + 1.996, w + 0.004, w + 1.885, main + 0.006, [LIME, 0xc4b8a3, 0xcdc2ae, 0xc7bba6][(i * 7 + j * 5) % 4]); }
  floor('matte', H.u0, H.u1, H.w0, H.w1, main + 0.002, 0x8b8273);
  const low = ceil - 0.28, tray = [[8.2, 17.8, 21.6, 28.8], [26, 34.4, 23.6, 29.2]];
  roof(H.u0, H.u1, H.w0 + 0.05, 21.6, low); roof(H.u0, 8.2, 21.6, 28.8, low); roof(17.8, 26, 21.6, 28.8, low); roof(26, 34.4, 21.6, 23.6, low); roof(34.4, H.u1, 21.6, 29.2, low); roof(H.u0, 26, 28.8, N.w0, low); roof(26, H.u1, 29.2, N.w0, low); roof(H.u0, N.u0, N.w0, H.w1, low); roof(N.u1, H.u1, N.w0, H.w1, low);
  for (const [u0, u1, w0, w1] of tray) {
    roof(u0, u1, w0, w1, ceil - 0.02, PALE); north(u0, u1, low, ceil, w0 + 0.001, PALE); south(u0, u1, low, ceil, w1 - 0.001, PALE); east(w0, w1, low, ceil, u0 + 0.001, PALE); west(w0, w1, low, ceil, u1 - 0.001, PALE);
    for (const w of [w0 + 0.05, w1 - 0.05]) P.span('glow', u0 + 0.05, u1 - 0.05, low + 0.02, low + 0.05, w - 0.02, w + 0.02, GLOW); for (const u of [u0 + 0.05, u1 - 0.05]) P.span('glow', u - 0.02, u + 0.02, low + 0.02, low + 0.05, w0 + 0.05, w1 - 0.05, GLOW);
  }
  south(H.u0, H.u1, low, ceil, H.w0 + 0.06); east(H.w0, H.w1, main, ceil, H.u0 + 0.012, 0xe0d8c8); south(H.u0, 22, main, ceil, H.w1 - 0.012); south(22, H.u1, main, beds + 3.2, H.w1 - 0.012, 0xd3c8b5); west(30, H.w1, main, ceil, H.u1 - 0.012, 0xb07f62);
  for (const w of [20.4, 23.2, 26, 28.8, 31.6]) for (const u of [20, 23.4]) P.box('glow', 0.12, 0.02, 0.12, GLOW, u, low - 0.008, -w);
  // the white edge of the stairwell
  north(N.u0, N.u1, low, beds, N.w0 + 0.001); east(N.w0, H.w1, low, beds, N.u0 + 0.001); west(N.w0, H.w1, low, beds, N.u1 - 0.001);
  // upstairs: oak boards, three suites and a corridor
  const board = (u0, u1, w0, w1) => { const n = Math.round((w1 - w0) / 0.42), a = (w1 - w0) / n; for (let i = 0; i < n; i++) floor('timber', u0, u1, w0 + i * a, w0 + (i + 1) * a, beds + 0.008, [0xa07c56, 0x977450, 0xa9855f, 0x9d7a57][(i * 3 + Math.round(u0)) % 4]); };
  for (const [a, b] of [[2.3, 13.9], [14.1, 27.9], [28.1, 39.6]]) board(a, b, GLASS, 31.9); board(2.3, 43.7, 31.9, N.w0); board(2.3, N.u0, N.w0, 35.7); board(N.u1, 43.7, N.w0, 35.7);
  const c = top - 0.03; for (const [a, b] of [[2.3, 13.9], [14.1, 27.9], [28.1, 43.7]]) roof(a, b, GLASS + 0.1, 31.9, c); roof(2.3, 43.7, 32.1, 35.7, c);
  const row = (a, b, w, f) => { let u = a; for (const [x, y] of [...DOORS.filter(d => d[0] > a && d[1] < b), [b, b]]) { if (x > u) f(u, x, beds, c, w); if (y > x) f(x, y, beds + 2.3, c, w); u = y; } };
  row(2.3, 13.9, 31.896, south); row(14.1, 27.9, 31.896, south); row(28.1, 39.6, 31.896, south); row(2.3, 43.7, 32.104, north);
  for (const [x, y] of DOORS) { for (const e of [x, y]) P.span('timber', e - 0.04, e + 0.04, beds, beds + 2.34, 31.86, 32.14, WALNUT); P.span('timber', x, y, beds + 2.26, beds + 2.34, 31.86, 32.14, WALNUT); }
  south(2.3, N.u0, beds, c, 35.69); south(N.u1, 43.7, beds, c, 35.69);
  for (const [u, side, hex] of [[2.312, 1, WALL], [13.888, 0, 0x8d9a8c], [14.112, 1, WALL], [27.888, 0, 0xb98d6c], [28.112, 1, WALL]]) (side ? east : west)(GLASS, 31.9, beds, c, u, hex); east(32.1, 35.7, beds, c, 2.312); west(32.1, 35.7, beds, c, 43.688);
  for (let u = 4; u < 23; u += 3) P.box('glow', 0.12, 0.02, 0.12, GLOW, u, c - 0.008, -33.9);
}

function hall(P) {
  const { u0 } = HALL;
  // the wall of the fire: black marble between two bookcases, with a bench of white marble along it
  P.to(u0 + 0.012, main, 25, Q, l => {
    l.card('black', 5.2, 3.0, 0, 2.52, 0.401); l.box('gel', 5.2, 3.0, 0.4, 0x17161a, 0, 2.52, 0.199); l.box('gel', 5.2, 0.5, 0.4, 0x17161a, 0, 0.25, 0.2); for (const s of [-1, 1]) l.box('gel', 0.55, 0.52, 0.4, 0x17161a, s * 2.325, 0.76, 0.2);
    l.box('matte', 4.2, 0.56, 0.03, 0x14100d, 0, 0.76, 0.03); l.box('matte', 4.1, 0.03, 0.34, 0x0e0b09, 0, 0.515, 0.2); for (const y of [0.51, 1.01]) l.box('metal', 4.14, 0.022, 0.016, BRASS, 0, y, 0.404); for (let i = 0; i < 9; i++) l.box('matte', 0.4, 0.06, 0.07, 0x3a2417, -1.6 + i * 0.4, 0.56 + (i % 2) * 0.03, 0.2, 0, (i % 3 - 1) * 0.4, 0);
    l.box('gel', 9.6, 0.075, 0.58, CREAM, 0, 0.35, 0.29);
    for (const s of [-1, 1]) {
      const x = s * 3.7, a = 2.16; for (const e of [-1, 1]) l.box('timber', 0.04, 3.6, 0.36, WALNUT, x + e * (a / 2 - 0.02), 2.2, 0.18); l.box('timber', a, 0.54, 0.36, WALNUT, x, 0.66, 0.18); l.box('timber', a, 0.8, 0.36, WALNUT, x, 3.58, 0.18); l.box('timber', a, 3, 0.02, 0x3f2b1e, x, 2, 0.02);
      [0.95, 1.5, 2.05, 2.6].forEach((y, i) => { l.box('timber', a - 0.08, 0.03, 0.34, WALNUT, x, y - 0.015, 0.18); l.box('glow', a - 0.14, 0.012, 0.02, GLOW, x, y + 0.5, 0.05); l.at(0, 0, 0.2, 0, m => F.books(m, x - a / 2 + 0.1, x + a / 2 - 0.1, y, 0.42, 0.3, 11 + i * 7 + s)); });
    }
    l.at(-2.2, 0.388, 0.45, 0, m => { F.vase(m, 0.34, CREAM); F.twigs(m, 0.32, 0.55, 3); }); l.at(2.25, 0.388, 0.45, 0, m => F.vase(m, 0.2, RUST));
  });
  P.to(11.4, main + 0.016, 24.9, 0, l => { l.box('cloth', 8.6, 0.014, 6.36, 0xb9aa8c, 0, -0.006, 0); l.card('rug', 8.6, 6.36, 0, 0.004, 0, [-Q, 0, 0]); });
  P.to(14.35, main, 24.9, -Q, l => F.sofa(l, 3.9, 0xd8cfbd, [[-1.45, 0.5, RUST, 0.3], [-1.12, 0.42, 0xe6dfd1, 0.1], [1.42, 0.5, PINE, -0.28], [1.08, 0.4, 0xb79b70, -0.1]])); P.to(11, main, 27.85, 0, l => F.sofa(l, 3, 0xd8cfbd, [[-0.98, 0.5, PINE, 0.3], [0.98, 0.48, 0xb79b70, -0.25]]));
  P.to(9.9, main, 21.9, Math.PI - 0.24, l => F.armchair(l, RUST)); P.to(12.4, main, 21.9, Math.PI + 0.2, l => F.armchair(l, RUST));
  P.to(10.75, main, 24.7, 0, l => { F.drum(l, 0.66, 0.34, 0x17161a, 0x5b4030); l.box('matte', 0.3, 0.03, 0.22, 0xe0d5bf, -0.2, 0.355, 0.16, 0, 0.5, 0); l.box('matte', 0.27, 0.024, 0.2, PINE, -0.19, 0.382, 0.16, 0, 0.3, 0); l.at(0.22, 0.34, -0.14, 0, m => F.vase(m, 0.22, CREAM)); });
  P.to(11.75, main, 25.45, 0, l => { F.drum(l, 0.4, 0.46, CREAM, WALNUT); l.at(0, 0.46, 0, 0, m => { F.vase(m, 0.24, PINE); F.twigs(m, 0.22, 0.4, 8, true); }); });
  P.to(9.2, main, 28.1, 0, l => F.floorLamp(l, 1.62)); P.to(13.05, main, 28.12, 0, l => { F.drum(l, 0.3, 0.5, CREAM, BRONZE); l.at(0, 0.5, 0, 0, m => F.tableLamp(m, 0.4, PINE)); });
  P.to(15.3, main, 24.9, Q, l => { l.box('timber', 2.9, 0.05, 0.36, WALNUT, 0, 0.74, 0); l.box('timber', 2.6, 0.03, 0.3, WALNUT, 0, 0.2, 0); for (const s of [-1, 1]) l.box('timber', 0.05, 0.74, 0.34, WALNUT, s * 1.3, 0.37, 0); l.at(-1, 0.765, 0, 0, m => F.tableLamp(m, 0.44, CREAM)); l.at(0.9, 0.765, 0, 0, m => { F.vase(m, 0.3, BLACK); F.twigs(m, 0.28, 0.5, 21); }); l.at(0, 0.765, 0, 0, m => F.books(m, -0.3, 0.4, 0, 0.3, 0.24, 5)); });
  P.to(11.2, main, 25, 0.5, l => { for (const [r, y, t] of [[0.98, 2.6, 0.06], [0.66, 2.9, -0.08], [0.38, 3.18, 0.07]]) { l.add('glow', F.ring(r, 0.022, GLOW, y, t)); l.add('metal', F.ring(r + 0.03, 0.014, BRASS, y + 0.02, t)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + r * 4; l.add('metal', F.wire([Math.cos(a) * r, y, Math.sin(a) * r], [0, ceil - main - 0.03, 0])); } } });
  F.curtainAt(P, 6.15, 7.9, main, 19.32, 3.7); F.curtainAt(P, 36.1, 37.8, main, 19.32, 3.7); P.to(6.6, main, 30.3, 0, l => F.plant(l, 2, 3)); P.to(36.9, main, 20.6, 1, l => F.plant(l, 1.9, 44));
  P.to(6.03, main + 1.75, 33, Q, l => { l.box('timber', 1.58, 2.0, 0.03, OAK); l.card('arches', 1.5, 1.92, 0, 0, 0.017); });
  // kitchen: a wall of walnut, a counter of marble, an island with four stools
  P.to(0, main, 35.98, 0, l => {
    const tall = (a, b, n) => { l.box('timber', b - a, 3.7, 0.68, WALNUT, (a + b) / 2, 1.86, 0.34); for (let i = 0; i < n; i++) { const w = (b - a) / n, x = a + w * (i + 0.5); l.box('timber', w - 0.012, 2.4, 0.02, 0x61432d, x, 1.3, 0.69); l.box('timber', w - 0.012, 1.18, 0.02, 0x5d402b, x, 3.1, 0.69); l.box('metal', 0.014, 0.9, 0.022, BRASS, x + (i % 2 ? -1 : 1) * (w / 2 - 0.05), 1.25, 0.715); } };
    tall(7, 8.5, 2); tall(9.26, 10.6, 2); tall(18.4, 22, 5); l.box('timber', 0.76, 3.7, 0.68, WALNUT, 8.88, 1.86, 0.34); for (const y of [0.92, 1.5]) { l.box('gel', 0.7, 0.54, 0.03, 0x0d0e0f, 8.88, y, 0.69); l.box('metal', 0.6, 0.02, 0.02, STEEL, 8.88, y + 0.2, 0.74); l.box('signal', 0.1, 0.02, 0.004, 0xffa040, 8.88, y + 0.235, 0.707); }
    l.box('paint', 7.8, 0.76, 0.6, 0xd0c7b5, 14.5, 0.48, 0.31); for (let i = 0; i < 8; i++) for (const [a, b] of i % 3 === 1 ? [[0.12, 0.36], [0.375, 0.61], [0.625, 0.85]] : [[0.12, 0.6], [0.615, 0.85]]) { const x = 10.6 + (i + 0.5) * 0.975; l.box('paint', 0.965, b - a - 0.008, 0.02, 0xd6cdbc, x, (a + b) / 2, 0.616); l.box('metal', 0.3, 0.01, 0.014, BRASS, x, b - 0.03, 0.631); }
    l.box('gel', 7.8, 0.05, 0.68, CREAM, 14.5, 0.885, 0.33); l.card('white', 3.9, 0.68, 12.55, 0.912, 0.33, [-Q, 0, 0]); l.card('white', 3.9, 0.68, 16.45, 0.912, 0.33, [-Q, 0, 0]); l.card('white', 7.8, 0.82, 14.5, 1.32, 0.02);
    for (const [a, b] of [[10.62, 13.55], [15.45, 18.38]]) { l.box('timber', b - a, 0.05, 0.28, WALNUT, (a + b) / 2, 1.745, 0.15); l.box('glow', b - a - 0.1, 0.014, 0.03, GLOW, (a + b) / 2, 1.715, 0.24); l.at(0, 0, 0.16, 0, m => F.books(m, a + 0.1, b - 0.1, 1.77, 0.3, 0.2, 9 + a)); }
    l.box('plain', 1.02, 1.6, 0.43, 0xe0d8c8, 14.5, 3, 0.215); l.box('plain', 1.5, 0.34, 0.6, 0xe0d8c8, 14.5, 2.06, 0.3); l.box('metal', 1.54, 0.05, 0.64, BRASS, 14.5, 1.875, 0.316); l.box('gel', 0.92, 0.01, 0.52, 0x0b0c0d, 14.5, 0.918, 0.34); l.add('metal', F.pot(14.28, 0.925, 0.36, 0.12, 0.13, 0xb06a42), F.pot(14.74, 0.925, 0.3, 0.1, 0.17, STEEL)); l.box('timber', 0.32, 0.4, 0.03, OAK, 12.2, 1.12, 0.06, -0.1);
    l.at(11.2, 0.915, 0.3, 0, m => { F.vase(m, 0.28, PINE); F.twigs(m, 0.26, 0.42, 15, true); }); for (let i = 0; i < 4; i++) l.add('gel', F.pot(16.5 + i * 0.19, 0.915, 0.16, 0.062, 0.15 + i * 0.02, [CREAM, 0xb9a47e, RUST, PINE][i]));
  });
  P.to(14.4, main, 31.3, 0, l => {
    l.box('gel', 5.8, 0.07, 1.4, CREAM, 0, 0.93, 0); l.card('white', 5.8, 1.4, 0, 0.967, 0, [-Q, 0, 0]); for (const s of [-1, 1]) { l.box('gel', 0.07, 0.9, 1.4, CREAM, s * 2.865, 0.45, 0); l.card('white', 1.4, 0.94, s * 2.902, 0.47, 0, [0, s * Q, 0]); }
    l.box('timber', 5.66, 0.86, 1.02, WALNUT, 0, 0.45, -0.17); for (let i = 0; i < 58; i++) l.box('timber', 0.05, 0.82, 0.03, i % 2 ? 0x61432d : WALNUT, (i - 28.5) * 0.0972, 0.47, 0.355); l.box('glow', 5.4, 0.012, 0.03, GLOW, 0, 0.888, 0.5);
    l.box('metal', 0.86, 0.008, 0.44, 0x3b3a38, 0.9, 0.97, -0.22); l.add('metal', F.wire([0.9, 0.965, -0.5], [0.9, 1.28, -0.5], 0.014), F.wire([0.9, 1.28, -0.5], [0.9, 1.28, -0.3], 0.013), F.wire([0.9, 1.28, -0.3], [0.9, 1.2, -0.3], 0.013));
    l.at(-1.9, 0.967, -0.1, 0, m => { F.vase(m, 0.36, CREAM); F.twigs(m, 0.33, 0.62, 6, true); }); l.add('timber', F.pot(-0.6, 0.967, 0.1, 0.22, 0.07, WALNUT)); for (let i = 0; i < 7; i++) l.soft('gel', 0.085, 0.08, 0.085, i % 3 ? 0xc9762f : 0xc9a33a, -0.6 + Math.cos(i * 2.4) * 0.09, 1.02 + (i > 4 ? 0.05 : 0), 0.1 + Math.sin(i * 2.4) * 0.09); l.box('timber', 0.52, 0.026, 0.32, OAK, 2, 0.98, 0.02, 0, 0.2, 0);
    for (const [x, y] of [[-1.8, 2.28], [0, 2.42], [1.8, 2.28]]) l.at(x, 0, 0, 0, m => F.globe(m, 0.17, y, 3.72)); for (let i = 0; i < 26; i++) l.box('timber', 0.08, 0.12, 1.6, OAK, (i - 12.5) * 0.24, 3.6, 0);
  });
  [12.45, 13.75, 15.05, 16.35].forEach(u => P.to(u, main, 30.28, Math.PI, l => F.stool(l, 0xb3a488)));
  // dining: a marble table for twelve
  P.to(30.1, main, 26.35, 0, l => {
    l.box('gel', 5.4, 0.04, 1.25, CREAM, 0, 0.732, 0); l.card('white', 5.4, 1.25, 0, 0.754, 0, [-Q, 0, 0]); for (const x of [-1.6, 1.6]) l.add('timber', F.pot(x, 0, 0, 0.34, 0.71, WALNUT)); l.box('cloth', 4.2, 0.004, 0.32, 0xb9aa8c, 0, 0.758, 0);
    const seats = [[-3.15, 0, Q], [3.15, 0, -Q]]; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) seats.push([-2 + i, s * 0.86, s > 0 ? Math.PI : 0]);
    seats.forEach(([x, z, a], i) => {
      l.at(x, 0, z, a + ((i * 7) % 5 - 2) * 0.03, m => F.chair(m, i < 2 ? RUST : 0xd0c5b1)); const end = Math.abs(x) > 3;
      l.at(end ? Math.sign(x) * 2.4 : x, 0.757, end ? 0 : Math.sign(z) * 0.41, a, m => { m.add('gel', F.disc(0.15, 0x9a8a63, 0.004), F.disc(0.13, 0xeae4d6, 0.012)); m.box('cloth', 0.07, 0.012, 0.17, RUST, 0, 0.022, 0); for (const k of [-0.19, 0.19]) m.box('metal', 0.012, 0.005, 0.19, BRASS, k, 0.004, 0); });
    });
    l.at(0, 0.757, 0, 0, m => { F.vase(m, 0.24, PINE); F.twigs(m, 0.22, 0.44, 11, true); }); for (const [x, h] of [[-1.25, 0.2], [-1.05, 0.3], [1.1, 0.26], [1.3, 0.16]]) { l.add('metal', F.pot(x, 0.757, 0, 0.045, 0.012, BRASS), F.wire([x, 0.76, 0], [x, 0.76 + h, 0], 0.007)); l.add('cloth', F.wire([x, 0.76 + h, 0], [x, 0.96 + h, 0], 0.011, 0xeae2d2)); }
    l.box('metal', 4.1, 0.03, 0.07, BRASS, 0, ceil - main - 0.04, 0); for (const [x, y, r] of [[-1.8, 2.25, 0.12], [-1.15, 2.55, 0.09], [-0.55, 2.2, 0.13], [0.1, 2.48, 0.1], [0.7, 2.25, 0.12], [1.25, 2.6, 0.09], [1.85, 2.3, 0.12]]) l.at(x, 0, 0, 0, m => F.globe(m, r, y, ceil - main - 0.05));
  });
  P.to(37.98, main, 32.9, -Q, l => { l.box('timber', 2.5, 0.56, 0.46, WALNUT, 0, 0.5, 0.25); l.box('gel', 2.54, 0.03, 0.49, 0x17161a, 0, 0.795, 0.25); for (let i = 0; i < 4; i++) l.box('timber', 0.6, 0.52, 0.016, 0x64462f, (i - 1.5) * 0.62, 0.5, 0.486); for (const s of [-1, 1]) l.at(s * 0.95, 0.81, 0.25, 0, m => F.tableLamp(m, 0.46, CREAM)); l.box('timber', 2.68, 1.7, 0.03, OAK, 0, 2.05, 0.016); l.card('sea', 2.6, 1.62, 0, 2.05, 0.034); l.at(-0.42, 0.81, 0.25, 0, m => F.vase(m, 0.3, RUST)); });
  P.to(PIANO.u - 1.05, main, PIANO.w, Q, F.piano);
  P.to(27, main, 20.6, 0, l => { l.box('gel', 0.38, 1, 0.38, CREAM, 0, 0.5, 0); l.add('metal', F.knot(1.29, BRASS)); });
}

function stairs(P) {
  const { u0, u1, w0 } = INNER, n = 26, high = beds - main, rise = high / n, run = (u1 - u0) / n, slope = Math.atan2(high, u1 - u0), long = Math.hypot(high, u1 - u0);
  for (let i = 0; i < n; i++) { const u = u0 + i * run, y = main + (i + 1) * rise; P.span('timber', u - 0.02, u + run + 0.03, y - 0.075, y, w0 + 0.04, 35.98, i % 2 ? OAK : 0xa17d5a); P.span('glow', u + 0.02, u + 0.045, y - 0.085, y - 0.076, w0 + 0.12, 35.9, GLOW); }
  P.box('metal', long, 0.05, 0.05, BRASS, (u0 + u1) / 2, main + high / 2 + rise + 0.98, -w0 - 0.01, 0, 0, slope); P.box('timber', long, 0.24, 0.04, WALNUT, (u0 + u1) / 2, main + high / 2 + 0.02, -w0 - 0.01, 0, 0, slope); for (let i = 0; i <= 32; i++) { const u = u0 + 0.1 + i * (u1 - u0 - 0.2) / 32, y = main + (u - u0) / (u1 - u0) * high; P.span('metal', u - 0.008, u + 0.008, y, y + rise + 0.98, w0, w0 + 0.016, BRONZE); }
  // wine under the steps
  P.span('timber', 30.7, 35.9, main, main + 0.12, 33.98, 34.42, WALNUT); P.span('timber', 30.7, 35.9, main + 2.12, main + 2.2, 33.98, 34.42, WALNUT); P.span('matte', 30.7, 35.9, main, main + 2.2, 34.42, 34.45, 0x3a2519); for (let i = 0; i < 4; i++) P.span('timber', 30.7 + i * 1.72, 30.74 + i * 1.72, main, main + 2.2, 33.98, 34.42, WALNUT);
  for (let r = 0; r < 8; r++) { const y = main + 0.24 + r * 0.235; P.span('timber', 30.7, 35.9, y - 0.05, y - 0.038, 34.02, 34.4, OAK); for (let i = 0; i < 42; i++) if ((i * 13 + r * 29) % 17 > 1) P.at(30.82 + i * 0.12, y, -34.18, 0, l => l.add('gel', F.bottle([0x22331f, 0x3b1518, 0x1d2a22, 0x5e5630, 0x2b1a14][(i * 3 + r) % 5]))); } P.span('glow', 30.8, 35.8, main + 2.09, main + 2.11, 34.03, 34.06, GLOW);
  P.to(23, main + 1.8, 35.98, 0, l => { l.box('timber', 1.38, 1.76, 0.03, 0x2a241f); l.card('ink', 1.3, 1.68, 0, 0, 0.018); });
  // the rail round the opening upstairs
  P.span('metal', u0, u1, beds + 1.0, beds + 1.05, w0 - 0.08, w0 - 0.03, BRASS); P.span('metal', u0 - 0.08, u0 - 0.03, beds + 1.0, beds + 1.05, w0 - 0.08, 35.7, BRASS); for (let u = u0; u <= u1; u += 0.375) P.span('metal', u - 0.008, u + 0.008, beds, beds + 1, w0 - 0.063, w0 - 0.047, BRONZE); for (let w = w0; w < 35.7; w += 0.38) P.span('metal', u0 - 0.063, u0 - 0.047, beds, beds + 1, w - 0.008, w + 0.008, BRONZE);
}

/** Sofa, two armchairs and a low table, in the light of the window. */
function lounge(P, u, w, a, b) {
  P.to(u, beds + 0.02, w, 0, l => l.card('rug', 5, 3.7, 0, 0.004, 0, [-Q, 0, 0])); P.to(u, beds, w + 1.35, 0, l => F.sofa(l, 3, 0xd8cfbd, [[-1, 0.48, a, 0.3], [1, 0.48, b, -0.28]])); for (const s of [-1, 1]) P.to(u + s * 1.1, beds, w - 1.5, Math.PI + s * 0.3, l => F.armchair(l, s > 0 ? a : 0xcfc4af));
  P.to(u, beds, w - 0.05, 0, l => { F.drum(l, 0.46, 0.36, CREAM, WALNUT); l.at(0.12, 0.36, 0, 0, m => { F.vase(m, 0.2, b); F.twigs(m, 0.18, 0.34, Math.round(u), true); }); }); P.to(u - 1.85, beds, w + 1.5, 0, l => F.floorLamp(l, 1.62));
}
function sleep(P, u, wide, a, b) {
  P.to(u, beds, 31.89, 0, l => { const n = Math.round(wide / 0.5); for (let i = 0; i < n; i++) l.box('timber', wide / n - 0.012, 3.25, 0.03, i % 2 ? 0x61432d : WALNUT, (i - (n - 1) / 2) * wide / n, 1.63, 0.018); const m = Math.round(wide * 0.66 / 0.42); for (let i = 0; i < m; i++) l.soft('cloth', 0.41, 1.1, 0.1, a, (i - (m - 1) / 2) * 0.42, 0.92, 0.08); l.box('glow', wide - 0.1, 0.014, 0.03, GLOW, 0, 3.22, 0.05); });
  P.to(u, beds + 0.02, 28.7, 0, l => l.card('soft', 5, 3.6, 0, 0.004, 0, [-Q, 0, 0])); P.to(u, beds, 30.75, 0, l => F.bed(l, a, b)); for (const s of [-1, 1]) P.to(u + s * 1.55, beds, 31.52, 0, l => { F.nightstand(l, WALNUT); l.at(0, 0.5, 0, 0, m => F.tableLamp(m, 0.36, b)); });
  P.to(u, beds, 29.05, 0, l => { l.soft('cloth', 1.5, 0.12, 0.44, b, 0, 0.42, 0); for (const x of [-0.65, 0.65]) for (const z of [-0.15, 0.15]) l.box('timber', 0.035, 0.36, 0.035, WALNUT, x, 0.18, z); });
}

function suites(P) {
  for (const [a, b, bed, x, y, art] of [[2.3, 13.9, 8, 0x8d9a8c, PINE, 'arches'], [14.1, 27.9, 21, 0xb98d6c, RUST, 'sun']]) {
    sleep(P, bed, 6, x, y); lounge(P, bed, 20.4, y, x);
    P.to(a + 0.014, beds, 27.4, Q, l => { l.box('timber', 8.4, 3.25, 0.58, WALNUT, 0, 1.63, 0.29); for (let i = 0; i < 12; i++) { l.box('timber', 0.688, 3.15, 0.02, i % 2 ? 0x64462f : 0x5f422c, (i - 5.5) * 0.7, 1.65, 0.588); l.box('metal', 0.014, 0.7, 0.02, BRASS, (i - 5.5) * 0.7 + (i % 2 ? -0.29 : 0.29), 1.2, 0.61); } });
    P.to(b - 0.014, beds, 20.4, -Q, l => { l.box('timber', 2.2, 0.045, 0.66, OAK, 0, 0.735, 0.34); for (const s of [-1, 1]) for (const z of [0.08, 0.6]) l.box('metal', 0.03, 0.72, 0.03, BRONZE, s * 1.04, 0.36, z); const wide = art === 'sun' ? 1.05 : 0.82; l.box('timber', wide + 0.07, 1.12, 0.03, OAK, 0, 1.78, 0.02); l.card(art, wide, 1.05, 0, 1.78, 0.037); l.at(-0.82, 0.758, 0.3, 0, m => F.tableLamp(m, 0.36, CREAM)); l.at(0, 0, 0.2, 0, m => F.books(m, 0.55, 1, 0.758, 0.3, 0.2, bed)); }); P.to(b - 0.98, beds, 20.4, Q - 0.35, l => F.chair(l, y));
    P.to(b - 0.75, beds, 17.4, 1, l => F.plant(l, 1.4, bed)); F.curtainAt(P, a + 0.05, a + 1.3, beds, 16.45, 3.2); F.curtainAt(P, b - 1.3, b - 0.05, beds, 16.45, 3.2);
  }
  // the main suite, with its dressing room behind slats and its bath by the window
  sleep(P, 35, 7.6, 0xa89a80, 0x7a4f38); lounge(P, 35, 21.9, PINE, RUST);
  P.to(28.125, beds, 23.4, Q, l => {
    l.box('timber', 12, 2.66, 0.03, 0x4a3223, 0, 1.33, 0.015); l.box('timber', 12, 0.1, 0.6, WALNUT, 0, 0.05, 0.3); l.box('timber', 12, 0.05, 0.6, WALNUT, 0, 2.66, 0.3); l.box('plain', 12, 0.6, 0.56, 0xe0d8c8, 0, 2.98, 0.28); for (let i = 0; i <= 12; i++) l.box('timber', 0.034, 2.66, 0.6, WALNUT, i - 6, 1.33, 0.3); l.box('glow', 11.8, 0.014, 0.03, GLOW, 0, 2.62, 0.56);
    for (let i = 0; i < 12; i++) {
      const x = i - 5.5; if (i % 3 === 1) { for (let r = 1; r < 7; r++) { l.box('timber', 0.95, 0.024, 0.55, WALNUT, x, 0.14 + r * 0.35, 0.3); l.soft('leather', 0.3, 0.17, 0.2, [0x7a3a2a, 0x2b3138, 0xb08f55, 0x59493c][(r + i) % 4], x + (r % 2 ? 0.2 : -0.18), 0.24 + r * 0.35, 0.3); } continue; }
      l.box('metal', 0.94, 0.02, 0.02, STEEL, x, 2.18, 0.3); for (let j = 0; j < 13; j++) { const s = ((j * 7 + i) % 4) / 3; l.soft('cloth', 0.045, 0.95 + 0.3 * s, 0.44, [0xd8cfbd, 0x2f3b46, 0x8a4a33, 0x9b8f7a, 0x33504c, 0xb9a88c, 0x1f2224][(j * 5 + i * 3) % 7], x - 0.42 + j * 0.07, 1.58 - 0.15 * s, 0.3); } for (let r = 0; r < 2; r++) l.box('timber', 0.94, 0.215, 0.58, 0x64462f, x, 0.21 + r * 0.225, 0.3);
    }
  });
  P.to(30.25, beds, 22.8, 0, l => { l.box('timber', 0.6, 0.84, 2.6, WALNUT, 0, 0.46, 0); l.box('gel', 0.64, 0.03, 2.64, CREAM, 0, 0.9, 0); l.card('white', 0.64, 2.64, 0, 0.918, 0, [-Q, 0, 0]); l.at(0, 0.917, 0, 0, m => { F.vase(m, 0.24, CREAM); F.twigs(m, 0.22, 0.38, 31, true); }); }); for (let i = 0; i < 30; i++) P.span('timber', 31.68, 31.8, beds, beds + 3.27, 19.3 + i * 0.24, 19.37 + i * 0.24, WALNUT);
  P.span('plain', 39.6, 39.72, beds, beds + 3.27, 22.2, 31.9, WALL); P.to(39.59, beds, 26, -Q, l => { l.box('timber', 1.9, 0.56, 0.36, WALNUT, 0, 0.42, 0.19); l.box('gel', 1.94, 0.024, 0.39, CREAM, 0, 0.712, 0.19); l.box('timber', 1.58, 1.58, 0.03, OAK, 0, 1.8, 0.02); l.card('sun', 1.5, 1.5, 0, 1.8, 0.037); l.at(-0.68, 0.725, 0.19, 0, m => F.tableLamp(m, 0.38, PINE)); });
  P.sheet('gel', 3.98, 15.7, 0xd6d0c4, 41.71, beds + 0.012, -24.05, [-Q, 0, 0]); for (let i = 0; i < 4; i++) P.to(41.71, beds + 0.016, 18.16 + i * 3.92, 0, l => l.card('white', 3.98, 3.92, 0, 0, 0, [-Q, 0, 0])); P.to(39.73, beds + 1.63, 25.95, Q, l => l.card('white', 7.5, 3.26, 0, 0, 0)); P.to(43.68, beds + 1.63, 23, -Q, l => l.card('white', 13.4, 3.26, 0, 0, 0)); P.to(41.7, beds + 1.63, 31.87, 0, l => l.card('black', 3.96, 3.26, 0, 0, 0)); for (const [u, a] of [[39.735, Q], [43.675, -Q]]) P.to(u, beds + 1.63, 30.8, a, l => l.card('black', 2.2, 3.26, 0, 0, 0));
  P.to(41, beds, 30.85, 0, l => l.add('metal', F.wire([0, 2.36, 0], [0, 3.27, 0], 0.012), F.pot(0, 2.33, 0, 0.18, 0.02, BRASS))); for (const u of [39.74, 42.2]) P.span('metal', u - 0.012, u + 0.012, beds, beds + 2.41, 29.688, 29.712, BRASS); P.span('metal', 39.74, 42.2, beds + 2.4, beds + 2.424, 29.688, 29.712, BRASS); P.span('clear', 39.74, 42.2, beds, beds + 2.4, 29.697, 29.703, 0xcfe0dc);
  P.to(43.67, beds, 26, -Q, l => { l.box('timber', 3.2, 0.32, 0.5, WALNUT, 0, 0.66, 0.27); l.box('gel', 3.26, 0.045, 0.56, CREAM, 0, 0.84, 0.28); l.box('chrome', 3, 1.3, 0.02, 0xc9cfce, 0, 1.75, 0.045); for (const y of [1.08, 2.42]) l.box('glow', 3, 0.02, 0.03, GLOW, 0, y, 0.05); for (const s of [-1, 1]) { l.add('gel', F.pot(s * 0.8, 0.863, 0.3, 0.2, 0.13, 0xebe6da)); l.add('metal', F.wire([s * 0.8, 1.16, 0.05], [s * 0.8, 1.16, 0.24], 0.012)); } for (let i = 0; i < 3; i++) l.soft('cloth', 0.34, 0.06, 0.24, 0xe6dfd1, 0, 0.9 + i * 0.06, 0.3); });
  P.to(41.6, beds, 17.8, 0, l => { l.add('gel', F.tub(0xebe6da)); l.add('water', F.pool(0x7fb8bc)); l.add('metal', F.wire([0.3, 0, 0.62], [0.3, 0.95, 0.62], 0.016), F.wire([0.3, 0.95, 0.62], [0.3, 0.93, 0.32], 0.014)); }); P.to(43.05, beds, 21.5, 2, l => F.plant(l, 1.6, 17));
  for (const [a, b] of [[28.2, 29.9], [34.9, 36.2], [38.8, 39.8]]) F.curtainAt(P, a, b, beds, 16.45, 3.2); P.to(18, beds, 35.68, 0, l => { l.box('timber', 2.3, 0.05, 0.36, OAK, 0, 0.76, 0.19); for (const s of [-1, 1]) l.box('timber', 0.05, 0.74, 0.34, OAK, s * 1.05, 0.37, 0.19); l.at(-0.7, 0.785, 0.19, 0, m => F.tableLamp(m, 0.4, RUST)); l.box('timber', 1.48, 0.95, 0.03, OAK, 0.2, 1.75, 0.016); l.card('sea', 1.42, 0.89, 0.2, 1.75, 0.034); });
}

function terraces(P) {
  for (const u of [10.5, 13, 15.5, 27.5, 30, 32.5, 35]) P.to(u, main, 17.4, 0, F.lounger); for (const u of [11.75, 29, 33.75]) P.to(u, main, 18, 0, l => F.drum(l, 0.24, 0.42, CREAM, 0x94683f)); P.to(6, main + 0.02, 12.4, 0, F.parasol); P.to(5.4, main + 0.02, 13.4, 0, F.lounger); P.to(6.7, main + 0.02, 13.4, 0, F.lounger);
  P.to(41.5, main + 0.012, 23, 0, l => { l.box('cloth', 4.6, 0.014, 6, 0x6f6757, 0, 0, 0); l.box('cloth', 4.3, 0.014, 5.7, 0x958a74, 0, 0.003, 0); }); for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i / 70); P.soft('matte', 0.13, 0.09, 0.11, [0x4a433d, 0x5d544b, 0x2f2b28][i % 3], 41.5 + Math.cos(a) * r * 1.15, main + 0.43, -23 + Math.sin(a) * r * 0.85, 0, i, 0); }
  P.to(41.5, main, 25.45, 0, l => F.sofa(l, 2.4, 0xb8ab93, [[-0.8, 0.45, RUST, 0.2], [0.8, 0.45, PINE, -0.2]])); P.to(41.5, main, 20.55, Math.PI, l => F.sofa(l, 2.4, 0xb8ab93, [[-0.8, 0.45, 0xd8cfbd, 0.2]]));
  P.to(41.4, main, 31.4, Q, l => {
    for (let i = 0; i < 7; i++) l.box('timber', 2.9, 0.035, 0.138, i % 2 ? 0x94683f : 0x8a6039, 0, 0.735, (i - 3) * 0.148); for (const s of [-1, 1]) l.box('timber', 0.09, 0.72, 0.86, 0x8a6039, s * 1.15, 0.36, 0); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { l.at((i - 1) * 0.92, 0, s * 0.86, s > 0 ? Math.PI : 0, m => F.chair(m, 0xc6baa3, 0x94683f)); l.at((i - 1) * 0.92, 0.755, s * 0.34, 0, m => m.add('gel', F.disc(0.13, 0xeae4d6, 0.01))); }
    l.at(0, 0.755, 0, 0, m => { F.vase(m, 0.2, RUST); F.twigs(m, 0.18, 0.4, 23, true); }); for (const x of [-0.8, 0, 0.8]) l.at(x, 0, 0, 0, m => F.globe(m, 0.11, 2.2, 3.95));
  });
  for (const [u, w, h] of [[18.9, 18.4, 0.52], [18.55, 18.1, 0.36], [25.1, 18.4, 0.52], [25.45, 18.1, 0.36]]) P.to(u, main, w, 0, l => { for (const a of [-1, 1]) for (const b of [-1, 1]) l.box('metal', 0.016, h, 0.016, BLACK, a * 0.11, h / 2, b * 0.11); l.box('metal', 0.25, 0.02, 0.25, BLACK, 0, h, 0); l.add('glow', F.pot(0, 0.02, 0, 0.045, h * 0.45, GLOW)); }); for (const [u, w] of [[17.4, 18.3], [26.6, 18.3], [44, 35.4], [39.2, 35.4]]) P.to(u, main, w, u, l => F.plant(l, 1.5, u, 0x4a443d));
  for (const u of [12, 20, 28, 36]) P.to(u, garden, 4.2, 0, l => { l.add('plain', F.pot(0, 0, 0, 0.42, 0.62, 0xb79a7c)); l.add('matte', F.disc(0.38, 0x3a2f24, 0.62)); });
  // the bottom of the pool again, a hair higher: this one is lit at night
  P.sheet('plain', POOL.u1 - POOL.steps, POOL.w1 - POOL.w0, 0x5fb0b4, (POOL.steps + POOL.u1) / 2, POOL.floor + 0.01, -(POOL.w0 + POOL.w1) / 2, [-Q, 0, 0]);
}

/** A picture of streaks, for falling water and for flames. */
function streaks(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
function cascade() {
  const map = streaks(256, 256, g => { for (let i = 0; i < 420; i++) { const x = hash(i, 1) * 256, y = hash(i, 2) * 256, l = 30 + i * 37 % 90; g.fillStyle = `rgba(255,255,255,${0.06 + 0.2 * ((i * 7) % 10) / 10})`; for (const d of [0, -256]) g.fillRect(x, y + d, 1 + i % 3, l); } });
  const u = POOL.u1 - POOL.u0, h = POOL.water - POND.water, g = new THREE.PlaneGeometry(u, h).translate((POOL.u0 + POOL.u1) / 2, POND.water + h / 2, -9.95), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: 0xcfe9ec, transparent: true, depthWrite: false, roughness: 0.25, emissive: 0x4fc0cc, emissiveMap: map })); map.repeat.set(u / 3, h / 3);
  return { m, move: (dt, night) => { map.offset.y = (map.offset.y + dt * 0.5) % 1; m.material.emissiveIntensity = 0.04 + night * 0.3; } };
}
function flames() {
  const map = streaks(64, 128, g => { for (let i = 0; i < 26; i++) { const a = g.createRadialGradient(32, 96 - i * 3, 0, 32, 96 - i * 3, 25 - i * 0.86); a.addColorStop(0, `rgba(255,${190 - i * 5},${90 - i * 3},.16)`); a.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 128); } }), G = [];
  const tongue = (u, y, w, a, h, t) => { const g = new THREE.PlaneGeometry(a, h, 1, 5).translate(0, h / 2, 0).rotateY(t).translate(u, y, -w); g.setAttribute('aFlame', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => i % 2 ? y : G.length * 2.4), 2)); G.push(g.toNonIndexed()); };
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.75 * Math.sqrt(i / 9); tongue(41.5 + Math.cos(a) * r, main + 0.42, 23 + Math.sin(a) * r * 0.7, 0.62, 0.95 - r * 0.6, i * 1.1); } for (let i = 0; i < 12; i++) tongue(6.22 + (i % 2) * 0.06, main + 0.55, 23.2 + i * 0.33, 0.42, 0.42 + (i % 3) * 0.05, Q + (i % 3 - 1) * 0.3);
  const time = { value: 0 }, mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { s.uniforms.uFlame = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFlame; uniform float uFlame;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat lick = transformed.y - aFlame.y; transformed.y = aFlame.y + lick * (.78 + .24 * sin(uFlame * 8.7 + aFlame.x * 3.) + .12 * sin(uFlame * 21. + aFlame.x * 7.)); transformed.xz += lick * .2 * vec2(sin(uFlame * 5.3 + aFlame.x + lick * 6.), cos(uFlame * 4.1 + aFlame.x * 2. + lick * 5.));'); }; mat.customProgramCacheKey = () => 'villa-flames';
  const m = new THREE.Mesh(merge(G), mat); m.renderOrder = 2; return { m, move: (dt, night) => { time.value = (time.value + dt) % 600; mat.color.setScalar(0.75 + night * 0.9); } };
}

/** Builds it all, some of it each frame. Resolves with { root, update(dt), dispose() }. */
export async function furnish(rest) {
  const P = new F.Pile(); for (const f of [shell, hall, stairs, suites, terraces]) { f(P); await rest(); }
  // No light bounces in this town, so a ceiling would be as dark as a cave. These take the light of the sky instead: their normals look up. Right under the roof they turn from the sun as well, for the shadow of the roof begins only a metre below it.
  for (const g of P.parts.ceiling) { const n = g.attributes.normal, attic = g.attributes.position.getY(0) > beds; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, attic ? 0.62 : 1, attic ? -0.785 : 0); P.add(attic ? 'matte' : 'plain', g); } delete P.parts.ceiling;
  const art = decal(merge(P.cards), 1024, 1024, picture, { rough: 0.42, glow: 0.42 });
  const c = pack(await compile({ meta: { id: 'vila_lorda_rooms' }, build: () => ({ joints: { house: { rot: [0, TURN, 0], parts: P.parts, extra: [art] } } }) }, 0, rest));
  for (const { slot, geo } of c.list) if (slot === 'uber') { const A = geo.attributes.aM, V = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < V.count; i++) { if (A.getZ(i) > 0.5 || A.getW(i) > 0.9) continue; const y = V.getY(i), w = -V.getZ(i); A.setZ(i, y < POOL.water && w > POOL.w0 && w < POOL.w1 && y > POOL.floor - 0.1 ? 0.15 : lit(V.getX(i), y, w, N.getX(i), N.getY(i), N.getZ(i))); if (i % 60000 === 59999) await rest(); } }
  const root = whole(single(c)), house = root.J.house, [x, z] = toWorld(...CORNER), moving = [cascade(), flames()]; root.name = 'Vil·la Lorda'; root.position.set(x, 0, z); house.position.set(ORIGIN[0] - x, RISE, ORIGIN[1] - z);
  for (const { m } of moving) { m.castShadow = false; house.add(m); } root.updateMatrixWorld(true);
  return {
    root, triangles: c.list.reduce((t, q) => t + q.geo.attributes.position.count / 3, 0),
    update(dt) { for (const q of moving) q.move(dt, U.uNight.value); },
    dispose() { root.removeFromParent(); root.traverse(o => o.geometry?.dispose()); for (const m of [art.mat, ...moving.map(q => q.m.material)]) { m.map?.dispose(); m.dispose(); } }, // the other materials belong to the town
  };
}
