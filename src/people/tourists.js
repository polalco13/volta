import { clamp, project } from '../data.js';
import { HOUSES } from '../modernista.js';
import { BCN } from '../city.js';
import { district } from '../district.js';
import { SIGHTS, STARTS } from '../places.js';
import { MARKET } from '../cities/vilafranca-missions.js';

const BUSIEST = new Set([
  'Sagrada Família', 'Park Güell', 'Arc de Triomf', 'Barcelona Cathedral', 'Santa Maria del Mar',
  'Casa Batlló', 'Casa Milà', 'La Boqueria', 'Plaça Reial', 'Columbus', 'Font Màgica', 'Palau Nacional',
]);
const WALKS = new Set(['La Rambla', 'Plaça de Catalunya', 'Barceloneta beach', 'Gothic Quarter', 'Passeig de Gràcia']);
const walks = STARTS.filter(([name]) => WALKS.has(name));
const sights = [...SIGHTS, ...HOUSES, ...walks].map(([name, lat, lon, radius]) => {
  const [x, z] = project(lat, lon), busy = BUSIEST.has(name) || WALKS.has(name);
  const r = WALKS.has(name) || typeof radius !== 'number' ? 70 : radius;
  return { x, z, reach: r + (busy ? 145 : 65), view: r + (busy ? 65 : 28), extra: busy ? .5 : .25 };
});

/** How busy the streets are here, beside Barcelona: a town of forty thousand has fewer people about, and its fields hardly any. ESTIMATED. */
/** Vilafranca: how many are about at this hour, 1 at noon (src/vila/pulse.js). */
export const TOWN = { k: 1 };
const [MX, MZ] = [0, 1].map(i => (MARKET.from[i] + MARKET.to[i]) / 2);
export const bustle = (x, z) => BCN ? 1 : !MARKET.shut && Math.hypot(x - MX, z - MZ) < 90 ? 1.35 /* the market */ : { gracia: .8, santandreu: .6, noubarris: .42, zonafranca: .2, collserola: .07 }[district(x, z)] * TOWN.k;

export function crowdAt(x, z) {
  let extra = 0;
  for (const s of sights) {
    const dx = x - s.x, dz = z - s.z;
    if (Math.abs(dx) >= s.reach || Math.abs(dz) >= s.reach) continue;
    const weight = clamp((1 - Math.hypot(dx, dz) / s.reach) / .4, 0, 1);
    extra = Math.max(extra, s.extra * weight);
  }
  return (1 + extra) * bustle(x, z);
}

export function visitor(P, x, z) {
  const id = P.who(x, z, 'tour');
  if (!/runner|builder|guardia|sweeper|waiter|skater/.test(id) && P.rnd() > .25) return id;
  const tourist = P.rnd() < .5 ? 'tourist_man' : 'tourist_woman';
  return P.B[tourist] ? tourist : id;
}

function open(S, x, z) {
  const ground = S.surface(x, z);
  return (ground === 1 || ground === 3) && !S.resolve({ x, z }, .36) && !S.bumpPosts({ x, z }, .3);
}

function view(S, nearby, x, z) {
  let best, distance = Infinity;
  for (const s of nearby) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < 7 || d >= s.view || d >= distance) continue;
    const k = Math.min(.5, 8 / d);
    if (!S.clear(x, z, x + (s.x - x) * k, z + (s.z - z) * k)) continue;
    best = s;
    distance = d;
  }
  return best;
}

export class Tourists {
  constructor(people, bodies) {
    this.people = people;
    this.bodies = bodies;
    this.next = 0;
    this.reserve = 0;
  }

  update(B, want, cold) {
    const P = this.people, S = P.s;
    if (!cold && P.t < this.next) return;
    this.next = P.t + .4;
    const nearby = sights.filter(s => Math.hypot(s.x - B.x, s.z - B.z) < s.view + 52);
    let count = 0;
    for (const p of P.p) {
      if (p.how !== 'sight' || p.gone) continue;
      const distance = Math.hypot(p.x - B.x, p.z - B.z);
      if (distance > 68 && !p.ctl) { p.gone = true; continue; }
      if (distance < 45) count++;
      if (p.ctl || p.fallen || p.g || p.dg || p.rest > P.t) continue;
      if (p.walkUntil > P.t && Math.hypot(p.x - p.home[0], p.z - p.home[1]) > .5) continue;
      if (p.walkUntil) this.pause(p);
      else this.stroll(p);
    }
    this.reserve = 0;
    if (!nearby.length) return;
    const target = Math.round(want * .12);
    for (let i = 0; i < (cold ? 140 : 12) && count < target && P.p.length < want; i++) {
      const a = P.rnd() * Math.PI * 2, d = cold ? 5 + P.rnd() * 36 : 20 + P.rnd() * 22;
      const x = B.x + Math.sin(a) * d, z = B.z - Math.cos(a) * d;
      if (!open(S, x, z) || !S.clear(B.x, B.z, x, z) || P.p.some(p => Math.hypot(p.x - x, p.z - z) < 1.4)) continue;
      const sight = view(S, nearby, x, z);
      if (!sight) continue;
      const yaw = Math.atan2(sight.x - x, z - sight.z);
      const p = P.make({ id: visitor(P, x, z), x, z, yaw, mode: 'stand', how: 'sight', sight, home: [x, z, yaw] });
      if (!p) break;
      if (P.rnd() < .5) this.pause(p);
      else this.stroll(p);
      count++;
    }
    this.reserve = clamp(target - count, 0, 6);
  }

  pause(p) {
    const P = this.people, s = p.sight, duration = 3 + P.rnd() * 5;
    p.home = [p.x, p.z, Math.atan2(s.x - p.x, p.z - s.z)];
    p.walkUntil = 0;
    p.rest = P.t + duration;
    p.gaze = -.12 - P.rnd() * .28;
    if (p.R !== 'camera' && P.rnd() < .8) this.bodies.gest(p, 'film', duration - .4);
  }

  stroll(p) {
    const P = this.people, S = P.s;
    p.gaze = undefined;
    for (let i = 0; i < 8; i++) {
      const a = P.rnd() * Math.PI * 2, d = 3 + P.rnd() * 7;
      const dx = Math.sin(a) * d, dz = -Math.cos(a) * d, x = p.x + dx, z = p.z + dz;
      if (!open(S, x, z) || !open(S, p.x + dx / 2, p.z + dz / 2) || !S.clear(p.x, p.z, x, z)) continue;
      if (!view(S, [p.sight], x, z) || P.p.some(q => q !== p && q.home && Math.hypot(q.home[0] - x, q.home[1] - z) < 1.1)) continue;
      p.home = [x, z, a];
      p.walkUntil = P.t + d / .9 + 3;
      return;
    }
    this.pause(p);
  }
}
