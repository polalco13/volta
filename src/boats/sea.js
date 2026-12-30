// Where a small boat can go: water, what stands or floats in it, the swimmers' strip along the beaches and the edge of the city.
// No three.js and no page here, so that it can be checked with node.
import { Grid } from '../grid.js';
import { MOUNDS } from '../port/quay/plan.js';
import { pontoons } from '../port/quay/floor.js';

/** SWIM: metres to keep from the yellow buoys. SAND: metres to keep from a beach where it has none. RIM: metres to keep from the edge of what is drawn. */
const SWIM = 42, SAND = 50, RIM = 28;
const NOT_WATER = 1, PIER = 2, HULL = 3, SHOAL = 4, OPEN = 5;
/** What the player is told about the two lines that no wall marks. */
export const WHY = { [SHOAL]: ['Swimmers only', 'Boats stay outside the yellow buoys.'], [OPEN]: ['Only open sea out there', 'The city ends here. Turn back towards the coast.'] };

const pointInside = (t, x, z) => {
  const a = (x - t[2]) * (t[1] - t[3]) - (t[0] - t[2]) * (z - t[3]), b = (x - t[4]) * (t[3] - t[5]) - (t[2] - t[4]) * (z - t[5]), c = (x - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (z - t[1]);
  return !((a < 0 || b < 0 || c < 0) && (a > 0 || b > 0 || c > 0));
};
const distance = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

export class Sea {
  /**
   * river: { v, i }, the triangles of the sea and the harbour. ring: outline of the city. buoys: [x, z] of the yellow buoys.
   * surface(x, z): what lies underfoot, see streets.surface(). afloat(): lists of the boats and ships round about, each { x, z, yaw, length, beam }.
   */
  constructor({ river, ring = [], buoys = [], surface, afloat = () => [] }) {
    Object.assign(this, { ring, surface, afloat });
    this.water = new Grid(96); this.solid = new Grid(32); this.buoys = new Grid(64);
    const { v, i } = river;
    for (let k = 0; k < i.length; k += 3) {
      const t = [0, 1, 2].flatMap(q => [v[i[k + q] * 2], v[i[k + q] * 2 + 1]]);
      this.water.add(t, Math.min(t[0], t[2], t[4]), Math.min(t[1], t[3], t[5]), Math.max(t[0], t[2], t[4]), Math.max(t[1], t[3], t[5]));
    }
    for (const q of pontoons) this.line(q.a, q.b, q.w);
    for (const m of MOUNDS) { // blocks from the crest down to the water's edge
      this.path(m.outer, 1); this.path(m.crest, 6);
      m.outer.forEach((p, k) => this.line(p, m.crest[Math.min(k, m.crest.length - 1)], 4));
    }
    for (const [x, z] of buoys) this.buoys.add([x, z], x, z, x, z);
  }
  path(points, r) { for (let k = 1; k < points.length; k++) this.line(points[k - 1], points[k], r); }
  line(a, b, r) { this.solid.add([a[0], a[1], b[0], b[1], r], Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r); }

  /** Is there water on the map? */
  wet(x, z) { return (this.water.cell(x, z) ?? []).some(t => pointInside(t, x, z)); }
  /** What a boat would touch at a place: 0 for nothing. `own` is the boat that asks. */
  touch(x, z, own) {
    if (!this.wet(x, z)) return NOT_WATER;
    for (const q of this.solid.cell(x, z) ?? []) if (distance(x, z, q[0], q[1], q[2], q[3]) < q[4]) return PIER;
    for (const list of this.afloat()) for (const b of list) if (b !== own && this.aboard(b, x, z)) return HULL;
    return 0;
  }
  /** Is a place inside the outline of a boat? Its bow is pointed: the first third narrows. */
  aboard(b, x, z) {
    const dx = x - b.x, dz = z - b.z, half = b.length / 2;
    if (Math.abs(dx) > half + b.beam || Math.abs(dz) > half + b.beam) return false;
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), along = dx * s - dz * c, across = Math.abs(dx * c + dz * s);
    if (Math.abs(along) > half) return false;
    return across < b.beam / 2 * Math.min(1, (half - along) / (half * .66) + .1);
  }
  /** Where no wall stands: how far, in metres, a boat is over the line, which way leads back, and what the line is. Null where it may go. */
  limit(x, z) {
    let deep = 0, nx = 0, nz = 0, why = 0;
    const push = (d, ax, az, w) => { const l = Math.hypot(ax, az) || 1; if (d > deep) { deep = d; nx = ax / l; nz = az / l; why = w; } };
    for (const [bx, bz] of this.buoys.near(x, z, SWIM)) { const d = Math.hypot(x - bx, z - bz); if (d < SWIM) push(SWIM - d, x - bx, z - bz, SHOAL); }
    if (this.surface) for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a);
      for (const r of [16, 33, SAND]) if (this.surface(x + s * r, z + c * r) === 4) { push(SAND + 5 - r, -s, -c, SHOAL); break; }
    }
    const R = this.ring; let inside = false, best = 1e9, bx = 0, bz = 0;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
      const [x0, z0] = R[j], [x1, z1] = R[i], dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), px = x0 + dx * t, pz = z0 + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best) { best = d; bx = px; bz = pz; }
      if (z1 > z !== z0 > z && x < (x0 - x1) * (z - z1) / (z0 - z1) + x1) inside = !inside;
    }
    if (R.length && (!inside || best < RIM)) push(inside ? RIM - best : RIM + best, inside ? x - bx : bx - x, inside ? z - bz : bz - z, OPEN);
    return deep ? { deep, nx, nz, why } : null;
  }
}
