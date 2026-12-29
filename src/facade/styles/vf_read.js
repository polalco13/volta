// A house of Vilafranca as its photograph shows it: every opening of every floor in its place, its balconies, shutters, colours, the edge of its roof, and the porches on pillars of Carrer de la Cort and Plaça de la Constitució.
// It draws p.read.more, one record for each house, made by tools/fronts.mjs (which explains the letters) from the lines in cities/vilafranca/fronts. Chosen for those houses only.
import { ground, foot, blindOf } from '../ground.js';
import { eaves } from './bcn_gotic_house.js';
export const meta = { id: 'vf_read', name: 'House of Vilafranca, as photographed', years: [1700, 2020], districts: [], chimneys: false, tiles: true, whole: true, sample: { w: [6.5, 8, 5.5, 9, 7], h: [11, 13, 10, 13, 11], d: 12, mat: 'stucco', use: 'shop', district: 'gotic' } };
export const fits = p => p.read?.more ? 3 : 0;
export const roof = p => p.read?.more?.top === 'eaves' ? { kind: 'pitched', rise: 1.4 } : 'parapet';

const DOOR = 'BLJAO', LOW = { W: .95, S: .8, G: .75, X: .9, T: .5 }; // the letters of openings that reach the floor, and the breast of the others
/** A colour of a photograph, a third of the way to grey: the sun of the game puts the strength back. */
const hue = s => { const c = parseInt(s, 16), v = [c >> 16, c >> 8 & 255, c & 255], l = v[0] * .3 + v[1] * .59 + v[2] * .11; return v.reduce((o, q) => o << 8 | Math.min(255, Math.round(l + (q - l) * .64)), 0); }, IRON = { scroll: 'scroll', belly: 'belly' };
/** Is this the side the photograph shows? */
const seen = f => f.main || !!f.street && !!f.plot.read.more.on?.split(' | ').includes(f.street);
/** Blocks of 1955 and later: wide sliding windows in aluminium, terraces of concrete, no mouldings. */
const young = p => /60$|modern|office/.test(p.read.style), box = p => young(p) && /\bb\b/.test(p.read.bal), SKIN = { bk: 'red', tl: 'tile', cn: 'concrete', gl: 'metal' };
/** How many times the photograph fits along a front that is longer than it. */
const again = (f, more, n) => more.cut ? Math.min(8, Math.round(f.W / n / 3.1)) : 1;
/** The floors above the ground as this side of the house has them: the street side as it was read, any other with as many openings as it has room for. */
function rows(f, more) {
  let R = more.up.split(' '); const n = Math.max(...R.map(r => r.length)); if (!seen(f)) { const m = f.W < 2.2 ? 0 : Math.max(1, Math.min(n, Math.round(f.W / 2.7))), back = f.e < 0; R = R.map(r => Array.from({ length: m }, (_, i) => { const c = r[i % r.length]; return back ? (DOOR.includes(c) ? 'J' : 'W') : c === 'T' || c === '.' && more.up !== '.' ? 'W' : c === 'L' && m < 2 ? 'B' : c; }).join('')); }
  else if (again(f, more, n) > 1) R = R.map(r => r.padEnd(n, '.').repeat(again(f, more, n)));
  else if (f.W / n < 1.15) { const m = Math.max(1, Math.floor(f.W / 1.4)); R = R.map(r => r.length > m ? r.slice(0, m) : r); }
  const up = f.H - f.y0 - 4; while (up / R.length > 4.3 && R.length < 6) { if (more.top !== 'eaves' && more.up !== '.') { R.push(R[R.length - 1].replace(/[BLJATO]/g, 'W')); continue; } const k = /[BJA]/.test(R[R.length - 1]) ? R.length - 1 : Math.max(0, R.length - 2); R.splice(k, 0, R[k].replace(/L/g, 'B')); if (k < R.length - 2 && R[k + 1].includes('L')) [R[k], R[k + 1]] = [R[k + 1], R[k]]; } return R; // the map gives the height: what it has above the edge of the roof in the photograph is an attic set back, drawn with plain windows; under a roof of tiles, the floor below again
}
export function layout(f, h) {
  const p = f.plot, M = p.read.more, Y = young(p), R = rows(f, M), color = h.tone(hue(M.wall), .93), trim = h.tone(hue(M.trim), .95), stone = p.read.base[1] >= 0 ? p.read.base[1] : h.tone(color, .85), par = M.top === 'eaves' ? .2 : M.top === 'balus' ? 1.1 : M.top === 'waves' ? 1 : .75;
  const last = R[R.length - 1], low = R.length > 1 && !/[BLJAG]/.test(last), hs = h.storeys(f.H - f.y0 - par, { ground: arcade(p) ? 4.6 : M.porch ? 3.9 : 3.8, first: 3.4, upper: 3.05, attic: low ? 2.5 : 0, min: R.length + 1, max: R.length + 1 }), up = hs.slice(1); while (up.length < R.length && up.length) R.splice(R.length - 1, 1);
  const floors = [M.porch && f.e >= 0 && (seen(f) || f.plot.corner) && f.W > 2.6 ? porch(f, h, hs[0]) : ground(f, h, hs[0], { stone, late: Y })];
  if (p.mat === 'stone' && floors[0].base) floors[0].base.mat = 'stone';
  up.forEach((H, i) => { const r = R[i] ?? 'W', n = r.length, B = f.W / Math.max(1, n), all = c => [...r].every(v => c.includes(v)), door = /[BLJAT]/.test(r);
    const win = all('G') ? { w: Math.min(3, B - .9), h: Math.min(1.75, H - 1.1), sill: .72, cols: 4, rows: 1 } : all('O') ? { w: Math.min(1, B - .3), h: Math.min(1.45, H - 1), sill: .7, cols: 1, rows: 1, arch: M.fr ? 1 : 0 } : Y ? (door ? { w: Math.min(1.75, B - .5), h: H - .55, sill: .06, cols: 2, rows: 1, fw: .05, depth: .16 } : { w: Math.min(1.35, B - .5), h: Math.min(1.3, H - 1.2), sill: .98, cols: 2, rows: 1, fw: .05, depth: .16 }) : door ? { w: Math.min(h.range(p, 'ww', 1.02, 1.14), B - .45), h: Math.min(2.5 - .12 * i, H - .5), sill: .06, cols: 2, rows: 3, arch: /A/.test(r) && !/[BLJ]/.test(r) ? 1 : 0 } : all('S.') ? { w: Math.min(.85, B - .45), h: Math.min(1, H - 1.1), sill: .85, cols: 2, rows: 1 } : { w: Math.min(1.08, B - .5), h: Math.min(1.4, H - 1.25), sill: .95, cols: 2, rows: 2 };
    floors.push({ h: H, n, win: { fw: .065, depth: .22, ...win }, trimW: 0, sills: !door, band: 0, blanks: [...r].flatMap((c, k) => c === '.' || c === 'X' ? [k] : []) }); });
  return { wall: SKIN[M.skin] ?? (p.mat === 'stone' ? 'stone' : 'stucco'), color, trim, frame: h.pick(p, 'frame', Y ? [0xb9bcbc, 0xc9cac8, 0x8d8f8f, 0x3a3d3f] : M.how === 'none' && !M.wood ? [0xd4d3cb, 0x8f8a80, 0x5a4636] : [0x4e3526, 0x5b4030, 0x3d4a40]), dirt: h.range(p, 'dirt', .25, .55), floors };
}
/** Are the pillars joined by round arches, as on Plaça de Sant Joan, and not by beams? */
const arcade = p => !!p.read.more.porch && p.read.o.length > 2 && p.read.o.every(v => v[0] === 'A');
/** The ground floor behind pillars. The openings stand between the pillars; their depth is that of the porch. */
function porch(f, h, H) {
  const R = f.plot.read, W = f.W, arc = arcade(f.plot), n = Math.max(1, Math.min(10, Math.round(W / Math.max(2.7, Math.min(3.9, W / Math.max(1, R.o.length)))))), B = W / n, pier = h.range(f.plot, 'pier', .5, .62), use = R.o.map(v => v[1]).filter(c => 'sbc'.includes(c));
  return { h: H, openings: Array.from({ length: n }, (_, i) => ({ x: (i + .5) * B, w: B - pier, h: arc ? H - .5 : Math.min(H - .62, 3.35), head: arc ? 'arch' : 'flat', use: 'shop', shut: use[i % use.length] === 'c' ? 1 : 0, recess: 2.6, porch: true })), told: true, base: { mat: 'stucco', color: R.base[1] >= 0 ? R.base[1] : 0xd8ccb0, plinth: .42, plinthColor: 0x8b8d8e } };
}
/** The rail of a terrace as it was read. A solid one is of brick like the wall, of plaster in its own colour, or of slabs of another stuff in front of brick. */
function parapet(M, rail, L) { const c = parseInt(M.trim, 16), brick = (c >> 16) - (c & 255) > 60; return rail !== 'solid' || M.skin === 'bk' && brick ? { kind: rail } : M.skin ? { kind: 'panel' } : { kind: rail, wallColor: L.trim }; }
export function dress(f, h) {
  const p = f.plot, M = p.read.more, L = f.L, F = L.floors, W = f.W, R = rows(f, M), soot = h.tone(L.trim, .93), Y = young(p), slab = box(p), rail = slab ? M.rail ?? h.pick(p, 'rail', ['bars', 'bars', 'rails', 'bars', 'glass']) : '', terrace = parapet(M, rail, L), paint = c => ({ far: true, trimColor: h.tone(hue(c), .95) }), deep = f.pave < 1.6 ? .55 : .85, blind = blindOf(p, h, [0x5b4030, 0x4e3a2c]), top = f.H - L.parapet; if (W < 1.2) return;
  // the edge of the roof
  if (M.top === 'eaves') eaves(f, h, .55); else { if (M.top !== 'plain') f.band('small', top - .1, { far: true, size: M.top === 'waves' ? .7 : .95 }); f.band('coping', f.H - .11, { far: true }); if (M.top === 'balus' && f.e >= 0) { const n = Math.max(1, Math.round(W / 4.2)); f.put('bcn_balustrade', W / 2, top + .1, { far: true, stay: true, z: .1, o: { len: W - .1, h: L.parapet - .12, n, kind: p.seed & 1 ? 'ring' : 'baluster' } }); } if (M.top === 'waves' && f.e >= 0) { const n = Math.max(1, Math.round(W / 4.5)), w = Math.round(W / n * 20) / 20; for (let i = 0; i < n; i++) f.put('vf_wave', (i + .5) * W / n, f.H - .1, { far: true, stay: true, z: .02, o: { w, h: i === n >> 1 ? 1.25 : .7 } }); } }
  if (F[0].openings?.[0]?.porch) { for (const o of F[0].openings) for (const s of [-1, 1]) f.put('vf_cap', o.x + s * (o.w / 2 + .14), o.h - (o.head === 'arch' ? o.w / 2 : .02), { far: true, trimColor: h.tone(F[0].base.color, 1.04), o: { w: .3, side: s } }); f.band('string', F[1] ? F[1].y - .16 : F[0].h, { far: true, size: .8 }); } else { foot(f, h, { frames: .5, slab: false }); if (F[1]) f.band('string', F[1].y - .14, { far: true, size: .8 }); }
  const told = M.up.split(' ').length; if (M.top !== 'eaves' && M.up !== '.' && F.length - 1 > told) f.band('coping', F[told + 1].y - .05, { far: true });
  if (f.e < 0) return; const canvas = (x, w, q) => f.put('bcnm_awning', x, q.y + q.h - .3, { far: true, stay: true, z: .03, color: h.tone(hue(M.tent), .97), o: { w: Math.round(w * 5) / 5, d: deep + .25, drop: .9, stripes: 0 } });
  for (let k = 1; k < F.length; k++) {
    const q = F[k], r = R[k - 1] ?? '', n = q.n, B = q.bw, w = q.win; if (!n || !w) continue; if (k > 1 && M.top !== 'eaves' && !Y) f.band('fillet', q.y - .02, { size: 1.3, far: true });
    if (M.belt && k <= told && seen(f)) { const y = q.y + (w.sill > .5 ? w.sill : .9), H = w.sill > .5 ? w.h : 1.3; for (let i = 0; i <= n; i++) { const a = i ? (i - .5) * B + w.w / 2 + .03 : .02, b = i < n ? (i + .5) * B - w.w / 2 - .03 : W - .02; if (b - a > .15) f.put('vf_plate', (a + b) / 2, y, { ...paint(M.belt), o: { w: b - a, h: H } }); } }
    for (let i = 0; i < n; i++) { // one long balcony for each run of L
      if (r[i] !== 'L' || r[i - 1] === 'L') continue; let e = i; while (r[e + 1] === 'L') e++; const len = Math.round(((e - i) * B + w.w + Math.min(1.1, B - w.w - .1)) * 10) / 10; if (slab) { f.put('bcnm_terrace', (i + e + 1) / 2 * B, q.y, { far: true, stay: true, trimColor: L.trim, color: L.trim, wallColor: terrace.wallColor, o: { w: Math.round(((e - i + 1) * B - .3) * 10) / 10, d: deep, h: 1, kind: terrace.kind, flats: 1 } }); if (M.tent && h.hash(p.seed + i * 11 + k * 3, 73) < .5) canvas((i + e + 1) / 2 * B, (e - i + 1) * B - .5, q); continue; } f.put('bcn_balcony', (i + e + 1) / 2 * B, q.y + .05, { far: true, stay: true, trimColor: soot, o: { w: len, d: .55, h: 1, kind: IRON[M.iron] ?? 'plain', slab: 'stone', br: M.fr ? e - i + 2 : 0 } });
    }
    for (const o of f.open(k)) {
      const c = r[o.i] ?? 'W', x = o.x, luck = h.hash(p.seed + o.i * 13 + k * 5, 71), near = B < o.w * 2 + .35; if (c === '.') { f.put('vf_fill', x, o.y, { far: true, o: { w: o.w + .06, h: o.h + .06, z: .015 } }); continue; }
      if (c === 'X') { f.put('vf_fill', x, o.y, { far: true, o: { w: o.w + .04, h: o.h, z: .015 } }); f.put('bcnv_arch', x, o.y, { far: true, o: { w: o.w, h: o.h, arch: 0, t: .16, d: .04, blocks: 0 } }); continue; }
      const breast = LOW[c] && w.sill < .5 && c !== 'T' ? LOW[c] - w.sill : 0, y = o.y + breast, H = o.h - breast; if (breast) { f.put('vf_fill', x, o.y, { far: true, o: { w: o.w + .05, h: breast, z: .015 } }); f.put('sill', x, y, { o: { w: o.w + .22 } }); } else if (w.sill > .5) f.put('sill', x, y, { far: c === 'G', o: { w: o.w + .22 } });
      if (M.pan && k <= told && seen(f) && 'WGSJO'.includes(c)) { const foot = k > 1 ? .5 : .1, top = y - q.y - .04; f.put('vf_plate', x, q.y - foot, { ...paint(M.pan), o: { w: o.w + .04, h: Math.max(.3, top + foot) } }); }
      if (c === 'T') { const tw = Math.round(Math.min(B - .15, M.wood === 3 ? 3 : 2.6) * 10) / 10; f.put('bcn_tribuna', x, q.y, { far: true, stay: true, color: blind, frameColor: M.wood === 3 ? 0x2f5a4a : 0x5a5147, o: { w: tw, h: q.h - .1, d: .8, sill: .75, kind: M.wood === 3 ? 'stone' : 'timber', shape: M.wood === 3 ? 'round' : 'box', foot: k === 1 ? .55 : 0, cap: R[k]?.[o.i] === 'T' ? 0 : 1, tint: 2 } }); if (M.wood === 3) { f.put('bcn_carving', x, q.y + q.h + .02, { far: true, z: .3, o: { w: tw, h: .85, kind: 'crest', s: 1 } }); for (const s of [-1, 1]) f.put('bcn_carving', x + s * (tw / 2 + .12), q.y + 1.1, { o: { w: .4, h: 2.1, kind: 'drip', s: 2 } }); } continue; }
      if (M.fr || M.trim && !Y && c !== 'G' && h.chance(p, 'frames', .5)) f.put('bcnv_arch', x, y, { far: !!M.fr, o: { w: o.w, h: H, arch: w.arch, t: M.fr ? .17 : .11, d: M.fr ? .06 : .03, blocks: 0 } });
      if (M.fr === 1 && k < F.length - 1 && 'BLJ'.includes(c)) f.put('bcnv_shelf', x, y + H + .17, { o: { w: o.w + .5 } }); if (M.fr === 2 && k === 1) f.put('vf_tracery', x, y + H, { far: true, o: { w: o.w } });
      if (c === 'B' && slab) f.put('bcnm_terrace', x, q.y, { far: true, stay: true, trimColor: L.trim, color: L.trim, wallColor: terrace.wallColor, o: { w: Math.round(Math.min(B - .15, o.w + 1.1) * 10) / 10, d: deep, h: 1, kind: terrace.kind, flats: 1 } });
      else if (c === 'B' || c === 'A') { const bw = Math.round(Math.min(B - .12, o.w + (k === 1 ? .75 : .55)) * 10) / 10; f.put(M.iron === 'scroll' ? 'bcn_balcony' : 'bcnv_balcony_small', x, q.y + .05, { far: true, stay: true, trimColor: soot, o: M.iron === 'scroll' ? { w: bw, d: .48, h: .98, kind: k < 3 ? 'scroll' : 'plain', slab: 'stone', br: 0 } : { w: bw, d: k === 1 ? .48 : .38, h: .96, kind: M.iron === 'belly' ? 'belly' : 'plain', slab: 'stone', brackets: 0 } }); }
      else if (c === 'J') f.put('bcno_grille', x, o.y, { far: true, o: { w: o.w, h: .95 } });
      const reach = c === 'L' ? .55 : .46; let kind = M.how === 'none' || c === 'O' ? '' : c === 'G' && !(Y && M.how === 'roll') ? 'slats' : M.how === 'over' ? (c === 'B' && k === 1 ? 'over' : 'roll') : M.how; if (kind === 'open' && near) kind = luck < .5 ? 'shut' : ''; if (kind === 'open' && luck > .72) kind = 'shut';
      if (kind === 'slats') { if (M.how === 'open') f.put('bcnv_blind', x, y, { color: blind, far: true, o: { w: o.w, h: H, kind: 'roll', drop: 1 } }); } else if (kind) f.put('bcnv_blind', x, y, { color: blind, far: true, o: { w: o.w, h: H, kind, drop: luck < .35 ? .95 : luck < .7 ? .6 : .3, reach } });
      if ('BL'.includes(c) && h.hash(p.seed + o.i * 7 + k * 3, 72) < (M.life ? .9 : .22)) f.put('bcnm_plants', x, q.y + .1, { stay: true, z: .4, o: { w: 1.1, k: Math.floor(luck * 40) % 4 } });
    }
  }
  if (F[1] && f.rank < 9) f.put('bcnv_cables', W / 2, F[1].y - .3, { o: { len: Math.max(1, Math.round(W - .2)), n: 3 + p.seed % 2, k: p.seed % 4, drop: 0 } }); // they hang along the whole street, just under the first floor
}
export const parts = {
  /** Wall over a piece of an opening: the breast under a window, or where the photograph shows none. */
  vf_fill: { meta: { size: { w: 1, h: 1, z: .02 } }, build: (k, d, { w, h, z }) => ({ wall: [k.box(w, h, .3, 0xffffff, 0, h / 2, z - .15)] }) },
  /** A flat piece of wall in another colour: between two windows, or under one. */
  vf_plate: { meta: { size: { w: 1, h: 1 } }, build: (k, d, { w, h }) => ({ trim: [k.box(w, h, .04, 0xffffff, 0, h / 2, .02)] }) },
  /** The stepped head of a pillar, half of it on either side. */
  vf_cap: { meta: { size: { w: .3, side: 1 } }, build: (k, d, { w }) => ({ trim: [k.box(w + .1, .1, .12, 0xffffff, 0, -.05, .05), k.box(w + .02, .1, .08, 0xf2f2f2, 0, -.15, .03)] }) },
  /** A curved gable of plaster on the parapet, with a lip along its edge. */
  vf_wave: { meta: { size: { w: 4, h: 1 } }, build: (k, d, { w, h }) => { const T = k.THREE, m = d ? 8 : 18, P = [], Q = [], y = t => h * (.5 - .5 * Math.cos(t * 2 * Math.PI)) ** .8, at = i => [(i / m - .5) * w, y(i / m)]; for (let i = 0; i < m; i++) { const [a, b] = at(i), [c, e] = at(i + 1); for (const [z, s] of [[.02, 1], [-.22, 0]]) P.push(...(s ? [a, 0, z, c, 0, z, c, e, z, a, 0, z, c, e, z, a, b, z] : [c, 0, z, a, 0, z, a, b, z, c, 0, z, a, b, z, c, e, z])); Q.push(a, b, .08, c, e, .08, c, e + .08, .08, a, b, .08, c, e + .08, .08, a, b + .08, .08, a, b + .08, .08, c, e + .08, .08, c, e + .08, -.26, a, b + .08, .08, c, e + .08, -.26, a, b + .08, -.26); } const g = (L, c) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(L, 3)); q.computeVertexNormals(); return k.paint(q, c); }; return { wall: [g(P, 0xffffff)], trim: [g(Q, 0xffffff)] }; } },
  /** The pierced stone over the doors of a neo-gothic house: three small arches under a square label. */
  vf_tracery: { meta: { size: { w: 1.1 } }, build: (k, d, { w }) => { const a = w / 2 + .16, o = [k.box(w + .36, .1, .16, 0xffffff, 0, .16, .06)]; for (const s of [-1, 1]) o.push(k.box(.1, .6, .13, 0xffffff, s * a, -.12, .05)); if (!d) for (let i = 0; i < 3; i++) o.push(k.torus(w / 6 - .02, .035, 0xffffff, 4, 9, (i - 1) * w / 3, -w / 6 - .02, .02)); o.push(k.box(w, .1, .08, 0xf4f4f4, 0, -.02, .02)); return { trim: o }; } },
  bcnv_shelf: { meta: { size: { w: 1.5 } }, build: (k, d, { w }) => ({ trim: [k.box(w, .07, .2, 0xffffff, 0, .1, .1), k.box(w - .12, .07, .12, 0xeeeeee, 0, .03, .06)] }) },
};
