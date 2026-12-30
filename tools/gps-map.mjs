// The drawn map of the city for the mini map and the big map -> public/data/gpsmap.json. Lines and rings only, everything in one box of 16-bit steps.
// usage: node tools/gps-map.mjs [folder with buildings.json, ground.json and streets.json as build_map.py writes them] [hz-map.json for the land round the city]
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { surveyedHeights } from './surveyed-roofs.mjs'; import { DATA } from './serve.mjs'; import { BCN } from '../src/city.js'; import { takeRoofs, heights } from '../src/roofs.js';
const dir = process.argv[2] || DATA, hz = process.argv[3] || path.join(DATA, 'hz-map.json'), out = path.join(DATA, 'gpsmap.json');
const T = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint8: Uint8Array, uint16: Uint16Array, int16: Int16Array };
function pack(p) {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(p)).map(s => Buffer.from(s, 'base64'))); if (b.toString('latin1', 0, 4) !== 'LDN1') throw new Error(p + ': not a world file');
  const hl = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + hl)), get = k => { const [t, o, n] = head.sections[k], a = b.subarray(8 + hl + o, 8 + hl + o + n * T[t].BYTES_PER_ELEMENT); return new T[t](new Uint8Array(a).buffer); };
  return { head, get, lines: k => { const at = get(k + '.at'), xy = get(k + '.xy'); return { n: at.length - 1, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; } };
}
const STEP = .5; // metres to a step: half a pixel at the nearest zoom
const parts = [], sections = {}; let size = 0;
const put = (k, a) => { sections[k] = [a.constructor.name.replace('Array', '').toLowerCase(), size, a.length]; const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc(-b.length & 3); parts.push(b, pad); size += b.length + pad.length; };
/** Points as differences, line after line; n says how many points each has, c what it is. Low and high bytes apart, which packs better. */
function lines(k, L, c) {
  const n = new Uint16Array(L.length); let t = 0; L.forEach((p, i) => { n[i] = p.length / 2; t += p.length; if (p.length > 131000) throw new Error(k + ': line too long'); }); const d = new Int16Array(t), b = new Uint8Array(t * 2); let q = 0, x = 0, z = 0;
  for (const p of L) for (let i = 0; i < p.length; i += 2) { const X = Math.round(p[i] / STEP), Z = Math.round(p[i + 1] / STEP); d[q++] = X - x; d[q++] = Z - z; x = X; z = Z; }
  d.forEach((v, i) => { const u = (v << 1 ^ v >> 15) & 65535; b[i] = u & 255; b[t + i] = u >> 8; }); put(k + '.n', n); put(k + '.d', b); if (c) put(k + '.c', Uint8Array.from(c)); console.log(k, L.length, 'lines', t / 2, 'points');
}
/** Douglas and Peucker; a ring keeps its first point and the one farthest from it. */
function thin(p, tol, ring) {
  const n = p.length / 2; if (n < 3) return p; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const S = [];
  if (ring) { let f = 0, fd = 0; for (let i = 1; i < n; i++) { const d = Math.hypot(p[i * 2] - p[0], p[i * 2 + 1] - p[1]); if (d > fd) { fd = d; f = i; } } keep[f] = 1; S.push([0, f], [f, n - 1]); } else S.push([0, n - 1]);
  while (S.length) { const [a, b] = S.pop(), ax = p[a * 2], az = p[a * 2 + 1], dx = p[b * 2] - ax, dz = p[b * 2 + 1] - az, l = Math.hypot(dx, dz); let m = 0, md = tol; for (let i = a + 1; i < b; i++) { const x = p[i * 2] - ax, z = p[i * 2 + 1] - az, d = l ? Math.abs(x * dz - z * dx) / l : Math.hypot(x, z); if (d > md) { md = d; m = i; } } if (m) { keep[m] = 1; S.push([a, m], [m, b]); } }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 2], p[i * 2 + 1]); return o;
}
const area = p => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
/** The rims of a heap of triangles: a side that two of them share is inside. */
function rims(x, z, I, a, n) {
  const id = new Map(), X = [], Z = [], v = i => { const k = Math.round(x(i) * 50) * 4e6 + Math.round(z(i) * 50); let q = id.get(k); if (q === undefined) { id.set(k, q = X.length); X.push(x(i)); Z.push(z(i)); } return q; }, side = new Set(), M = 1 << 22;
  for (let i = a; i < a + n; i += 3) { let t = [v(I[i]), v(I[i + 1]), v(I[i + 2])]; if ((X[t[1]] - X[t[0]]) * (Z[t[2]] - Z[t[0]]) - (Z[t[1]] - Z[t[0]]) * (X[t[2]] - X[t[0]]) < 0) t.reverse(); for (let k = 0; k < 3; k++) { const p = t[k], q = t[(k + 1) % 3]; if (p === q) continue; if (!side.delete(q * M + p)) side.add(p * M + q); } }
  const next = new Map(); for (const s of side) { const p = Math.floor(s / M), q = s % M; if (!next.has(p)) next.set(p, []); next.get(p).push(q); }
  const R = []; for (const [p0] of next) for (;;) { const L = next.get(p0); if (!L?.length) break; const r = []; let p = p0; do { r.push(X[p], Z[p]); p = next.get(p)?.pop(); } while (p !== undefined && p !== p0); if (r.length > 4) R.push(r); } return R;
}

