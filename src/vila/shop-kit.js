// What the shops of Vilafranca are put together from (src/vila/shops.js): the shell of a room with its door and window, shelves, counters, a till, lamps, lettering, and the small shapes their goods are made of.
// Everything stands in the frame of its room: x to the right of whoever comes in, y up, -z the way in. What stands against a wall is drawn facing +z and turned with s.at(x, y, z, yaw): yaw LEFT stands at the left wall, RIGHT at the right one.
import * as THREE from 'three';
import { Sheet, hang } from '../transit/kit/signs.js';
import { face, turn } from './room.js';
export { face, turn, hang };
export const PI = Math.PI, LEFT = -PI / 2, RIGHT = PI / 2, SERIF = 'Georgia, "Times New Roman", serif', HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, lerp = (a, b, t) => a + (b - a) * t;
const C = new THREE.Color();
/** A colour as one writes it, for s.dye: goods are made of white stuff and dyed. */
export const ink = (c, k = 1) => { C.set(c); return [C.r * k, C.g * k, C.b * k]; };
/** The white stuffs that are dyed: matt, silk, shining, metal. */
export const stuffs = F => ({ dull: F.add({ kind: 'plain', color: '#ffffff', gloss: .06 }), silk: F.add({ kind: 'plain', color: '#ffffff', gloss: .4 }), shine: F.add({ kind: 'plain', color: '#ffffff', gloss: .85 }), metal: F.add({ kind: 'metal', color: '#ffffff', gloss: .75 }) });

// ---- small shapes
/** Joins rows of points to a sheet whose front is where its normals point. */
function weave(s, rows) { const N = s.n, P = s.p, n = rows[0].length, tri = (a, b, c) => { const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [p, q, r] = [v(a), v(b), v(c)], u = q.map((x, k) => x - p[k]), w = r.map((x, k) => x - p[k]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return m[0] * N[a * 3] + m[1] * N[a * 3 + 1] + m[2] * N[a * 3 + 2]; }, i = rows.length >> 1, out = tri(rows[i - 1][0], rows[i - 1][1], rows[i][1]) + tri(rows[i - 1][0], rows[i][1], rows[i][0]) > 0; for (let k = 1; k < rows.length; k++) for (let j = 1; j < n; j++) { const [a, b, c, d] = [rows[k - 1][j - 1], rows[k - 1][j], rows[k][j], rows[k][j - 1]]; out ? s.i.push(a, b, c, a, c, d) : s.i.push(a, c, b, a, d, c); } return s; }
/** s.thin: goods far behind a shop window need fewer corners. */
const few = (s, n, least) => s.thin ? Math.max(least, Math.round(n * s.thin)) : n;
/** Something round: middle, half its size each way. low: where it is cut off below (-1 a whole ball, 0 half of one). */
export function blob(s, [x, y, z], [a, b, c], f, { n = 10, m = 6, low = -1, yaw = 0 } = {}) {
  n = few(s, n, 5); m = few(s, m, 2);
  const cs = Math.cos(yaw), sn = Math.sin(yaw), t0 = Math.acos(low), rows = []; for (let i = 0; i <= m; i++) { const t = t0 * (1 - i / m), h = Math.cos(t), r = Math.max(Math.sin(t), 1e-4), row = []; for (let j = 0; j <= n; j++) { const g = j / n * 2 * PI, u = Math.cos(g) * r, v = Math.sin(g) * r, l = Math.hypot(u / a, h / b, v / c), nx = u / a / l, nz = v / c / l; row.push(s.point([x + u * a * cs - v * c * sn, y + h * b, z + u * a * sn + v * c * cs], [nx * cs - nz * sn, h / b / l, nx * sn + nz * cs], j / n, i / m, f, 1)); } rows.push(row); } return weave(s, rows);
}
/** Something long and round along points P; r(t): half its thickness, a number or [across, up]. */
export function worm(s, P, r, f, { n = 8, caps = true } = {}) {
  n = few(s, n, 4); if (s.thin && P.length > 6) { const w = Math.max(4, Math.round((P.length - 1) * s.thin)), O = P; P = Array.from({ length: w + 1 }, (_, i) => O[Math.round(i / w * (O.length - 1))]); }
  const m = P.length, T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), rows = [], ends = [];
  for (let i = 0; i < m; i++) { const q = typeof r === 'function' ? r(i / (m - 1)) : r, [rx, ry] = Array.isArray(q) ? q : [q, q], a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], row = [], rim = []; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); X.crossVectors(up, T); if (X.lengthSq() < .01) X.set(1, 0, 0); X.normalize(); Y.crossVectors(T, X); for (let j = 0; j <= n; j++) { const g = j / n * 2 * PI, c = Math.cos(g), d = Math.sin(g), l = Math.hypot(c / rx, d / ry), nx = c / rx / l, ny = d / ry / l, p = ['x', 'y', 'z'].map((k, e) => P[i][e] + X[k] * c * rx + Y[k] * d * ry); rim.push(p); row.push(s.point(p, ['x', 'y', 'z'].map(k => X[k] * nx + Y[k] * ny), i * .05, j / n * .1, f, 1)); } rows.push(row); if (caps && (!i || i === m - 1)) ends.push([rim, T.clone().multiplyScalar(i ? 1 : -1).toArray()]); }
  weave(s, rows); for (const [rim, nn] of ends) { const c = rim.slice(0, n).reduce((o, p) => o.map((v, k) => v + p[k] / n), [0, 0, 0]), id = [Array(n + 1).fill(0).map(() => s.point(c, nn, 0, 0, f, 1)), rim.map(p => s.point(p, nn, 0, 0, f, 1))]; weave(s, id); } return s;
}
/** An upright ring or a hoop: middle, radius, thickness; axis 'x', 'y' or 'z'. */
export const hoop = (s, [x, y, z], R, r, f, axis = 'z', n = 28, k = 6) => { const P = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI, u = Math.cos(a) * R, v = Math.sin(a) * R; return axis === 'x' ? [x, y + u, z + v] : axis === 'y' ? [x + u, y, z + v] : [x + u, y + v, z]; }); return worm(s, P, r, f, { n: k, caps: false }); };
/** A box with its foot at x, y, z: w wide, h high, d deep, turned by yaw. */
export const crate = (s, x, y, z, w, h, d, f, yaw = 0, skip = 'y') => yaw ? s.at(x, y, z, yaw, q => q.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, f, skip)) : s.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, f, skip);

