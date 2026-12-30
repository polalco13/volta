// Runs beside the game: fetches one cell, unpacks it, and does the sums that need a drawing board: what lies underfoot, and the houses seen from above for light and echo.
import { unpack } from './data.js';
import { CELL } from './pack.js';
import { PATCH } from './outline.js';
import { loadRoofs, heights } from './roofs.js';
import { sandShape } from './road/sand.js'; import { surfShape } from './beach/surf-shape.js';
const LIT = 200, DOT = CELL / LIT, HIGH = 64; // dots a cell: for src/light/town.js, and for src/sound/ears.js
let board = null; const draw = n => { board ??= new OffscreenCanvas(512, 512); const g = board.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); return g; };
const bytes = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return [new Uint8Array(await r.arrayBuffer())]; };
const STREET_GRACE = 5000;
async function cellFiles(name, street) {
  const pack = bytes(name + '.json');
  if (!street) return [await pack, null];
  const request = new AbortController();
  const layout = fetch(name + '.street.json', { signal: request.signal }).then(r => r.ok ? r.json() : null).catch(() => null);
  const data = await pack.catch(err => { request.abort(); throw err; });
  const timer = setTimeout(() => request.abort(), STREET_GRACE);
  const extra = await layout;
  clearTimeout(timer);
  return [data, extra];
}
/** 0 road, 1 pavement, 2 grass, 3 gravel, 4 sand, -1 nothing: two dots a metre. */
function underfoot(t, V, I) { const g = draw(512); for (const q of [1, 2, 3, 4, 0]) { const [vo, , io, n] = t.slice([2, 6, 10, 14, 22][q]); if (!n) continue; g.fillStyle = `rgb(${(q + 1) * 40},0,0)`; g.beginPath(); const X = i => (V[(vo + i) * 2] - 2000) / 50, Z = i => (V[(vo + i) * 2 + 1] - 2000) / 50; for (let i = io; i < io + n; i += 3) { g.moveTo(X(I[i]), Z(I[i])); g.lineTo(X(I[i + 1]), Z(I[i + 1])); g.lineTo(X(I[i + 2]), Z(I[i + 2])); g.closePath(); } g.fill(); } const d = g.getImageData(0, 0, 512, 512).data, r = new Int8Array(262144); for (let i = 0; i < 262144; i++) r[i] = Math.round(d[i * 4] / 40) - 1; return r; }
/** Squares of 32 m that ground or water fills altogether. */
function filled(p, cx, cz) {
  const g = draw(512), V = p.get('v'), I = p.get('i'), T = p.head.tile; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); let laid = 0; const lay = () => { g.fill(); g.stroke(); g.beginPath(); laid = 0; }, tri = (a, b, c, d, e, f) => { g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); if (++laid === 512) lay(); };
  for (const t of p.head.tiles) for (const k of [2, 6, 10, 14, 22]) { const [vo, , io, n] = t.slice(k), X = i => (V[(vo + i) * 2] - 2000) / 100 + t[0] * T - cx * CELL, Z = i => (V[(vo + i) * 2 + 1] - 2000) / 100 + t[1] * T - cz * CELL; for (let i = io; i < io + (n || 0); i += 3) tri(X(I[i]), Z(I[i]), X(I[i + 1]), Z(I[i + 1]), X(I[i + 2]), Z(I[i + 2])); }
  for (const k of ['river', 'pond']) { const v = p.get(k + '.v'), ix = p.get(k + '.i'); for (let i = 0; i < ix.length; i += 3) tri(...[0, 1, 2].flatMap(j => [v[ix[i + j] * 2] - cx * CELL, v[ix[i + j] * 2 + 1] - cz * CELL])); } lay();
  const d = g.getImageData(0, 0, 512, 512).data, S = 512 / PATCH, out = new Uint8Array(PATCH * PATCH); for (let y = 0; y < PATCH; y++) for (let x = 0; x < PATCH; x++) { let n = 0; for (let j = 0; j < S; j += 2) for (let i = 0; i < S; i += 2) if (d[((y * S + j) * 512 + x * S + i) * 4] > 100) n++; out[y * PATCH + x] = n > S * S / 4 * .97 ? 255 : 0; } return out;
}
/** Colour of the walls, and the root of their height in alpha, tallest last. */
function fromAbove(p, cx, cz, { top, col }, T) {
  const ring = p.lines('ring'), rings = p.get('rings'), h = p.get('h'), mh = p.get('mh'), rh = p.get('rh'), mat = p.get('mat'), tint = p.get('col'), order = [...h.keys()].filter(i => mh[i] < 6 && h[i] > 2).sort((a, b) => T ? T[a] - T[b] : h[a] - h[b]), out = new Uint8Array(LIT * LIT * 4), x0 = cx * CELL, z0 = cz * CELL;
  const pass = f => { const g = draw(LIT); g.fillStyle = f(-1); g.fillRect(0, 0, LIT, LIT); for (const i of order) { g.fillStyle = f(i); g.beginPath(); for (let q = rings[i]; q < rings[i + 1]; q++) { const r = ring.of(q); for (let k = 0; k < r.length; k += 2) g[k ? 'lineTo' : 'moveTo']((r[k] - x0) / DOT, (r[k + 1] - z0) / DOT); g.closePath(); } g.fill('evenodd'); } return g.getImageData(0, 0, LIT, LIT).data; };
  const a = pass(i => { if (i < 0) return 'rgb(92,91,90)'; const c = tint[i]; return `rgb(${(c >= 0 ? [c >> 16, c >> 8 & 255, c & 255] : col[mat[i]] || col[3]).join()})`; }); out.set(a); const b = pass(i => { const v = i < 0 ? 0 : Math.round(Math.sqrt(Math.min(1, (T ? T[i] : h[i] - rh[i] * .4) / top)) * 255); return `rgb(${v},${v},${v})`; }); for (let i = 3; i < out.length; i += 4) out[i] = b[i - 3]; return out;
}
/** How tall the walls stand, in squares of 8 m. */
function tall(p, cx, cz, h) { const a = new Uint8Array(HIGH * HIGH), R = p.lines('ring'), rs = p.get('rings'), E = CELL / HIGH; for (let i = 0; i < h.length; i++) { const q = R.of(rs[i]), y = Math.min(255, h[i]), n = q.length / 2; if (y > 3) for (let j = 0; j < n; j++) { const k = (j + 1) % n, dx = q[k * 2] - q[j * 2], dz = q[k * 2 + 1] - q[j * 2 + 1], c = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let u = 0; u < c; u++) { const X = Math.floor((q[j * 2] + dx * u / c) / E) - cx * HIGH, Z = Math.floor((q[j * 2 + 1] + dz * u / c) / E) - cz * HIGH; if (X >= 0 && Z >= 0 && X < HIGH && Z < HIGH && a[Z * HIGH + X] < y) a[Z * HIGH + X] = y; } } } return a; }
let roofs = null;
self.onmessage = async e => {
  const { base, cx, cz, street, light } = e.data, name = `${base}cells/${cx}_${cz}`; try {
    roofs ??= loadRoofs(base + 'roofs.json'); /* Barcelona has none */ const [b, s] = await cellFiles(name, street), p = await unpack(b, name), tops = (await roofs, heights(p)), V = p.get('v'), I = p.get('i'), rasters = p.head.tiles.map(t => [t[0] + ',' + t[1], underfoot(t, V, I)]), above = fromAbove(p, cx, cz, light, tops), high = tall(p, cx, cz, tops || p.get('h')), ground = filled(p, cx, cz), sand = sandShape(p), surf = surfShape(p, cx, cz);
    self.postMessage({ cx, cz, head: p.head, buffer: p.buffer, base: p.base, street: s, rasters, above, high, ground, sand, surf, tops }, [p.buffer, above.buffer, high.buffer, ...rasters.map(r => r[1].buffer), ...(sand ? [sand.pos, sand.nor, sand.ad, ...sand.blocks.map(b => b.index)].map(a => a.buffer) : []), ...(surf ? [surf.pos, surf.at, ...surf.blocks.map(b => b.index)].map(a => a.buffer) : [])]);
  } catch (err) { self.postMessage({ cx, cz, error: String(err?.message || err) }); }
};
