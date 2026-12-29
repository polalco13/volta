// What the map does not say about a house in Barcelona: what it is made of, roughly when it was built, whether the ground floor is a shop, how wide its plot is.
import { hash } from '../data.js';
import { district } from '../district.js';
export { district };

export const MATS = ['stock', 'red', 'stucco', 'stone', 'glass', 'concrete', 'old', 'metal']; // the map's material numbers, by name
/** Per quarter: when its houses were built, as shares of [before 1860, to 1899, to 1918, to 1939, to 1979, since]; how many ground floors are shops, in percent; how wide a plot is, from and to. */
const TOWN = {
  eixample_dreta: [[0, 34, 28, 12, 20, 6], 82, 12, 19], eixample_esquerra: [[0, 16, 24, 20, 34, 6], 80, 12, 19], passeig: [[0, 28, 34, 12, 16, 10], 94, 14, 22], santantoni: [[0, 22, 22, 18, 32, 6], 80, 11, 17], sagrada: [[0, 6, 16, 22, 48, 8], 74, 11, 18], fortpienc: [[0, 6, 14, 18, 50, 12], 72, 12, 19],
  gracia: [[2, 36, 18, 12, 24, 8], 52, 5.5, 9.5], gotic: [[62, 20, 8, 3, 4, 3], 78, 5, 9], raval: [[48, 24, 6, 4, 12, 6], 68, 5, 8.5], born: [[66, 18, 6, 2, 4, 4], 74, 4.5, 8], barceloneta: [[36, 28, 8, 6, 18, 4], 42, 8.4, 8.4], poblesec: [[0, 24, 22, 18, 30, 6], 50, 7, 12], hostafrancs: [[0, 22, 18, 14, 38, 8], 52, 6.5, 12], sants: [[2, 18, 16, 14, 42, 8], 50, 6.5, 12],
  portvell: [[20, 22, 14, 6, 10, 28], 55, 14, 24], vilaolimpica: [[0, 0, 0, 0, 5, 95], 30, 20, 32], ciutadella: [[0, 30, 30, 10, 10, 20], 10, 18, 30], poblenou: [[0, 16, 16, 10, 30, 28], 36, 9, 18], glories: [[0, 6, 8, 8, 28, 50], 34, 15, 28], montjuic: [[0, 0, 6, 34, 30, 30], 6, 18, 30],
  // the outer quarters, counted from the years in the Cadastre
  sarria: [[1, 5, 11, 16, 46, 21], 38, 7, 13], santgervasi: [[0, 1, 6, 17, 60, 16], 40, 9, 17], pedralbes: [[0, 1, 3, 4, 62, 30], 6, 14, 24], lescorts: [[0, 1, 3, 21, 52, 23], 48, 9, 17], vallvidrera: [[0, 0, 4, 9, 55, 32], 5, 8, 13], collserola: [[1, 1, 7, 10, 67, 14], 0, 9, 14],
  horta: [[0, 2, 11, 16, 55, 16], 38, 6, 12], guinardo: [[0, 0, 3, 16, 64, 17], 46, 7, 13], carmel: [[0, 0, 1, 11, 73, 15], 36, 6, 11], noubarris: [[0, 0, 1, 13, 73, 13], 40, 6.5, 12], santandreu: [[1, 4, 16, 16, 42, 21], 44, 5, 12], sagrera: [[0, 2, 6, 11, 64, 17], 50, 8, 15], clot: [[1, 6, 23, 22, 30, 18], 54, 6, 12],
  besos: [[1, 0, 1, 9, 76, 13], 36, 10, 20], diagonalmar: [[0, 1, 9, 8, 18, 64], 24, 16, 32], zonafranca: [[0, 0, 1, 13, 48, 38], 12, 12, 30],
};
export const DISTRICTS = Object.keys(TOWN); const town = d => TOWN[d] || TOWN.eixample_dreta;
const FROM = [1780, 1860, 1900, 1919, 1940, 1980], TO = [1859, 1899, 1918, 1939, 1979, 2018], WORD = ['georgian', 'victorian', 'edwardian', 'interwar', 'postwar', 'modern'];
/** The year the map gives, or a likely one for the quarter, from the height as well: five floors and less are seldom from the sixties in the Eixample, and nine are never from 1880. */
export function age(year, d, h, area, seed) {
  if (year > 0) return year; const s = town(d)[0].map((v, i) => v * (h > 27 ? [0, 0, .1, .4, 2, 2.2][i] : h > 23.5 ? [.1, .6, .9, 1, 1.6, 1.4][i] : h < 14 ? [1.4, 1.3, 1, .7, .5, .7][i] : 1) * (area > 1500 && i < 3 ? .6 : 1)); let t = 0; for (const v of s) t += v;
  let k = hash(seed, 73) * (t || 1), i = 0; while (i < 5 && (k -= s[i]) >= 0) i++; return Math.round(FROM[i] + (TO[i] - FROM[i]) * hash(seed, 74));
}
const period = y => { let i = 5; while (i && y < FROM[i]) i--; return i; };
/** The engine's six words for an age, kept because styles and lived.js know them. Here they mean: georgian before 1860, victorian to 1899, edwardian to 1918, interwar to 1939, postwar to 1979, modern since. */
export const era = y => WORD[period(y)];
// shares of [stock brick, red brick, stucco, stone, glass, concrete] by age, in the same order
const MIX = [[0, 0, 74, 26, 0, 0], [0, 0, 75, 25, 0, 0], [0, 0, 57, 43, 0, 0], [0, 0, 76, 24, 0, 0], [0, 46, 40, 5, 1, 8], [0, 14, 28, 20, 22, 16]];
/** The material. What the map states (sure) always wins, and so do its glass and metal. y: the year, given or guessed. */
export function material(m, sure, seed, d, street, h, area, y) {
  if (sure || m === 4 || m > 5) return m; const i = period(y), w = MIX[i].map((v, j) => j === 4 ? (area > 300 && h > 14 ? v * (h > 40 ? 4 : 1) : 0) : j === 3 && (grand(street) || d === 'passeig') ? v * 1.8 : v); let t = 0; for (const v of w) t += v; let k = hash(seed, 72) * t; for (let j = 0; j < 6; j++) if ((k -= w[j]) < 0) return j; return 2;
}
const flat = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), GRAND = /^(passeig de gracia|rambla de catalunya|gran via( de les corts catalanes)?|(avinguda )?diagonal|avinguda diagonal|via laietana|(la )?rambla( de (canaletes|santa monica|sant josep|les flors|els? caputxins|dels caputxins|dels estudis))?|passeig de sant joan|placa de catalunya)$/, known = new Map();
/** One of the great streets. */
export const grand = s => { if (!s) return false; let g = known.get(s); if (g === undefined) known.set(s, g = GRAND.test(flat(s))); return g; };
/** Is the ground floor a shop, where the map only knows of a house? Nearly always in the Eixample, seldom in the lanes of Gràcia. */
export const trades = (d, street, rank, seed, h) => h > 6.5 && hash(seed, 75) * 100 < town(d)[1] * (grand(street) ? 1.3 : rank > 5 ? .6 : 1);
/** How wide a plot is here. */
export const plotWidth = (d, seed) => { const [, , a, b] = town(d); return a + (b - a) * hash(seed, 60); };

