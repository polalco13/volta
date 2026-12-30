// Barcelona's electric hire bike of 2019. Front faces -z. Steering, both wheels and the crank move.
// Measured in bike axes, as from photographs; the tools for that, and what all hire bikes share, are in _hire.js.
import { BASE, AXLE, BB, TILT, PIV, GRIP_IN, GRIP_OUT, BLK, SOFT, STL, SIL, q, dir, add, unit, tools, give, none, inFork, moves } from './_hire.js';
import { centred } from './_wordmarks.js';
import { BCN, HIRE } from '../city.js';
export const meta = {
  id: 'bicing_bike', name: 'Bicing bike',
  about: 'The city\'s own red hire bikes date from 2007. Electric ones joined in 2014, and this pattern came with the new fleet of 2019.',
  kind: 'street', demo: { steer: .12, roll: .4, crank: .5 },
};
const RED = HIRE, GRIP = 0x1c1c1e, NUM = '3510', R = .335;
const SHEET = 1024, A = { face: [0, 0, 336, 464], qr: [344, 0, 208, 250], sign: [560, 0, 400, 590], post: [968, 0, 48, 420], small: [344, 256, 208, 78], back: [0, 480, 200, 70], rear: [0, 600, 1024, 200], front: [0, 810, 640, 200], word: [650, 812, 366, 128] };

