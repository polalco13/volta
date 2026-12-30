// Where the harbour cable car runs: three places, the heights of their landings, and how the cables hang between them.
import { project } from '../data.js';

export const SIDE = 3, DROP = 4.7, SAG = .03, MIRAMAR = [41.370972, 2.172527]; // metres from the middle to a track; from the floor of a cabin up to the cable; sag as a share of the span; end of the line, 4 m south of the real one, where the cabins would graze the house next door
/** at: the tower; floor: the landing, in metres above the sea; dock: how far beyond the point the cabins stand, towards Miramar; foot: the way in from the street and where it looks. */
export const STOPS = [
  { id: 'sant_sebastia', name: 'Torre de Sant Sebastià', short: 'Sant Sebastià', at: [41.37316, 2.18779], floor: 61.7, dock: 10.3, foot: { at: [41.373182, 2.18797], yaw: 100 } },
  { id: 'jaume_i', name: 'Torre de Jaume I', short: 'Jaume I', at: [41.37208, 2.18012], floor: 80.6, dock: 0, foot: { at: [41.372129, 2.180243], yaw: 32.6 } },
  { id: 'miramar', name: 'Miramar', short: 'Miramar', at: MIRAMAR, floor: 52.5, dock: -4.8, foot: { at: [41.37093, 2.172262], yaw: 259.5 } },
];
const ROUND = 6; // the saddle on the middle tower bends the cable over this many metres to each side

export class Line {
  constructor() {
    const P = this.P = STOPS.map(s => project(...s.at)), L = this.L = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); this.D = [0, 1].map(i => [(P[i + 1][0] - P[i][0]) / L[i], (P[i + 1][1] - P[i][1]) / L[i]]);
    this.floors = STOPS.map(s => s.floor); this.stops = [STOPS[0].dock, L[0], L[0] + L[1] + STOPS[2].dock]; this.start = this.stops[0] - 5; this.end = this.stops[2] + 6; this.total = L[0] + L[1];
    // each span is a parabola; over the saddle a third one joins the two without a kink
    const [a, m, z] = this.stops, [A, M, Z] = this.floors.map(f => f + DROP); let k = 0, b = 0; for (let n = 0; n < 12; n++) { const l = M - b * ROUND - k * ROUND ** 2, r = M + b * ROUND - k * ROUND ** 2, sl = (l - A) / (m - ROUND - a) + 4 * SAG, sr = (Z - r) / (z - m - ROUND) - 4 * SAG; b = (sl + sr) / 2; k = (sl - sr) / (4 * ROUND); this.spans = [[a, A, m - ROUND, l], [m + ROUND, r, z, Z]]; } this.saddle = { m, M, k, b };
  }
  /** Height of the carrying cable. */
  y(s) { const { m, M, k, b } = this.saddle, d = s - m; if (Math.abs(d) < ROUND) return M + b * d - k * d * d; const [a, A, z, Z] = this.spans[d < 0 ? 0 : 1]; if (s <= a) return A; if (s >= z) return Z; const u = (s - a) / (z - a); return A + (Z - A) * u - 4 * SAG * (z - a) * u * (1 - u); }
  /** A point of the cable, side metres to the right of the middle, seen towards Miramar. */
  at(s, side = 0) { const i = s < this.stops[1] ? 0 : 1, [dx, dz] = this.D[i], u = s - (i ? this.L[0] : 0), [x, z] = this.P[i]; return [x + dx * u - dz * side, this.y(s), z + dz * u + dx * side]; }
  yaw(s) { const [dx, dz] = this.D[s < this.stops[1] ? 0 : 1]; return Math.atan2(dx, -dz); }
  slope(s) { return this.y(s + .5) - this.y(s - .5); }
}
