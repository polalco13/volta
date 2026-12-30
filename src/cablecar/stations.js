// The three landings high up, the ways in from the street, and the small station of Miramar. The frame of a landing: the middle of the deck where the cabins stand, -z towards Miramar.
import { SIDE, DROP, STOPS } from './line.js';
import { OPEN, CLOSE } from './rules.js';

export const DECK = 1.7, GATE = 1.3; // half width of a landing; width of its gates
/** How far each landing reaches, where its door is, and which way the door looks: 1 towards the beach, -1 towards the hill. box: how deep the cage of the lift is that stands on it. */
export const PLANS = [{ z0: -2.8, z1: 2.6, door: 2.5, looks: -1 }, { z0: -5.6, z1: 5.6, door: 3.6, looks: -1, box: 1.5 }, { z0: -2.6, z1: 2.8, door: -2.5, looks: 1 }];
/** The plan of the house at Miramar in the frame of its landing: x, z, x, z. */
export const HOUSE = [-6.2, -23.4, 6.2, -2.6];
const STEEL = 0x5d6468, LIGHT = 0x8f9698, FLOOR = 0x55595a, YELLOW = 0xd2a21f, RED = 0xa81e22, WALL = 0xd8cdb6;
const hour = s => `${Math.floor(s / 3600)}.${String(s / 60 % 60).padStart(2, '0')}`;

/** Letters on a painted board: lines of [text, height of the foot, size, weight], as shares of the height. turn: about the upright. */
const board = (k, w, h, at, turn, lines, o) => k.decal(k.put(k.card(w, h), { at, rot: [0, turn, 0] }), w * 200, h * 200, (g, W, H) => {
  g.fillStyle = o.ground || '#a81e22'; g.fillRect(0, 0, W, H); g.fillStyle = o.ink || '#f3ecdf'; g.textAlign = 'center'; for (const [s, y, size, weight = 600] of lines) { g.font = `${weight} ${size * H}px ${k.FONT}`; g.fillText(s, W / 2, y * H, W * .92); }
}, { key: o.key });

/** A landing between the two tracks: deck, railings, a sliding gate to each side, and the door of the lift. */
function landing(k, i, P, extra, J) {
  const { box, rod } = k, { z0, z1, door, looks, box: deep } = PLANS[i], mid = (z0 + z1) / 2, long = z1 - z0, D = DECK, E = D - .05, g = GATE / 2 + .04;
  P.matte.push(box(D * 2, .06, long, FLOOR, 0, -.03, mid)); P.paint.push(box(D * 2 - .1, .16, long, STEEL, 0, -.14, mid));
  const rail = (x0, a, x1, b) => { const l = Math.hypot(x1 - x0, b - a), n = Math.max(1, Math.round(l / 1.3)), m = Math.round(l / .13), at = t => [x0 + (x1 - x0) * t, a + (b - a) * t]; for (const [y, r] of [[1.1, .028], [.12, .016]]) P.paint.push(rod([x0, y, a], [x1, y, b], r, STEEL, r, 6)); for (let j = 0; j <= n; j++) { const [x, z] = at(j / n); P.paint.push(box(.05, 1.1, .05, STEEL, x, .55, z)); } for (let j = 1; j < m; j++) { const [x, z] = at(j / m); P.paint.push(box(.014, .98, .014, STEEL, x, .61, z)); } };
  for (const s of [-1, 1]) {
    P.paint.push(box(.1, .3, long, STEEL, s * E, -.21, mid), box(.16, .012, GATE + .3, YELLOW, s * (D - .16), .006, 0)); rail(s * E, z0, s * E, -g); rail(s * E, g, s * E, z1); if (deep || s * looks > 0) rail(-E, s > 0 ? z1 : z0, E, s > 0 ? z1 : z0);
    const q = [box(.04, .06, GATE, YELLOW, 0, 1.07, 0), box(.04, .06, GATE, YELLOW, 0, .12, 0), box(.03, .5, GATE, RED, 0, .4, 0)]; for (const z of [-1, 0, 1]) q.push(box(.04, 1, .05, YELLOW, 0, .6, z * (GATE / 2 - .03))); J['gate' + s] = { at: [s * (E - .07), 0, 0], parts: { paint: q } };
  }
  // the door of the lift, with a lamp and a word over it; where nothing stands behind it, the cage of the lift too
  const y = 2.2, f = door - looks * .04, turn = looks > 0 ? 0 : Math.PI; if (deep) P.paint.push(box(2, 2.75, deep, 0x474d50, 0, 1.375, door - looks * deep / 2), box(2.2, .1, deep + .3, STEEL, 0, 2.8, door - looks * deep / 2));
  P.paint.push(box(1.66, y + .12, .12, 0x33383b, 0, (y + .12) / 2, f)); for (const s of [-1, 1]) P.metal.push(box(.68, y - .08, .04, LIGHT, s * .35, y / 2, f + looks * .07)); P.glow.push(box(.9, .07, .1, 0xffe2ae, 0, 2.66, f + looks * .1));
  extra.push(board(k, 1.6, .26, [0, 2.48, f + looks * .075], turn, [[i === 2 ? 'SORTIDA · CARRER' : 'ASCENSOR · CARRER', .72, .6, 700]], { key: 'cablecar-lift' + (i === 2), ground: '#1f2a30' }));
  if (i < 2) extra.push(board(k, 2.6, .42, [0, i ? 3.12 : 3.02, i ? 3.54 : 2.52], Math.PI, [[STOPS[i].name, .7, .58, 700]], { key: 'cablecar-name' + i }));
}

