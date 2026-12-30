// The furniture of Vil·la Lorda, made of simple shapes. Every piece stands at the origin with its back to -z; src/villa/rooms.js puts it in its place.
import { Euler, Matrix4, OctahedronGeometry, PlaneGeometry, TorusGeometry, TorusKnotGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, cyl, lathe, paint, rod } from '../shapes.js';
import { hash } from '../data.js';

export const WALNUT = 0x5a3d2a, OAK = 0xa9835e, BRASS = 0xb08a4e, BRONZE = 0x4f3c29, CREAM = 0xe6dfd1, STEEL = 0xa9adae, BLACK = 0x1b1a1c, SAND = 0xd8cfbd, RUST = 0xa9643f, PINE = 0x2f5a55;
const GLOW = 0xf6c890, LEAF = [0x3d5f2c, 0x4a6f33, 0x34552a], SPINES = [0x7a3a2a, 0x2f4a55, 0xd8cfbd, 0x8a7a5c, 0x31493a, 0xb08f55, 0x54382c, 0xc8bca4];

/** Where each picture lies in the one sheet of 1024 by 1024: x, y, width, height. src/villa/picture.js paints it. */
export const ART = { white: [0, 0, 512, 360], black: [512, 0, 512, 360], rug: [0, 360, 480, 356], soft: [480, 360, 256, 184], sea: [736, 360, 288, 180], sun: [736, 540, 180, 180], arches: [480, 544, 150, 192], ink: [630, 544, 106, 137], keys: [0, 720, 400, 48] };

/** Collects shapes by finish, in a frame that moves along. */
export class Pile {
  constructor() { this.parts = {}; this.cards = []; this.m = new Matrix4(); }
  /** Puts what f builds at a place, turned by a about the upright axis. */
  at(x, y, z, a, f) { const was = this.m; this.m = was.clone().multiply(new Matrix4().makeRotationY(a).setPosition(x, y, z)); f(this); this.m = was; }
  /** The same in the frame of the house: w runs uphill. */
  to(u, y, w, a, f) { this.at(u, y, -w, a, f); }
  add(slot, ...L) { for (const g of L.flat()) (this.parts[slot] ??= []).push(g.applyMatrix4(this.m)); }
  box(slot, w, h, d, hex, x = 0, y = 0, z = 0, ...r) { this.add(slot, box(w, h, d, hex, x, y, z, ...r)); }
  /** A box by its edges, in the frame of the house. */
  span(slot, u0, u1, y0, y1, w0, w1, hex) { this.box(slot, u1 - u0, y1 - y0, w1 - w0, hex, (u0 + u1) / 2, (y0 + y1) / 2, -(w0 + w1) / 2); }
  /** Upholstery: a box without hard edges. */
  soft(slot, w, h, d, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.add(slot, paint(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.3), hex, x, y, z, rx, ry, rz)); }
  /** A sheet in squares of about step metres, so that the light of the lamps can fall off along it. It faces +z, turned by r. */
  sheet(slot, w, h, hex, x, y, z, r = [0, 0, 0], step = 0.9) { this.add(slot, paint(new PlaneGeometry(w, h, Math.max(1, Math.round(w / step)), Math.max(1, Math.round(h / step))), hex, x, y, z, ...r)); }
  /** A piece of the shared picture. */
  card(name, w, h, x, y, z, r = [0, 0, 0]) {
    const g = new PlaneGeometry(w, h, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), [a, b, c, d] = ART[name], uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + 2 + uv.getX(i) * (c - 4)) / 1024, 1 - (b + 2 + (1 - uv.getY(i)) * (d - 4)) / 1024);
    this.cards.push(g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...r)).setPosition(x, y, z)).applyMatrix4(this.m).toNonIndexed());
  }
}

/** Legs in the four corners. */
const legs = (p, a, b, h, r, hex, slot = 'timber') => { for (const x of [-a, a]) for (const z of [-b, b]) p.add(slot, rod([x * 0.95, 0, z * 0.95], [x, h, z], r * 0.8, hex, r, 7)); };

