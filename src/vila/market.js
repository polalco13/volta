// The Saturday market on Rambla de Sant Francesc: two rows of stalls back to back along the promenade, and somebody behind each table.
// The Rambla is one of the places the town hall names for it; the real one is on Saturdays from 8 to 14 h (turismevilafranca.com, "El Mercat dels dissabtes"), and so is this one: src/vila/hours.js knows the day, and at the end of the Rambla one can wait for Saturday. Number and order of the stalls are INVENTED.
import { Fleet } from '../world.js'; import { hash } from '../data.js'; import { MARKET } from '../cities/vilafranca-missions.js'; import { on } from '../play/bus.js';
const KINDS = ['market_stall', 'market_stall', 'market_stall_cloth', 'market_stall_wine', 'market_stall', 'market_stall_cloth'], SELLERS = ['shopper_woman', 'chore_man', 'old_woman', 'dress_woman', 'polo_man', 'linen_woman'], HALF = [1.9, 1.25];

/** Where each stall stands: { kind, x, z, yaw }, yaw the way its customers' side looks. free(x, z): is there room for a body? */
export function plan({ from: [ax, az], to: [bx, bz], rows, step, gap }, free) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, out = [];
  rows.forEach(([off, face], r) => {
    const yaw = Math.atan2(uz * face, ux * face); let n = 1; // where a tree or a drum is in the way the stall moves along the row until it fits
    for (let t = step / 2; t < L - step / 2;) {
      if (n % gap === 0) { n++; t += step; continue; } /* a way through between two blocks */ let put = null;
      for (const a of [0, -.5 * face, -face]) { /* away from the backs of the other row */ const x = ax + ux * t - uz * (off + a), z = az + uz * t + ux * (off + a); let ok = true; for (const a of [-HALF[0], 0, HALF[0]]) for (const b of [-HALF[1], 0, HALF[1]]) ok &&= free(x + ux * a - uz * b, z + uz * a + ux * b); if (ok) { put = { x, z }; break; } }
      if (!put) { t += .4; continue; } out.push({ kind: KINDS[Math.floor(hash(n * 5 + r, 71) * KINDS.length)], ...put, yaw }); n++; t += step;
    }
  });
  return out;
}

export class Market {
  constructor(G) { Object.assign(this, { G, fleets: [], stalls: [], walls: [], up: false }); MARKET.shut = true; }
  async start() {
    const { streets: S, world, traffic } = this.G; if (!S || !world) return this;
    // the walls of the houses round it come with their cells: the stalls are set up when she is near for the first time on a market day
    this.look = setInterval(() => this.check(S, world, traffic.people), 900); on('clock', () => { this.jump = performance.now(); }); on('hours', () => this.check(S, world, traffic.people)); return this;
  }
  /** Is it Saturday morning? While the Festa Major is on, its acts need the Rambla. */
  get day() { return !!this.G.vila.hours?.open('market') && !this.G.vila.festa?.on; }
  /** Looks whether the stalls ought to stand, and sets them up or packs them away: at once if nobody sees it, else one by one. */
  check(S, world, people) {
    const day = this.day, p = this.G.bike.pos, [x, z] = MARKET.from, [u, v] = MARKET.to; MARKET.shut = !day; if (this.G.vila.stall?.job) return; /* nobody packs up under her hands */
    if (!this.stalls.length) { if (!day || this.busy || Math.hypot(p.x - (x + u) / 2, p.z - (z + v) / 2) > 330) return; this.busy = setTimeout(() => this.set(S, world, people).catch(e => console.error('market', e)).then(() => { this.busy = 0; }), 800); return; }
    if (this.busy || this.up === day) return; const far = Math.hypot(p.x - (x + u) / 2, p.z - (z + v) / 2) > 230, still = far || performance.now() - (this.jump || 0) < 2500; /* the clock was moved: nobody saw the time between */ this.up = day; const L = this.stalls.map((q, i) => i); if (day) L.reverse();
    if (still) return L.forEach(i => this.put(i, day)); this.busy = setInterval(() => { const n = L.findIndex(i => this.hid(this.stalls[i])), i = L.splice(n < 0 ? 0 : n, 1)[0]; if (i === undefined) { clearInterval(this.busy); this.busy = 0; return; } this.put(i, day); const q = this.stalls[i], c = this.G.bike.pos, d = Math.hypot(q.x - c.x, q.z - c.z); if (d < 40) this.G.sound.one?.('gear', .1 / (1 + (d / 8) ** 2), { rate: .7 + hash(i, 3) * .5 }); }, 420);
  }
  /** Behind the eye? */
  hid(q) { const e = this.G.camera.matrixWorld.elements, dx = q.x - e[12], dz = q.z - e[14]; return -(dx * e[8] + dz * e[10]) < Math.hypot(dx, dz) * .3; }
  async set(S, world, people) {
    const free = (x, z) => S.surface(x, z) >= 0 && !S.resolve({ x, z }, .5) && !S.bumpPosts({ x, z }, .35); this.stalls = plan(MARKET, free).map(q => ({ ...q, y: S.height(q.x, q.z) }));
    for (const kind of new Set(KINDS)) { const f = await new Fleet(world.scene, kind, [], { near: 34, far: 260, maxNear: 12, maxFar: 40 }).load(); if (f) { for (const c of [f.a, f.b]) for (const m of c?.meshes || []) await this.G.firsts.ready(m, world.scene); world.fleets.push(f); this.fleets.push(f); } }
    this.up = this.day; if (this.up) this.stalls.forEach((q, i) => this.put(i, true));
  }
  /** One stall with its table and its people, up or away. */
  put(i, up) {
    const q = this.stalls[i], S = this.G.streets, people = this.G.traffic.people, f = this.fleets.find(f => f.id === q.kind); if (!!q.up === up) return; q.up = up; f?.[up ? 'join' : 'leave']([q]);
    if (!up) { for (const n of q.walls) S.removeWall(n); for (const [o, x, z] of q.spots) people.spots.take(o, x, z, x, z); for (const p of people.p) if (q.spots.some(([o]) => o.id === p.spot)) p.gone = 1; return; }
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (a, b) => [q.x + c * a - s * b, q.z + s * a + c * b], P = [[-1.8, -1.2], [1.8, -1.2], [1.8, -.08], [-1.8, -.08]].map(p => at(...p)); // the table is solid, the seller's side is open
    q.walls = P.map((p, j) => S.wall(p[0], p[1], ...P[(j + 1) % 4])); q.spots = []; const spot = (o, x, z) => { o = { ...o, x, z, how: 'work', p: 1 }; people.spots.add(o, x, z, x, z); people.taken.delete(o.id); q.spots.push([o, x, z]); };
    { const b = this.G.bike.pos, dx = b.x - q.x, dz = b.z - q.z, a = dx * c + dz * s, d = -dx * s + dz * c; if (Math.abs(a) < 2.2 && Math.abs(d) < 1.6) [b.x, b.z] = at(a, -1.9); } /* she stood where the table comes: now she is the first customer */
    spot({ id: 8e6 + i, yaw: q.yaw, who: SELLERS[i % SELLERS.length] }, ...at((hash(i, 5) - .5) * 1.4, .42)); if (i % 2) spot({ id: 8e6 + 500 + i, yaw: q.yaw + Math.PI }, ...at((hash(i, 8) - .5) * 2, -1.75));
  }
}
