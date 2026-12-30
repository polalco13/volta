// Dares that come up by themselves in free riding. Leave them alone and they go away.
import { project } from '../data.js'; import { BCN } from '../city.js'; import { DARES as TOWN, MARKET } from '../cities/vilafranca-missions.js'; import { on, emit } from './bus.js'; import { km } from './hud.js';
const at = (lat, lon, r) => { const [x, z] = project(lat, lon); return P => Math.hypot(P.x - x, P.z - z) < r; }, inn = re => (P, G) => re.test(G.street);
const CATALUNYA = BCN ? at(41.3870, 2.1700, 70) : at(41.34708, 1.69675, 60), SAGRADA = BCN ? at(41.4036, 2.1744, 260) : at(41.34685, 1.69740, 200), BISBE = at(41.38328, 2.17644, 90), GRACIA = at(41.40066, 2.15677, 60), TIBIDABO = at(41.4225, 2.1187, 450), PASSEIG = inn(/^Passeig de Gràcia$/), ARAGO = inn(/^Carrer d'Aragó|^Carrer d’Aragó/), RAMBLA = inn(/^La Rambla|^Rambla d/), CARMEL = at(41.4190, 2.1590, 420), SANTS = inn(/^Carrer de Sants$|^Carrer de la Creu Coberta$/), ANDREU = inn(/^Carrer Gran de Sant Andreu$/), EIX = (P, G) => /Eixample/i.test(G.hood);
/** when: may it come up here? k, n: what is counted and how much; max: the longest counts, not the sum; stop: events that end it; secs: time to do it in; gift: a hat of hats.js */
export const DARES = [
  { id: 'pigeons', name: 'Colomaire', text: BCN ? 'Scatter 50 pigeons in Plaça de Catalunya' : 'Scatter 20 pigeons in Plaça de Jaume I', when: CATALUNYA, k: 'pigeons', n: BCN ? 50 : 20, pts: 500 },
  { id: 'thief', name: 'Stop the thief!', text: 'Knock the thief off their feet. Gently', event: 'theft', k: 'thiefdown', n: 1, stop: ['thiefgone'], pts: 1000, gift: 'barretina', secs: 60 },
  { id: 'bus', name: 'Faster than the bus', text: 'Ten blocks. Beat the bus beside you', when: (P, G) => EIX(P, G) && !!G.bus(), k: 'race', n: 1130, pts: 900, race: true },
  { id: 'paella', name: 'Do not stir it', text: 'Deliver the paella without spilling: no hops, no hard brakes', when: (P, G) => G.job() === 'paella', k: 'delivered', n: 1, spill: true, pts: 1200 },
  { id: 'wave', name: 'The green wave', text: 'Five green lights along Carrer d’Aragó, no red', when: ARAGO, k: 'green', n: 5, stop: ['redlight'], pts: 800, still: 8 },
  { id: 'block', name: 'One block, one wheel', text: 'A wheelie as long as a block of the Eixample: 113 m', when: EIX, k: 'wheelie', n: 113, max: true, pts: 1500, unit: 'm' },
  { id: 'feet', name: 'From Tibidabo to the sea', text: 'All the way down without a foot on the ground', when: TIBIDABO, k: 'sea', n: 1, foot: true, pts: 5000, gift: 'helmet' },
  { id: 'gracia', name: 'Gràcia to the sea', text: 'Down to the beach without a foot on the ground', when: GRACIA, k: 'sea', n: 1, foot: true, pts: 2000 },
  { id: 'brakes', name: 'Who needs brakes', text: '800 m of Passeig de Gràcia without braking', when: PASSEIG, k: 'nobrake', n: 800, brake: true, pts: 600, unit: 'm' },
  { id: 'terrace', name: 'Three coffees, none spilt', text: 'Ride through three terraces without a knock', after: 'terrace', k: 'terrace', n: 3, pts: 700 },
  { id: 'bells', name: 'Excuse me!', text: `Ring at ten tourists at the ${BCN ? 'Sagrada Família' : 'basilica'}`, when: SAGRADA, k: 'bells', n: 10, pts: 500 },
  { id: 'kerb', name: 'Polishing the granite', text: 'Grind 40 m of kerb on Passeig de Gràcia', when: PASSEIG, k: 'grind', n: 40, pts: 800, unit: 'm' },
  { id: 'bisbe', name: 'Under the bishop', text: 'Pont del Bisbe on the back wheel', when: BISBE, k: 'gap:bisbe', n: 1, pts: 900 },
  { id: 'near', name: 'De poc, de poc!', text: 'Five near misses in 90 seconds', after: 'nearmiss', k: 'nearmiss', n: 5, secs: 90, pts: 800 },
  { id: 'long', name: 'Llarga i maca', text: 'One combo of 8 tricks', when: RAMBLA, k: 'tricks', n: 8, max: true, pts: 1200 },
  { id: 'carmel', name: 'All downhill from here', text: '500 m of Carmel without braking', when: CARMEL, k: 'nobrake', n: 500, brake: true, pts: 900, unit: 'm' },
  { id: 'sants', name: 'The longest shop window', text: 'Four near misses in 90 seconds on Carrer de Sants', when: SANTS, k: 'nearmiss', n: 4, secs: 90, pts: 700 },
  { id: 'andreu', name: 'Main street, one wheel', text: 'A wheelie of 60 m in Sant Andreu', when: ANDREU, k: 'wheelie', n: 60, max: true, pts: 900, unit: 'm' },
  { id: 'escape', name: 'No em pillaràs', text: `Shake off the ${BCN ? 'Guardia Urbana' : 'police'}`, event: 'chase', k: 'escaped', n: 1, stop: ['fined'], pts: 600 },
].filter(d => BCN || ['pigeons', 'thief', 'terrace', 'bells', 'near', 'long', 'escape'].includes(d.id)) // the others are tied to a street of Barcelona
  .concat(BCN ? [] : TOWN.map(d => ({ ...d, when: d.near ? at(...d.near) : d.market ? (P, G) => !MARKET.shut && d.street.test(G.street) : d.street ? inn(d.street) : (P, G) => G.job() === d.job })));
export class Dares {
  constructor(o) {
    Object.assign(this, o); this.now = null; this.cool = {}; this.t = 0; this.wait = 25; this.street = this.hood = '';
    for (const d of DARES) { if (d.event) on(d.event, () => this.offer(d)); for (const e of d.stop || []) on(e, () => { if (this.now?.d === d && this.now.t > .5) this.drop('Missed'); }); } on('thiefdown', () => this.count('thiefdown', 1)); on('escaped', () => this.count('escaped', 1)); on('fall', () => { if (this.now?.d.spill) this.now.spilt = 1; if (this.now?.d.foot) this.drop('A foot on the ground'); });
  }
  get done() { return this.saved.done; }
  /** The bus nearest to the rider that goes the same way, if there is one close by. */
  bus() { const P = this.bike.pos, y = this.bike.yaw; return this.traffic.v.find(v => /bus/.test(this.traffic.types[v.t].id) && Math.hypot(v.x - P.x, v.z - P.z) < 20 && Math.cos(v.yaw - y) > .8 && v.v > 1.5); }
  job() { return this.game.job?.j.id; }
  offer(d) { if (this.now || this.busy() || this.done.includes(d.id) && (this.cool[d.id] ?? -999) > this.t - 600 || (this.cool[d.id] ?? -999) > this.t - 100) return false; this.now = { d, n: 0, t: 0, away: 0, idle: 0, spilt: 0, them: 0, bus: d.race ? this.bus() : null }; this.sound.ping(988, .16, .05, 'triangle'); this.sound.ping(1319, .3, .05, 'triangle', .12); this.hud.pop(d.name, 0, { gap: true, note: d.text }); return true; }
  count(k, n, max) { const N = this.now; if (!N) { for (const d of DARES) if (d.after === k && !this.done.includes(d.id)) { if (this.offer(d)) this.now.n = n; return; } return; } if (N.d.k !== k) return; N.n = max || N.d.max ? Math.max(N.n, n) : N.n + n; if (N.n >= N.d.n) this.win(); }
  win() { const d = this.now.d, first = !this.done.includes(d.id); this.now = null; this.cool[d.id] = this.t; this.wait = 40; if (first) this.done.push(d.id); this.score.city(d.name, first ? d.pts : d.pts / 2, `${this.done.length} of ${DARES.length} dares`); this.fx.burst('confetti', this.bike); this.sound.found(); if (first && d.gift) this.gift(d.gift); emit('dare', { id: d.id }); this.save(); }
  drop(why) { const d = this.now?.d; if (!d) return; this.now = null; this.cool[d.id] = this.t; this.wait = 30; if (why) this.hud.pop(why, 0, { note: d.name }); }
  update(dt, clock, where) {
    this.t += dt; this.street = where.street; this.hood = where.hood; const P = this.bike.pos, B = this.bike, N = this.now, v = Math.abs(B.v);
    if (!N) { this.wait -= dt; if (this.wait > 0 || this.busy()) return; this.wait = 1.5; const L = DARES.filter(d => d.when && !this.done.includes(d.id) && (this.cool[d.id] ?? -999) < this.t - 240 && d.when(P, this)); if (L.length) this.offer(L[Math.floor(this.t * 7) % L.length]); return; }
    const d = N.d; N.t += dt; if (this.busy()) return this.drop(); if (d.secs && N.t > d.secs) return this.drop('Too late'); if (d.when && !d.foot && !d.race && !d.spill) { N.away = d.when(P, this) ? 0 : N.away + dt; if (N.away > 14) return this.drop(); } if (d.still) { N.idle = v < .5 ? N.idle + dt : 0; if (N.idle > d.still) return this.drop('The wave has gone'); }
    if (d.race) { const b = N.bus, bv = b && !b.gone ? b.v : 4.6; N.them += bv * dt; this.count('race', v * dt); if (this.now && N.them > d.n) this.drop('The bus was faster'); }
    if (d.brake) { if (this.I.brake && v > 1) { N.n = 0; if (N.t > 3 && !N.told) { N.told = 1; this.hud.pop('Braked!', 0, { note: 'From the start again' }); } } else this.count('nobrake', Math.max(0, v) * dt); }
    if (d.foot) { if (B.feel.foot > .5 && N.t > 4) return this.drop('A foot on the ground'); if (this.shore(P) < 130) this.count('sea', 1); }
    if (d.spill) { const jump = this.tricks.mode === 'air' ? .5 : 0; N.spilt += (Math.max(0, Math.abs(B.lean) - .3) * .5 + (this.I.brake && v > 4 ? .09 : 0) + B.jolt * .05 + jump) * dt; if (N.spilt >= 1) return this.drop(d.wet || 'Paella on the road'); if (this.job() !== (d.job || 'paella')) { if (this.delivered) this.count('delivered', 1); else this.drop(); } }
  }
  board() { const N = this.now; if (!N) return null; const d = N.d, k = Math.min(1, N.n / d.n); let text = d.text; if (d.race) text += `. You ${Math.min(10, Math.floor(N.n / 113))}, bus ${Math.floor(N.them / 113)} blocks`; else if (d.spill) text += `. ${d.left || 'In the pan'}: ${Math.round((1 - N.spilt) * 100)}%`; else if (d.foot) text += `. ${km(this.shore(this.bike.pos))} km to go`; else if (d.n > 1) text += `. ${Math.max(0, Math.floor(N.n))} of ${d.n}${d.unit ? ' ' + d.unit : ''}`; if (d.secs) text += `. ${Math.ceil(d.secs - N.t)} s left`; return { title: d.name, text, ...(d.foot || d.spill || d.n === 1 ? {} : { k }) }; }
}