// ---- the shell
/** o: { x: [left, right], deep, high, door: { w, h }, window: [x0, x1, sill, top], f: { floor, wall, dado, trim, ceil, frame }, dado: its height, cornice }. Draws the room and says where one walks. */
export function shell(S, light, o) {
  const [X0, X1] = o.x, D = o.deep, H = o.high, dw = (o.door?.w || 1.1) / 2, dh = o.door?.h || 2.25, [w0, w1, sill, top] = o.window, f = o.f, mid = [(X0 + X1) / 2, H / 2, -D / 2], F = S.floors;
  S.room(light, s => {
    s.floor(X0, -D, X1, 0, 0, f.floor); s.ceil(X0, -D, X1, 0, H, f.ceil);
    const wall = (a, b, y0, y1, fin) => face(s, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], mid, fin), run = [[[X0, 0], [X0, -D], 1, 0], [[X1, 0], [X1, -D], -1, 0], [[X0, -D], [X1, -D], 0, 1]];
    for (const [a, b, nx, nz] of run) { wall(a, b, 0, H, f.wall); const strip = (y0, y1, d, fin) => s.box(Math.min(a[0], b[0]) + Math.min(0, nx * d), y0, Math.min(a[1], b[1]) + Math.min(0, nz * d), Math.max(a[0], b[0]) + Math.max(0, nx * d), y1, Math.max(a[1], b[1]) + Math.max(0, nz * d), fin, 'y'); if (o.dado) { strip(0, o.dado, .025, f.dado); strip(o.dado, o.dado + .05, .045, f.trim); } strip(0, .11, .035, f.trim); if (o.cornice !== 0) { strip(H - .09, H, .1, f.ceil); strip(H - .15, H - .09, .05, f.ceil); } }
    // the front: wall round a door and a window
    const Z = [[X0, -dw, 0, H], [-dw, dw, dh, H], [dw, X1, 0, H]].flatMap(([a, b, y0, y1]) => { if (w0 >= a && w1 <= b) return [[a, w0, y0, y1], [w1, b, y0, y1], [w0, w1, y0, sill], [w0, w1, top, y1]]; return [[a, b, y0, y1]]; }); for (const [a, b, y0, y1] of Z) if (b - a > .001 && y1 - y0 > .001) face(s, [[a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0]], mid, f.wall);
    const R = .22; for (const [a, b, y0, y1] of [[-dw, dw, 0, dh], [w0, w1, sill, top]]) { for (const x of [a, b]) face(s, [[x, y0, 0], [x, y0, R], [x, y1, R], [x, y1, 0]], [(a + b) / 2, (y0 + y1) / 2, .1], f.wall); face(s, [[a, y1, 0], [b, y1, 0], [b, y1, R], [a, y1, R]], [(a + b) / 2, 0, .1], f.wall); s.floor(a, 0, b, R, y0 + .001, y0 ? f.trim : f.floor); }
    const bar = (a, y0, b, y1, z = .12) => s.box(a, y0, z, b, y1, z + .06, f.frame);
    bar(-dw, 0, -dw + .07, dh); bar(dw - .07, 0, dw, dh); bar(-dw, dh - .08, dw, dh); bar(-dw, 0, dw, .22); bar(-dw, 1.0, dw, 1.06); s.rod([dw - .16, .95, .06], [dw - .16, 1.35, .06], .013, f.metal ?? f.trim, 8); for (const y of [.97, 1.33]) s.rod([dw - .16, y, .06], [dw - .16, y, .13], .009, f.metal ?? f.trim, 6);
    bar(w0, sill, w0 + .06, top); bar(w1 - .06, sill, w1, top); bar(w0, top - .06, w1, top); bar(w0, sill, w1, sill + .06); const n = Math.max(1, Math.round((w1 - w0) / 1.3)); for (let i = 1; i < n; i++) { const x = lerp(w0, w1, i / n); bar(x - .025, sill, x + .025, top); }
    s.box(w0 - .06, sill - .05, -.12, w1 + .06, sill, .02, f.trim); s.box(-dw + .05, 0, -1.15, dw - .05, .014, -.2, f.mat ?? f.trim, 'y');
  });
  F.flat(X0, -D, X1, .1, 0, { top: H }); F.wall([X0 + .1, 0], [X0 + .1, -D], -1, H); F.wall([X1 - .1, 0], [X1 - .1, -D], -1, H); F.wall([X0, -D + .1], [X1, -D + .1], -1, H); F.wall([X0, -.1], [X1, -.1], -1, H);
}
/** The street behind the glass: a soft picture of houses and trees, brighter or darker with the hour (setDay). Our own drawing. */
export function outlook(S, light, o) {
  const sh = new Sheet(512, 256), r = sh.put('street', 508, 252, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#cfe0ee'); k.addColorStop(.45, '#e9e4d6'); k.addColorStop(1, '#b9ab97'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)'; const seed = o.seed || 1; let x = -20; for (let i = 0; x < w; i++) { const b = 60 + rnd(i, seed) * 60, t = 20 + rnd(i, seed + 2) * 40; g.fillStyle = ['#d8bd8c', '#c98a68', '#e2d3b4', '#b7694f', '#cfc3a6', '#dcb27a'][Math.floor(rnd(i, seed + 5) * 6)]; g.fillRect(x, t, b, h); g.fillStyle = 'rgba(60,52,46,.55)'; for (let y = t + 16; y < h * .62; y += 42) for (let q = x + 12; q < x + b - 14; q += 27) g.fillRect(q, y, 12, 24); g.fillStyle = 'rgba(40,36,34,.6)'; g.fillRect(x + 8, h * .68, b - 16, h * .2); x += b; } g.filter = 'blur(7px)'; for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#7f9a55' : '#93ab62'; g.beginPath(); g.ellipse(w * (.08 + i * .22), 20 + rnd(i, seed + 9) * 30, 46, 40, 0, 0, 7); g.fill(); g.fillStyle = '#7d6c58'; g.fillRect(w * (.08 + i * .22) - 4, 40, 8, h * .5); } g.filter = 'none'; g.fillStyle = 'rgba(214,204,188,.55)'; g.fillRect(0, h * .88, w, h * .12); });
  const m = S.room({ ...light, map: sh.map, glow: 1.5 }, s => { const [w0, w1, sill, top] = o.window, dw = (o.door?.w || 1.1) / 2, dh = o.door?.h || 2.25, U = x => lerp(r[0], r[2], (x - w0) / (w1 - w0)); hang(s, r, (w0 + w1) / 2, sill, .2, w1 - w0, top - sill, PI, 1); hang(s, [lerp(r[0], r[2], .1), r[1], lerp(r[0], r[2], .32), r[3]], 0, .2, .2, dw * 2, dh - .2, PI, 1); });
  return { light, map: sh.map, day: k => { m.material.uniforms.uGlow.value = .05 + 1.35 * k; } };
}

// ---- furniture, drawn facing +z with its back at z 0
/** Shelves: w wide, rows [heights], d deep; back: a finish for the wall behind them, strip: a lamp under each. put(s, i, y, w): fills row i. */
export function rack(s, { w, h, d = .34, rows, f, back, strip, side = true, thick = .03, slope = 0 }, put) { if (back !== undefined) s.box(-w / 2, 0, 0, w / 2, h, .015, back, 'yz'); if (side) for (const q of [-1, 1]) s.box(q * w / 2 - .02, 0, 0, q * w / 2 + .02, h, d, f, 'yz'); rows.forEach((y, i) => { if (slope) { face(s, [[-w / 2, y + slope, .02], [w / 2, y + slope, .02], [w / 2, y, d], [-w / 2, y, d]], [0, 9, 9], f); face(s, [[-w / 2, y + slope - thick, .02], [w / 2, y + slope - thick, .02], [w / 2, y - thick, d], [-w / 2, y - thick, d]], [0, -9, 0], f); s.box(-w / 2, y - thick, d - .01, w / 2, y + .05, d + .012, f); } else s.box(-w / 2, y - thick, .012, w / 2, y, d, f, 'z'); if (strip !== undefined) s.box(-w / 2 + .04, y - thick - .012, d - .05, w / 2 - .04, y - thick - .002, d - .03, strip); put?.(s, i, y, w); }); if (h > rows.at(-1) + .1 && side) s.box(-w / 2 - .03, h, 0, w / 2 + .03, h + .05, d + .03, f, 'z'); return s; }
/** A counter: middle of its front at x, z; it is d deep, going back. pane: with a glass case on top, so high; goods(s) stands in the case, y from 0. */
export function counter(S, light, { x = 0, z, w, d = .62, h = .92, front, top, kick, glass, case: cs, strip, panel = 0, yaw = 0 }, goods) {
  const X = (s, fn) => s.at(x, 0, z, yaw, fn);
  S.room(light, s => X(s, s => { s.box(-w / 2 + .03, 0, -d + .03, w / 2 - .03, .1, -.05, kick); s.box(-w / 2, .1, -d, w / 2, h - .04, 0, front, 'yY'); if (panel) for (let i = 0; i < panel; i++) { const a = -w / 2 + .06 + i * (w - .06) / panel, b = a + (w - .06) / panel - .06; for (const [p, q, r, t] of [[a, .18, b, .21], [a, h - .15, b, h - .12], [a, .18, a + .03, h - .12], [b - .03, .18, b, h - .12]]) s.box(p, q, 0, r, t, .014, front, 'z'); } s.box(-w / 2 - .03, h - .04, -d - .02, w / 2 + .03, h, .035, top); if (cs) { const y0 = h, y1 = h + cs, zb = -d + .04; s.box(-w / 2 + .02, y1, zb, w / 2 - .02, y1 + .025, -.18, top); s.box(-w / 2 + .05, y1 - .015, -.24, w / 2 - .05, y1 - .003, -.2, strip); for (const q of [-1, 1]) s.rod([q * (w / 2 - .02), y0, zb + .01], [q * (w / 2 - .02), y1, zb + .01], .01, kick, 6); goods?.(s, y0); } }));
  if (cs) S.room({ ...light, clear: true }, s => X(s, s => { const a = [[-w / 2 + .02, h, -.02], [w / 2 - .02, h, -.02], [w / 2 - .02, h + cs, -.18], [-w / 2 + .02, h + cs, -.18]]; s.quad(...a, glass); for (const q of [-1, 1]) { const u = q * (w / 2 - .02); s.quad([u, h, -d + .05], [u, h, -.02], [u, h + cs, -.18], [u, h + cs, -d + .05], glass); } }));
  const c = Math.cos(yaw), n = Math.sin(yaw), P = [[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]].map(([u, v]) => [x + c * u - n * v, z + n * u + c * v]); P.forEach((p, i) => S.floors.wall(p, P[(i + 1) % 4], 0, h + (cs || 0)));
}
/** A till with its screen, its drawer and the reader for cards, facing -z (towards whoever sells). */
export const till = (s, x, y, z, f, yaw = 0) => s.at(x, y, z, yaw, s => { s.box(-.17, 0, -.2, .17, .09, .16, f.black); s.rod([0, .09, 0], [0, .2, 0], .02, f.black, 8); face(s, [[-.16, .16, -.03], [.16, .16, -.03], [.16, .39, .06], [-.16, .39, .06]], [0, 1, -9], f.black); face(s, [[-.145, .175, -.031], [.145, .175, -.031], [.145, .375, .048], [-.145, .375, .048]], [0, 1, -9], f.screen); face(s, [[-.16, .16, -.02], [.16, .16, -.02], [.16, .39, .07], [-.16, .39, .07]], [0, 1, 9], f.black); s.box(.24, 0, .02, .32, .03, .17, f.black); face(s, [[.25, .031, .1], [.31, .031, .1], [.31, .031, .16], [.25, .031, .16]], [.28, 9, .1], f.screen); });
/** Lamps that hang: kind 'globe', 'cone' or 'bare'; they shine by a finish of kind glow. */
export function lamp(s, kind, [x, y, z], H, { metal, bulb, shade, r = .13 }) {
  s.rod([x, H, z], [x, y + (kind === 'globe' ? r : .12), z], .005, metal, 5); turn(s, [[0, .03], [.045, .03], [.045, 0], [0, 0]], metal, { at: [x, H - .03, z], n: 12 });
  if (kind === 'globe') { blob(s, [x, y, z], [r, r, r], bulb, { n: 16, m: 10 }); turn(s, [[.03, .05], [.04, 0]], metal, { at: [x, y + r - .01, z], n: 12 }); } else if (kind === 'cone') { turn(s, [[.03, .14], [.04, .12], [.17, 0], [.172, -.012]], shade, { at: [x, y, z], n: 20 }); turn(s, [[.165, 0], [.036, .11]], shade, { at: [x, y, z], n: 20 }); blob(s, [x, y + .02, z], [.045, .05, .045], bulb, { n: 10 }); } else { turn(s, [[.022, .1], [.024, .04]], metal, { at: [x, y, z], n: 10 }); blob(s, [x, y, z], [.045, .058, .045], bulb, { n: 12 }); }
}
/** Lettering of a shop on one sheet: words(name, w, h, draw) gives its place. */
export const board = (w = 1024, h = 1024) => new Sheet(w, h);
/** A plate with words: L [[text, size, font, colour, how high (0..1)], ...] on the colour back; line: a frame. */
export const plate = (sh, name, w, h, back, L, line) => sh.put(name, w, h, g => { g.fillStyle = back; g.fillRect(0, 0, w, h); if (line) { g.strokeStyle = line; g.lineWidth = Math.max(2, h * .018); g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); } g.textBaseline = 'middle'; for (const [t, px, font, c, y, x = .5, a = 'center'] of L) { g.font = `${px}px ${font}`.replace(/^(\d+px) (bold|italic|600|700) /, '$2 $1 '); g.fillStyle = c; g.textAlign = a; g.fillText(t, w * x, h * y, w * .92); } });
/** A small card with a price. */
export const tag = (sh, what, price, back = '#fbf7ec', c = '#2b2320') => plate(sh, 'tag ' + what, 200, 104, back, [[what, 25, HAND, c, .3], [price, 40, 'bold ' + SERIF, c, .7]], '#0002');