export function build(k, detail) {
  const { THREE, skin, cyl, lathe, box, paint, clamp, lerp } = k, X = Math.PI / 2, T = tools(k, detail), { far, fine, N, v3, sweep, bar, pipe, rbox, block, pea, stand, sheet, toFork, pol, guard, rod3, spin, hoop, tyre, ax, post, arm } = T;
  const film = (ax, a0, a1, lo, hi, y, n, [rx, ry, rw, rh], dense) => [-1, 1].map(s => sheet((u, v) => { const a = s > 0 ? lerp(a0, a1, u) : lerp(a1, a0, u), [x, z] = pol(ax, lerp(lo(a), hi, v), a); return q([x, s * y, z]); }, n, 1, 0xffffff, (s > 0) !== !!dense ? [rx, ry, rw, rh] : [rx + rw, ry, -rw, rh])); // the picture is dense at its left end
  const D = Math.PI / 180;

  // ---- wheels, round their own axle. drum: the front brake; otherwise the motor
  const wheel = front => {
    if (far) { const hub = front ? .045 : .1; return { rubber: [hoop(.300, R, .02, 0x161617)], metal: [hoop(.280, .300, .013, 0xa9adaf)], matte: [cyl(hub, hub, .08, front ? 0x85898b : 0x121314, 8, 0, 0, 0, 0, 0, X)] }; }
    const M = tyre(detail < -1 ? 144 : undefined), S = []; // -2: a still in 4K, the wheel before the lens
    S.push(spin([[.0155, .300], [.0155, .285], [.008, .276], [-.008, .276], [-.0155, .285], [-.0155, .300]].reverse(), detail < -1 ? 144 : N(44, 20), 0xa9adaf));
    const hr = front ? .038 : .078, SP = N(36, 28); for (let i = 0; i < SP; i++) { const s = i & 1 ? 1 : -1, a = i / SP * Math.PI * 2, b = a + ((i >> 1) & 1 ? .34 : -.34) * (front ? 1 : .8); S.push(rod3([s * .03, Math.sin(b) * hr, Math.cos(b) * hr], [s * .003, Math.sin(a) * .279, Math.cos(a) * .279], .0012, 0x55585b)); }
    const hub = front ? [[.012, -.062], [.024, -.056], [.03, -.05], [.034, -.036], [.034, -.03], [.02, -.022], [.02, .022], [.034, .03], [.034, .036], [.024, .042], [.012, .062]] : [[.012, -.068], [.034, -.062], [.036, -.05], [.09, -.044], [.099, -.038], [.104, -.028], [.104, .024], [.099, .032], [.06, .038], [.03, .05], [.012, .068]];
    (front ? S : M).push(lathe(hub, front ? 0x9da2a5 : 0x121314, N(40, 14), 0, 0, 0, 0, 0, -X));
    if (front) { const S2 = new THREE.Shape(); S2.absarc(0, 0, .080, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, .058, 0, Math.PI * 2, true); S2.holes.push(h); if (fine) for (let i = 0; i < 14; i++) { const o = new THREE.Path(), a = i / 14 * 6.2832, r = i & 1 ? .065 : .073; o.absarc(Math.cos(a) * r, Math.sin(a) * r, .0028, 0, Math.PI * 2, true); S2.holes.push(o); } const g = new THREE.ExtrudeGeometry(S2, { depth: .002, bevelEnabled: false, curveSegments: fine ? 9 : 7 }); g.rotateY(X); S.push(paint(g, 0xb9bdbf, -.046, 0, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; S.push(rod3([-.045, Math.sin(a) * .025, Math.cos(a) * .025], [-.045, Math.sin(a + .5) * .06, Math.cos(a + .5) * .06], .004, 0xa9adaf)); } } // the brake disc, on the left
    for (const a of [.6, .6 + Math.PI]) { const b = new THREE.SphereGeometry(1, N(18, 8), N(10, 5)); b.scale(.007, .033, .018); M.push(paint(paint(b, 0xe08a06, .014, .18, 0), 0xe08a06, 0, 0, 0, a, 0, 0)); }
    return { rubber: M, metal: S };
  };

  const P = { paint: [], matte: [], rubber: [], leather: [], metal: [], signal: [], glass: [] }, F = { paint: [], matte: [], rubber: [], metal: [], glass: [], glow: [], signal: [], cloth: [] }, DR = [], DF = [], DM = [];

  // ================= the frame
  const TOP = [.792, 0, .905], LOW = [.655, 0, .470], TW = .047, TD = .052, dn = unit(add(LOW, TOP, -1)), nn = [dn[2], 0, -dn[0]];
  P.paint.push(sweep([[.804, 0, .943, TD * .97, TW], [...TOP, TD, TW], [.724, 0, .688, TD, TW], [...LOW, TD, TW], [.575, 0, .345, .050, .043], [.430, 0, .292, .054, .041]], RED, { seg: N(34, 14, 5), n: N(32, 11, 4), e: 3, ref: [.95, 0, -.3] }));
  P.paint.push(bar([.835, 0, .872], [.892, 0, .690], .037, RED, N(28, 14, 6)), bar([.43, 0, .30], [.258, 0, .693], .026, RED, N(24, 12, 5)));
  P.metal.push(bar(post(0), post(.345), .0155, SIL, N(24, 14, 5)));
  for (const s of [-1, 1]) {
    P.paint.push(sweep([[.43, s * .038, .298, .034, .014], [.34, s * .056, .302, .028, .013], [.20, s * .070, .315, .026, .011], [.05, s * .077, .330, .024, .009], [0, s * .078, R, .021, .009], [-.018, s * .078, R + .002, .010, .008]], RED, { seg: N(12, 8, 4), n: N(16, 8, 1), e: 3, ref: [0, 0, 1] }));
    P.paint.push(far ? bar([.29, s * .02, .62], [0, s * .072, R], .011, RED, 4) : sweep([[.268, s * .012, .655, .016], [.205, s * .044, .640, .015], [.135, s * .062, .560, .0145], [.060, s * .070, .440, .013], [.004, s * .076, R + .012, .012]], RED, { seg: N(12, 7), n: N(16, 7) }));
  }
  give(P, T.saddle());
  if (!far) {
      P.matte.push(bar(post(-.012), post(.03), .032, BLK, N(26, 14))); P.metal.push(pipe([add(post(.012), [-.034, -.018, 0]), add(post(.012), [-.045, .012, 0]), add(post(.010), [-.038, .036, 0]), add(post(.004), [-.012, .044, 0])], .0045, SIL, 12, 6));
      for (let i = 0; i < 7; i++) P.matte.push(bar([-.032 - i * .004, 0, .995 - i * .004], [-.032 - i * .004, 0, .9925 - i * .004], .022, BLK, 10)); // bellows under the tail
      const up = v3(dir(ax)), back = new THREE.Vector3(0, -up.z, up.y); DR.push(sheet((u, v) => { const a = (u - .5) * 1.7, p = v3(q(post(lerp(.05, .29, v)))); p.addScaledVector(back, Math.cos(a) * .0159); p.x += Math.sin(a) * .0159; return p.toArray(); }, 6, 1, 0xffffff, A.post));
  }
  // rear mudguard with its skirts and the white film on them
  const chord = (p, o) => { const n = [p[0][1] - p[1][1], p[1][0] - p[0][0]], l = Math.hypot(...n) * Math.sign(n[0] * p[0][0] + n[1] * p[0][1]), e = n.map(v => v / l), d = e[0] * p[0][0] + e[1] * p[0][1]; return (a, hi, out = 0) => { const c = Math.cos(a) * e[0] + Math.sin(a) * e[1]; return c < .05 ? hi : clamp((d + out) / c, o, hi); }; }; // the skirts are cut straight, in the plane of the wheel
  const lowB = chord([[.30, .080], [-.32, .136]], .06);
  P.matte.push(guard(0, 13 * D, 160 * D, a => lowB(a, R + .012), .045, R + .034, N(38, 18, 7)));
  DR.push(...film(0, 16 * D, 156 * D, a => lowB(a, .306, .012), .309, .0460, N(52, 26, 6), A.rear));
  { const on = (a, r) => { const [x, z] = pol(0, r, a * D); return [x, 0, z]; }, [lx, , lz] = on(150, R + .046), lean = 30 * D;
    if (far) P.signal.push(box(.05, .035, .02, 0xd80f14, ...q([lx, 0, lz])));
    else {
      P.matte.push(block(.066, .052, .034, .012, BLK, [lx + .006, 0, lz], lean)); P.signal.push(block(.052, .036, .016, .007, 0xd80f14, [lx - .010, 0, lz + .003], lean));
      const [px, , pz] = on(157, R + .040); P.glass.push(block(.05, .03, .008, .003, 0xa50d12, [px, 0, pz], .35));
    } }
  // the red ring round the chain wheel, the chain, stand, lock under the seat
  { P.paint.push(lathe([[.060, -.046], [.092, -.046], [.100, -.050], [.103, -.057], [.102, -.066], [.098, -.071], [.090, -.0735], [.068, -.0735], [.062, -.071], [.060, -.066], [.060, -.046]].map(([r, y]) => [r, -y]), RED, N(48, 18, 8), 0, BB[1], BASE - BB[0], 0, 0, -X)); P.matte.push(cyl(.062, .062, .004, 0x0a0a0b, N(32, 16, 8), .05, BB[1], BASE - BB[0], 0, 0, X));
    for (const [z0, z1] of [[-.056, .030], [.056, -.030]]) P.metal.push(far ? bar([BB[0], -.060, BB[1] + z0], [0, -.058, R + z1 * -1], .004, 0x6d7072, 3) : pipe([[BB[0] - .05, -.060, BB[1] + z0 * .95], [.2, -.060, lerp(R, BB[1], .47) + (z0 < 0 ? -.052 : .040)], [.02, -.060, R - z1]], .0042, 0x6d7072, N(20, 8), 4));
    if (!far) {
      P.metal.push(lathe([[.012, .050], [.040, .050], [.042, .054], [.040, .058], [.034, .060], [.034, .066], [.026, .068], [.012, .068]], 0x85898b, N(30, 14), 0, R, BASE, 0, 0, -X), pea(.020, [-.002, -.088, R], 0x9da2a5, .7, 1.1, 1.1));
      P.matte.push(sweep([[.38, .052, .272, .012, .007], [.30, .078, .272, .010, .006], [.08, .092, .290, .010, .006], [.03, .092, .300, .014, .006]], BLK, { seg: N(12, 6), n: N(14, 6), e: 3, ref: [0, 0, 1] }));
      P.matte.push(bar([BB[0], -.052, BB[1]], [BB[0], .058, BB[1]], .046, BLK, N(32, 16)));
      P.metal.push(sweep([[.375, .050, .262, .010], [.350, .072, .240, .010], [.230, .088, .215, .009], [.120, .094, .200, .009], [.085, .110, .188, .011, .006]], 0x1e2022, { seg: N(12, 6), n: N(18, 8) })); P.matte.push(block(.05, .045, .07, .01, BLK, [.375, .040, .262]));
      for (const s of [-1, 1]) P.metal.push(cyl(.013, .013, .012, STL, 6, s * .086, R, BASE, 0, 0, X));
      P.matte.push(pipe([[.45, .052, .345], [.33, .066, .334], [.16, .082, .345], [.05, .088, R + .012], [.01, .080, R]], .0042, BLK, N(16, 10), N(6, 4))); // the motor's cable
    } }
  // on the down tube: the code (it leads nowhere) towards the rider; the number on both chain stays
  const onTube = (u, y, lift) => { const p = add(add(TOP, dn, u), nn, TD * (1 - Math.abs(y / TW) ** 3) ** (1 / 3) + lift); return q([p[0], y, p[2]]); };
  // the name on both flanks of the beam, its letters' heads towards the rider: upwards on the right, downwards on the left
  for (const s of [-1, 1]) DR.push(sheet((u, v) => { const l = s < 0 ? lerp(.345, .145, u) : lerp(.145, .345, u), d = lerp(-.036, .034, v), p = add(add(TOP, dn, l), nn, d); return q([p[0], s * (far ? TW + .004 : TW * (1 - Math.abs(d / TD) ** 3) ** (1 / 3) + .0016), p[2]]); }, 1, N(10, 6, 1), 0xffffff, A.word));
  if (!far) DR.push(sheet((u, v) => onTube(lerp(.088, .038, v), (.5 - u) * .042, .0009), N(12, 6), 1, 0xffffff, A.qr));
  if (!far) for (const s of [-1, 1]) DR.push(sheet((u, v) => { const x = .215 - (u - .5) * .100 * s; return q([x, s * (lerp(.0800, .0885, clamp((.30 - x) / .20, 0, 1)) + .0006), .3135 + (.215 - x) * .1 + (v - .5) * .0375]); }, 6, 1, 0xffffff, A.small));

  // ================= everything that steers
  cockpit();
  toFork(Object.values(F)); toFork(DF); toFork(DM);

  // ---- crank
  const C = T.cranks();
  if (!far) { const m = N(40, 14); C.metal.push(lathe([[.046, .058], [.058, .058], [.0595, .061], [.058, .064], [.046, .064], [.046, .058]], 0xb4b8ba, m, 0, 0, 0, 0, 0, -X)); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + X; C.metal.push(arm([[.064, Math.sin(a) * .01, Math.cos(a) * .01, .0030, .012], [.062, Math.sin(a) * .052, Math.cos(a) * .052, .0030, .007]])); } } // chain wheel in its red ring

  function cockpit() {
    // stem, crown, legs
    F.paint.push(bar([.826, 0, .925], [.905, 0, .690], .030, RED, N(20, 14, 5)));
    F.paint.push(sweep([[.905, -.080, .710, .030, .020], [.905, -.077, .710, .036, .026], [.905, .077, .710, .036, .026], [.905, .080, .710, .030, .020]], RED, { seg: N(20, 14, 4), n: N(8, 5, 1), e: 3.4, ref: [1, 0, 0] }));
    for (const s of [-1, 1]) {
      F.paint.push(sweep([[.895, s * .046, .705, .027, .015], [.925, s * .062, .620, .024, .014], [1.02, s * .066, .460, .020, .012], [1.10, s * .066, R - .008, .016, .010]], RED, { seg: N(14, 10, 3), n: N(14, 8, 2), e: 2.4, ref: [1, 0, .3] }));
      if (!far) { F.matte.push(block(.012, .14, .026, .003, BLK, [.871, s * .030, .830])); for (const z of [.775, .830, .885]) F.metal.push(pea(.0055, [.871, s * .037, z], SIL, .6)); F.metal.push(cyl(.013, .013, .012, STL, 6, s * .078, R, BASE - AXLE, 0, 0, X));
        F.metal.push(...[[128, .045], [176, .045]].map(([a, y]) => { const [x, z] = pol(AXLE, R + .012, a * D); return bar([AXLE, s * .066, R + .012], [x, s * y, z], .0026, 0x1a1b1c, 5); })); }
    }
    // the plate that the dock grips
    F.metal.push(block(.050, .034, .100, .006, 0x6f6b52, [.975, 0, .738])); if (!far) { F.metal.push(block(.030, .040, .034, .006, 0x7a765b, [1.030, 0, .735])); F.matte.push(cyl(.0095, .0095, .052, 0x050506, N(20, 10), 0, .737, BASE - 1.012, 0, 0, X), cyl(.0095, .0095, .032, 0x050506, N(20, 10), 0, .731, BASE - 1.036, 0, 0, X)); F.metal.push(...[-1, 1].map(s => cyl(.006, .006, .053, SIL, 6, 0, .744 + s * .004, BASE - .985 + s * .014, 0, 0, X))); }
    const lowF = chord([[-.100, .234], [-.307, -.070]], .10);
    F.matte.push(guard(AXLE, 96 * D, 192 * D, a => lowF(a, R + .012), .045, R + .034, N(30, 13, 6)));
    DF.push(...film(AXLE, 114 * D, 190 * D, a => lowF(a, .318, .014), .321, .0460, N(36, 16, 5), A.front, true));
    if (!far) F.matte.push(block(.030, .070, .045, .008, BLK, [AXLE - .048, .046, R + .072], -.55)); // brake caliper
    housing(); handle(-1); handle(1); tray();
  }

  /** The stem housing: flat in front, round towards the rider, its face sloping towards the rider. */
  function housing() {
    const sides = N(44, 18, 7), M = ([x, y, z]) => [.957 * x - .29 * z + .812, y, .29 * x + .957 * z + .968], out = Array.from({ length: sides }, (_, i) => { const a = i / sides * Math.PI * 2 + .0001, c = Math.cos(a), s = Math.sin(a); return [c > 0 ? .058 * c ** .55 : -.092 * (-c) ** .92, .0645 * Math.sign(s) * Math.abs(s) ** (c > 0 ? .62 : .9)]; });
    const SL = .34, ring = (z, g, t) => out.map(([x, y]) => q(M([x * g, y * g, z + t * SL * x * g]))), L = far ? [[-.098, .9, 0], [-.03, .985, 0], [.03, .95, .95], [.0385, .88, 1], [.0385, 0, 1]] : [[-.099, 0, 0], [-.099, .95, 0], [-.096, .99, 0], [-.090, 1, 0], [-.060, .994, 0], [-.030, .985, 0], [.012, .965, .55], [.026, .955, .9], [.0335, .935, 1], [.0372, .910, 1], [.0387, .880, 1], [.0385, .870, 1], [.0385, 0, 1]];
    F.matte.push(skin(L.map(l => ring(...l)), SOFT, { closeU: true }));
    if (far) return; { const lip = out.map(([x, y]) => M([x * 1.01, y * 1.01, -.086])); F.matte.push(pipe([...lip, lip[0]].filter((_, i) => i % 2 === 0), .0021, BLK, N(52, 24), N(6, 3))); }
    const f = [1, SL].map(v => v / Math.hypot(1, SL)), face = (a, b, c) => q(M([f[0] * b - f[1] * c - .012, -a, f[1] * b + f[0] * c + .0392 - .012 * SL]));
    DF.push(sheet((u, v) => face((u - .5) * .084, lerp(-.066, .050, v), .0006), 1, 1, 0xffffff, A.face));
    // gauge: a glass window with five lamps, and the button below it
    const pane = (w, h, r, cy, lift, hex, slot) => { const s = new THREE.Shape(), m = 7; for (let c = 0; c < 4; c++) for (let i = 0; i < m; i++) { const a = (c + i / (m - 1)) * X, x = (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r) + Math.cos(a) * r, y = (c < 2 ? 1 : -1) * (h / 2 - r) + Math.sin(a) * r; s[c + i ? 'lineTo' : 'moveTo'](x, y); } const g = new THREE.ShapeGeometry(s).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...face(p.getX(i), p.getY(i) + cy, lift)); g.computeVertexNormals(); slot.push(paint(g, hex)); };
    pane(.043, .070, .0205, -.028, .0012, 0x08090a, F.glass);
    for (let i = 0; i < 5; i++) pane(.012, .0042, .0009, -.0065 - i * .006, .0018, i < 4 ? 0x2fae4c : 0x3a0c0c, i < 4 ? F.signal : F.matte);
    { const ringAt = (r, h) => Array.from({ length: 24 }, (_, i) => face(Math.cos(i / 24 * 6.2832) * r, -.0475 + Math.sin(i / 24 * 6.2832) * r, h)); F.metal.push(skin([[.0098, .001], [.0098, .0030], [.0088, .0036], [.0078, .0030]].map(o => ringAt(...o)), SIL, { closeU: true })); F.matte.push(skin([[.0078, .0022], [.0074, .0034], [.004, .0038], [0, .0038]].map(o => ringAt(...o)), 0x101113, { closeU: true })); }
    DF.push(sheet((u, v) => { const y = (.5 - u) * .05, x = -.092 * Math.max(0, 1 - Math.abs(y / .0645) ** (1 / .9 * 2)) ** .46 - .0008; return q(M([x * .995 - .0006, y, lerp(-.076, -.058, v)])); }, 8, 1, 0xffffff, A.back));
    for (const s of [-1, 1]) F.metal.push(pea(.0042, M([-.062, s * .0405, .0385 - .062 * SL - .001]), 0x5a5e61, 1, .45));
  }

  /** One side of the bar: moulded blade, brake lever, ribbed grip, and the bell (left, s = 1) or the gear ring (right). */
  function handle(s) {
    const { Y, a, way, ahead, at, along } = T.side(s);
    F.paint.push(sweep([[.822, .004, .945, .022, .015], [.842, .040, .945, .026, .017], [.852, .076, .954, .034, .018], [.853, .106, .980, .040, .0195], [.851, .121, 1.012, .043, .0205], [.846, .131, 1.055, .044, .0205], [.832, .148, 1.112, .039, .020], [.806, .174, 1.152, .031, .0195], [.772, .198, 1.166, .026, .0195]].map(p => [...Y(p), p[3], p[4]]), BLK, { seg: N(24, 12, 4), n: N(36, 13, 4), e: 2.5, ref: [1, 0, .25] }));
    if (far) { F.matte.push(bar(at(-.034), at(.158), .019, GRIP, 5)); return; }
    F.paint.push(sweep([[...at(-.034), .0235, .0175], [...at(-.031), .0262, .0202], [...at(-.006), .0255, .0200], [...at(-.003), .0235, .0180]], BLK, { seg: N(36, 10), n: N(14, 3), e: 3, ref: ahead }));
    for (const [p, o] of [[[.846, .1515, 1.050], [.1, 1, .1]], [[.870, .1235, .975], [.3, 1, -.2]]]) { F.metal.push(pea(.0048, Y(p), SIL)); F.matte.push(pea(.0024, Y(add(p, unit(o), .0034)), 0x050506)); }
    F.rubber.push(...T.grip(s)); const L = T.lever(s), { lev } = L; give(F, L);
    F.matte.push(pipe([lev(.004, -.004, -.004), lev(.018, -.030, -.012), Y([.880, .160, 1.120]), Y([.893, .137, 1.060]), Y([.888, .112, 1.000])], .0029, 0x0b0b0c, N(26, 8), N(7, 3)));
    if (s > 0) give(F, T.bell()); else {
      const p = [[.0175, -.0025]]; for (const [u, r] of [[.0035, .0232], [.0115, .0242], [.0195, .0232]]) p.push([r - .002, u - .0036], [r, u - .0022], [r, u + .0022], [r - .002, u + .0036]); p.push([.0178, .0245]); F.rubber.push(along(p, 0x222224, N(28, 9))); const m = N(26, 7); // the ring that sets how hard the motor helps
      for (let i = 0; i < m; i++) { const g = box(.0016, .0205, .0024, 0x2c2c2f, 0, .0115, .0246); g.rotateY(i / m * Math.PI * 2); F.rubber.push(stand(g, a, way)); } F.paint.push(stand(box(.0032, .0035, .0012, 0xe8e6de, 0, .0275, .0181), a, way));
    }
  }

  /** Open tray in front: perforated flanks round a closed middle, a tubular rim, a hoop inside and two elastic cords. */
  function tray() {
    const H = v => .128 + .016 * v, FR = v => 1.128 + .062 * v, r = .042, nc = N(7, 5, 2), nm = N(4, 3, 1), Z0 = .912, topZ = x => 1.178 - .105 * Math.max(0, (1.150 - x) / .074) ** 1.3;
    // half an outline, from the open back along the flank, round the corner to the middle; o moves it inwards
    const half = (v, o = 0) => { const f = FR(v) - o, h = H(v) - o, b = FR(v) - .112, L = []; for (let i = 0; i <= N(5, 4, 1); i++) L.push([lerp(b, f - r, i / N(5, 4, 1)), h]); for (let i = 1; i <= nc; i++) { const a = i / nc * X; L.push([f - r + r * Math.sin(a), h - r + r * Math.cos(a)]); } for (let i = 1; i <= nm; i++) L.push([f, (h - r) * (1 - i / nm)]); return L; };
    const z = (v, x) => lerp(Z0, topZ(x), v), rows = (o, f) => Array.from({ length: N(6, 3, 1) + 1 }, (_, i) => { const v = i / N(6, 3, 1), L = half(v, o), top = half(1); return f(L.map(([x, y], j) => [x, y, z(v, top[j][0])])); }), cut = N(5, 4, 1) + Math.round(nc * .55);
    for (const s of [-1, 1]) {
      const lay = (o, hex, from, to) => skin(rows(o, L => { const p = L.slice(from, to).map(([x, y, h]) => q([x, y * s, h])); return (s > 0) === (o > 0) ? p : p.reverse(); }), hex);
      F.paint.push(lay(0, BLK, cut), lay(.003, 0x111213, cut));
      if (far) { F.paint.push(lay(0, BLK, 0, cut + 1), lay(.003, BLK, 0, cut + 1)); continue; }
      const nv = N(6, 3), G = rows(.0015, L => L.slice(0, cut + 1)), len = [0]; for (let j = 1; j <= cut; j++) len.push(len[j - 1] + Math.hypot(G[nv][j][0] - G[nv][j - 1][0], G[nv][j][1] - G[nv][j - 1][1])); const rowsQ = G.map(L => L.map(([x, y, h]) => q([x, y * s, h]))), g = skin(s > 0 ? rowsQ.map(p => p.reverse()) : rowsQ, 0xffffff), uv = new Float32Array(g.attributes.position.count * 2); let o = 0;
      for (let i = 0; i < nv; i++) for (let j = 0; j < cut; j++) for (const [a, b] of [[j, i], [j + 1, i], [j, i + 1], [j + 1, i], [j + 1, i + 1], [j, i + 1]]) { const c = s > 0 ? cut - a : a, p = G[b][c]; uv[o++] = len[c] / .3; uv[o++] = (p[2] - .9) / .3; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); DM.push(g);
      // folded edges of the sheet: along the foot, and where the holes stop
      F.paint.push(sweep(half(0).slice(0, cut + 1).map(([x, y]) => [x, y * s, Z0 + .002, .0030]), BLK, { seg: N(8, 5), n: N(20, 9), ref: [0, 0, 1] }), sweep(rows(.0015, L => L[cut]).map(([x, y, h]) => [x, y * s, h, .0026]), BLK, { seg: N(8, 4), n: N(10, 5), ref: [0, 1, 0] }));
    }
    const E = half(1).map(([x, y]) => [x, y, topZ(x)]), leg = s => [[1.052, s * .139, 1.010], [1.012, s * .130, .925], [.966, s * .108, .897], [.922, s * .060, .880], [.905, s * .030, .840], [.900, s * .027, .775]], L = [...E.map(([x, y, h]) => [x, -y, h]), ...E.slice(0, -1).reverse()], hem = [...leg(-1).reverse(), ...L, ...leg(1)];
    F.paint.push(far ? sweep(L.map(p => [...p, .0088]), BLK, { seg: 3, n: 6, ref: [0, 0, 1] }) : pipe(hem, .0088, BLK, N(96, 30), N(10, 5)));
    if (far) F.paint.push(...[-1, 1].map(s => bar(leg(s)[0], leg(s)[4], .009, BLK, 4)));
    // floor with ribs, bolts and drain slots
    F.paint.push(box(.252, .004, .135, 0x101112, 0, Z0, BASE - 1.0535)); if (!far) { for (let i = 0; i < 6; i++) F.paint.push(block(.008, .006, .112, .002, 0x131415, [1.054, (i - 2.5) * .03, Z0 + .005])); for (const [x, y] of [[1.02, .098], [1.095, .098]]) for (const s of [-1, 1]) F.metal.push(pea(.0055, [x, y * s, Z0 + .003], SIL, 1, .5)); F.matte.push(...[-1, 1].map(s => bar([1.0, s * .05, .900], [1.11, s * .05, .905], .009, BLK, N(12, 6))), block(.03, .02, .2, .004, BLK, [1.0, 0, .897])); }
    // hoop inside the front, and the sign it carries
    if (!far) F.paint.push(pipe([[1.030, .062, .925], [1.112, .062, .935], [1.134, .062, 1.040], [1.148, .054, 1.108], [1.152, .028, 1.136], [1.153, 0, 1.141], [1.152, -.028, 1.136], [1.148, -.054, 1.108], [1.134, -.062, 1.040], [1.112, -.062, .935], [1.030, -.062, .925]], .0066, BLK, N(52, 22, 8), N(10, 5, 3)));
    const sign = (u, v, o) => { const y = lerp(.058, .063, v) * (u * 2 - 1); return q([lerp(1.1335, 1.1905, v) + o, y, lerp(.962, 1.146, v)]); }; // u from the right of the bike: the way one reads it from in front
    if (!far) F.paint.push(skin([[0, 0, .001], [0, 0, .006], [1, 0, .006], [1, 0, .001]].map(([u, , o]) => Array.from({ length: 7 }, (_, i) => sign(u, i / 6, o))), 0xe6e4dc, { smooth: false })); DF.push(sheet((u, v) => sign(u, v, far ? .006 : .0068), 1, 1, 0xffffff, A.sign));
    // front lamp under the sign
    F.matte.push(block(.13, .028, .018, .006, BLK, [1.137, 0, .941])); if (far) F.glow.push(box(.1, .014, .006, 0xf4f4ec, ...q([1.148, 0, .941]))); else for (let i = 0; i < 6; i++) F.glow.push(fine ? pea(.0068, [1.1465, (i - 2.5) * .018, .941], 0xeef2fa, 1.15, 1, .4) : box(.013, .011, .005, 0xeef2fa, ...q([1.147, (i - 2.5) * .018, .941])));
    // two cords from the stem over the load to the rim, each with a ball to pull it by
    if (!far) for (const s of [-1, 1]) { const c = [[.926, .040, .888], [.965, .052, .975], [1.060, .074, 1.090], [1.150, .086, 1.176], [1.184, .088, 1.192], [1.202, .088, 1.187], [1.208, .088, 1.166]].map(([x, y, h]) => [x, y * s, h]); F.cloth.push(pipe(c, .0044, 0x19191b, N(34, 14), N(7, 4))); F.matte.push(pea(.0088, [1.209, s * .088, 1.157], BLK), bar([1.2085, s * .088, 1.170], [1.2088, s * .088, 1.162], .0058, SOFT, 8)); F.metal.push(pea(.007, [.926, s * .040, .886], STL)); }
  }

  const art = L => L.length ? [k.decal(k.merge(L), SHEET, SHEET, prints(k), { key: 'bicing-bike', clear: 1, rough: .34, shiny: true })] : [];
  return {
    parts: none(P), extra: art(DR),
    joints: {
      fork: { at: PIV, rot: [TILT, 0, 0], parts: none(F), extra: [...art(DF), ...(DM.length ? [k.decal(k.merge(DM), 768, 768, holes, { key: 'bicing-holes', clear: 1, rough: .3, double: true, shiny: true })] : [])] },
      front: { at: inFork(k, [0, R, BASE - AXLE]), parent: 'fork', parts: wheel(true) },
      rear: { at: [0, R, BASE], parts: wheel(false) },
      crank: { at: [0, BB[1], BASE - BB[0]], parts: none(C) },
    },
    animate: moves,
  };
}