// ---- to sit and lie on
/** wide metres of sofa; pillows: [x, size, colour, tilt]. */
export function sofa(p, wide, hex, pillows = []) {
  const n = Math.max(2, Math.round((wide - 0.4) / 0.9)), a = (wide - 0.44) / n;
  p.box('timber', wide - 0.12, 0.05, 0.82, WALNUT, 0, 0.075, 0); p.soft('cloth', wide, 0.22, 0.98, hex, 0, 0.2, 0); p.soft('cloth', wide, 0.6, 0.22, hex, 0, 0.42, -0.4); for (const s of [-1, 1]) p.soft('cloth', 0.22, 0.44, 0.98, hex, s * (wide / 2 - 0.11), 0.36, 0);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * a; p.soft('cloth', a - 0.012, 0.17, 0.74, hex, x, 0.385, 0.11); p.soft('cloth', a - 0.02, 0.42, 0.18, hex, x, 0.65, -0.24, -0.17); }
  for (const [x, s, c, t] of pillows) p.soft('cloth', s, s, 0.15, c, x, 0.45 + s / 2, -0.04, -0.32, t * 0.5, t);
}
export function armchair(p, hex) {
  legs(p, 0.31, 0.3, 0.24, 0.02, WALNUT); p.soft('cloth', 0.74, 0.14, 0.72, hex, 0, 0.27, 0); p.soft('cloth', 0.56, 0.14, 0.62, hex, 0, 0.38, 0.05); p.soft('cloth', 0.7, 0.58, 0.14, hex, 0, 0.62, -0.31, -0.2); for (const s of [-1, 1]) p.soft('cloth', 0.09, 0.32, 0.7, hex, s * 0.35, 0.45, 0);
}
export function chair(p, hex, wood = WALNUT) {
  legs(p, 0.2, 0.2, 0.42, 0.016, wood); p.box('timber', 0.45, 0.035, 0.45, wood, 0, 0.425, 0); p.soft('cloth', 0.45, 0.06, 0.45, hex, 0, 0.465, 0.01); for (const x of [-0.19, 0.19]) p.add('timber', rod([x, 0.42, -0.2], [x, 0.84, -0.27], 0.015, wood, 0.012, 6)); p.soft('cloth', 0.45, 0.25, 0.05, hex, 0, 0.73, -0.24, -0.15);
}
export function stool(p, hex) {
  legs(p, 0.19, 0.18, 0.62, 0.015, WALNUT); for (const z of [-0.18, 0.18]) p.box('metal', 0.36, 0.012, 0.012, BRASS, 0, 0.24, z); p.soft('cloth', 0.44, 0.08, 0.42, hex, 0, 0.66, 0); p.soft('cloth', 0.44, 0.2, 0.05, hex, 0, 0.84, -0.2, -0.12); for (const x of [-0.17, 0.17]) p.add('timber', rod([x, 0.62, -0.17], [x, 0.8, -0.2], 0.012, WALNUT, 0.012, 5));
}
/** Head at -z against the wall. a: the throw, b: the cushions. */
export function bed(p, a, b) {
  p.box('timber', 2.02, 0.12, 2.12, WALNUT, 0, 0.17, 0); p.box('timber', 1.8, 0.11, 1.9, 0x2a1d14, 0, 0.055, 0); p.soft('cloth', 1.94, 0.26, 2.06, 0xe9e3d7, 0, 0.36, 0); p.soft('cloth', 2.06, 0.13, 1.5, 0xe2dacb, 0, 0.5, 0.3); p.soft('cloth', 2.08, 0.1, 0.56, a, 0, 0.54, 0.62); p.soft('cloth', 2.05, 0.08, 0.22, 0xf0ebe1, 0, 0.56, -0.38);
  for (const s of [-1, 1]) { p.soft('cloth', 0.78, 0.46, 0.17, 0xefe9de, s * 0.48, 0.7, -0.8, -0.35); p.soft('cloth', 0.66, 0.4, 0.15, 0xdcd3c2, s * 0.46, 0.68, -0.62, -0.45); } p.soft('cloth', 0.6, 0.32, 0.13, b, 0, 0.67, -0.48, -0.5);
}
export function lounger(p) {
  legs(p, 0.3, 0.72, 0.24, 0.025, 0x94683f); for (const x of [-0.33, 0.33]) p.box('timber', 0.05, 0.06, 1.95, 0x94683f, x, 0.26, 0.05); for (let i = 0; i < 7; i++) p.box('timber', 0.62, 0.02, 0.07, 0x8a6039, 0, 0.27, -0.75 + i * 0.27);
  p.soft('cloth', 0.62, 0.09, 1.28, 0xece6da, 0, 0.335, 0.36); p.soft('cloth', 0.62, 0.09, 0.78, 0xece6da, 0, 0.5, -0.6, 0.5); p.soft('cloth', 0.48, 0.09, 0.2, SAND, 0, 0.7, -0.76, 0.5);
}
export function parasol(p) {
  p.add('matte', cyl(0.3, 0.32, 0.08, 0x8d8679, 18, 0, 0.04, 0)); p.add('metal', rod([0, 0, 0], [0, 2.62, 0], 0.028, BRONZE, 0.022, 9)); const n = 8, r = 1.55;
  for (let i = 0; i < n; i++) { const g = new PlaneGeometry(1, 1, 1, 3), q = g.attributes.position, a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; for (let j = 0; j < q.count; j++) { const t = 0.5 - q.getY(j), c = q.getX(j) < 0 ? b : a; q.setXYZ(j, Math.cos(c) * r * t, 2.62 - 0.5 * t ** 1.35, Math.sin(c) * r * t); } g.computeVertexNormals(); const back = g.clone(), ix = back.index.array; for (let j = 0; j < ix.length; j += 3) [ix[j], ix[j + 1]] = [ix[j + 1], ix[j]]; back.computeVertexNormals(); p.add('cloth', paint(g, 0xe9e2d3), paint(back, 0xcfc6b4)); p.add('metal', rod([0, 2.52, 0], [Math.cos(a) * r, 2.1, Math.sin(a) * r], 0.008, BRONZE, 0.008, 4)); }
}

