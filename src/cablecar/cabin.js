// A red cabin, inside and out. Its frame is that of a carrier (docs/TRANSIT.md): the middle of the floor, -z towards Miramar. The door is on the side of the landing.
import { DROP } from './line.js';

export const HALF = [1.15, 1.7], DOORWAY = 1.2, CUT = .38; // half width and half length in metres; width of the door; how much of the corners is cut off
const RED = 0xb01f1d, CREAM = 0xd9d3c4, STEEL = 0x8f9698, DARK = 0x2b3033, SILL = .98, HEAD = 2.02, TOP = 2.3;

/** side: 1 or -1, the track it hangs on, seen towards Miramar. */
export const cabin = side => ({ meta: { id: 'cable_car_cabin' }, build(k) {
  const { box, rod, prism, cyl, put, decal, card } = k, [W, L] = HALF, P = { paint: [], metal: [], clear: [], rubber: [], glow: [] }, wall = .05, door = -side;
  const ring = g => [[-W - g, -L + CUT], [-W + CUT, -L - g], [W - CUT, -L - g], [W + g, -L + CUT], [W + g, L - CUT], [W - CUT, L + g], [-W + CUT, L + g], [-W - g, L - CUT]];
  P.rubber.push(prism(ring(-.02), -.03, 0, 0x34393b)); P.paint.push(prism(ring(0), -.16, -.03, 0x7d1716), prism(ring(.05), TOP, TOP + .1, CREAM), prism(ring(-.25), TOP + .1, TOP + .2, 0xc2bcae), prism(ring(-.04), TOP - .03, TOP, CREAM));
  // walls: red outside, cream inside, glass between sill and head all round
  const panel = (a, b, y0, y1, glass) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(a[1] - b[1], b[0] - a[0]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l /* outwards */, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, at = (d, t, hex, slot) => P[slot].push(box(l, y1 - y0, t, hex, x - nx * d, (y0 + y1) / 2, z - nz * d, 0, rot));
    if (glass) at(.03, .012, 0x9fb4ba, 'clear'); else { at(wall / 4, wall / 2, RED, 'paint'); at(wall * .75, wall / 2 - .002, CREAM, 'paint'); }
  };
  ring(0).forEach((a, i, R) => {
    const b = R[(i + 1) % 8], long = i === (door > 0 ? 3 : 7), e = Math.sign(a[1]) * DOORWAY / 2; P.paint.push(box(.07, TOP, .07, RED, a[0] * .975, TOP / 2, a[1] * .985));
    for (const [p, q] of long ? [[a, [a[0], e]], [[a[0], -e], b]] : [[a, b]]) { panel(p, q, 0, SILL); panel(p, q, SILL, HEAD, true); }
    if (long) for (const z of [e, -e]) P.paint.push(box(.09, TOP, .06, RED, a[0] * .975, TOP / 2, z)); panel(a, b, HEAD, TOP);
  });
  // posts of the windows on the closed side, a rail to hold on to and one under the ceiling
  for (const z of [-.44, .44]) P.paint.push(box(.06, HEAD - SILL, .05, RED, -door * W * .97, (SILL + HEAD) / 2, z)); for (const s of [-1, 1]) P.paint.push(box(.05, HEAD - SILL, .06, RED, 0, (SILL + HEAD) / 2, s * L * .98));
  const r = W - .13, l = L - .13, c = CUT - .02, hold = [[door * r, -DOORWAY / 2 - .1], [door * r, -l + c], [door * (r - c), -l], [-door * (r - c), -l], [-door * r, -l + c], [-door * r, l - c], [-door * (r - c), l], [door * (r - c), l], [door * r, l - c], [door * r, DOORWAY / 2 + .1]];
  hold.forEach((a, i) => { const b = hold[i + 1]; if (b) P.metal.push(rod([a[0], 1.06, a[1]], [b[0], 1.06, b[1]], .018, STEEL, .018, 7)); if (i % 3 === 0) P.metal.push(rod([a[0], 0, a[1]], [a[0], 1.06, a[1]], .014, STEEL, .014, 6)); });
  for (const s of [-1, 1]) P.metal.push(rod([s * .5, 2.02, -1.3], [s * .5, 2.02, 1.3], .016, STEEL, .016, 7), rod([s * .5, 2.02, -1.3], [s * .5, TOP, -1.3], .012, STEEL, .012, 6), rod([s * .5, 2.02, 1.3], [s * .5, TOP, 1.3], .012, STEEL, .012, 6));
  P.glow.push(box(.5, .02, .12, 0xfff0d2, 0, TOP - .04, 0));
  // the hanger and the carriage with its four wheels on the cable
  const J = { car: { at: [0, DROP, 0], parts: { metal: [], paint: [] } }, a: { parts: { paint: [], clear: [] } }, b: { parts: { paint: [], clear: [] } } };
  for (const s of [-1, 1]) P.metal.push(rod([0, TOP + .15, s * .95], [0, DROP - .3, s * .16], .055, DARK, .055, 7), rod([-.7, TOP + .15, s * .95], [.7, TOP + .15, s * .95], .05, DARK, .05, 6)); P.metal.push(box(.16, 1.5, .3, DARK, 0, DROP - .75, 0));
  J.car.parts.paint.push(box(.09, .26, 2.3, 0x3b4043, -.13, .13, 0), box(.09, .26, 2.3, 0x3b4043, .13, .13, 0), box(.3, .3, .34, DARK, 0, -.08, 0)); for (const z of [-.95, -.34, .34, .95]) J.car.parts.metal.push(cyl(.17, .17, .09, STEEL, 14, 0, .19, z, 0, 0, Math.PI / 2));
  // two leaves that slide apart outside the wall
  for (const [n, s] of [['a', -1], ['b', 1]]) { const w = DOORWAY / 2 + .02, x = door * (W + .035), z = s * w / 2, q = J[n].parts; q.paint.push(box(.03, SILL - .02, w, RED, x, SILL / 2 + .01, z), box(.03, HEAD - 1.88, w, RED, x, (HEAD + 2) / 2, z), box(.03, .98, .05, RED, x, 1.47, s * .035), box(.03, .98, .05, RED, x, 1.47, s * (w - .035))); q.clear.push(box(.01, .98, w - .1, 0x9fb4ba, x, 1.47, z)); }
  P.metal.push(box(.05, .04, DOORWAY * 2 + .1, STEEL, door * (W + .04), HEAD + .1, 0), box(.09, .02, DOORWAY, STEEL, door * W, -.005, 0));
  const sign = decal(put(card(2.1, .3), { at: [-door * (W + .012), .5, 0], rot: [0, -door * Math.PI / 2, 0] }), 840, 120, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#efe8da'; g.font = `700 ${h * .62}px ${k.FONT}`; g.textAlign = 'center'; g.fillText('TELEFÈRIC DEL PORT', w / 2, h * .72, w * .97); }, { clear: true, key: 'cablecar-side' });
  return { parts: P, extra: [sign], joints: J, animate(J, t, s) { const o = (s.doors || 0) * (DOORWAY / 2 - .03); J.a.position.z = -o; J.b.position.z = o; J.car.rotation.x = s.slope || 0; } };
} });
