// Prefectura Superior de Policia, Via Laietana 43: a block of flats by Jeroni Granell i Mundet, 1878, police headquarters since 1929. Three street fronts of cream stone,
// a party wall at the back, and across Carrer de Julià Portet the lectern the city put up in 2019.
// Origin: the pavement before the door. Plan: the map's own footprint. Heights: the roof from LiDAR, the storeys read off photographs.
const E = [5.53, 8.05], N = [-6.35, -7.78], W = [-33.66, 2.94], S = [-17.51, 25.07], // the corners, named by where they point
  PATIO = [[-6.25, 7.4], [-10.55, 1.56], [-18.84, 7.82], [-14.55, 13.68]],
  CUT = 0.55, // the two street corners are cut off by this much
  LECTERN = [16, 10.9, 0.14], // x, z and the height of the pavement there
  LOOK = Math.atan2(16, 10.9); // whoever reads it has the building behind the board

export const meta = {
  id: 'prefectura_laietana',
  name: 'Prefectura Superior de Policia',
  about: 'Built in 1878, police headquarters since 1929. A lectern across the side street recalls the repression here under the dictatorship.',
  kind: 'landmark',
  at: [41.386453, 2.175182],
  covers: [[E, N, W, S]],
  solid: [[E, N, W, S], [[-0.55, -0.3], [0.55, -0.3], [0.55, 0.3], [-0.55, 0.3]].map(([x, z]) => [LECTERN[0] + x * Math.cos(LOOK) + z * Math.sin(LOOK), LECTERN[1] - x * Math.sin(LOOK) + z * Math.cos(LOOK)])],
};

const FLOOR = [6.9, 11.8, 15.9, 19.4, 22.5], // the five upper floors
  TALL = [3.1, 2.65, 2.45, 2.25, 2.1], // and their windows
  LOW = [0.85, 2.75], // barred windows on the ground
  MEZZ = [3.2, 5.5], // shuttered ones above them
  FRIEZE = 5.85,
  CORNICE = 25.5,
  TOP = 27.1,
  ATTIC = 28.7;

/** A street front: a and b its left and right ends for somebody who looks at it, what each bay has at street level, and at which end it meets a neighbour. */
const front = (a, b, bays, party = '') => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], step = (L - 3) / bays.length;
  return { a, L, r, ry: Math.atan2(-r[1], r[0]), u0: party === 'left' ? 0 : CUT, u1: party === 'right' ? L : L - CUT, bays: bays.map((kind, i) => ({ kind, i, u: 1.5 + step * (i + 0.5) })) };
};
const FRONTS = [
  front(E, N, ['window', 'window', 'door', 'window', 'window']), // Via Laietana
  front(N, W, ['window', 'window', 'gate', 'window', 'window', 'window', 'window'], 'right'), // Carrer de Tomàs Mieres
  front(S, E, ['window', 'window', 'window', 'window', 'window', 'side', 'window'], 'left'), // Carrer de Julià Portet
];
/** Width and height of the openings that cut through the lower storeys, and how round their heads are. */
const HOLE = { door: [2.4, 4.95, 'segment'], gate: [2.7, 4.8, 'segment'], side: [1.3, 2.75, 'flat'] };