// ---------- what the photographs of the Cadastre show: public/data/fronts.json, made by tools/fronts.mjs, which explains the letters
const seen = { ready: true, d: null, at: new Map(), like: new Map(), kin: new Map(), here: new Map() };
export async function loadFronts(url = './data/fronts.json') { seen.ready = false; try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); useFronts(await r.json()); } catch (e) { console.warn('House fronts go without the photographs:', e.message); } seen.ready = true; }
export const frontsReady = () => seen.ready;
const UNTIL = [1890, 1915, 1936, 1955, 1975, 1995, 9999], span = y => UNTIL.findIndex(u => y < u), OLD = new Set(['gotic', 'raval', 'born', 'barceloneta']), GRID = new Set(['eixample_dreta', 'eixample_esquerra', 'passeig', 'santantoni', 'sagrada', 'fortpienc']), zone = d => GRID.has(d) ? 'e' : OLD.has(d) ? 'o' : 'x';
export function useFronts(d) {
  seen.d = d; seen.at.clear(); seen.like.clear(); seen.kin.clear(); seen.here.clear(); const bad = new Set(['public', 'church', 'other'].map(s => d.styles.indexOf(s))), put = (k, i) => { if (!seen.like.has(k)) seen.like.set(k, []); seen.like.get(k).push(i); };
  const few = d.own.length < 200; /* one street says nothing about a whole town: then nobody is like them */ for (let i = 0; i < d.own.length; i++) { seen.at.set(d.own[i], i); if (few || d.o[i].length < 4 || d.style[i] < 0 || bad.has(d.style[i]) || !d.wall[i] || d.year[i] > 0 && d.year[i] < 1950 && d.wall[i].startsWith('bk')) continue; const t = span(d.year[i]), q = district(d.x[i] / 10, d.z[i] / 10); seen.here.set(q, (seen.here.get(q) || 0) + 1); put(t + zone(q), i); put(t + '', i); }
}
/** A house like p that was photographed: of the same years, from the same kind of quarter, about as wide and as high. */
function alike(p, y) {
  if (p.owner && seen.kin.has(p.owner)) return seen.kin.get(p.owner); const t = span(y); let L = seen.like.get(t + zone(p.district)); if (!(L?.length > 14)) L = seen.like.get(t + '') ?? L; if (!L?.length) return -1;
  const floors = Math.max(1, (p.H - 4.6) / 3.2), d = seen.d; let best = -1, bs = 1e9; for (let k = 0; k < 6; k++) { const i = L[Math.floor(hash(p.seed, 90 + k) * L.length)], s = Math.abs(Math.log((d.w[i] / 10 || 12) / Math.max(3, p.W))) * 3 + Math.abs(d.f[i] - floors) * .5; if (s < bs) { bs = s; best = i; } } if (p.owner) seen.kin.set(p.owner, best); return best;
}
const MAT = { st: 2, sg: 2, ss: 3, bk: 1, tl: 2, cn: 5, gl: 4 }, HUES = [0xc9a56b, 0xdccdaa, 0xc58f72, 0x9aa08a, 0xa8644a, 0xd3bf98, 0xb7a184, 0xc4b295, 0x8d7c66, 0x9c5a3e, 0xa4654a, 0x8f5239, 0xa5a198, 0x99958c, 0xb4aea2, 0x6f8894, 0x7d9096, 0x5e7884, 0xcbbd9f, 0xb9ad98, 0xaeb4b8, 0x9aa3a8];
// as buildings.js hands them on: never too strong, and brick duller still
const held = HUES.map((c, i) => { let v = [c >> 16, c >> 8 & 255, c & 255]; const l = v[0] * .3 + v[1] * .59 + v[2] * .11, m = Math.max(...v), t = (m - Math.min(...v)) / m, k = t > .42 ? .42 / t : 1; v = v.map(q => l + (q - l) * k); if (i > 8 && i < 12) { const n = v[0] * .3 + v[1] * .5 + v[2] * .2; v = v.map(q => n + (q - n) * .72); } return v; });
/** Did tools/build_map.py make this colour up (its hue()), or does the map really state it? */
const guessed = c => c === undefined || held.some(q => { const k = (c >> 8 & 255) / q[1]; return k > .6 && k < 1.12 && [16, 0].every((s, i) => Math.abs((c >> s & 255) - q[i * 2] * k) < 5); });
/** A colour seen in a photograph, without the yellow of the sun on it: walls here are paler and greyer than they look at noon. */
const plain = c => { const r = c >> 16, g = c >> 8 & 255, b = c & 255, l = r * .3 + g * .59 + b * .11, s = Math.max(r, g, b) - Math.min(r, g, b), k = s > 70 ? .62 : .5, m = v => Math.min(255, Math.round((l + (v - l) * k) * .97)); return m(r) << 16 | m(g) << 8 | m(b); };
const hex = s => s.length > 2 ? plain(parseInt(s.slice(2), 16)) : -1, shade = (c, k) => [16, 8, 0].reduce((o, s) => o | Math.min(255, Math.round((c >> s & 255) * k)) << s, 0);
/** Puts into plot p what is known of its front: p.read = { photo, o: [[shape, use], ...], w, base: [stuff, colour], sgraffito, bal, blind, f, style, sign, mez, graf, awn }, and changes its material, colour and use to agree. p.mat is still a number here. */
export function readFront(p) {
  const d = seen.d; if (!d || p.y0) return p; let i = p.owner ? seen.at.get(p.owner) ?? -1 : -1; const photo = i >= 0 && Math.hypot(d.x[i] / 10 - p.x, d.z[i] / 10 - p.z) < 90; if (!photo) i = alike(p, age(p.year, p.district, p.H, p.area, p.seed)); if (i < 0) return p;
  const wall = d.wall[i], c = hex(wall), o = d.o[i].match(/../g) ?? [], trade = o.some(v => 'sbc'.includes(v[1]));
  p.read = { photo, o, w: d.w[i] / 10, base: [d.base[i].slice(0, 2), hex(d.base[i])], sgraffito: wall.startsWith('sg'), bal: d.bal[i], blind: d.blind[i], f: d.f[i], style: d.styles[d.style[i]] ?? '', sign: d.sign[i], mez: d.mez[i], graf: d.graf[i], awn: d.awn[i] ? parseInt(d.awn[i], 16) : -1, more: photo ? d.more?.[p.owner] : undefined };
  if (guessed(p.color) && wall && (photo || p.H < 45)) { p.mat = MAT[wall.slice(0, 2)] ?? p.mat; p.sure = false; if (p.mat === 1 && !photo && p.year > 0 && p.year < 1950) { p.mat = 2; p.color = undefined; } else p.color = c < 0 ? undefined : photo ? c : shade(c, .94 + .12 * hash(p.seed, 97)); }
  if (photo && o.length && ['house', 'shop'].includes(p.use)) p.use = trade ? 'shop' : 'house'; return p;
}
/** Of a house read from its own photograph: how many floors stand there, the ground floor too, and whether the roof hangs over the front. */
export const readOf = owner => { const i = owner ? seen.at.get(owner) ?? -1 : -1; if (i < 0) return null; const more = seen.d.more?.[owner]; return { floors: (more ? more.up.split(' ').length : seen.d.f[i]) + 1, eaves: more?.top === 'eaves' }; };
/** The styles that go with the word the reader wrote down, best first. */
const wanted = p => { if (p.read?.more) return ['vf_read']; const s = p.read?.style, low = p.H < 11.5, slim = p.W < 7.5, X = p.corner && p.H > 16 && p.W > 11 ? ['bcn_corner'] : []; return s === 'early' ? [...X, ...(low || slim ? ['bcn_tenement', 'bcn_eixample_early'] : ['bcn_eixample_early', 'bcn_tenement']), 'bcn_village'] : s === 'rich' ? [...X, 'bcn_eixample_rich', 'bcn_eixample_early'] : s === 'modernista' ? ['bcn_modernista', 'bcn_eixample_early'] : s === 'nouc' ? ['bcn_noucentista', 'bcn_tenement'] : s === 'tenement' ? ['bcn_tenement', 'bcn_village', 'bcn_eixample_early'] : s === 'rational' ? ['bcn_rational', 'bcn_render60']
  : s === 'old' ? (p.district === 'barceloneta' ? ['bcn_barceloneta'] : p.district === 'raval' ? ['bcn_raval', 'bcn_gotic_house'] : p.H > 17 && p.W > 10 ? ['bcn_rambla', 'bcn_gotic_house'] : ['bcn_gotic_house', 'bcn_village']) : s === 'brick60' ? ['bcn_brick60', 'bcn_estate'] : s === 'render60' || s === 'tile60' ? ['bcn_render60', 'bcn_estate'] : s === 'office' ? ['bcn_office70', 'bcn_modern'] : s === 'modern' ? ['bcn_modern'] : s === 'public' ? ['bcn_public'] : s === 'church' ? ['bcn_church_side'] : []; };