export const station = i => ({ meta: { id: 'cable_car_' + STOPS[i].id }, build(k) {
  const { box, rod, cyl } = k, P = { paint: [], metal: [], matte: [], glow: [], plain: [], stone: [], window: [], roof: [] }, extra = [], J = {}; landing(k, i, P, extra, J);
  if (i === 0) { // it hangs out from the wall of the tower on struts
    for (const s of [-1, 1]) P.paint.push(rod([s * 1.6, -.3, -2.5], [s * 1.6, -3.1, 4.6], .11, STEEL, .11, 7), rod([s * 1.6, -.3, 0], [s * 1.6, -2.2, 2.4], .07, STEEL, .07, 6), rod([s * 1.6, -.3, -2.5], [-s * 1.6, -1.6, .8], .05, STEEL, .05, 5), box(.4, .5, .5, STEEL, s * SIDE, DROP + .2, 2.7));
  }
  if (i === 1) for (const s of [-1, 1]) { // the island stands on the beams of the tower; the cables lie on two saddles under the roof
    P.paint.push(box(.2, .5, 7.6, STEEL, s * 1.3, -.5, 0), box(.5, .16, 7.6, STEEL, s * SIDE, DROP + .72, 0)); for (let j = -3; j <= 3; j++) P.metal.push(cyl(.09, .09, .16, LIGHT, 8, s * SIDE, DROP + .5 - .012 * j * j, j * 1.1, 0, 0, Math.PI / 2));
  }
  if (i === 2) miramar(k, P, extra);
  for (const s in P) if (!P[s].length) delete P[s];
  return { parts: P, extra, joints: J, animate(J, t, s) { for (const e of [-1, 1]) J['gate' + e].position.z = (GATE - .05) * PLANS[i].looks * (s['g' + e] || 0); } };
} });