// ---- tables and what stands on them
export const drum = (p, r, h, top, body) => { p.add('timber', cyl(r * 0.52, r * 0.6, h - 0.03, body, 24, 0, (h - 0.03) / 2, 0)); p.add('gel', cyl(r, r, 0.035, top, 32, 0, h - 0.0175, 0)); };
export const nightstand = (p, hex) => { p.box('timber', 0.52, 0.34, 0.42, hex, 0, 0.32, 0); p.box('gel', 0.54, 0.02, 0.44, CREAM, 0, 0.49, 0); for (const y of [0.24, 0.4]) { p.box('timber', 0.49, 0.145, 0.012, 0x64462f, 0, y, 0.213); p.box('metal', 0.14, 0.012, 0.014, BRASS, 0, y + 0.04, 0.225); } };
export const vase = (p, h, hex) => p.add('gel', lathe([[0.001, 0], [h * 0.2, 0], [h * 0.34, h * 0.3], [h * 0.31, h * 0.55], [h * 0.13, h * 0.82], [h * 0.16, h], [h * 0.12, h * 0.99], [h * 0.1, h * 0.85]], hex, 16));
/** Dry twigs with buds, or green ones, out of a vase whose mouth is y high. */
export function twigs(p, y, h, seed, green) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + seed, r = h * (0.18 + 0.3 * hash(i, seed)), x = Math.cos(a) * r, z = Math.sin(a) * r, t = y + h * (0.7 + 0.3 * hash(i, seed + 1)); p.add('leaf', rod([0, y - 0.05, 0], [x, t, z], 0.005, green ? 0x4b5a2c : 0x5b4633, 0.003, 4));
    for (let j = 0; j < 5; j++) { const f = 0.45 + j * 0.14, g = new OctahedronGeometry(green ? 0.04 : 0.02, 0); if (green) g.scale(1.1, 0.35, 0.8); p.add('leaf', paint(g, green ? LEAF[(i + j) % 3] : [0xd9cdb8, 0xc9a98a, 0xe6dccb][(i + j) % 3], x * f + (hash(i, j) - 0.5) * 0.07, y - 0.05 + (t - y + 0.05) * f, z * f + (hash(j, i) - 0.5) * 0.07, hash(i, j + 9), hash(j, i + 4) * 6, 0)); }
  }
}
export function plant(p, h, seed, pot = 0xcfc6b4) {
  p.add('plain', lathe([[0.001, 0], [0.19, 0], [0.25, 0.4], [0.27, 0.42], [0.23, 0.42], [0.22, 0.37]], pot, 20)); p.add('matte', cyl(0.22, 0.22, 0.01, 0x2f261d, 18, 0, 0.37, 0));
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4 + seed, t = h * (0.35 + 0.65 * hash(i, seed)) * 0.62, r = 0.08 + 0.2 * hash(i, seed + 4), end = [Math.cos(a) * r, 0.4 + t, Math.sin(a) * r], L = h * 0.42, g = new PlaneGeometry(0.17 + 0.07 * hash(i, 3), L, 2, 5), q = g.attributes.position; p.add('leaf', rod([0, 0.38, 0], end, 0.011, 0x4b6330, 0.008, 5));
    for (let j = 0; j < q.count; j++) { const v = q.getY(j) / L + 0.5, x = q.getX(j) * Math.sin(Math.PI * (0.1 + 0.89 * v)) ** 0.7; q.setXYZ(j, x, L * v * (1 - 0.35 * v), L * 0.75 * v * v + Math.abs(x) * 0.4); } g.computeVertexNormals(); p.at(...end, Math.PI / 2 - a, l => l.add('leaf', paint(g, LEAF[i % 3])));
  }
}
/** A row of books, vases and gaps from x0 to x1, on a shelf at y; tall: room above it. */
export function books(p, x0, x1, y, tall, deep, seed) {
  let x = x0, i = 0; while (x < x1 - 0.05) {
    i++; const k = hash(i, seed); if (k > 0.93) { x += 0.12; if (x < x1 - 0.14) p.at(x, y, 0, 0, l => vase(l, tall * 0.45, [CREAM, RUST, PINE][i % 3])); x += 0.16; continue; }
    const w = 0.022 + 0.03 * hash(i, seed + 2), h = tall * (0.52 + 0.3 * hash(i, seed + 5)); p.box('matte', w - 0.002, h, deep * 0.62, SPINES[Math.floor(hash(i, seed + 8) * 8)], x + w / 2, y + h / 2, 0.02); x += w;
  }
}

