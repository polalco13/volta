// The Saturday market on Rambla de Sant Francesc: two rows of stalls back to back along the promenade, and somebody behind each table.
// The Rambla is one of the places the town hall names for it; the real one is on Saturdays from 8 to 14 h. Here it stands every day, or hardly anybody would ever see it. Number and order of the stalls are INVENTED.
import { Fleet } from '../world.js'; import { hash } from '../data.js'; import { MARKET } from '../cities/vilafranca-missions.js';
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
  constructor(G) { Object.assign(this, { G, fleets: [], stalls: [] }); }
  async start() {
    const { streets: S, world, traffic } = this.G; if (!S || !world) return this;
    // the walls of the houses round it come with their cells: the stalls are set up when she is near for the first time
    this.look = setInterval(() => { const p = this.G.bike.pos, [x, z] = MARKET.from, [u, v] = MARKET.to; if (Math.hypot(p.x - (x + u) / 2, p.z - (z + v) / 2) > 330) return; clearInterval(this.look); setTimeout(() => this.set(S, world, traffic.people).catch(e => console.error('market', e)), 800); }, 900); return this;
  }
  async set(S, world, people) {
    const free = (x, z) => S.surface(x, z) >= 0 && !S.resolve({ x, z }, .5) && !S.bumpPosts({ x, z }, .35); this.stalls = plan(MARKET, free);
    for (const kind of new Set(KINDS)) { const L = this.stalls.filter(q => q.kind === kind).map(q => ({ ...q, y: S.height(q.x, q.z) })), f = await new Fleet(world.scene, kind, L, { near: 34, far: 260, maxNear: 12, maxFar: 40 }).load(); if (f) { for (const c of [f.a, f.b]) for (const m of c?.meshes || []) await this.G.firsts.ready(m, world.scene); world.fleets.push(f); this.fleets.push(f); } }
    this.stalls.forEach((q, i) => {
      const c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (a, b) => [q.x + c * a - s * b, q.z + s * a + c * b], P = [[-1.8, -1.2], [1.8, -1.2], [1.8, -.08], [-1.8, -.08]].map(p => at(...p)); // the table is solid, the seller's side is open
      P.forEach((p, j) => { const o = P[(j + 1) % 4]; S.wall(p[0], p[1], o[0], o[1]); }); const [x, z] = at((hash(i, 5) - .5) * 1.4, .42); people.spots.add({ id: 8e6 + i, x, z, yaw: q.yaw, how: 'work', p: 1, who: SELLERS[i % SELLERS.length] }, x, z, x, z);
      if (i % 2) { const [u, v] = at((hash(i, 8) - .5) * 2, -1.75); people.spots.add({ id: 8e6 + 500 + i, x: u, z: v, yaw: q.yaw + Math.PI, how: 'work', p: 1 }, u, v, u, v); }
    });
  }
}