export function build(k, detail) {
  const { THREE, box, cyl, prism, plate, paint, lathe, card, both, hash, archPts } = k,
    far = detail > 0,
    parts = {},
    WALL = 0xcfc9b2, TRIM = 0xcdc6b0, BASE = 0xbdb5a2, GROOVE = 0x8f8878, JOINT = 0xa39c87, FOOT = 0xa8a196, SHUTTER = 0x3f474c, SLAT = 0x4a5358, FRAME = 0x4d4a42,
    IRON = 0x1c1f22, STEEL = 0x8f9699, GLASS = 0x27323a, WOOD = 0x33241a, BLIND = 0xa99c80, TILE = 0x8a6353;
  const put = (g, o) => k.put(Array.isArray(g) ? g.flat(9).filter(Boolean) : g, o);
  const add = (slot, ...g) => { (parts[slot] ||= []).push(...g.flat(9).filter(Boolean)); };
  /** Shapes drawn looking along +z with the wall at z = 0 and u along x, set on a street front. */
  const on = (f, ...g) => put(g, { at: [f.a[0], 0, f.a[1]], rot: [0, f.ry, 0] });
  const slab = (hex, u0, u1, y0, y1, w0, w1) => box(u1 - u0, y1 - y0, w1 - w0, hex, (u0 + u1) / 2, (y0 + y1) / 2, (w0 + w1) / 2);
  const pane = (hex, w, h, ...p) => paint(new THREE.PlaneGeometry(w, h), hex, ...p);

  // ---------- the line of the street fronts, corners cut, and whatever runs along it
  const along = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]; };
  const LINE = [S, along(E, S, CUT), along(E, N, CUT), along(N, E, CUT), along(N, W, CUT), W];
  /** The line moved out by d (in when negative); neighbouring pieces meet in a mitre. */
  const out = (P, d) => {
    const seg = P.slice(1).map((q, i) => { const p = P[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { p: [p[0] - t[1] * d, p[1] + t[0] * d], q: [q[0] - t[1] * d, q[1] + t[0] * d], t }; });
    return P.map((_, i) => {
      const a = seg[i - 1], b = seg[i];
      if (!a) return b.p;
      if (!b) return a.q;
      const c = a.t[0] * b.t[1] - a.t[1] * b.t[0], s = ((b.p[0] - a.p[0]) * b.t[1] - (b.p[1] - a.p[1]) * b.t[0]) / c;
      return [a.p[0] + a.t[0] * s, a.p[1] + a.t[1] * s];
    });
  };
  /** A band along the street fronts, or along a piece P of them, from y0 to y1, that stands out by d. */
  const band = (hex, y0, y1, d, P = LINE, back = -0.25) => prism([...out(P, d), ...out(P, back).reverse()], y0, y1, hex);
  const corner = (c, l) => (c === E ? [along(E, S, l), LINE[1], LINE[2], along(E, N, l)] : [along(N, E, l), LINE[3], LINE[4], along(N, W, l)]);
  /** An outline grown by d from its middle. */
  const grow = (R, d) => { const cx = R.reduce((s, p) => s + p[0], 0) / R.length, cz = R.reduce((s, p) => s + p[1], 0) / R.length; return R.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + ((x - cx) / l) * d, z + ((z - cz) / l) * d]; }); };

  // ---------- pieces
  const raw = (P, N) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    return g;
  };
  /** A shutter leaf hinged at its left edge, turned out by a: a board with slats on both faces, or finer ones on the face of a leaf that stays shut. */
  const leaf = (w, h, a, shut) => {
    const P = [], n = Math.round(h / (shut ? 0.13 : 0.25)), st = (h - 0.16) / n;
    for (const m of shut ? [1] : [1, -1]) for (let i = 0; i < n; i++) {
      const y = 0.08 + st * i, t = y + st * 0.8, z = m * 0.026, o = m * 0.044, [p, q] = m > 0 ? [0.05, w - 0.05] : [w - 0.05, 0.05];
      P.push(p, y, o, q, y, o, q, t, z, p, y, o, q, t, z, p, t, z);
    }
    return put([box(w, h, 0.045, SHUTTER, w / 2, h / 2, 0), paint(raw(P), SLAT)], { rot: [0, -a, 0] });
  };
  /** Both leaves of a window w wide; a and b: how far each is turned, from closed (0) to flat against the wall. */
  const leaves = (w, h, a, b, z) => a + b < 0.1
    ? [-1, 0].map(i => put(leaf(w / 2 - 0.005, h, 0, true), { at: [(i * w) / 2, 0, z] }))
    : [put(leaf(w / 2, h, a), { at: [-w / 2, 0, z] }), put(leaf(w / 2, h, Math.PI - b), { at: [w / 2, 0, z] })];
  /** Iron railing from u0 to u1 at a height y: a rail above, one below and three-sided bars, turned ones where people can see that. */
  const rail = (u0, u1, y, z, turned = false, h = 0.95) => {
    const L = u1 - u0, o = [box(L, 0.045, 0.06, IRON, (u0 + u1) / 2, y + h, z), box(L, 0.03, 0.03, IRON, (u0 + u1) / 2, y + 0.1, z)];
    if (far) return o;
    const n = Math.max(1, Math.round(L / 0.15)), P = [], M = [], R = turned ? [[0.01, 0], [0.026, 0.2 * h], [0.011, 0.42 * h], [0.01, h]] : [[0.013, 0], [0.013, h]];
    for (let i = 0; i < n; i++) for (let j = 1; j < R.length; j++) for (let s = 0; s < 3; s++) {
      const x = u0 + ((i + 0.5) * L) / n, [a, c] = [s, s + 1].map(q => (q * Math.PI * 2) / 3 + Math.PI / 6), m = (a + c) / 2;
      const at = (t, [r, v]) => [x + Math.cos(t) * r, y + v, z + Math.sin(t) * r], A = at(a, R[j - 1]), B = at(c, R[j - 1]), C = at(c, R[j]), D = at(a, R[j]);
      P.push(...A, ...C, ...B, ...A, ...D, ...C);
      for (let q = 0; q < 6; q++) M.push(Math.cos(m), 0, Math.sin(m));
    }
    return [...o, paint(raw(P, M), IRON)];
  };
  /** The same along the side of a balcony, from the wall out. */
  const flank = (u, y, d, turned) => put(rail(0, d, y, 0, turned), { at: [u, 0, 0], rot: [0, -Math.PI / 2, 0] });
  /** A scroll under a balcony or a cornice: top at y, d deep, h high. */
  const scroll = (u, y, d, h, w) => put(plate([[0, 0], [d, 0], [d, -h * 0.28], [d * 0.72, -h * 0.5], [d * 0.42, -h * 0.62], [d * 0.3, -h], [0, -h]], w, TRIM), { at: [u, y, 0], rot: [0, -Math.PI / 2, 0] });
  const boss = (r, d, u, y, z) => put(cyl(r, r, d, BASE, 10), { at: [u, y, z], rot: [Math.PI / 2, 0, 0] });

  // ---------- the walls, with real openings
  for (const f of FRONTS) {
    if (far) { for (const [y0, y1, hex] of [[0, FLOOR[0], BASE], [FLOOR[0], TOP, WALL]]) add('plain', on(f, pane(hex, f.u1 - f.u0, y1 - y0, (f.u0 + f.u1) / 2, (y0 + y1) / 2, 0))); continue; }
    const low = [], high = [], cut = (L, w, h, u, y, rise = 'flat') => L.push(archPts(w, h, rise, 6).map(([x, v]) => [x + u, v + y]));
    for (const { kind, u } of f.bays) {
      if (kind === 'window' || kind === 'side') cut(low, 1.75, MEZZ[1] - MEZZ[0], u, MEZZ[0]);
      if (kind === 'window') cut(low, 1.75, LOW[1] - LOW[0], u, LOW[0]); else cut(low, HOLE[kind][0], HOLE[kind][1], u, 0.02, HOLE[kind][2]);
      FLOOR.forEach((y, n) => cut(high, n ? 1.2 : 1.3, TALL[n], u, y));
    }
    const sheet = (y0, y1, hex, L) => plate([[f.u0, y0], [f.u1, y0], [f.u1, y1], [f.u0, y1]], 0.3, hex, L).translate(0, 0, -0.15);
    add('plain', on(f, sheet(0, FLOOR[0] - 0.01, GROOVE, low), sheet(FLOOR[0] - 0.01, TOP, WALL, high)));
    const joints = []; // fine courses between the windows of the first three floors
    for (let y = FLOOR[0] + 0.5; y < FLOOR[3] - 0.4; y += 0.5) {
      const n = FLOOR.findLastIndex(v => v < y), gap = y < FLOOR[n] + TALL[n] + 0.75 ? 0.95 : 0; let u = f.u0;
      for (const b of [...(gap ? f.bays : []), { u: f.u1 + gap }]) { const e = b.u - gap; if (e - u > 0.05) joints.push(pane(JOINT, e - u, 0.028, (e + u) / 2, y, 0.012)); u = b.u + gap; }
    }
    add('plain', on(f, joints));
  }
  for (const i of [1, 3]) add('plain', prism([LINE[i], LINE[i + 1], ...out([LINE[i], LINE[i + 1]], -0.3).reverse()], 0, TOP, WALL));

  // ---------- what runs round the corners: foot, courses, balcony slab, cornice, parapet
  { // the foot is broken where doors open
    const [d, g, s] = FRONTS.map(f => { const b = f.bays.find(q => q.kind !== 'window'), w = HOLE[b.kind][0] / 2; return [b.u - w, b.u + w].map(u => [f.a[0] + f.r[0] * u, f.a[1] + f.r[1] * u]); });
    for (const P of [[S, s[0]], [s[1], LINE[1], LINE[2], d[0]], [d[1], LINE[3], LINE[4], g[0]], [g[1], W]]) add('plain', band(FOOT, -0.3, LOW[0] - 0.12, 0.13, P), band(TRIM, LOW[0] - 0.12, LOW[0], 0.17, P));
  }
  add('plain', band(TRIM, FRIEZE - 0.2, FRIEZE, 0.14), band(TRIM, FLOOR[0] - 0.42, FLOOR[0] - 0.3, 0.16));
  FLOOR.slice(1).forEach((y, n) => add('plain', band(TRIM, y - 0.3, y - 0.06, n < 2 ? 0.1 : 0.13)));
  add('plain', band(TRIM, CORNICE - 0.12, CORNICE, 0.12), band(TRIM, CORNICE + 0.42, CORNICE + 0.6, 0.62), band(TRIM, CORNICE + 0.6, CORNICE + 0.82, 0.8), band(TRIM, CORNICE + 0.82, TOP - 0.12, 0.06), band(TRIM, TOP - 0.12, TOP, 0.16));
  const LONG = [along(E, S, 4.5), LINE[1], LINE[2], LINE[3], LINE[4], along(N, W, 4.5)]; // the long balcony, round both corners as far as the first window
  add('plain', band(TRIM, FLOOR[0] - 0.3, FLOOR[0] - 0.12, 0.78, LONG), band(TRIM, FLOOR[0] - 0.12, FLOOR[0], 0.92, LONG));
  {
    const P = [LONG[0], ...out(LONG, 0.84), LONG[5]], y = FLOOR[0];
    for (let i = 1; i < P.length; i++) {
      const p = P[i - 1], q = P[i];
      add('metal', put(rail(0, Math.hypot(q[0] - p[0], q[1] - p[1]), y, 0, true), { at: [p[0], 0, p[1]], rot: [0, Math.atan2(p[1] - q[1], q[0] - p[0]), 0] }), i > 1 && box(0.06, 1.05, 0.06, IRON, p[0], y + 0.52, p[1]));
    }
  }
  for (const c of [E, N]) {
    if (far) { add('plain', band(TRIM, FLOOR[0], CORNICE, 0.08, corner(c, 1.35))); continue; }
    for (let y = FLOOR[0] + 0.03; y < FLOOR[2] - 0.5; y += 0.61) add('plain', band(TRIM, y, y + 0.57, 0.1, corner(c, 1.35))); // blocks at the corners of the first floors, smooth pilasters above
    add('plain', band(TRIM, FLOOR[2], CORNICE - 0.9, 0.09, corner(c, 1.3)), band(TRIM, CORNICE - 0.9, CORNICE - 0.12, 0.16, corner(c, 1.36)), band(TRIM, CORNICE - 1.05, CORNICE - 0.9, 0.2, corner(c, 1.4)));
  }

  // ---------- one street front after the other: P stone, I iron, G glass, M painted wood
  FRONTS.forEach((f, F) => {
    const step = f.bays[1].u - f.bays[0].u, P = [], I = [], G = [], M = [];
    const long = u => F === 0 || (F === 1 ? u < 4.4 : u > f.L - 4.4); // under the long balcony
    if (!far) { // the blocks of the lower storeys, course by course between the openings, and upright flutes above
      const holes = f.bays.flatMap(({ kind, u }) => (kind === 'window' ? [[u, 1.95, ...LOW], [u, 1.95, ...MEZZ]] : kind === 'side' ? [[u, 1.7, 0, 2.95], [u, 1.95, ...MEZZ]] : [[u, HOLE[kind][0] + 0.8, 0, FRIEZE]]));
      for (let i = 0; i < 10; i++) {
        const y0 = LOW[0] + 0.03 + i * 0.479, y1 = y0 + 0.44, cuts = holes.filter(h => h[2] < y1 - 0.05 && h[3] > y0 + 0.05).map(h => [h[0] - h[1] / 2, h[0] + h[1] / 2]).sort((a, b) => a[0] - b[0]);
        let u = f.u0;
        for (const [a, b] of [...cuts, [f.u1, 0]]) { if (a - u > 0.05) P.push(slab(new THREE.Color(BASE).multiplyScalar(0.94 + 0.12 * hash(i * 7 + F, Math.round(u * 3))), u, a, y0, y1, -0.02, 0.07)); u = b; }
      }
      for (let u = f.u0 + 0.2; u < f.u1 - 0.1; u += 0.3) P.push(slab(BASE, u, u + 0.14, FRIEZE + 0.02, FLOOR[0] - 0.44, 0, 0.05));
      for (let u = f.u0 + 0.1; u < f.u1 - 0.1; u += 0.36) P.push(slab(TRIM, u, u + 0.18, CORNICE + 0.32, CORNICE + 0.42, 0, 0.2));
    }
    for (let i = 0; i <= f.bays.length * 2; i++) { // a block every half bay carries the balcony
      const u = 1.5 + (step * i) / 2; if (u > f.L - 0.3 || (far && F)) continue;
      P.push(slab(TRIM, u - 0.16, u + 0.16, FLOOR[0] - 0.7, FLOOR[0] - 0.3, 0, long(u) ? 0.72 : 0.14)); if (long(u) && !far) P.push(boss(0.1, 0.05, u, FLOOR[0] - 0.5, 0.74));
    }
    for (const { kind, u, i } of f.bays) {
      // ground and mezzanine
      if (kind === 'window' || kind === 'side') {
        const [y0, y1] = MEZZ, h = y1 - y0; M.push(pane(far ? SHUTTER : 0x15191c, 1.75, h, u, (y0 + y1) / 2, far ? 0.03 : -0.2));
        if (!far) {
          for (const s of [-1, 1]) M.push(put(leaves(0.87, h - 0.1, 0, 0, 0), { at: [u + s * 0.435, y0 + 0.05, -0.12] }));
          P.push(slab(TRIM, u - 0.98, u + 0.98, y0 - 0.16, y0, -0.28, 0.13), slab(TRIM, u - 0.98, u + 0.98, y1, y1 + 0.14, -0.05, 0.1)); I.push(rail(u - 0.86, u + 0.86, y0 + 0.02, 0.02, true, 0.85));
        }
      }
      if (kind === 'window') {
        const [y0, y1] = LOW, h = y1 - y0; G.push(pane(GLASS, 1.75, h, u, (y0 + y1) / 2, far ? 0.03 : -0.24));
        if (!far) {
          for (let q = 0; q < 13; q++) I.push(box(0.022, h, 0.022, IRON, u - 0.84 + q * 0.14, (y0 + y1) / 2, -0.04));
          for (const q of [0.12, 0.5, 0.88]) I.push(box(1.75, 0.035, 0.012, IRON, u, y0 + h * q, -0.04));
          P.push(slab(TRIM, u - 0.98, u + 0.98, y1, y1 + 0.12, -0.05, 0.1), slab(TRIM, u - 0.98, u + 0.98, y0 - 0.1, y0, -0.28, 0.19));
        }
      } else {
        // a doorway: its frame, its sides, and the leaves at the back
        const [w, h, rise] = HOLE[kind], main = kind === 'door', deep = main ? 0.75 : 0.4, H = kind === 'side' ? h + 0.18 : FRIEZE - 0.2, a = w / 2 + (kind === 'side' ? 0.18 : 0.4);
        P.push(put(plate([[-a, -0.02], [a, -0.02], [a, H], [-a, H]], 0.14, TRIM, [archPts(w, h, rise, 8).map(([x, y]) => [x, Math.max(y, 0)])]), { at: [u, 0, 0.05] }), slab(FOOT, u - w / 2, u + w / 2, -0.3, 0.06, -deep, 0.12));
        for (const s of [-1, 1]) P.push(slab(TRIM, u + s * (w / 2 + 0.06) - 0.06, u + s * (w / 2 + 0.06) + 0.06, 0, h - 0.3, -deep, 0));
        const D = [box(w, h, 0.08, main ? WOOD : 0x2b3134, u, h / 2, -deep)];
        if (far && kind !== 'side') D.push(pane(main ? WOOD : 0x2b3134, w, h - 0.4, u, h / 2 - 0.2, 0.14));
        if (!far) {
          D.push(box(0.03, 3.3, 0.02, 0x120e0b, u, 1.7, -deep + 0.045));
          if (kind !== 'side') for (const s of [-1, 1]) for (const [y, t] of [[0.95, 1.2], [2.55, 1.35]]) D.push(box(w / 2 - 0.36, t, 0.04, main ? 0x432f22 : 0x353c40, u + (s * w) / 4, y, -deep + 0.055));
        }
        if (main) G.push(pane(GLASS, w - 0.1, 0.82, u, 4.5, far ? 0.15 : -deep + 0.06));
        if (main && !far) {
          D.push(box(w, 0.5, 0.14, 0x1c1512, u, 3.86, -deep + 0.05)); // carries the name
          P.push(slab(TRIM, u - 0.2, u + 0.2, h - 0.12, FRIEZE - 0.1, 0.05, 0.26), slab(FOOT, u - w / 2, u + w / 2, -0.3, 0.09, 0.02, 0.32));
          for (const s of [-1, 1]) P.push(slab(TRIM, u + s * (w / 2 + 0.2) - 0.2, u + s * (w / 2 + 0.2) + 0.2, 0, 0.9, 0.02, 0.2), scroll(u + s * (w / 2 + 0.2), FLOOR[0] - 0.3, 0.7, 1.25, 0.3));
          for (let q = -4; q <= 4; q++) I.push(box(0.03, 0.8, 0.03, IRON, u + q * 0.27, 4.5, -deep + 0.1));
        }
        add(main ? 'timber' : 'matte', on(f, D));
      }
      // the five floors above
      FLOOR.forEach((y, n) => {
        const w = n ? 1.2 : 1.3, h = TALL[n], r = hash(i * 5 + F * 41, n * 11 + 3), shut = r < 0.16, s = w / 2 + 0.17, g = n < 3 ? 0.42 : 0.24;
        if (far) { G.push(pane(GLASS, w * 0.6, h, u, y + h / 2, 0.03)); for (const m of [-1, 1]) M.push(pane(SHUTTER, w * 0.22, h, u + m * w * 0.4, y + h / 2, 0.04)); }
        else {
          G.push(pane(GLASS, w, h, u, y + h / 2, -0.24)); M.push(box(0.07, h, 0.05, FRAME, u, y + h / 2, -0.21), box(w, 0.07, 0.05, FRAME, u, y + h * 0.78, -0.21), box(w, 0.08, 0.05, FRAME, u, y + 0.05, -0.21));
          M.push(put(leaves(w, h - 0.06, shut ? 0 : 0.9 + 0.8 * r, shut ? 0 : 1.75 - 0.75 * hash(n + 9, i + F * 13), -0.06), { at: [u, y + 0.03, 0] }));
        }
        // frame and the low gable with its boss
        if (!far || !n) P.push(put(plate([[-s, 0], [s, 0], [s + 0.04, 0.16], [0.42, 0.16 + g], [-0.42, 0.16 + g], [-s - 0.04, 0.16]], 0.14, TRIM), { at: [u, y + h, 0.07] }));
        if (!far) {
          const t = Math.atan2(g, s - 0.32), l = Math.hypot(g, s - 0.32);
          for (const m of [-1, 1]) P.push(slab(TRIM, u + m * (w / 2 + 0.085) - 0.085, u + m * (w / 2 + 0.085) + 0.085, y, y + h, 0, 0.09), put(box(l + 0.08, 0.09, 0.26, TRIM), { at: [u + (m * (s + 0.52)) / 2, y + h + 0.2 + g / 2, 0.12], rot: [0, 0, -m * t] }));
          P.push(slab(TRIM, u - 0.46, u + 0.46, y + h + 0.14 + g, y + h + 0.24 + g, 0, 0.25)); if (n < 3) P.push(boss(0.17, 0.06, u, y + h + 0.28, 0.16));
          if (!n) P.push(put(plate([[-0.28, 0], [0.28, 0], [0.1, 0.24], [0, 0.32], [-0.1, 0.24]], 0.12, TRIM), { at: [u, y + h + 0.24 + g, 0.08] }), [-1, 1].map(m => scroll(u + m * (s + 0.1), y + h + 0.22, 0.24, 0.5, 0.14)));
        }
        // balconies: the long one, low rails on the first floor of the side streets, and one to each window above
        if (!n) {
          if (!long(u) && !far) { P.push(slab(TRIM, u - 0.85, u + 0.85, y - 0.12, y, 0, 0.26)); I.push(rail(u - 0.8, u + 0.8, y, 0.2, true), [-1, 1].map(m => slab(IRON, u + m * 0.8 - 0.015, u + m * 0.8 + 0.015, y + 0.92, y + 0.97, 0, 0.2))); }
          return;
        }
        const b = 1.06, d = n < 3 ? 0.72 : 0.6, turned = !F && n < 3; P.push(slab(TRIM, u - b - 0.04, u + b + 0.04, y - 0.12, y, 0, d + 0.05)); I.push(rail(u - b, u + b, y, d, turned));
        if (far) { if (!F) for (const m of [-1, 1]) I.push(slab(IRON, u + m * b - 0.02, u + m * b + 0.02, y, y + 0.97, d - 0.02, d + 0.02)); return; }
        P.push(slab(TRIM, u - b + 0.03, u + b - 0.03, y - 0.24, y - 0.12, 0, d - 0.05));
        for (const m of [-1, 1]) { P.push(scroll(u + m * 0.78, y - 0.24, d * 0.8, 0.5, 0.17)); I.push(flank(u + m * b, y, d, turned), paint(new THREE.OctahedronGeometry(0.05, 0), IRON, u + m * b, y + 1.04, d)); }
      });
      if (!far) for (const m of [-1, 0, 1]) M.push(slab(0x2a2722, u + m * 0.3 - 0.1, u + m * 0.3 + 0.1, CORNICE + 0.08, CORNICE + 0.3, 0, 0.012)); // vents under the cornice
    }
    // flat strips between the windows of the top floors, and the scrolls that carry the cornice
    for (let i = 0; i <= f.bays.length; i++) {
      const u = 1.5 + step * i, inner = i > 0 && i < f.bays.length;
      if (inner) for (const [a, b] of [[FLOOR[3], FLOOR[4] - 0.3], [FLOOR[4], CORNICE - 0.12]]) P.push(slab(TRIM, u - 0.42, u + 0.42, a, b, 0, 0.05));
      for (const m of inner ? [-0.55, 0.55] : i ? [-0.55, 0.3] : [-0.3, 0.55]) if (u + m > f.u0 && u + m < f.u1) P.push(far ? slab(TRIM, u + m - 0.12, u + m + 0.12, CORNICE, CORNICE + 0.42, 0, 0.5) : scroll(u + m, CORNICE + 0.42, 0.56, 0.62, 0.22));
    }
    add('plain', on(f, P)); add('metal', on(f, I)); add('window', on(f, G)); add('matte', on(f, M));
  });

  // ---------- the roof, the courtyard and the wall to the neighbours
  const T = FRONTS[0], B = front(W, S, []), y = CORNICE + 0.7;
  add('roof', prism(grow(LINE, -0.2), CORNICE + 0.3, CORNICE + 0.8, TILE, [grow(PATIO, 0.2)])); // a little smaller than the walls, so that it does not show in them
  add('plain', prism(grow(PATIO, 0.35), 0, TOP - 0.2, BLIND, [PATIO]), prism(PATIO, 0, 0.1, 0x6d675c));
  add('plain', on(B, slab(BLIND, 0, B.L, -0.3, TOP, -0.3, 0), slab(0xb3a78c, 3.2, B.L - 3.2, y, ATTIC, -6.5, 0), slab(TRIM, 3.1, B.L - 3.1, ATTIC, ATTIC + 0.12, -6.6, 0.04)));
  add('plain', on(T, slab(BLIND, 13.2, 17, y, y + 2.6, -7.6, -3.8), slab(TRIM, 13.1, 17.1, y + 2.6, y + 2.72, -7.7, -3.7)));
  if (!far) {
    for (const [u, w] of [[4.2, -3.2], [18, -9.5], [2.5, -14]]) add('plain', on(T, slab(BLIND, u - 0.35, u + 0.35, y, y + 2, w - 0.3, w + 0.3), slab(TRIM, u - 0.42, u + 0.42, y + 2, y + 2.1, w - 0.37, w + 0.37)));
    add('metal', on(T, k.rod([15, y + 2.7, -5.7], [15, y + 8.6, -5.7], 0.05, 0x7d8285, 0.025, 6), box(1.7, 0.03, 0.03, 0x7d8285, 15, y + 7.2, -5.7), box(1.2, 0.03, 0.03, 0x7d8285, 15, y + 8, -5.7)));
    add('paint', on(B, [5, 12].map(u => slab(0x2f3538, u, u + 1.1, y + 0.5, y + 1.7, -6.53, -6.5))));
    const mx = PATIO.reduce((s, c) => s + c[0], 0) / 4, mz = PATIO.reduce((s, c) => s + c[1], 0) / 4;
    PATIO.forEach((p, i) => { // plain windows on the courtyard
      const q = PATIO[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 3); let nx = (p[1] - q[1]) / L, nz = (q[0] - p[0]) / L; if (nx * (mx - p[0]) + nz * (mz - p[1]) < 0) { nx = -nx; nz = -nz; }
      for (const h of [1, ...FLOOR]) for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; add('window', put(pane(GLASS, 1, 1.6), { at: [p[0] + (q[0] - p[0]) * t + nx * 0.04, h + 1.6, p[1] + (q[1] - p[1]) * t + nz * 0.04], rot: [0, Math.atan2(nx, nz), 0] })); }
    });
  }

  // ---------- the flag between the second window and the door
  {
    const a = 0.62, u = T.L / 2 - 1.75, foot = [u, FLOOR[0] + 0.7, 0.9], tip = [u - 0.1, foot[1] + 3 * Math.cos(a), 0.9 + 3 * Math.sin(a)], n = far ? 3 : 10;
    const p = (s, h) => { const e = 0.45 + 0.52 * h, q = foot.map((v, i) => v + (tip[i] - v) * e); return [q[0] - s * 0.55 + 0.1 * Math.sin(s * 7 + h * 2) * s, q[1] - s * 2.05, q[2] + 0.14 * Math.sin(s * 5 + h * 3) * s]; }; // s: from the pole down the cloth, h: up the pole
    add('metal', on(T, k.rod(foot, tip, 0.03, 0xa9adae, 0.022, 6)));
    for (const [h0, h1, hex] of [[0, 0.25, 0x9f1b20], [0.25, 0.75, 0xe0a81c], [0.75, 1, 0x9f1b20]]) add('cloth', on(T, both(k.skin([h0, h1].map(h => Array.from({ length: n + 1 }, (_, i) => p(i / n, h))), hex))));
  }

  // ---------- in the street
  const stand = (...g) => put(g, { at: [LECTERN[0], LECTERN[2], LECTERN[1]], rot: [0, LOOK, 0] });
  add('paint', stand([-0.32, 0.32].map(x => box(0.09, 1.2, 0.09, 0x4a2c26, x, 0.34, 0)), put(box(1.1, 0.05, 0.72, 0x4a2c26), { at: [0, 1, 0], rot: [0.5, 0, 0] })));
  if (far) return { parts };
  const mid = T.L / 2;
  for (const s of [-1, 1]) { // two laurels in pots
    const u = mid + s * 2.05, w = 0.62, L = [];
    for (let i = 0; i < 240; i++) {
      const a = i * 2.4, e = 1 - (2 * (i + 0.5)) / 240, q = Math.sqrt(1 - e * e) * (0.44 + 0.1 * hash(i, s + 2));
      L.push(put(paint(new THREE.CircleGeometry(0.08, 3).scale(0.7, 1.4, 1), i % 3 ? 0x31502b : 0x3f6234), { at: [u + Math.sin(a) * q, 1.7 + e * 0.72, w + Math.cos(a) * q], rot: [hash(i, 5) * 1.4 - 0.7, a, hash(i, 7)] }));
    }
    add('leaf', on(T, L, paint(new THREE.IcosahedronGeometry(0.42, 1).scale(1, 1.5, 1), 0x1c2e1a, u, 1.7, w)));
    add('matte', on(T, lathe([[0.01, 0], [0.24, 0], [0.33, 0.62], [0.29, 0.62], [0.27, 0.55], [0.01, 0.55]], 0x25272a, 14, u, -0.02, w))); add('timber', on(T, cyl(0.03, 0.04, 0.9, 0x4b3a2a, 6, u, 0.95, w)));
  }
  for (let q = 0; q < 6; q++) { // crowd barriers, stacked against the wall
    const bar = [box(2.2, 0.04, 0.04, STEEL, 1.1, 1.05, 0), box(2.2, 0.03, 0.03, STEEL, 1.1, 0.2, 0), [0.02, 2.18].map(x => [box(0.04, 1.05, 0.04, STEEL, x, 0.54, 0), box(0.04, 0.03, 0.5, STEEL, x, 0.03, 0)])];
    for (let i = 1; i < 14; i++) bar.push(box(0.014, 0.85, 0.014, STEEL, (i * 2.2) / 14, 0.62, 0));
    add('metal', on(T, put(bar, { at: [0.75 + (q % 2) * 2.35 + (q >> 1) * 0.06, -0.02, 0.5 + (q >> 1) * 0.13] })));
  }
  for (const [F, u] of [[1, 6.9], [1, 16.6], [2, 8.8], [2, 19.5]]) { // lanterns on arms in the side streets
    const f = FRONTS[F], x = 0.95, h = 4.35;
    add('metal', on(f, box(0.05, 0.9, 0.05, IRON, u, 5, 0.09), box(0.045, 0.045, x, IRON, u, 5.3, x / 2), k.rod([u, 4.65, 0.1], [u, 5.28, 0.72], 0.018, IRON, 0.018, 5), box(0.03, 0.3, 0.03, IRON, u, 5.15, x), lathe([[0.02, 0.62], [0.09, 0.56], [0.24, 0.42], [0.26, 0.36], [0.2, 0.36]], IRON, 8, u, h, x), lathe([[0.01, -0.12], [0.06, -0.04], [0.12, 0.02], [0.1, 0.05]], IRON, 8, u, h, x)));
    add('glow', on(f, lathe([[0.11, 0.03], [0.2, 0.36], [0.02, 0.37]], 0xe9dcbc, 8, u, h, x)));
  }
  for (const [F, u] of [[0, 0.95], [0, T.L - 0.95], [1, 9.2]]) add('metal', on(FRONTS[F], box(0.05, 0.05, 0.4, 0xb9bcbb, u, 5.35, 0.24), box(0.12, 0.12, 0.34, 0xc9cccb, u, 5.25, 0.5))); // cameras

  // ---------- everything with letters on it, one picture for all
  const signs = [], tile = (g, [x, y, w, h]) => { const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, (x + q.getX(i) * w) / 1024, 1 - (y + (1 - q.getY(i)) * h) / 1024); signs.push(g); };
  const hang = (F, u, h, z, w, t, r) => tile(on(FRONTS[F], card(w, t, u, h, z))[0], r), VIA = [0, 190, 480, 232], MIERES = [512, 190, 480, 232], PORTET = [512, 440, 480, 232], PLATE = [0, 440, 480, 200], BOARD = [0, 690, 532, 334];
  hang(0, mid, 3.86, -0.62, 2.3, 0.4, [0, 0, 1024, 178]); hang(0, mid + 5.05, 4.55, 0.085, 0.72, 0.3, PLATE);
  hang(0, T.L - 1, 4.55, 0.085, 0.62, 0.3, VIA); hang(1, 1, 4.55, 0.085, 0.62, 0.3, MIERES); hang(2, FRONTS[2].L - 1, 4.55, 0.085, 0.62, 0.3, PORTET);
  tile(stand(put(card(1.02, 0.64), { at: [0, 1.03, 0.012], rot: [0.5 - Math.PI / 2, 0, 0] }))[0], BOARD);
  const plaque = (c, [x, y, w, h], lines, bg, ink, font) => {
    c.fillStyle = bg; c.fillRect(x, y, w, h); c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(x + 9, y + 9, w - 18, h - 18); c.fillStyle = ink; c.font = font;
    lines.forEach((t, i) => c.fillText(t, x + w / 2, y + (h * (i + 1)) / (lines.length + 1), w - 40));
  };
  const extra = [k.decal(k.merge(signs), 1024, 1024, c => {
    const old = '600 62px Georgia, serif', stone = ['#e6e2d6', '#2a2c2e', old]; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#1a1411'; c.fillRect(0, 0, 1024, 178); c.fillStyle = '#c3a355'; c.font = '600 66px Georgia, serif'; c.fillText('JEFATURA SUPERIOR DE POLICÍA', 512, 94, 960);
    plaque(c, VIA, ['VIA', 'LAIETANA'], ...stone); plaque(c, MIERES, ['CARRER DE', 'TOMÀS MIERES'], ...stone); plaque(c, PORTET, ['CARRER DE', 'JULIÀ PORTET'], ...stone);
    plaque(c, PLATE, ['POLICIA', 'Via Laietana, 43'], '#e9e9e4', '#24304d', `700 52px ${k.FONT}`);
    // the lectern: its real title, and grey lines and boxes where its three columns of text and two photographs are
    const g = c.createLinearGradient(0, 690, 532, 1024); g.addColorStop(0, '#5a1428'); g.addColorStop(1, '#2c1428'); c.fillStyle = g; c.fillRect(...BOARD);
    c.strokeStyle = 'rgba(214,110,110,.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(266, 868, 258, 170, 0, 0, 7); c.stroke();
    c.fillStyle = '#f4efe8'; c.font = `700 30px ${k.FONT}`; c.fillText('EL 43 DE LA VIA LAIETANA', 266, 726, 400); c.font = `600 24px ${k.FONT}`; c.fillText('Memòria de la repressió', 266, 756, 400);
    c.fillStyle = 'rgba(244,239,232,.72)';
    for (let q = 0; q < 3; q++) for (let i = 0; i < 20; i++) if (!((q === 0 && i > 8 && i < 16) || (q === 2 && i > 3 && i < 11))) c.fillRect(34 + q * 160, 784 + i * 11, 142 - (i % 6 === 5 ? 60 : hash(i, q) * 8), 4);
    c.fillStyle = '#b9b3ae'; c.fillRect(34, 882, 142, 72); c.fillRect(354, 828, 142, 72);
  }, { key: 'prefectura-signs', rough: 0.55 })];
  return { parts, extra };
}
