import { Grid } from '../../grid.js';
import { CLIMB, DECK, GANGWAYS, ON_SQUARE, PONTOONS, QUAY, VELA } from './plan.js';

/** A level or evenly sloping strip: from a to b, width, height at both ends. */
export function strip(a, b, width, y0, y1 = y0) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / length,
    uz = (b[1] - a[1]) / length,
    at = (u, v) => [a[0] + ux * u - uz * v, a[1] + uz * u + ux * v],
    w = width / 2;
  return { a, b, ux, uz, length, w, y0, y1, corners: [at(0, -w), at(length, -w), at(length, w), at(0, w)], at };
}

const encloses = (ring, x, z) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[x0, z0], [x1, z1]] = [ring[i], ring[j]];
    if (z0 > z !== z1 > z && x < ((x1 - x0) * (z - z0)) / (z1 - z0) + x0) odd = !odd;
  }
  return odd;
};

/** How far a place lies between the first edge of an outline with four corners and the one opposite, 0 to 1, where the edges turn evenly from one to the other. */
function between([w0, e0, e1, w1], x, z) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    side = t => {
      const [a, b] = [mix(w0, w1, t), mix(e0, e1, t)];
      return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
    },
    ahead = Math.sign((e0[0] - w0[0]) * (w1[1] - w0[1]) - (e0[1] - w0[1]) * (w1[0] - w0[0]));
  let low = 0,
    high = 1;
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2;
    if (side(t) * ahead > 0) low = t;
    else high = t;
  }
  return low;
}

/** The part of a segment, as [from, to] between 0 and 1, that lies inside a strip widened by slack metres; null where none does. */
function within(q, x0, z0, x1, z1, slack) {
  let from = 0,
    to = 1;
  const local = (x, z) => [(x - q.a[0]) * q.ux + (z - q.a[1]) * q.uz, -(x - q.a[0]) * q.uz + (z - q.a[1]) * q.ux],
    [u0, v0] = local(x0, z0),
    [u1, v1] = local(x1, z1);
  for (const [p, d, low, high] of [
    [u0, u1 - u0, -slack, q.length + slack],
    [v0, v1 - v0, -q.w - slack, q.w + slack],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (p < low || p > high) return null;
      continue;
    }
    const [s, t] = d > 0 ? [(low - p) / d, (high - p) / d] : [(high - p) / d, (low - p) / d];
    from = Math.max(from, s);
    to = Math.min(to, t);
  }
  return to - from > 1e-6 ? [from, to] : null;
}
/** What is left of a segment outside all strips, as [x, z, x, z] each. */
export function outside(x0, z0, x1, z1, strips, slack = 0.02) {
  let left = [[0, 1]];
  for (const q of strips) {
    const cut = within(q, x0, z0, x1, z1, slack);
    if (!cut) continue;
    left = left.flatMap(([s, t]) => [[s, Math.min(t, cut[0])], [Math.max(s, cut[1]), t]].filter(([p, r]) => r - p > 1e-6));
  }
  const at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
  return left.map(([s, t]) => [...at(s), ...at(t)]);
}

export const gangways = GANGWAYS.map(g => ({ ...strip(g.from, g.to, g.width, QUAY, g.y), gate: g.gate, marina: g.marina }));
export const pontoons = PONTOONS.filter(p => p.kind !== 'quay').map(p => ({ ...strip(p.line[0], p.line[1], p.width, DECK[p.kind]), kind: p.kind, marina: p.marina, id: p.id }));
/** A place on the mole of Marina Vela in the world. */
const mole = (u, v) => [VELA.at[0] + VELA.u[0] * u + VELA.v[0] * v, VELA.at[1] + VELA.u[1] * u + VELA.v[1] * v];
const stages = CLIMB.stages.map(([w, e, y]) => ({ w: [w[0] + CLIMB.at[0], w[1] + CLIMB.at[1]], e: [e[0] + CLIMB.at[0], e[1] + CLIMB.at[1]], y })),
  middle = ({ w, e }) => [(w[0] + e[0]) / 2, (w[1] + e[1]) / 2];
/** The stairs and slopes of the Mirador Vela: outlines with four corners of their own, rising along their middle line. */
const climb = stages.slice(1).map((next, i) => {
  const from = stages[i];
  return { ...strip(middle(from), middle(next), 1, from.y, next.y), corners: [from.w, from.e, next.e, next.w], ring: true };
});
const head = stages.at(-1);
const gable = [mole(-84.6, 0.3), mole(-84.6, -12.8)];
/** The slab between the head of the climb and the north end of the roof of the mole: its corners by the hotel and by the sea, there and back. */
export const landing = { ...strip(middle(head), middle({ w: gable[0], e: gable[1] }), 1, VELA.top), corners: [head.w, head.e, gable[1], gable[0]], ring: true };
/** Where the parapet of the mole's own model begins: the one of the slab runs on to it. */
export const seaward = mole(0, -12.8);
const roof = strip(mole(-84.6, -6.25), mole(399.7, -6.25), 13.1, VELA.top),
  square = strip(mole(-84.6, 32.7), mole(0, 32.7), 65.6, VELA.top);