/** Miramar: a plain house of one floor on the edge of the gardens, standing on the slope; the cables run in through its front. */
function miramar(k, P, extra) {
  const { box, wallWith, put, rod } = k, [, B, W, F] = HOUSE, T = 5.7, long = F - B, mid = (F + B) / 2, row = (n, gap, w, h) => Array.from({ length: n }, (_, j) => ({ x: (j - (n - 1) / 2) * gap, y: .9, w, h }));
  const wall = (len, o, at, turn) => P.plain.push(put(wallWith(len, T, .3, WALL, o), { at, rot: [0, turn, 0] })); wall(W * 2, [...row(2, 9.2, 1.7, 2.5), { x: 0, y: 0, w: 1.6, h: 2.3, rise: 'flat' }], [0, 0, F - .16], 0); wall(W * 2, [-4.4, -2.5, 2.5, 4.4].map(x => ({ x, y: .9, w: 1.2, h: 2.4 })), [0, 0, B + .16], Math.PI); for (const s of [-1, 1]) wall(long - .6, row(6, 3.3, 1.5, 2.5), [s * (W - .16), 0, mid], s * Math.PI / 2);
  P.window.push(box(W * 2 - .9, T - .4, long - .9, 0x26313a, 0, T / 2, mid)); P.stone.push(box(W * 2 + .3, 14, long + .3, 0xa79c86, 0, -7.05, mid)); P.roof.push(box(W * 2 - .3, .1, long - .3, 0x9c5a40, 0, T + .18, mid));
  P.plain.push(box(W * 2 + .5, .28, long + .5, 0xc7bba2, 0, T + .02, mid), box(W * 2 + .1, .7, .22, WALL, 0, T + .5, F - .02), box(W * 2 + .1, .7, .22, WALL, 0, T + .5, B + .02));
  for (const s of [-1, 1]) { P.plain.push(box(.22, .7, long, WALL, s * (W - .06), T + .5, mid)); P.paint.push(box(.95, .7, .1, 0x2b3033, s * SIDE, DROP + .15, F + .01), rod([s * 1.5, -.25, 2.6], [s * 1.5, -7.6, F - .1], .1, STEEL, .1, 7), rod([s * 1.5, -.25, 0], [s * 1.5, -5, F - .1], .1, STEEL, .1, 7)); }
  for (const [z, turn] of [[F + .1, 0], [B - .1, Math.PI]]) extra.push(k.decal(put(k.card(5, .56), { at: [0, T + .5, z], rot: [0, turn, 0] }), 1000, 112, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#7a2320'; g.font = `700 ${h * .92}px ${k.FONT}`; g.textAlign = 'center'; g.fillText('M I R A M A R', w / 2, h * .83, w * .96); }, { clear: true, key: 'cablecar-miramar' }));
}

/** The way in from the street: a red portal with the name, a glazed door and the board with the hours. Its front looks to -z, its foot is at y 0. */
export const portal = i => ({ meta: { id: 'cable_car_way_in' }, build(k) {
  const { box } = k, P = { paint: [], window: [], metal: [], glow: [] };
  P.paint.push(box(3.5, .62, .75, RED, 0, 2.85, 0), box(3.7, .08, 1, 0x7d1716, 0, 3.2, 0), box(3.1, 2.54, .12, 0x3a4144, 0, 1.27, .16)); for (const s of [-1, 1]) P.paint.push(box(.16, 2.6, .5, STEEL, s * 1.62, 1.3, 0));
  P.window.push(box(1.7, 2.2, .06, 0x26313a, -.6, 1.12, .08)); for (const x of [-1.45, -.6, .25]) P.metal.push(box(.05, 2.2, .1, LIGHT, x, 1.12, .06)); for (const s of [-1, 1]) P.metal.push(box(.03, .5, .05, LIGHT, -.6 + s * .12, 1.1, 0)); P.glow.push(box(2.6, .04, .1, 0xffe2ae, 0, 2.52, -.2));
  const hours = [[STOPS[i].short, .13, .085, 700], ...STOPS.map((s, j) => [s.short, .33 + j * .1, .062]), [`${hour(OPEN)} – ${hour(CLOSE)} h`, .74, .085, 700], ['Pugeu amb l’ascensor', .89, .05, 500]];
  return { parts: P, extra: [board(k, 3.3, .46, [0, 2.87, -.385], Math.PI, [['TELEFÈRIC DEL PORT', .72, .62, 700]], { key: 'cablecar-portal' }), board(k, .95, 1.4, [.95, 1.45, .09], Math.PI, hours, { key: 'cablecar-hours' + i, ground: '#efe8da', ink: '#2a2523' })] };
} });
