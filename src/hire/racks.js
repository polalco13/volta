// The city's bike stands and who stands at them: bicycles of people, locked, and the shared bikes of Cooltra, Lime and Bolt. docs/HIRE.md has the sums.
// Where the stands are comes with each cell (src/models/aparcabicis.js, placed by tools/bake.mjs); public/data/racks.json lists them for the whole city, for the maps and for bikes whose true place is known.
// Every place is drawn for once a day: a number between 0 and 1 against the chance for that place, and it is taken or it is not. The same day gives the same city to everybody.
import { hash } from '../data.js';
import { district, districtsReady } from '../district.js';
import { Grid } from '../streets.js';
import { cellOf } from '../pack.js';
import { BRANDS, SHARED, hire } from './brands.js';

/** Places at one unit of three stands: along the kerb, and which way the bicycle points. Neighbours look opposite ways, so that their bars do not meet, and every one has its stand on its right. */
const PLACES = [[-1.18, 1], [-.62, -1], [-.28, 1], [.28, -1], [.62, 1], [1.18, -1]], LEAN = .045;
/** How many of a hundred places a bicycle of somebody's own takes. Our guess; nobody counts them. */
const OWN = { '*': .42, gracia: .58, born: .56, raval: .52, gotic: .5, santantoni: .52, eixample_esquerra: .5, eixample_dreta: .48, poblenou: .5, vilaolimpica: .5, sagrada: .48, fortpienc: .48, barceloneta: .46, montjuic: .2, zonafranca: .22, collserola: .2, vallvidrera: .2, carmel: .28, horta: .3, noubarris: .3 };
/** How the shared bikes spread over the quarters, in thousandths: 85 % by the 1,501 places where Donkey Republic wanted its bikes, 15 % by where Cooltra's 84 stood; both feeds read on 26 December 2026. */
const SHARE = { eixample_esquerra: 105, eixample_dreta: 98, gracia: 67, poblenou: 76, glories: 65, sagrada: 47, santgervasi: 61, fortpienc: 42, clot: 40, lescorts: 34, vilaolimpica: 31, santantoni: 28, diagonalmar: 29, barceloneta: 27, raval: 27, born: 23, passeig: 20, besos: 20, sagrera: 19, portvell: 20, guinardo: 18, santandreu: 18, poblesec: 14, gotic: 13, sants: 12, pedralbes: 12, hostafrancs: 9, zonafranca: 7, noubarris: 6, ciutadella: 5, montjuic: 4, collserola: 2, horta: 2, carmel: 1, sarria: 2, vallvidrera: 0 };
/** The number of a place that belongs to no stand: a bike left in the street. */
const ASTRAY = 9;
const REACH = 250, NEAR = 60, CODE = ['', 'own', ...SHARED], dm = v => Math.round(v * 10), keyOf = (x, z, i) => `${dm(x)},${dm(z)},${i}`;

export class Racks {
  constructor(props) { this.p = props; this.s = props.s; this.live = new Map(); this.changes = new Map(); this.stations = new Map(); this.here = new Set(); this.slots = new Map(); this.cells = new Map(); this.astray = new Map(); this.grid = new Grid(48); this.day = Math.floor(Date.now() / 864e5); this.units = []; this.places = {}; this.version = 0; }
  async load() {
    await districtsReady; try { const r = await fetch('./data/racks.json'); if (!r.ok) throw new Error(r.status); const { at } = await r.json(), a = Uint8Array.from(atob(at), c => c.charCodeAt(0)); for (let i = 0; i < a.length; i += 6) this.units.push([((a[i] | a[i + 1] << 8 | a[i + 2] << 16) - 2 ** 23) / 10, ((a[i + 3] | a[i + 4] << 8 | a[i + 5] << 16) - 2 ** 23) / 10]); } catch (e) { console.warn('no racks.json: the maps do not know the bike stands', String(e.message ?? e)); }
    this.town = new Grid(96); for (const u of this.units) { this.town.add(u, u[0], u[1], u[0], u[1]); const d = district(...u); this.places[d] = (this.places[d] || 0) + PLACES.length; }
    this.drawn = Uint8Array.from({ length: this.units.length * PLACES.length }, (_, n) => CODE.indexOf(this.draw(...this.units[n / PLACES.length | 0], n % PLACES.length) || '')); return this;
  }