/** The style read from the photograph, or that of the house like it when it suits this plot too; null if fits() may decide. */
export function styleOf(p, styles) { if (!p.read || !p.read.photo && zone(p.district) === 'x' && !(seen.here.get(p.district) > 25)) return null; /* a quarter nobody photographed keeps its own kinds of house */ const L = wanted(p).filter(id => styles[id]); for (const id of L) if (styles[id].fits(p) > 0) return styles[id]; return p.read.photo && L.length && p.H > 12 && p.W > 3 ? styles[L[0]] : null; }
/** When no style claims a plot: what stands there most often, by age and height. */
export function lastStyle(p, styles) { const t = p.era, id = p.mat === 'glass' || p.mat === 'metal' ? (t === 'modern' ? 'bcn_modern' : 'bcn_office70') : p.H < 4.2 ? '' : t === 'modern' ? 'bcn_modern' : t === 'postwar' ? (p.H < 10 ? 'bcn_village' : p.mat === 'red' ? 'bcn_brick60' : 'bcn_render60') : p.H < 10 ? 'bcn_village' : t === 'interwar' && p.H > 14 ? (p.W > 8 ? 'bcn_noucentista' : 'bcn_rational') : p.H < 16 || p.W < 7.5 ? 'bcn_tenement' : 'bcn_eixample_early'; return styles[id] ?? null; }
