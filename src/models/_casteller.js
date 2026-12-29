// One casteller, for the monument and for the human tower of Vilafranca: feet on 0, looking to +z, h metres high. Not a model of its own.
import * as M from '../monument.js';
const { put, rod, turned } = M;
export const GREEN = { shirt: 0x2f8f57, trousers: 0xeeeae0, sash: 0x15151a, skin: 0xc68e6c, hair: 0x35251b };
/**
 * arms: 'clasp' (on the shoulders of the others in the ring), 'hold' (up, round the legs of the one above), 'wave' (one hand up) or 'hug' (the same, closer), 'press' (straight ahead, on somebody's back).
 * dress: colours as in GREEN; without it everything keeps the colour of the stone. apart: half the distance between the feet. n: sides of a limb.
 */
export function casteller(h = 1.7, { arms = 'clasp', dress, apart = .13, n = 7, top = false } = {}) {
  const c = k => dress ? { tint: dress[k], blocks: 0 } : { blocks: 0 }, g = [], q = h / 1.7, limb = (p, r, k, m = n) => g.push(rod(p, r, { n: m, ...c(k) })), S = [-1, 1];
  for (const s of S) { limb([[s * apart, .05, .0], [s * (apart * .9 + .01), .46, .03], [s * .09, .86, 0]], t => .058 + .034 * t, 'trousers'); if (!top) limb([[s * apart, .045, -.07], [s * apart, .04, .15]], .042, 'skin', 5); }
  g.push(put(turned([[0, .78], [.15, .8], [.172, .9], [.165, .97]], { n: n + 4, ...c('trousers') }), { scale: [1, 1, .74] }), put(turned([[.168, .93], [.182, .96], [.18, 1.14], [.166, 1.17]], { n: n + 4, ...c('sash') }), { scale: [1, 1, .76] }), put(turned([[.166, 1.12], [.18, 1.25], [.2, 1.36], [.165, 1.44], [.07, 1.475], [0, 1.48]], { n: n + 4, ...c('shirt') }), { scale: [1.08, 1, .7] }));
  limb([[0, 1.44, 0], [0, 1.54, .015]], .055, 'skin'); g.push(put(turned([[0, -.125], [.05, -.115], [.082, -.05], [.09, .02], [.075, .085], [.04, .115], [0, .122]], { n: n + 3, ...c('skin') }), { at: [0, 1.6, .02], scale: [.92, 1, 1.05] }), put(turned([[.093, -.01], [.099, .03], [.084, .092], [.045, .127], [0, .134]], { n: n + 3, ...c('hair') }), { at: [0, 1.605, .008], scale: [.96, 1, 1.08], rot: [-.35, 0, 0] }));
  for (const s of S) { const way = arms === 'wave' ? (s > 0 ? 'high' : 'down') : arms, [e, w] = { clasp: [[.36, 1.36, .16], [.37, 1.4, .42]], hold: [[.33, 1.36, .13], [.2, 1.6, .15]], hug: [[.225, 1.44, .09], [.13, 1.66, .13]], press: [[.27, 1.36, .24], [.2, 1.42, .5]], high: [[.3, 1.6, .02], [.24, 1.88, .02]], down: [[.27, 1.16, .05], [.2, .98, .16]] }[way]; limb([[s * .17, 1.39, 0], [s * e[0], e[1], e[2]]], t => .058 - .012 * t, 'shirt'); limb([[s * e[0], e[1], e[2]], [s * w[0], w[1], w[2]]], t => .043 - .009 * t, dress ? 'skin' : 'shirt'); g.push(put(turned([[0, -.05], [.036, -.02], [.034, .03], [0, .06]], { n: 6, ...c('skin') }), { at: [s * w[0], w[1] + (way === 'high' ? .05 : 0), w[2]] })); }
  return put(M.join(g), { scale: q });
}
/** Where the next feet stand: the height of the shoulders, as part of h. */
export const SHOULDER = 1.43 / 1.7;