  // ---- who stands where
  /** The chance that a place without a private bicycle holds a bike of this scheme. */
  chance(brand, d) { const n = this.places[d], all = this.total ??= Object.entries(SHARE).reduce((a, [q, v]) => a + (this.places[q] ? v : 0), 0); return n ? Math.min(.25, BRANDS[brand].fleet * (SHARE[d] || 0) / all / (n * (1 - (OWN[d] ?? OWN['*'])))) : .012; }
  /** 'own', a scheme, or null for an empty place: what the draw of the day says, without what is known better. */
  draw(x, z, i) {
    const a = dm(x), b = dm(z), d = district(a / 10, b / 10), roll = n => hash(a * 7 + i * 131 + n * 977, b * 3 + this.day * 37 + n); if (roll(1) < (OWN[d] ?? OWN['*'])) return 'own';
    let r = roll(2); for (const s of ['lime', 'bolt', 'cooltra']) { const p = this.chance(s, d); if (r < p) return s === 'cooltra' && this.live.size ? null : s; r -= p; } return null;
  }
  /** What stands at a place now: what the player changed goes before what the companies report, and that before the draw. */
  who(x, z, i) { const k = keyOf(x, z, i); return this.changes.has(k) ? this.changes.get(k) : this.live.has(k) ? 'cooltra' : this.draw(x, z, i); }
  /** Every unit of stands in the city with bikes of a scheme: [{ x, z, n }]. */
  standing(brand) {
    const at = new Map(), add = (x, z, n) => { const k = `${dm(x)},${dm(z)}`, o = at.get(k); if (o) o.n += n; else at.set(k, { x, z, n }); }, code = CODE.indexOf(brand), known = brand === 'cooltra' && this.live.size; if (!known) this.drawn.forEach((c, n) => { if (c === code) add(...this.units[n / PLACES.length | 0], 1); }); else for (const k of this.live.keys()) { const [a, b] = k.split(','); add(a / 10, b / 10, 1); }
    for (const [k, who] of this.changes) { const [a, b, i] = k.split(','), x = a / 10, z = b / 10, had = +i !== ASTRAY && (known ? this.live.has(k) : this.draw(x, z, +i) === brand); if (had !== (who === brand)) add(x, z, had ? -1 : 1); } return [...at.values()].filter(q => q.n > 0);
  }