/** The decks high above the harbour. */
export const high = [...climb, landing, roof, square];
/** Openings in the outlines that the two landmarks draw round themselves: the foot and the head of the climb, and from the roof of the mole to the square. */
const passages = [
  strip([CLIMB.at[0] - 11, CLIMB.at[1] + 2.6], [CLIMB.at[0] - 7, CLIMB.at[1] + 2.6], 9.4, QUAY),
  strip([middle(head)[0] + 0.06, middle(head)[1] - 0.13], [middle(head)[0] - 0.06, middle(head)[1] + 0.13], 16.4, VELA.top),
  strip(mole(-0.6, -6.6), mole(0.6, -6.6), 12.2, VELA.top),
  strip(mole(-84.2, 0.6), mole(-0.5, 0.6), 2.4, VELA.top),
];
/** Walls the landmarks do not have, as [x, z, x, z]: round the landing, along the steps and round what stands on the square. */
export const highWalls = [
  [...gable[1], ...seaward],
  [...mole(-84.6, 0.3), ...mole(-84.6, 65.4)],
  [...head.w, ...gable[0]],
  [...head.e, ...gable[1]],
  ...ON_SQUARE.boxes.flatMap(([a, b, c, d]) => [[a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]].map(([p, q, r, t]) => [...mole(p, q), ...mole(r, t)])),
];
export const highPosts = ON_SQUARE.palms.map(([u, v]) => mole(u, v));

/** Where the fishing piers meet their quay the water's edge has no wall. */
const roots = pontoons.filter(q => q.kind === 'pier' && q.marina === 'pescadors').map(q => strip(q.at(q.length - 3.4, 0), q.at(q.length + 0.6, 0), q.w * 2 - 0.1, q.y0));
export const doorways = [...gangways, ...roots, ...passages];

/** Everything one can stand on that the map does not know. A gangway counts before the pontoon under it. */
const FLOORS = [...gangways, ...pontoons, ...high].map((q, rank) => Object.assign(q, { rank })),
  BOX = [600, 700, 1800, 2640];

/** Teaches the streets that one may go down the gangways and along pontoons and high decks. */
export class Floor {
  constructor(streets) {
    this.grid = new Grid(16);
    for (const q of FLOORS) {
      const X = q.corners.map(p => p[0]),
        Z = q.corners.map(p => p[1]);
      this.grid.add(q, Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z));
    }
    const wall = streets.wall,
      surface = streets.surface.bind(streets),
      height = streets.height.bind(streets);
    streets.surface = (x, z) => (this.at(x, z) === null ? surface(x, z) : 1);
    streets.height = (x, z) => this.at(x, z) ?? height(x, z);
    streets.wall = (a, b, c, d, ...options) => {
      const doors = this.doors(a, b, c, d);
      if (!doors) return wall(a, b, c, d, ...options);
      for (const piece of outside(a, b, c, d, doors)) wall(...piece, ...options);
    };
    this.wall = wall;
    this.reopen(streets);
  }
  /** The outlines of landmarks were put up before: cuts the passages into them as well. */
  reopen(streets) {
    for (const q of passages)
      for (const i of new Set(streets.solid.near((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, Math.max(q.length, q.w * 2) / 2 + 2))) {
        const side = streets.side(i);
        if (!within(q, ...side, 0.02)) continue;
        streets.solid.take(i, ...side);
        streets.spare.push(i);
        for (const piece of outside(...side, passages)) this.wall(...piece);
      }
  }
  /** Height of the deck at a place, or null where there is none. */
  at(x, z) {
    if (x < BOX[0] || z < BOX[1] || x > BOX[2] || z > BOX[3]) return null;
    const c = this.grid.cell(x, z);
    if (!c) return null;
    let best = null,
      rank = 1e9;
    for (const q of c) {
      const u = (x - q.a[0]) * q.ux + (z - q.a[1]) * q.uz,
        v = -(x - q.a[0]) * q.uz + (z - q.a[1]) * q.ux;
      if (q.ring ? !encloses(q.corners, x, z) : u < 0 || u > q.length || Math.abs(v) > q.w) continue;
      if (q.rank < rank) {
        rank = q.rank;
        best = q.y0 + (q.y1 - q.y0) * (q.ring ? between(q.corners, x, z) : u / q.length);
      }
    }
    return best;
  }
  doors(a, b, c, d) {
    const x0 = Math.min(a, c) - 1,
      x1 = Math.max(a, c) + 1,
      z0 = Math.min(b, d) - 1,
      z1 = Math.max(b, d) + 1;
    if (x1 < BOX[0] || z1 < BOX[1] || x0 > BOX[2] || z0 > BOX[3]) return null;
    const near = doorways.filter(q => q.corners.some(p => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1) || within(q, a, b, c, d, 0));
    return near.length ? near : null;
  }
}
