// What the city says about its protected buildings, old shops, statues and fountains: public/data/plaques.json, made by tools/places.py.
import { Grid } from './streets.js';
import { BCN } from './city.js';
const LEVEL = { A: 'Protected as a national monument', B: 'Protected as local heritage', C: BCN ? 'On the city’s heritage list' : 'On the heritage map of the town', E: 'A shop protected for its old fittings', M: 'Public art', F: 'Fountain' };
const REACH = { A: 30, B: 24, C: 17, E: 13, M: 13, F: 16 }, ORDER = 'AMEFBC', DULL = /^(edificis? d’habitatges|habitatges?( .*)?|edifici|casa|conjunt d’habitatges|cases?)( unifamiliars?| entre mitgeres)?$/i;
let once = null;
/** Every named place: { id, x, z, level, name, by, year, plain }. plain: its name says no more than "block of flats". Loaded at the first call. */
export const sites = () => once ??= fetch('./data/plaques.json').then(r => { if (!r.ok) throw new Error(`plaques.json: ${r.status}`); return r.json(); }).then(L => L.map(([x, z, level, name, by, year], i) => ({ id: 'site' + i, x, z, level, name, by, year, plain: DULL.test(name) }))).catch(e => { once = null; throw e; });
/** Who made it and when, as far as the record knows. */
export const maker = s => [s.by, s.year].filter(Boolean).join(', ');
export const standing = s => LEVEL[s.level];

/** Reads a plaque out to whoever slows down beside it, each one once a day's ride. */
export class Reader {
  constructor() { this.grid = null; this.read = new Set(); this.wait = 0; }
  async load() { const L = await sites(), g = new Grid(64); for (const s of L) if (!s.plain || s.by) g.add(s, s.x, s.z, s.x, s.z); this.grid = g; }
  /** The place to tell about now, or null. v: metres a second; dt: seconds since the last call. */
  near(x, z, v, dt) {
    if ((this.wait -= dt) > 0 || !this.grid || Math.abs(v) > 3.4) return null; let best = null, rank = 1e9;
    for (const s of this.grid.near(x, z, 30)) { const d = Math.hypot(s.x - x, s.z - z), r = ORDER.indexOf(s.level) * 100 + d; if (d < REACH[s.level] && r < rank && !this.read.has(s.id)) { best = s; rank = r; } }
    this.wait = best ? 14 : .5; if (best) this.read.add(best.id); return best;
  }
}
