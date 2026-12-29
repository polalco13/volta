// Casa Ramon Quer i Via, Carrer dels Consellers 6, Santiago Güell i Grau 1906. Plan: cadastre; heights: laser scan of the ICGC (CC BY 4.0); the front after the photographs of the cadastre and the heritage map of the Diputació. The carving is simplified.
import { M, site, builder, smooth, under } from './_vila.js';
const PLAN = [[3.76, -8.22], [3.59, 0], [-3.59, 0], [-3.78, -7.97]];
export const meta = site({ id: 'casa_quer', name: 'Casa Ramon Quer', about: 'Santiago Güell, 1906. The railing bulges like a belly and curls up at both ends: iron that behaves like seaweed.', at: [40.17, 58.89], out: [.798, .602], plan: PLAN });
export async function build(k, detail) {
  const B = builder(meta, detail, { w: 7, wallKind: 'limestone', wall: { color: 0xb68a72, color2: 0x966c57, course: .42, length: .95, vary: .1 }, trim: { color: 0xa67e68, color2: 0x825e4c }, wood: 0xd08a5c }), { front, balcony, bunch, pebbles, coping, body, add, at, near, far } = B;
  const top = smooth([[-3.59, 12.7], [-3, 12.6], [-2.2, 11.75], [0, 12.05], [2.2, 11.75], [3, 12.6], [3.59, 12.7]], 5), H = [
    { kind: 'elliptic', rise: .8, w: 2.35, h: 3.1, x: -1.35, y: 1, fill: 'shop', hex: 0x3a2a20, frame: { out: .2, h: .06, stone: 'wall' }, deep: .3 }, { kind: 'segment', rise: .35, w: 1.15, h: 3.3, x: 2.3, y: 0, fill: 'gate', deep: .35 }, { w: 1.1, h: .5, x: -.6, y: .15, fill: 'gate', deep: .2 },
    ...[-1.75, 1.75].flatMap(x => [{ kind: 'segment', rise: .2, w: 1.15, h: 2.6, x, y: 4.95, fill: 'glass', hex: 0xb9713f, frame: { out: .16, h: .08 }, deep: .25 }, { kind: 'segment', rise: .2, w: 1.05, h: 2.35, x, y: 8.75, fill: 'glass', hex: 0xb9713f, frame: { out: .14, h: .08 }, deep: .25 }])];
  front(H, { outline: under(top) }); B.foot(7.18, .85, H, { out: .08 }); coping(top, { out: .13, h: .5, z: .25 });
  pebbles(-3.59, -3.05, 4.3, 12.2, .03, .15); add('trim', at(M.volute(.34, .3), -3.3, 4.05, .2)); for (const x of [-1.75, 1.75]) bunch(x, 11.3, 1, .4, .05, x + 4);
  for (const s of [-1, 1]) add('trim', at(M.moulding(near ? 'hood' : 'band', smooth([[s * 1.75 - .95, 7.5], [s * 1.75 - .7, 7.75], [s * 1.75, 7.95], [s * 1.75 + .7, 7.75], [s * 1.75 + .95, 7.5]], 4), { on: 'wall', out: .14, h: .12 }), 0, 0, 0));
  balcony({ y: 4.85, w: 6.7, d: .95, kind: 'bow', iron: 'belly', h: 1.05, brackets: 0, slabH: .3 }); for (const s of [-1, 1]) balcony({ x: s * 1.75, y: 8.65, w: 2.05, d: .9, kind: 'round', iron: 'belly', h: 1, brackets: 1, bw: .4, bh: .75, slabH: .24 });
  if (near) for (const s of [-1, 1]) add('iron', at(M.ironwork([M.scroll(0, .5, .8), M.scroll(.1, .45, .5, { kind: 's' })], { r: .018 }), s * 2.9, 4.88, 1.02)); if (near) for (let i = 0; i < 34; i++) add('iron', at(M.ironwork([M.scroll(0, 0, .16)], { r: .008 }), -3.1 + i * .188, 4.98, 1.0));
  add('iron', at(M.ironwork([M.scroll(-.6, .4, .5), M.scroll(.6, .4, .5, { flip: true }), [[-1.1, .1], [0, .75], [1.1, .1]], [[-1.15, 0], [1.15, 0]]], { r: far ? .03 : .014 }), -1.35, 1.02, .05));
  add('iron', at(B.railing([[-2.2, 0], [0, .03], [2.2, 0]], { h: .8 }), 0, 12, .1));
  body(PLAN, 11.3, { windows: [] }); return B.done();
}