  // ---- the stands round the rider
  /** The stands of a cell and their bicycles. */
  add(c) {
    this.cells.set(c.key, c); c.racks = []; for (const key of this.astray.keys()) this.stray(key, c);
    const L = c.L?.things.aparcabicis; if (!L?.length) return; const left = new Set(L), S = this.s, made = [];
    for (const q of L) { // units side by side are one rack with one name
      if (!left.delete(q)) continue; const G = [q]; for (let i = 0; i < G.length; i++) for (const o of left) if (Math.hypot(o.x - G[i].x, o.z - G[i].z) < 3.3) { left.delete(o); G.push(o); }
      const x = G.reduce((a, o) => a + o.x, 0) / G.length, z = G.reduce((a, o) => a + o.z, 0) / G.length, id = keyOf(G[0].x, G[0].z, 'r'), g = S.nearest(x, z, 45, 9), street = g && S.name[g.e] ? S.names[S.name[g.e] - 1] : '', d = this.stations.get(id) || { id, kind: 'rack', x, z }; this.stations.set(id, d); Object.assign(d, { name: street ? `Bike stands, ${street}` : 'Bike stands', road: g, slots: G.flatMap(o => PLACES.map((_, i) => this.slot(o, i, c, d))) }); made.push(d); c.racks.push(d); this.here.add(d);
    }
    for (const d of made) for (const s of d.slots) { this.grid.add(s, s.b.x, s.b.z, s.b.x, s.b.z); this.dress(s, this.who(s.at[0], s.at[1], s.at[2])); }
  }
  remove(c) { this.cells.delete(c.key); for (const d of c.racks || []) { this.here.delete(d); for (const s of d.slots) { this.grid.take(s, s.b.x, s.b.z, s.b.x, s.b.z); this.slots.delete(s.key); } d.slots = []; } c.racks = null; }
  /** Takes just this unit and its bikes out of a rack. Adjacent stands stay in service. */
  smash(o) {
    for (let i = 0; i < PLACES.length; i++) {
      const s = this.slots.get(keyOf(o.x, o.z, i)); if (!s) continue;
      this.dress(s, null);
      this.grid.take(s, s.b.x, s.b.z, s.b.x, s.b.z);
      this.slots.delete(s.key);
      s.d.slots = s.d.slots.filter(q => q !== s);
    }
    this.version++;
  }
  slot(o, i, c, d) {
    const [u, way] = PLACES[i], cs = Math.cos(o.yaw), sn = Math.sin(o.yaw), key = keyOf(o.x, o.z, i), j = n => hash(dm(o.x) + i * 17, dm(o.z) + n) - .5, v = -.10 * way + j(1) * .12, yaw = o.yaw + (way > 0 ? 0 : Math.PI) + j(2) * .07, b = { x: o.x + cs * u - sn * v, y: o.y, z: o.z + sn * u + cs * v, yaw, gone: true, state: {} };
    const s = { key, at: [o.x, o.z, i], c, d, rack: true, out: way, b, p: { x: b.x, z: b.z, yaw, state: { light: 0 } }, shown: {}, who: undefined, hers: false }; this.slots.set(key, s); return s;
  }
  /** Shows who stands at a place, and hides who stood there. */
  dress(s, who, hers = false) {
    if (s.who === who && s.hers === hers) return; s.who = who; s.hers = hers; s.b.gone = !who; s.b.brand = BRANDS[who] ? who : null; const P = this.p, want = { own: who === 'own', cable_lock: !s.d.astray && (!!s.b.brand || hers), ...Object.fromEntries(SHARED.map(b => [BRANDS[b].bike, who === b])) };
    for (const id in want) { let q = s.shown[id]; if (!q && want[id]) { q = s.shown[id] = { x: s.b.x, y: s.b.y, z: s.b.z, yaw: s.b.yaw, state: {} }; if (id === 'own') { P.clutter.add('rack_bike', [q], s.c); q.v = Math.floor(hash(dm(s.b.x), dm(s.b.z) + 5) * q.K.n); } else if (id === 'cable_lock') P.clutter.add(id, [q], s.c); else P.crowds.get(id) && s.c.give(id, [q]); } if (q) q.gone = !want[id]; }
    P.clutter.dirty = true; for (const b of SHARED) { const f = P.crowds.get(BRANDS[b].bike)?.f; if (f) f.dirty = true; }
  }
  /** Places within r metres. */
  *near(x, z, r) { for (const s of this.grid.near(x, z, r)) if (Math.hypot(s.b.x - x, s.b.z - z) < r) yield s; }

  // ---- what the rider does
  /** Her bike has gone from this place, or she took the one that stood here. */
  leave(s) { this.changes.set(s.key, null); this.version++; const now = this.slots.get(s.key); if (now) this.dress(now, null); if (s.d.astray) this.forget(s); }
  /** Her own bike stands here: it is drawn as hers, only the lock is ours. */
  hold(s) { this.changes.set(s.key, null); this.version++; const now = this.slots.get(s.key); if (now) this.dress(now, null, true); }
  /** She has done with the bike that she locked here: from now on it is one of the fleet. */
  hand(s, brand) { this.changes.set(s.key, brand); this.version++; const now = this.slots.get(s.key); if (now) this.dress(now, brand); }