// ---- lamps
const shade = (p, r, h, y) => p.add('glow', cyl(r * 0.72, r, h, GLOW, 20, 0, y + h / 2, 0));
export const tableLamp = (p, h, hex) => { p.add('gel', lathe([[0.001, 0], [h * 0.16, 0], [h * 0.24, h * 0.2], [h * 0.17, h * 0.42], [h * 0.04, h * 0.5], [0.001, h * 0.5]], hex, 14)); shade(p, h * 0.36, h * 0.48, h * 0.52); };
export const floorLamp = (p, h) => { p.add('metal', cyl(0.15, 0.16, 0.025, BRASS, 20, 0, 0.0125, 0), rod([0, 0, 0], [0, h - 0.2, 0], 0.011, BRASS, 0.011, 7)); shade(p, 0.22, 0.32, h - 0.32); };
/** A ball of milk glass at height y, hanging from top. */
export const globe = (p, r, y, top) => { p.add('metal', rod([0, y, 0], [0, top, 0], 0.004, BRONZE, 0.004, 4), cyl(r * 0.24, r * 0.3, r * 0.3, BRASS, 10, 0, y + r, 0)); const n = 9, L = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; L.push([Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r]); } p.add('glow', lathe(L, GLOW, 16, 0, y, 0)); };

export function curtain(p, a, b, h) {
  const n = Math.round((b - a) / 0.045), g = new PlaneGeometry(b - a, h - 0.08, n, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin((q.getX(i) + 9) * 34) * 0.05); g.computeVertexNormals(); const back = g.clone(), ix = back.index.array; for (let j = 0; j < ix.length; j += 3) [ix[j], ix[j + 1]] = [ix[j + 1], ix[j]]; back.computeVertexNormals();
  for (const s of [g, back]) p.add('cloth', paint(s, 0xdcd3c2, (a + b) / 2, h / 2, 0)); p.box('metal', b - a + 0.1, 0.03, 0.03, BRONZE, (a + b) / 2, h - 0.02, 0);
}
/** A grand piano, keys towards +z, with its stool where the player sits: 1.05 m in front of the origin. */
export function piano(p) {
  const L = [[-0.75, 0.42], [0.75, 0.42], [0.75, -0.35], [0.6, -0.8], [0.32, -1.1], [0.2, -1.5], [-0.1, -1.72], [-0.5, -1.66], [-0.75, -1.4]], side = (y0, y1) => L.map((a, i) => { const b = L[(i + 1) % L.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return box(n + 0.02, y1 - y0, 0.04, 0x101012, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])); });
  p.add('gel', side(0.66, 0.98)); const fan = (y, hex, t = 0) => { for (let i = 1; i < L.length - 1; i++) for (const o of [[0, i, i + 1], [0, i + 1, i]]) { const g = new PlaneGeometry(1, 1).toNonIndexed(), q = g.attributes.position, T = [...o, ...o]; for (let j = 0; j < 6; j++) { const [x, z] = L[T[j]]; q.setXYZ(j, -0.75 + (x + 0.75) * Math.cos(t), y + (x + 0.75) * Math.sin(t), z); } g.computeVertexNormals(); p.add('gel', paint(g, hex)); } };
  fan(0.68, 0x101012); fan(0.9, 0x6b4a24); fan(1.0, 0x131315, 0.62); p.add('timber', rod([0.62, 0.95, -0.5], [0.4, 1.78, -0.5], 0.012, 0x101012, 0.012, 5)); // lid up, on its stick
  p.box('gel', 1.5, 0.05, 0.3, 0x101012, 0, 0.69, 0.55); p.card('keys', 1.36, 0.16, 0, 0.722, 0.58, [-Math.PI / 2, 0, 0]); for (const s of [-1, 1]) p.box('gel', 0.07, 0.13, 0.3, 0x101012, s * 0.715, 0.75, 0.55); p.box('gel', 0.7, 0.24, 0.02, 0x131315, 0, 1.12, 0.3, -0.25);
  for (const [x, z] of [[-0.6, 0.3], [0.6, 0.3], [-0.25, -1.4]]) p.add('gel', rod([x, 0, z], [x, 0.68, z], 0.035, 0x101012, 0.055, 9)); p.box('metal', 0.2, 0.02, 0.1, BRASS, 0, 0.06, 0.2);
  p.at(0, 0, 1.05, 0, l => { legs(l, 0.3, 0.13, 0.4, 0.022, 0x131315); l.soft('leather', 0.72, 0.09, 0.36, 0x1a1a1c, 0, 0.44, 0); });
}

