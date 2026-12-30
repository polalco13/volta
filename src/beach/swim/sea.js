// The bathing water: how far out a place lies, how deep it is there, and where it ends. No three.js here.
import { WATER, sandHeight } from '../../road/sand.js';
import { depthAt, waveHeight } from '../waves.js';

/** Metres from the beach to the yellow buoys, where she turns back. */
export const LIMIT = 160;
/** Depth of the still water d metres out. The first 16 m are those of surf.js; from there the bottom goes on falling, which is made up. */
export const bedDepth = (d) => depthAt(d) + Math.max(0, d - 16) * 0.034;

export class Sea {
  /** beaches: the rows of public/data/beach.json. Their line is the water's edge, a point every 6 m: x, z, the way inland, the width of the sand. */
  constructor(beaches, streets) {
    this.streets = streets;
    this.edges = [];
    for (const { line } of beaches)
      for (let i = 0; i + 9 < line.length; i += 5) {
        const [x, z, nx, nz, , x1, z1, nx1, nz1] = line.slice(i, i + 10);
        this.edges.push([x, z, x1 - x, z1 - z, nx, nz, nx1, nz1]);
      }
  }
  /** The edges that may be the nearest one for places within r metres of x, z; for whoever asks for many places at once. */
  near(x, z, r) {
    const far = Math.abs(this.at(x, z).d) + 2 * r + 7;
    return this.edges.filter((e) => Math.hypot(e[0] + e[2] / 2 - x, e[1] + e[3] / 2 - z) < far);
  }
  /** d: metres out from the water's edge, below nought up the beach. x, z: the nearest place on the edge. inx, inz: the way inland. front: 1 straight out from a beach, less where the nearest thing is only the end of one. */
  at(x, z, edges = this.edges) {
    let best = Infinity,
      edge,
      t = 0;
    for (const e of edges) {
      const u = Math.max(0, Math.min(1, ((x - e[0]) * e[2] + (z - e[1]) * e[3]) / (e[2] * e[2] + e[3] * e[3]))),
        a = e[0] + e[2] * u - x,
        b = e[1] + e[3] * u - z,
        q = a * a + b * b;
      if (q < best) [best, edge, t] = [q, e, u];
    }
    const px = edge[0] + edge[2] * t,
      pz = edge[1] + edge[3] * t,
      nx = edge[4] + (edge[6] - edge[4]) * t,
      nz = edge[5] + (edge[7] - edge[5]) * t,
      l = Math.hypot(nx, nz) || 1,
      out = -((x - px) * nx + (z - pz) * nz) / l,
      far = Math.sqrt(best);
    return { d: out < 0 ? -far : far, inx: nx / l, inz: nz / l, front: far < 0.5 ? 1 : Math.abs(out) / far, x: px, z: pz };
  }
  /** Whether she may be there: on sand, or in the water before a beach. Quays, breakwaters and the harbour are neither. */
  open(x, z) {
    const s = this.streets.surface(x, z);
    if (s === 4) return true;
    if (s !== -1) return false;
    const { d, front } = this.at(x, z);
    return d < LIMIT + 6 && front > 0.3;
  }
  /** Height of the sand, dry or under water. */
  bed(x, z, edges) {
    const { d } = this.at(x, z, edges);
    return d < 0 ? sandHeight(-d) : WATER - bedDepth(d) - 0.025;
  }
  /** Height of the water, with its waves. t: the world's clock. */
  top(x, z, t) {
    const { d } = this.at(x, z);
    return WATER + 0.02 + (d > 0 ? waveHeight(d, x, z, t) : 0);
  }
}
