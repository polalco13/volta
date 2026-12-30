// The trees of a town as the laser scan of the ICGC saw them, for a town that has <data>/trees.json (tools/town_scan.py). They take the place of the tree points of its cells.
// cells: { 'cx_cz': [places, two 16-bit numbers a tree, centimetres from the corner of the cell; the trees, as packTrees in src/pack.js writes them] }
import { BCN } from '../city.js';
import { decodeBase64 } from '../base64.js';
import { CELL, KERB_Y, unpackTrees } from '../pack.js';

let cells = null;
export async function loadTrees(url = './data/trees.json') { if (BCN) return; try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); cells = (await r.json()).cells; } catch (e) { console.warn('Trees go without the scan:', e.message); } }
/** The trees of a cell like the points of props.js, with `made`, what place.js would have worked out for each; or nothing. */
export function treesOf(cx, cz) {
  const c = cells?.[cx + '_' + cz]; if (!c) return null; const a = decodeBase64(c[0]), base = ((cx + 64) * 128 + cz + 64) * 4096, out = [];
  for (let i = 0; i < a.length / 4; i++) { const o = i * 4; out.push({ x: cx * CELL + (a[o] | a[o + 1] << 8) / 100, y: KERB_Y, z: cz * CELL + (a[o + 2] | a[o + 3] << 8) / 100, raw: 0, yaw: 0, name: '', v: 0, id: base + i, state: {} }); }
  out.made = unpackTrees(c[1]); return out;
}
