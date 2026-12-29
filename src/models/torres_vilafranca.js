// The old halls of the Torres cellars, Carrer del Comerç, over the way from the station: two naves side by side, 1874 and 1884 (years of the cadastre). Plan: cadastre; heights: laser scan of the ICGC (CC BY 4.0): eaves 6.9 m, ridges 12.8 m. The front after the photographs of the cadastre; what the trees hide there is ESTIMATED, and the shield on it is left plain.
import { M, site, builder } from './_vila.js';
const A = 24.3, D = 34, PLAN = [[-A, 0], [A, 0], [A, -D], [-A, -D]];
export const meta = site({ id: 'torres_vilafranca', name: 'Bodegues Torres', about: 'Two halls of 1874 and 1884, built where the railway stops. Wine went from the vat to the train without having to cross the road twice.', at: [544.35, 192.2], out: [-.848, -.529], plan: PLAN });
export async function build(k, detail) {
  const B = builder(meta, detail, { w: A * 2, wallKind: 'limestone', wall: { color: 0xe3cd94, color2: 0xd4bb7f, course: .52, length: 60, vary: .02, joint: .02, depth: .5, relief: .1, dirt: .3 }, trim: { color: 0xbdb5a2, color2: 0x9a917d, dirt: .55 }, side: { color: 0xe0c98e, color2: 0xceb67c }, wood: 0x5b3a26, power: .24, lamps: [[-18, .3, 3, 12], [-12, .3, 3, 13], [-6, .3, 3, 12], [6, .3, 3, 12], [12, .3, 3, 13], [18, .3, 3, 12]] }), { front, add, at, near, far, frameAt, saddle, body, letters } = B, q = { blocks: 0 }, HEX = 0x5b3a26, E = 6.9, R = 12.8;
  const nave = x => frameAt({ x }, () => {
    const eye = (X, y, h = 1.75) => ({ kind: 'round', w: .82, h, x: X, y, fill: 'blind', hex: 0xd2ba80 }), H = [{ kind: 'segment', rise: .7, w: 3.3, h: 4.5, x: 0, y: 0, fill: 'door', hex: HEX, deep: .45, panels: [[.03, .2], [.24, .46], [.5, .72], [.76, .95]] }, ...[-9, 9].map(X => ({ kind: 'round', w: 1.15, h: 2.9, x: X, y: 1.1, fill: 'blind', hex: 0xd6be85 })), ...[-6.6, -5.45, 5.45, 6.6].map(X => eye(X, 5.75)), ...[-1.25, 0, 1.25].map(X => ({ ...eye(X, 6.1, 1.9), fill: 'glass', panes: [1, 2], deep: .3, hex: HEX }))];
    front(H, { outline: [[-A / 2, 0], [A / 2, 0], [A / 2, E + .28], [0, R + .28], [-A / 2, E + .28]], thick: .5 });
    // frames of stone: one round every group
    for (const h of H) { const P = M.over(M.arch(h.kind, h.w, h.h, h.kind === 'segment' ? { rise: h.rise } : {}), 0); add('trim', at(M.moulding('band', P, { on: 'wall', out: h.w > 3 ? .42 : h.w > 1 ? .3 : .16, h: .07 }), h.x, h.y)); if (h.w < 1.2 && !far) add('trim', at(M.block(h.w + (h.w > 1 ? .7 : .34), .2, .2, q), h.x, h.y - .2, .05)); }
    B.foot(A, .62, H.filter(h => h.y < 1 && h.fill === 'door').map(h => ({ ...h, w: 4.1 })), { out: .07 });
    // the verge of stone that climbs with the roof
    for (const s of [-1, 1]) add('trim', at(M.moulding('band', s < 0 ? [[-A / 2 - .35, E - .16], [0, R]] : [[0, R], [A / 2 + .35, E - .16]], { on: 'wall', out: .42, h: .38 }), 0, -.02, .02));
    if (!far) letters(k, 'TORRES', 4, .95, x, 10.75, .1, { font: '700 {s}px Georgia, serif', color: '#4a3a26' });
    add('trim', at(M.slab([[0, 0], [.42, .3], [.5, 1.1], [-.5, 1.1], [-.42, .3]], .1, q) , 0, 8.75, .1)); if (near) for (const s of [-1, 1]) B.bunch(s * .85, 9.3, .42, 1, .05, 3 + s);
  });
  nave(-A / 2); nave(A / 2);
  // big stones at the free corners
  if (!far) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const l = i % 2 ? .62 : .95; add('trim', at(M.block(l, .5, .14, { bevel: near ? .04 : 0, blocks: 1 }), s * (A - l / 2 + .04), i * .56, .04), at(M.block(.14, .5, l, { bevel: near ? .04 : 0, blocks: 1 }), s * (A + .02), i * .56, -l / 2 + .08)); }
  // the long sides: small round windows, gutters
  for (const s of [-1, 1]) frameAt({ x: s * A, z: -D / 2, ry: s * Math.PI / 2 }, () => { const L = [-12.5, -7.2, -1.5, 4, 9.5, 14].map(X => ({ kind: 'round', w: .72, h: 1.9, x: X * s, y: 2.6, fill: 'dark', deep: .2, frame: { out: .16, h: .05 } })); front(far ? [] : L, { w: D, h: E, thick: .4, stone: 'wall' }); if (!far) for (const X of [-15, -4.4, 6.8]) add('iron', M.rod([[X * s, 0, .1], [X * s, E - .1, .1]], .05, { n: 6, ...q })); });
  body(PLAN, E, { roof: 'none', parapet: 0, open: [1, 3], front: 0 }); for (const x of [-A / 2, A / 2]) saddle(x - A / 2, x + A / 2, -D, .1, E, R, { along: 'z', over: .3, gable: 'side' });
  if (near) { const g = M.roofTiles({ w: D, run: .9, pitch: 0, kind: 'arab' }); for (const s of [-1, 1]) add('tile', M.put(M.copy ? M.copy(g) : g, { at: [s * (A + .42), E - .13, -D / 2], rot: [0, s * Math.PI / 2, 0] })); }
  return B.done();
}