// ---- small things that several rooms use
export const ring = (r, t, hex, y, tilt) => paint(new TorusGeometry(r, t, 5, 36), hex, 0, y, 0, Math.PI / 2 + tilt);
export const wire = (a, b, r = 0.004, hex = BRASS) => rod(a, b, r, hex, r, r > 0.01 ? 7 : 4);
export const pot = (x, y, z, r, h, hex) => cyl(r, r * 0.94, h, hex, 22, x, y + h / 2, z);
export const disc = (r, hex, y) => cyl(r, r * 0.9, 0.012, hex, 16, 0, y, 0);
export const bottle = hex => cyl(0.036, 0.036, 0.26, hex, 6, 0, 0, 0, Math.PI / 2);
export const tub = hex => { const g = lathe([[0.001, 0], [0.3, 0], [0.36, 0.06], [0.43, 0.4], [0.47, 0.57], [0.465, 0.59], [0.445, 0.585], [0.4, 0.44], [0.3, 0.15], [0.001, 0.12]], hex, 36); g.scale(2.05, 1, 1); g.computeVertexNormals(); return g; };
export const pool = hex => paint(new PlaneGeometry(1.6, 0.74), hex, 0, 0.45, 0, -Math.PI / 2);
export const knot = (y, hex) => paint(new TorusKnotGeometry(0.17, 0.036, 64, 7, 2, 3), hex, 0, y, 0);
/** A curtain at depth w of the house. */
export const curtainAt = (P, a, b, y, w, h) => P.at(0, y, -w, 0, l => curtain(l, a, b, h));
