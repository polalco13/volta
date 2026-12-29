// Monument als Castellers, Josep Cañas, 1963: a "pilar de cinc" in limestone on a square pedestal of three steps.
// Place, height (7 m) and width measured from the laser scan of 2021 to 2023 (ICGC, LiDAR Territorial, CC BY 4.0). The five figures are ESTIMATED: plain and stocky, one on the shoulders of the other.
import * as M from '../monument.js';
import { casteller, SHOULDER } from './_casteller.js';
const TURN = 1.94, SQ = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([x, z]) => [+(x * Math.cos(TURN) + z * Math.sin(TURN)).toFixed(2), +(-x * Math.sin(TURN) + z * Math.cos(TURN)).toFixed(2)]);
export const meta = {
  id: 'monument_castellers', name: 'Monument als Castellers', city: 'vilafranca',
  about: 'Josep Cañas carved this pillar of five in 1963. In the flesh, the one on top is a child, and is up there for about a second.',
  kind: 'landmark', at: [41.347088, 1.696529], solid: [SQ],
};
export async function build(k, detail) {
  const { put, block, turned } = M, near = detail === 0, far = detail === 1, m = M.mason(meta.id, detail), flood = { color: 0xffe2b8, power: .6, lamps: [[-2.4, .2, 2.6, 9], [2.4, .2, 2.6, 9], [0, .2, -3, 9]] };
  const stone = M.stone('limestone', { color: 0xd2c8b3, color2: 0xa99f8a, course: .5, length: 1.1, dirt: .7, flood }), smooth = M.stone('limestone', { color: 0xd8cebb, color2: 0xaea48f, course: 0, joint: 0, depth: 0, dirt: .8, flood }), q = { blocks: 0 };
  m.add(stone, put(block(3.2, .7, 3.2, { bevel: .03, blocks: 1 }), { at: [0, -.4, 0] }), put(block(2.4, .42, 2.4, { bevel: .03, blocks: 1 }), { at: [0, .3, 0] }), put(block(1.55, .98, 1.55, { bevel: .04, blocks: 1 }), { at: [0, .72, 0] })); m.add(smooth, put(block(1.7, .12, 1.7, { bevel: .04, ...q }), { at: [0, 1.66, 0] }));
  // each stands on the shoulders of the one below and holds on to nobody; the child on top lifts a hand
  let y = 1.76; const H = [1.32, 1.28, 1.22, 1.16, .92]; H.forEach((h, i) => { m.add(smooth, put(casteller(h, { arms: i > 3 ? 'wave' : 'hug', apart: i ? .115 : .15, n: near ? 12 : 6, top: i > 0 }), { at: [0, y, 0], scale: [1.38, 1, 1.42] })); y += h * SHOULDER - .015; });
  m.add(smooth, put(turned([[.3, 0], [.27, .5], [.2, .9], [0, .95]], { n: 14, ...q }), { at: [0, 1.76, -.12] })); // a stump of the block they were carved from
  if (!far) m.also(k.decal(k.put(k.card(1.36, .3), { at: [0, 1.25, .79] }), 512, 112, (c, W, X) => { c.clearRect(0, 0, W, X); c.fillStyle = '#5d5545'; c.textAlign = 'center'; c.font = '600 66px Georgia, serif'; c.fillText('Als castellers', W / 2, 78, W * .94); }, { clear: true, key: 'als-castellers' }));
  return m.done({ rot: TURN });
}
