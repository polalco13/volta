// How the people of Cal Figarot hold themselves, for shape() in src/people/pose.js: metres of somebody 1.75 m tall who faces -z. Every pose fills one and the same sheet, which is read at once, so a full pinya makes no rubbish.
const PI = Math.PI, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t;
const v3 = () => [0, 0, 0]; export const Q = { hip: v3(), turn: v3(), bend: [v3(), v3(), v3(), v3(), v3()], foot: [0, 1].map(() => ({ at: v3(), knee: v3(), sole: v3(), toe: 0 })), hand: [0, 1].map(() => ({ at: v3(), elbow: v3(), palm: v3(), way: v3(), grip: [.12, .2], shrug: 0 })), eye: 0, eyeUp: 0 };
export const put = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; };
/** Upright, hands at the sides. */
export function plain(p) {
  const y = p.b.J[16][1] / p.K, br = sin(p.t * 1.3 + p.seed) * .006; put(Q.hip, 0, .94, 0); put(Q.turn, 0, 0, 0); for (const b of Q.bend) put(b, 0, 0, 0); Q.bend[1][0] = br; Q.eye = Q.eyeUp = 0;
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, f = Q.foot[k], h = Q.hand[k]; put(f.at, s * .115, y, .02); put(f.knee, s * .16, .1, -1); put(f.sole, 0, -s * .16, 0); f.toe = 0; hand(k, .27, .9, -.04, [.4, 0, .8], [-1, 0, 0], [0, -1, -.15], .12, .2); h.shrug = 0; } return Q;
}
const REST = [.25, 1.3, -.3]; export const hand = (k, x, y, z, e, n, w, g0 = .1, g1 = .15) => { const s = k ? 1 : -1, h = Q.hand[k]; put(h.at, s * x, y, z); put(h.elbow, s * e[0], e[1], e[2]); put(h.palm, s * n[0], n[1], n[2]); put(h.way, s * w[0], w[1], w[2]); h.grip[0] = g0; h.grip[1] = g1; };
const foot = (k, x, y, z, pitch = 0, yaw = .16, knee) => { const s = k ? 1 : -1, f = Q.foot[k]; put(f.at, s * x, y, z); put(f.sole, pitch, -s * yaw, 0); if (knee) put(f.knee, s * knee[0], knee[1], knee[2]); };