  // ---- bikes left in the street
  /** Her hire ended away from the stands: a bike of the fleet stands here now, and anybody who rides with this scheme may take it. at: { x, y, z, yaw } */
  abandon({ x, y, z, yaw }, brand) { const key = keyOf(x, z, ASTRAY); this.astray.set(key, { x, y, z, yaw }); this.changes.set(key, brand); this.version++; const c = this.cells.get(cellOf(x) + '_' + cellOf(z)); if (c) this.stray(key, c); }
  /** Stands an abandoned bike in its cell. It is a rack of one place, which goes when its bike goes. */
  stray(key, c) {
    const { x, y, z, yaw } = this.astray.get(key); if (cellOf(x) + '_' + cellOf(z) !== c.key) return; const d = { id: key, kind: 'rack', astray: true, x, z, name: 'Left in the street' }, s = { key, at: [x, z, ASTRAY], c, d, rack: true, out: 1, b: { x, y, z, yaw, gone: true, state: {} }, p: { x, z, yaw, state: { light: 0 } }, shown: {}, who: undefined, hers: false };
    d.slots = [s]; c.racks.push(d); this.here.add(d); this.slots.set(key, s); this.grid.add(s, x, z, x, z); this.dress(s, this.changes.get(key));
  }
  forget(s) { this.astray.delete(s.key); this.changes.delete(s.key); this.slots.delete(s.key); this.here.delete(s.d); this.grid.take(s, s.b.x, s.b.z, s.b.x, s.b.z); s.c.racks = s.c.racks?.filter(d => d !== s.d); }

  // ---- bikes whose true place is known
  /** list: [[id, x, z], ...]. Each goes to the nearest stand with room; what changes near the eye waits until nobody looks. */
  report(list) {
    const had = this.at ??= new Map(), used = new Map(), at = new Map(), empty = !this.live.size;
    for (const [id, x, z] of list) { const o = had.get(id); if (o && Math.hypot(o.x - x, o.z - z) < 15 && !used.has(o.key)) { used.set(o.key, id); at.set(id, o); } }
    if (empty && list.length) this.live.set('', ''); // from here on the draw leaves this scheme out
    for (const [id, x, z] of list) { if (at.has(id)) continue; const key = this.room(x, z, used); if (key) { used.set(key, id); at.set(id, { x, z, key }); } }
    this.at = at; this.live = used; this.due = new Set(this.slots.keys()); this.version++; return at.size;
  }
  room(x, z, used) {
    for (const r of [40, 100, REACH]) { let best = null, bd = r; for (const u of this.town.near(x, z, r)) { const d = Math.hypot(u[0] - x, u[1] - z); if (d >= bd) continue; const open = PLACES.findIndex((_, i) => { const k = keyOf(u[0], u[1], i); return !used.has(k) && !this.changes.has(k) && !this.draw(u[0], u[1], i); }); if (open >= 0) { bd = d; best = keyOf(u[0], u[1], open); } } if (best) return best; } return null;
  }
  /** After a report: puts right what is far from the eye or behind it. sees(x, z): can it be seen? */
  settle(x, z, sees) { if (!this.due?.size) return; let n = 0, seen = 0; for (const k of this.due) { if (++seen > 700) break; const s = this.slots.get(k); if (!s) { this.due.delete(k); continue; } const w = s.hers ? null : this.who(...s.at); if (w === s.who) { this.due.delete(k); continue; } if (Math.hypot(s.b.x - x, s.b.z - z) < NEAR && sees(s.b.x, s.b.z)) { this.due.delete(k); this.due.add(k); /* to the end of the queue */ continue; } this.dress(s, w); this.due.delete(k); if (++n > 20) break; } }
}