/** Another town than Barcelona may have every roof measured (tools/town_scan.py). */
function measured() { const f = path.join(DATA, 'roofs.json'); if (BCN || !fs.existsSync(f)) return null; takeRoofs(JSON.parse(fs.readFileSync(f))); const n = B.get('h').length; return heights({ ...B, get: k => k === 'gid' ? Array.from({ length: n }, (_, i) => i) : B.get(k) }); } // here a house's number is its place in the file
const G = pack(path.join(dir, 'ground.json')), B = pack(path.join(dir, 'buildings.json')), S = pack(path.join(dir, 'streets.json')), TL = G.head.tile;
{ // houses: the outer ring first, its courtyards after it. c: 1 a courtyard; for a house 2 times its roof, 0 terracotta, 1 sand, 2 grey, by its age and size. h: metres above the street
  const L = B.lines('ring'), rings = B.get('rings'), H = measured() || surveyedHeights(B), year = B.get('year'), tint = B.get('rcol'), P = [], c = [], h = []; for (let i = 0; i + 1 < rings.length; i++) for (let r = rings[i]; r < rings[i + 1]; r++) { const p = thin(L.of(r), .55, true); if (p.length < 6 || Math.abs(area(p)) < (r === rings[i] ? 14 : 30)) { if (r === rings[i]) break; continue; } P.push(p); h.push(Math.max(1, Math.min(255, Math.round(H[i])))); c.push(r > rings[i] ? 1 : 2 * (tint[i] === 0xb0694a ? 0 : year[i] >= 1980 || Math.abs(area(p)) > 1400 ? 2 : year[i] >= 1945 ? 1 : 0)); } lines('house', P, c); put('house.h', Uint8Array.from(h));
}
{ // planted ground, gravel and sand, tile by tile
  const V = G.get('v'), I = G.get('i'), P = [], c = [], O = {}, per = V.reduce((a, v) => Math.max(a, v), 0) > 2000 + 50 * TL * 1.5 ? 100 : 50; /* steps to a metre: the whole city came with finer ones */ for (const t of G.head.tiles) for (const [k, at] of [[1, 10], [2, 14], [3, 22]]) { const vo = t[at], n = t[at + 3]; if (!n) continue; for (const r of rims(i => (V[(vo + i) * 2] - 2000) / per + t[0] * TL, i => (V[(vo + i) * 2 + 1] - 2000) / per + t[1] * TL, I, t[at + 2], n)) { const p = thin(r, .6, true); if (p.length < 6 || Math.abs(area(p)) < 25) continue; P.push(p); c.push(k); O[k] = (O[k] || 0) + area(p); } }
  console.log('hectares green, gravel, sand', Object.values(O).map(v => Math.round(Math.abs(v) / 1e4)).join(' ')); lines('land', P, c);
}
{ // trees of the streets and parks, a line of points for each square of 128 m; where they stand as close as in a wood the green says enough
  const pts = S.get('pts'), tree = S.head.kinds.indexOf('tree'), squares = new Map(); for (let i = 0; i < pts.length; i += 6) { if (pts[i] !== tree) continue; const x = Math.round(pts[i + 1]), z = Math.round(pts[i + 2]), k = `${x >> 7} ${z >> 7}`; if (!squares.has(k)) squares.set(k, []); squares.get(k).push([x, z]); }
  const P = []; for (const Q of squares.values()) { if (Q.length > 170) continue; P.push(Q.sort((a, b) => (a[0] >> 4) - (b[0] >> 4) || a[1] - b[1]).flat()); } lines('tree', P);
}
{ const P = []; for (const k of ['river', 'pond']) { const v = G.get(k + '.v'), I = G.get(k + '.i'); for (const r of rims(i => v[i * 2], i => v[i * 2 + 1], I, 0, I.length)) P.push(thin(r, .6, true)); } lines('water', P); }
{ const L = S.lines('bike'), Q = S.get('bikeinfo'), P = [], c = []; for (let i = 0; i < L.n; i++) { P.push(thin(L.of(i), .4)); c.push(Q[i * 5 + 2]); } lines('bike', P, c); } // c: 1 one way, 2 both ways
{ const L = S.lines('walk'), P = []; for (let i = 0; i < L.n; i++) P.push(thin(L.of(i), .5)); lines('walk', P); }
if (S.head.sections['steps.at']) { const L = S.lines('steps'), P = []; for (let i = 0; i < L.n; i++) P.push(thin(L.of(i), .5)); lines('steps', P); }
{ // round the city: land and water by class and the bigger roads, from the horizon's map
  let h = JSON.parse(fs.readFileSync(hz)); if (Array.isArray(h)) { const p = pack(hz); h = { ...p.head, get: p.get }; } else { const b = zlib.inflateRawSync(Buffer.from(h.data, 'base64')); h.get = k => { const [t, o, n] = h.sections[k]; return new T[t](new Uint8Array(b.subarray(o, o + n * T[t].BYTES_PER_ELEMENT)).buffer); }; }
  const read = k => { const a = h.get(k + '.first'), n = h.get(k + '.n'), s = h.get(k + '.step'), c = h.get(k + '.c'), N = n.length, L = []; let q = 0; const vi = () => { let v = 0, sh = 0, b; do { b = s[q++]; v |= (b & 127) << sh; sh += 7; } while (b & 128); return v & 1 ? -(v + 1) / 2 : v / 2; }; for (let i = 0; i < N; i++) { let x = a[i] + h.box[0], z = a[N + i] + h.box[1]; const p = [x, z]; for (let j = 1; j < n[i]; j++) { x += vi(); z += vi(); p.push(x, z); } L.push(p); } return { L, c }; };
  const A = read('area'), P = [], c = []; A.L.forEach((p, i) => { const k = A.c[i] & 15; if (k === 1) return; P.push(thin(p, 1.5, true)); c.push(A.c[i] & 31); }); lines('far', P, c); // 16: more of the same shape follows
  const R = read('road'), Q = [], d = []; R.L.forEach((p, i) => { const k = R.c[i] & 7; if (k > 3) return; Q.push(thin(p, 2)); d.push(k); }); lines('farroad', Q, d);
}
const z = zlib.deflateSync(Buffer.concat(parts), { level: 9 }); fs.writeFileSync(out, JSON.stringify({ step: STEP, bounds: G.head.bounds, area: G.head.area, sections, data: z.toString('base64') })); console.log('gpsmap.json', (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