/** The sheet with staggered rows of round holes, 30 cm square. */
const holes = (c, w) => { const m = w / .3; c.fillStyle = '#0f1011'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'destination-out'; for (let j = 0; j < 36; j++) for (let i = 0; i < 33; i++) { c.beginPath(); c.arc((i + (j & 1) * .5) * .0095 * m, j * .0085 * m, .0026 * m, 0, 7); c.fill(); } };

/** One sheet for everything printed on the bike. */
const prints = k => c => {
  const T = (t, x, y, s, col, w = 700, al = 'center', max) => { c.font = `${w} ${s}px ${k.FONT}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y, max); }, at = (r, f) => { c.save(); c.translate(r[0], r[1]); c.beginPath(); c.rect(0, 0, r[2], r[3]); c.clip(); f(r[2], r[3]); c.restore(); }, WHITE = '#eceae3', INK = '#121314', RD = BCN ? '#cf0b1c' : '#5d8288';
  c.clearRect(0, 0, 1024, 1024);
  // white film with a mosaic on it: close-set black and red pieces at one end, scattered red ones in the middle, plain white at the other
  const mosaic = (w, h, s, seed, gone) => { c.fillStyle = WHITE; c.fillRect(0, 0, w, h); const J = (i, j, n) => (k.hash(i * 7 + seed, j * 13 + n) - .5) * .62, P = (i, j) => [(i + J(i, j, 1)) * s, (j + J(i, j, 2)) * s]; for (let j = -1; j <= h / s; j++) for (let i = -1; i <= w / s; i++) { const t = (i + .5) * s / w + (.5 - (j + .5) * s / h) * .12, d = clamp01(1.12 - t / gone), r = n => k.hash(i + seed * 3 + 17, j * 5 + n); if (r(40) > d * 1.25) continue; const L = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], m = [0, 1].map(e => L.reduce((a, p) => a + p[e], 0) / 4), z = .55 + .33 * Math.min(1, d * 1.3); c.fillStyle = r(41) < clamp01(1.05 - t / gone * 2.1) ? INK : RD; c.beginPath(); for (const p of L) c.lineTo(m[0] + (p[0] - m[0]) * z, m[1] + (p[1] - m[1]) * z); c.closePath(); c.fill(); } }, clamp01 = v => Math.max(0, Math.min(1, v));
  at(A.rear, (w, h) => mosaic(w, h, 17, 1, .82)); at(A.front, (w, h) => mosaic(w, h, 17, 50, 1.05));
  at(A.sign, (w, h) => { mosaic(w, h, 34, 90, 1.5); c.fillStyle = RD; c.fillRect(0, h * .60, w, h * .24); T(NUM, w / 2, h * .725, 128, WHITE); });
  at(A.word, (w, h) => BCN ? centred(c, 'bicing', w, h, '#1a1b29', WHITE) : (T('bici', w / 2, h / 2 + 4, 92, WHITE)));
  at(A.small, (w, h) => T(NUM, w / 2, h / 2 + 4, 88, WHITE)); at(A.back, (w, h) => T(NUM, w / 2, h / 2 + 3, 54, WHITE));
  // what the housing tells the rider; 4 pixels to the millimetre
  at(A.face, w => { const m = w / 2, y = b => (50 - b) * 4; T('BICICLETA ' + NUM, m, y(43), 31, BCN ? '#e02a34' : WHITE); ['No oblidis la teva targeta', 'En retornar la bicicleta', 'assegura’t que encaixa bé'].forEach((t, i) => T(t, m, y(35.4 - i * 6.2), 21, '#dddcd6', 700)); });
  // the code: finder marks and noise, so that it leads nowhere
  at(A.qr, (w, h) => { c.fillStyle = '#f0eee8'; c.fillRect(0, 0, w, h); const n = 25, s = 7, o = (w - n * s) / 2, eye = (i, j) => { for (const [a, b] of [[i, j], [i - 18, j], [i, j - 18]]) if (a >= 0 && a < 8 - (a === 7 ? 0 : 0) && b >= 0 && b < 8) return a > 6 || b > 6 ? 0 : [0, 1, 3].includes(Math.max(Math.abs(a - 3), Math.abs(b - 3))) ? 1 : 0; return null; }; c.fillStyle = INK; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = eye(i, j); if (e ?? (k.hash(i * 31 + 5, j * 17 + 911) < .48)) c.fillRect(o + i * s, o + j * s, s, s); } T('e9116399x', w / 2, h - 27, 30, INK, 600); });
  // seat post scale
  at(A.post, (w, h) => { for (let i = 0; i < 9; i++) { const y = h - (i + .5) * h / 9; T(String(i + 1), 24, y, 32, INK); c.fillRect(2, y - 1, 7, 3); c.fillRect(39, y - 1, 7, 3); } });
};
