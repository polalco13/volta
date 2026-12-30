// How people stand on a full square, for shape() in src/people/pose.js, on the sheet of figarot-poses.js: at rest in five ways, and with the arms up.
import { hand, plain, put, Q } from './figarot-poses.js';
const sin = Math.sin, lerp = (a, b, t) => a + (b - a) * t;
/** On both feet, or a little on one of them; p.up_ 0..1: how high they look (the neck alone, as the far figures do it). */
function stand(p) { plain(p); const u = p.up_ || 0, s = p.seed % 1 < .5 ? 1 : -1; put(Q.hip, .014 * s + .008 * sin(p.t * .6 + p.seed), .935, 0); put(Q.turn, 0, 0, .02 * s); put(Q.bend[4], .62 * u, .1 * sin(p.t * .4 + p.seed * 5), 0); Q.eyeUp = .2 * u; return Q; }
export const REST = [
  p => stand(p),
  p => { stand(p); for (let k = 0; k < 2; k++) hand(k, k ? -.1 : -.06, 1.16 + k * .045, -.2 - k * .035, [1, -.7, -.05], [-.1, 0, 1], [-1, k ? .15 : -.1, 0], .3, .3); return Q; }, // arms folded
  p => { stand(p); hand(1, .09, 1.63, -.2, [.9, -.5, -.3], [-.1, -1, .1], [-.9, .25, -.3], 0, .1); return Q; }, // a hand against the sun
  p => { stand(p); for (let k = 0; k < 2; k++) hand(k, .055, 1.6, -.4, [.7, -.9, 0], [-1, 0, .3], [-.1, .9, -.4], .5, .8); return Q; }, // the telephone, held up
  p => { stand(p); for (let k = 0; k < 2; k++) hand(k, .05, 1.0 + k * .02, -.24, [.8, -.6, .5], [-.7, .2, .5], [-.85, -.1, -.4], .4, .6); return Q; }, // hands together before them
];
/** Arms up, clapping over the head. p.joy 0..1 */
export function cheer(p) {
  const rest = REST[p.kind || 0](p), j = p.joy ?? 1, k0 = j * j * (3 - 2 * j), was = rest.hand.map(h => [...h.at, ...h.elbow, ...h.palm, ...h.way, ...h.grip]), o = Math.abs(sin(p.t * 7.4 + p.seed * 4)); Q.hip[1] += .012 * j * o; Q.bend[3][0] += .08 * j;
  for (let k = 0; k < 2; k++) { const w = was[k], h = Q.hand[k]; hand(k, .1 + .1 * o, 1.92 + .03 * sin(p.seed * 9), -.16, [1, .1, -.2], [-1, .1, 0], [-.15, 1, -.1], -.05, 0); const n = [...h.at, ...h.elbow, ...h.palm, ...h.way, ...h.grip].map((v, i) => lerp(w[i], v, k0)); put(h.at, n[0], n[1], n[2]); put(h.elbow, n[3], n[4], n[5]); put(h.palm, n[6], n[7], n[8]); put(h.way, n[9], n[10], n[11]); h.grip[0] = n[12]; h.grip[1] = n[13]; h.shrug = .45 * k0; } return Q;
}
