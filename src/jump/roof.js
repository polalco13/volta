// A roof as a floor to walk on. It answers what Foot asks of a carrier's floor (src/transit/floor.js), from the solid houses of the pigeon's world. Places are metres from where she landed.
import { H } from '../land.js';

const STEP = .6, DOWN = .5, RIM = .75; // metres: a step up, a step down, and how far she keeps from where it falls away (the parapets are thinner than that, and not solid)
const ROUND = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]];
export class Roof {
  /** solid: PigeonWorld. o: { x, y, z }, where she landed, y a true height. */
  constructor(solid, o) { this.solid = solid; this.o = o; this.at = 0; this.q = { top: 60 }; }
  /** The roof under a place, or null where it is too steep to stand or falls away. */
  under(x, z, y) { const { o, solid } = this, X = o.x + x, Z = o.z + z, g = H(X, Z), f = solid.floor(X, o.y + y - g + STEP, Z), h = f.y + g - o.y; return h < y - DOWN || f.s < .55 ? null : h; }
  /** How much of what lies around a place is air: 0 to 8. */
  air(x, z, y) { let n = 0; for (const [u, v] of ROUND) if (this.under(x + u * RIM, z + v * RIM, y) === null) n++; return n; }
  /** Null as well where she would come closer to the edge than she stands: whoever landed on the rim can still walk in. */
  height(x, z, y) { const h = this.under(x, z, y); if (h === null) return null; const n = this.air(x, z, h); if (n > (this.rim ?? n)) return null; return h; }
  /** Where she stands now. */
  stand(x, z, y) { this.rim = this.air(x, z, y); }
  piece(x, z, y) { const h = this.height(x, z, y); this.at = h ?? y; return this.q; }
  sound() { return 'stone'; }
  resolve(l, r, y) { const { o, solid } = this, X = o.x + l.x, Z = o.z + l.z, p = { x: X, y: o.y + y - H(X, Z) + .95, z: Z }, h = solid.hit(p, r + .06); if (h && Math.abs(h.y) < .7) { l.x = p.x - o.x; l.z = p.z - o.z; return true; } return false; }
  room(x, y, z, dx, dz, far) { const { o, solid } = this, X = o.x + x, Z = o.z + z, h = solid.ray({ x: X, y: o.y + y - H(X, Z), z: Z }, { x: dx, y: 0, z: dz }, far, false); return h ? Math.max(.15, h.t - .25) : far; }
}