/** In the pinya: chest to back, arms up over the shoulders of whoever stands ahead, head bowed. p.up: height of the hands, p.far: how far ahead. p.push -1..1: which way they lean, all together. */
export function push(p) {
  plain(p); const y = p.b.J[16][1] / p.K, w = sin(p.t * 1.1 + p.seed * 3) * .008, l = p.lean ?? .1, a = p.push || 0; put(Q.hip, a * .03, .905 + w, .03); put(Q.turn, -l, 0, -a * .05); put(Q.bend[2], -.05, 0, 0); put(Q.bend[3], -.24 - .16 * p.bow, 0, 0); put(Q.bend[4], -.2 - .22 * p.bow, p.side || 0, 0);
  foot(0, .12, y, -.06, 0, .1); foot(1, .13, y + .03, .3, -.32, .14); for (let k = 0; k < 2; k++) { hand(k, .13 + .05 * p.bow, p.up + w, -p.far, [.75, -.5, -.35], [-.25, -.25, -1], [-.12, .9, -.42], .05, .1); Q.hand[k].shrug = p.up > 1.7 ? .5 : .28; } return Q;
}
/** In the trunk: straight, held to the shoulders of the neighbours. p.arm: [x, y, z] of the hand on the right, mirrored on the left. p.hold -1..1: how hard it is worked. */
export function trunk(p) {
  plain(p); const y = p.b.J[16][1] / p.K, w = sin(p.t * 5.5 + p.seed * 7) * .0025 * (p.work || 0), A = p.arm || REST, d = p.knee || 0; put(Q.hip, w, .945 - d, .012); put(Q.turn, -.05, 0, 0); put(Q.bend[2], -.03, 0, 0); put(Q.bend[3], -.16, 0, 0); put(Q.bend[4], p.nod ?? -.22, (p.look || 0) + sin(p.t * .5 + p.seed) * .08, 0);
  for (let k = 0; k < 2; k++) { foot(k, p.wide_ || .105, y, -.02 - (p.set || 0), 0, .3, [.5, .1, -1]); hand(k, A[0], A[1] + w, A[2], [1, -.55, .25], [-.7, -.55, -.4], [.25, -.1, -1], .28, .45); Q.hand[k].shrug = .16; } return Q;
}
/** Two who face each other with arms linked, the feet as far apart as those below them ask for. p.open: half the distance of the feet. */
export function dos(p) { trunk(p); const y = p.b.J[16][1] / p.K, o = p.open || .105; Q.hip[1] = Math.sqrt(Math.max(.2, .9 ** 2 - Math.max(0, o - .1) ** 2)) + .035; for (let k = 0; k < 2; k++) { foot(k, o, y, 0, 0, .45, [.7, .1, -1]); hand(k, .2, 1.36, -p.gap, [1, -.6, .1], [-.6, -.7, 0], [-.2, -.05, -1], .3, .45); } Q.bend[4][0] = -.34; return Q; }
/** The one below the enxaneta: down on the haunches, a foot on a shoulder of each of the two. */
export function crouch(p) { plain(p); const y = p.b.J[16][1] / p.K, o = p.open; put(Q.hip, 0, .36, .1); put(Q.turn, -.62, 0, 0); put(Q.bend[0], -.2, 0, 0); put(Q.bend[1], -.2, 0, 0); put(Q.bend[2], -.12, 0, 0); put(Q.bend[3], .1, 0, 0); put(Q.bend[4], p.nod ?? .12, 0, 0); for (let k = 0; k < 2; k++) { foot(k, o, y, .02, 0, .5, [.9, .7, -1]); hand(k, o * .72, .13, -.3, [1, .3, .3], [-.3, -1, 0], [0, -.35, -1], .3, .5); } return Q; }
/** Going up or down: p.way metres climbed so far, p.flat 0..1 how far it goes over the backs of the pinya instead of up. */
export function climb(p) {
  plain(p); const f = p.flat || 0, c = p.way / .62, q = k => { const t = ((c + k * .5) % 1 + 1) % 1; return t < .5 ? t * 2 : 2 - t * 2; }, l = [q(0), q(1)], e = l.map(t => t * t * (3 - 2 * t)); put(Q.hip, .05 * (e[0] - e[1]), lerp(.86, .62, f), lerp(.1, .28, f)); put(Q.turn, lerp(-.14, -1.02, f), .1 * (e[0] - e[1]), .07 * (e[0] - e[1])); put(Q.bend[3], lerp(.12, .3, f), 0, 0); put(Q.bend[4], lerp(.16, .3, f), 0, 0);
  for (let k = 0; k < 2; k++) { const u = e[k], v = e[1 - k]; foot(k, .15, lerp(.12, .1, f) + u * lerp(.42, .12, f), lerp(-.13, .3 - .4 * u, f), -.25 * u, .35, [lerp(.9, .6, f), .4, -1]); hand(k, .15, lerp(1.34 + .34 * v, .74 + .08 * v, f), lerp(-.27, -.36 - .3 * v, f), [1, -.7, .1], [-.2, -.4, -1], [-.2, .75 * (1 - f) - .1, -.7], .45, .6); Q.hand[k].shrug = .2 * v; } return Q;
}
/** At the very top: astride, and the hand goes up. p.wing 0..1 */
export function top(p) { plain(p); const w = p.wing || 0, y = p.b.J[16][1] / p.K; put(Q.hip, 0, .62, .04); put(Q.turn, -.3 + .22 * w, 0, 0); put(Q.bend[1], -.12, 0, 0); put(Q.bend[3], .1, 0, 0); put(Q.bend[4], .1 + .12 * w, 0, 0); for (let k = 0; k < 2; k++) foot(k, .27, y, .06, 0, .4, [.9, .5, -1]); hand(0, .16, .62, -.3, [1, .2, .1], [-.3, -1, 0], [0, -.3, -1], .3, .5); const t = w * w * (3 - 2 * w); hand(1, lerp(.18, .2, t), lerp(.66, 1.98, t), lerp(-.3, -.05, t), [1, -.3 + .2 * t, -.1], [-.2 * (1 - t), -1 + t, -t], [0, -.3 + 1.3 * t, -1 + t], .3 - .42 * t, .5 - .55 * t); Q.hand[1].shrug = .5 * t; return Q; }
/** A gralla at the lips, both hands on it. p.beat: where the music is; p.on: do they play. */
export function gralla(p) { plain(p); const b = p.beat || 0, on = p.on ? 1 : 0, s = sin(b * PI) * .03 * on; put(Q.hip, s, .94, 0); put(Q.bend[3], lerp(-.12, .03, on), 0, 0); put(Q.bend[4], lerp(-.05, .06, on), .12 * sin(p.t * .3 + p.seed) * (1 - on), 0); if (on) { hand(0, .02, 1.36, -.29, [.8, -.8, -.1], [-.4, .2, .7], [-.9, .1, -.2], .5, .75); hand(1, .03, 1.24, -.37, [.8, -.8, -.1], [-.4, .2, .7], [-.9, .1, -.2], .5, .75); for (let k = 0; k < 2; k++) Q.hand[k].at[0] += s; } else hand(1, .25, 1.02, -.2, [.5, -.6, .4], [-1, 0, 0], [-.1, -.2, -1], .6, .9); return Q; }
/** The timbal hangs at the hip and is beaten with two sticks. p.hit: [left, right] 0..1 */
export function timbal(p) { plain(p); const h = p.hit || [0, 0]; Q.hip[0] = .01; put(Q.bend[3], -.14, 0, 0); put(Q.bend[4], -.1, 0, 0); for (let k = 0; k < 2; k++) hand(k, .13, 1.08 + .1 * (1 - h[k]) * (p.on ? 1 : .15), -.33, [.9, -.7, .3], [0, -1, 0], [-.35, -.35 + .5 * (1 - h[k]), -1], .55, .85); return Q; }
/** Watching the tower from below: head back, arms folded, or clapping. p.up_ 0..1 how high they look; p.clap 0..1 */
export function watch(p) {
  plain(p); const u = p.up_ || 0, c = p.clap || 0; put(Q.hip, .012 * sin(p.t * .6 + p.seed), .94, 0); put(Q.bend[2], .06 * u, 0, 0); put(Q.bend[3], .3 * u, 0, 0); put(Q.bend[4], .3 * u - .04, .14 * sin(p.t * .4 + p.seed * 5), 0); Q.eyeUp = .2 * u;
  if (c > .01) { const o = Math.abs(sin(p.t * 7.2 + p.seed * 4)); for (let k = 0; k < 2; k++) hand(k, .035 + .13 * o, lerp(1.2, 1.34, c), -.34, [.9, -.8, -.1], [-1, 0, .1], [-.1, .75, -.65], -.05, 0); } else if (p.fold) for (let k = 0; k < 2; k++) hand(k, k ? -.1 : -.06, 1.16 + k * .045, -.2 - k * .035, [1, -.7, -.05], [-.1, 0, 1], [-1, k ? .15 : -.1, 0], .3, .3); return Q;
}
/** One arm up to show the way: whoever leads the rehearsal. */
export function lead(p) { watch(p); const b = sin(p.t * 1.7) * .05; if (p.on) hand(1, .22, 1.52 + b, -.36, [.8, -.8, 0], [-.6, -.2, -.6], [-.1, .9, -.5], -.05, 0); hand(0, -.02, 1.12, -.24, [1, -.6, .1], [-.2, .1, 1], [-1, .1, 0], .2, .3); return Q; }
/** Holding one end of a sash, leaning back against it. p.pull 0..1 */
export function haul(p) { plain(p); const u = p.pull || 0, y = p.b.J[16][1] / p.K; put(Q.hip, 0, .9, .1 + .06 * u); put(Q.turn, .1 + .1 * u, 0, 0); put(Q.bend[4], -.1, 0, 0); foot(0, .13, y, -.1, 0, .2); foot(1, .16, y, .26, 0, .5); for (let k = 0; k < 2; k++) hand(k, .07, 1.06 + .03 * k, -.34 + .1 * u, [.9, -.7, .4], [-1, 0, 0], [-.1, .1, -1], .7, 1.1); return Q; }
/** Sitting on a bench or a stool. p.seat: its height. */
export function sit(p) { plain(p); const y = p.b.J[16][1] / p.K, h = (p.seat ?? .45) / p.u; put(Q.hip, 0, h + .09, 0); put(Q.turn, .04, 0, 0); put(Q.bend[2], -.06, .2 * sin(p.t * .23 + p.seed), 0); put(Q.bend[4], -.05, .4 * sin(p.t * .31 + p.seed), 0); const d = Math.max(y, h - .42); for (let k = 0; k < 2; k++) { foot(k, .13, d, -.4, 0, .15, [.1, 1, -.5]); hand(k, .14, h + .2, -.28, [.8, -.3, .6], [0, -1, 0], [-.3, -.2, -.9], .1, .2); } if (p.glass) hand(1, .16, h + .5, -.4, [.7, -1, 0], [-1, 0, 0], [-.2, .1, -1], .5, .7); return Q; }
