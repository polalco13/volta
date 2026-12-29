// Casa Josep Guasch Estalella, Carrer de la Parellada 39, Santiago Güell i Grau 1905. Plan from the cadastre, heights from the laser scan of the ICGC (LiDAR Territorial, CC BY 4.0), the front after the photograph of the cadastre and the guide of the town; the carving is simplified.
import { M, site, builder, oval, smooth, under } from './_vila.js';
const PLAN = [[-4.13, 0], [4.13, 0], [4.67, -12.68], [7.98, -12.44], [7.97, -16.61], [7.79, -23.7], [7.91, -31.43], [-1.95, -32.62], [-2.58, -23.3], [2.45, -23.02], [2.11, -18.47], [-2.86, -19.04]];
export const meta = site({ id: 'casa_guasch', name: 'Casa Guasch', about: 'Santiago Güell, 1905. Flowers over every door, three oval eyes under the roof, and a chemist’s shop below.', at: [206.42, 29.68], out: [-.401, .916], plan: PLAN });
export async function build(k, detail) {
  const B = builder(meta, detail, { w: 8, wall: { color: 0xdccdb6, color2: 0xc4b299 }, trim: { color: 0xc2ab8a, color2: 0x9c8767 }, wood: 0xc79a62 }), { front, balcony, bunch, pebbles, garland, coping, body, add, at, near, far } = B;
  const top = smooth([[-4.13, 12.3], [-3.3, 12.2], [-2.9, 11.55], [-1.6, 11.85], [0, 12], [1.6, 11.85], [2.9, 11.55], [3.3, 12.2], [4.13, 12.3]], 5), door = { kind: 'round', w: 1.4, h: 3.05, y: 4.85, fill: 'shutter', frame: { out: .2, h: .1 }, deep: .24 };
  const H = [{ kind: 'elliptic', rise: .95, w: 2.75, h: 3.55, x: -1.75, y: 0, fill: 'shop', doorAt: 0, frame: { out: .3, h: .16 }, deep: .45 }, { kind: 'elliptic', rise: .95, w: 2.75, h: 3.55, x: 1.75, y: 0, fill: 'shop', frame: { out: .3, h: .16 }, deep: .45 }, { ...door, x: -1.65 }, { ...door, x: 1.65 }, ...[-1.75, 0, 1.75].map(x => ({ outline: oval(1.05, .72), w: 1.05, h: .72, x, y: 9.55 + (x ? 0 : .12), fill: 'dark', deep: .3 }))];
  front(H, { outline: under(top) });
  for (const x of [-1.75, 0, 1.75]) { const y = 9.55 + (x ? 0 : .12), O = oval(1.05, .72, far ? 10 : 24); add('trim', at(M.moulding(near ? 'jamb' : 'band', O, { on: 'wall', out: .16, h: .12, closed: true }), x, y, 0)); bunch(x, y + .88, 1.15, .34, .06, x + 3); }
  B.foot(8.26, .62, H);
  for (const s of [-1, 1]) { pebbles(s < 0 ? -4.13 : 3.42, s < 0 ? -3.42 : 4.13, 4.8, 11.6, .02, .17); add('trim', at(M.volute(.52, .5), s * 3.72, 12.35, .3)); bunch(s * 1.65, 8.3, 1.5, 1.05, .08, 2 + s); }
  bunch(0, 6.75, 1.2, .55, .06, 5); bunch(-2.95, 6.6, .55, .6, .06, 1); bunch(2.95, 6.6, .55, .6, .06, 4); bunch(-1.5, 4.0, 2.2, .5, .1, 3); bunch(1.9, 4.0, 1.9, .5, .1, 7); bunch(0, 2.9, .6, .9, .08, 6); bunch(0, 11.25, .9, .7, .14, 8);
  balcony({ y: 4.72, w: 7.3, d: .85, kind: 'bow', iron: 'belly', h: 1.05, brackets: 4, flowers: .55 });
  coping(top, { out: .14, h: .55, z: .3 }); if (!far) add('trim', at(M.corbels(5.4, { w: .16, h: .3, d: .28, gap: .34, kind: 'corbel' }), 0, 11.2, 0));
  add('iron', at(B.railing([[-2.9, 0], [-1.6, .04], [0, .06], [1.6, .04], [2.9, 0]], { h: .85 }), 0, 11.92, .12));
  B.letters(k, 'FARMACIA', 1.7, .42, 0, 4.18, .22, { color: '#5a4030' });
  body(PLAN, 11.1, { roof: 'flat', parapet: .5, windows: [3, 6] });
  return B.done();
}
