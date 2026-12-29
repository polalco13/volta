// Finds places by name: streets, sights, houses, shops, companies, stations. Accents, dots and the words "carrer de" do not matter, and Spanish names are understood (map-spanish.js).
import { catalan } from './map-spanish.js';

let P = [], kinds = [];
/** Lower case without accents: "Plaça d'Espanya" and "placa despanya" are the same. */
export const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/l·l/g, 'll').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const LEAD = /^(carrer|calle|c|avinguda|avenida|av|avda|passeig|paseo|pg|placa|plaza|pl|passatge|ptge|ronda|rambla|travessera|via|cami|parc|jardins) (de la |de les |dels |del |de los |de |d(?=[aeiouh]))?/;

/** W: the streets; list: { id, name, x, z, kind, note }; shops: shopnames.json. */
export function index(W, list, shops) {
  P = []; const add = (name, x, z, kind, id, note, weight) => { const p = plain(name); if (p) P.push({ name, p, q: plain(name.replace(/ de l['’]/i, ' de ')).replace(LEAD, ''), kin: p.match(LEAD)?.[1], x, z, kind, id, note, weight }); };
  const by = new Map(); for (let e = 0; e < W.n; e++) { const n = W.name[e]; if (!n) continue; const b = by.get(n); b ? b.push(e) : by.set(n, [e]); } const o = {}; for (const [n, E] of by) { let x = 0, z = 0, t = 0, best = E[0], bd = 1e18; for (const e of E) { W.point(e, W.len[e] / 2, o); x += o.x * W.len[e]; z += o.z * W.len[e]; t += W.len[e]; } x /= t || 1; z /= t || 1; for (const e of E) { W.point(e, W.len[e] / 2, o); const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = e; } } W.point(best, W.len[best] / 2, o); add(W.names[n - 1], o.x, o.z, 'street', 's' + n, '', 3 + Math.min(3, t / 1200)); }
  for (const q of list) add(q.name, q.x, q.z, q.kind, q.id, q.note, q.kind === 'sight' ? 7 : q.kind === 'company' ? 6 : 4);
  if (shops) { kinds = shops.kinds; for (let i = 0; i < shops.name.length; i++) add(shops.name[i], shops.x[i] / 10, shops.z[i] / 10, 'shop', 'n' + i, kinds[shops.kind[i]], 0); }
}

/** Little Spanish words that need not stand in the Catalan name. */
const SMALL = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
const reading = (t, skip) => { const q = t.replace(LEAD, '') || t; return { t, q, words: q.split(' ').filter(w => w && !skip?.has(w)) }; };
/** How well a place goes with one reading of the text; below 0 not at all. */
function fit(p, { t, q, words }) {
  if (p.p === t) return 52; if (p.q === q) return 36; if (p.p.startsWith(t)) return 34; if (p.q.startsWith(q)) return 24; if (!words.length) return -1;
  let hit = 0; for (const w of words) { const i = p.p.indexOf(w); if (i < 0) return -1; hit += i === 0 || p.p[i - 1] === ' ' ? 2 : .5; } return 8 + hit * 4 / words.length;
}

/** The best 12; words may be unfinished and in any order. x, z: whatever is nearer wins between equals. */
export function search(text, x = 0, z = 0) {
  const t = plain(text), ca = catalan(t), asked = [reading(t)]; if (!asked[0].words.length) return []; if (ca !== t) asked.push(reading(ca, SMALL)); const kin = ca.match(LEAD)?.[1], R = [];
  for (const p of P) { let s = Math.max(...asked.map(a => fit(p, a))); if (s < 0) continue; if (kin && p.kin === kin) s += 8; s += p.weight * 1.6 - Math.min(8, Math.hypot(p.x - x, p.z - z) / 700) - Math.min(4, p.p.length / 14); R.push([s, p]); }
  R.sort((a, b) => b[0] - a[0]); const out = [], seen = new Set(); for (const [, p] of R) { const k = p.kind + p.p; if (p.kind !== 'shop' && seen.has(k)) continue; if (p.kind === 'shop' && out.filter(o => o.name === p.name).length > 2) continue; seen.add(k); out.push({ name: p.name, x: p.x, z: p.z, kind: p.kind, id: p.id, note: p.note }); if (out.length === 12) break; } return out;
}
