// Sant Joan Baptista de Gràcia, the parish church that closes the Plaça de la Virreina: a tall gabled nave of ochre rubble between two low aisles, a rose window over a round stone doorway.
// Drawn in its own metres: x along the front, +z out of it into the square, the middle of the doorway at the origin; then turned into the map by YAW.
const YAW = -0.694,
  NAVE = 4.5, // half-width of the nave
  SIDE = 6.65, // and of the whole front
  EAVE = 15.6,
  APEX = 19.4,
  LOW = [6.9, 8.6], // the aisles: at their outer wall and where they meet the nave
  LONG = 26, // front to crossing
  ARM = [10.6, 35.5], // how far out and how far back the transept goes
  END = 42.5,
  APSE = [3.05, 46.2];
const turn = ([x, z]) => [+(x * Math.cos(YAW) - z * Math.sin(YAW)).toFixed(2), +(x * Math.sin(YAW) + z * Math.cos(YAW)).toFixed(2)],
  PLAN = [[-SIDE, 0], [SIDE, 0], [SIDE, -LONG], [ARM[0], -LONG], [ARM[0], -ARM[1]], [SIDE, -ARM[1]], [SIDE, -END], [APSE[0], -END], [APSE[0], -APSE[1]], [-APSE[0], -APSE[1]], [-APSE[0], -END], [-SIDE, -END], [-SIDE, -ARM[1]], [-ARM[0], -ARM[1]], [-ARM[0], -LONG], [-SIDE, -LONG]];

export const meta = {
  id: 'sant_joan_gracia',
  name: 'Sant Joan de Gràcia',
  about: 'Gràcia’s parish church on the Plaça de la Virreina, burnt in the Tragic Week of 1909 and rebuilt soon after.',
  kind: 'landmark',
  at: [41.405092, 2.157069],
  covers: [[[-ARM[0] - 1, 1], [ARM[0] + 1, 1], [ARM[0] + 1, -APSE[1] - 1], [-ARM[0] - 1, -APSE[1] - 1]].map(turn)],
  solid: [PLAN.map(turn), [[-3.2, 0], [3.2, 0], [3.2, 2.35], [-3.2, 2.35]].map(turn)], // the church, and the steps before its door
};

export function build(k, detail) {
  const { THREE, box, cyl, put, paint, plate, hash, archPts } = k,
    far = detail > 0,
    parts = {},
    OCHRE = [0x9c8560, 0x937c5a, 0xa68e69, 0x8c7654, 0xa08966, 0x867154],
    PALE = 0xb9ad94,
    STONE = 0xa39a86,
    GREY = 0x8d887c,
    RED = 0x9a4c3c,
    TILE = 0x875944,
    GLASS = 0x1d2532,
    WOOD = 0x2c2119;
  const add = (slot, ...g) => {
    const L = g.flat(5).filter(Boolean);
    (parts[slot] ||= []).push(...L);
    return L;
  };
  /** Shapes drawn looking along +z, set on a wall through x, z that looks along the turn ry. */
  const on = (x, z, ry, ...g) => put(g.flat(5).filter(Boolean), { at: [x, 0, z], rot: [0, ry, 0] });
  /** A wall of rough stones in rows between x0 and x1, each its own shade; top(x): where the wall ends above. */
  const rubble = (x0, x1, y0, y1, seed, top, big = 1) => {
    const P = [], C = [], U = [], c = new THREE.Color(), rows = Math.max(1, Math.round((y1 - y0) / (0.3 * big))), rh = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      let x = x0, j = 0;
      while (x < x1 - 0.01) {
        let l = (0.3 + hash(seed * 31 + r, j * 7 + seed) * 0.5) * big;
        if (x + l > x1 - 0.2 * big) l = x1 - x;
        const X = x, q = x + l, a = y0 + r * rh, b = a + rh, ta = top ? top(X) : b, tb = top ? top(q) : b;
        x = q; j++;
        if (a >= Math.max(ta, tb) - 0.001) continue;
        const u = Math.min(b, Math.max(a, ta)), v = Math.min(b, Math.max(a, tb));
        c.set(OCHRE[Math.floor(hash(r * 13 + j, seed * 5 + 3) * OCHRE.length)]).multiplyScalar((0.9 + 0.2 * hash(j + seed, r)) * (r % 5 === 4 ? 0.9 : 1));
        P.push(X, a, 0, q, a, 0, q, v, 0, X, a, 0, q, v, 0, X, u, 0);
        for (let i = 0; i < 6; i++) C.push(c.r, c.g, c.b);
        U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  };
  const wall = (x0, x1, y0, y1, seed, top, big = 1.5) => rubble(x0, x1, y0, y1, seed, top, far ? 10 : big);
  const n = far ? 5 : 10,
    circle = (r, seg, way = 1) => Array.from({ length: seg }, (_, i) => [Math.cos((way * i * 2 * Math.PI) / seg) * r, Math.sin((way * i * 2 * Math.PI) / seg) * r]),
    hoop = (w, h, t, d, hex) => plate(archPts(w + 2 * t, h + t, 'round', n), d, hex, [archPts(w, h, 'round', n).map(([x, y]) => [x, Math.max(y, 0.001)])]),
    arch = (w, h, hex) => paint(new THREE.ShapeGeometry(new THREE.Shape(archPts(w, h, 'round', n).map(p => new THREE.Vector2(...p)))), hex),
    disc = (r, hex, seg = far ? 10 : 24) => paint(new THREE.CircleGeometry(r, seg), hex),
    hole = (R, r, d, hex, seg = far ? 10 : 24) => plate(circle(R, seg), d, hex, [circle(r, seg, -1)]);
  /** Tiles over a gabled hall: ridge along z from z0 to z1, half-width w, eaves at e and ridge at a. */
  const gable = (w, z0, z1, e, a, over = 0.35) => {
    const s = Math.atan2(a - e, w), l = Math.hypot(w, a - e) + over;
    return [-1, 1].map(m => put(box(l, 0.16, Math.abs(z1 - z0), TILE), { at: [(m * (w + over * Math.cos(s))) / 2, (a + e - over * Math.sin(s)) / 2 + 0.1, (z0 + z1) / 2], rot: [0, 0, -m * s] }));
  };
  /** Little arches that climb under a sloping edge from x0, y0 to x1, y1, on a wall that looks along +z. */
  const climb = (x0, y0, x1, y1, m) => {
    const out = [];
    for (let i = 0; i < m; i++) {
      const t = (i + 0.5) / m, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - Math.abs(y1 - y0) / m / 2 - 0.8;
      out.push(put(hoop(0.34, 0.62, 0.1, 0.14, PALE), { at: [x, y, 0.03] }));
      if (!far) out.push(put(arch(0.34, 0.62, 0x6f5d40), { at: [x, y, 0.012] }));
    }
    return out;
  };

  // ---------- the front
  const rake = x => EAVE + (APEX - EAVE) * (1 - Math.abs(x) / NAVE), lean = x => LOW[1] - ((LOW[1] - LOW[0]) * (Math.abs(x) - NAVE)) / (SIDE - NAVE);
  add('stone', on(0, 0, 0, wall(-NAVE, 0, 0, APEX, 1, rake, 1), wall(0, NAVE, 0, APEX, 2, rake, 1), wall(-SIDE, -NAVE, 0, LOW[1], 3, lean, 1), wall(NAVE, SIDE, 0, LOW[1], 4, lean, 1)));
  const front = [box(SIDE * 2 + 0.2, 1.3, 0.16, GREY, 0, 0.65, 0.02), box(SIDE * 2 + 0.24, 0.12, 0.2, STONE, 0, 1.36, 0.03), box(SIDE * 2 + 0.2, 0.22, 0.22, PALE, 0, 4.4, 0.04)];
  if (!far) {
    for (let y = 2.9; y < EAVE; y += 1.55) front.push(box(NAVE * 2 - 1, 0.07, 0.03, 0x93724e, 0, y, 0.005)); // courses of brick through the rubble
    for (const m of [-1, 1]) for (let r = 0, y = 4.6; y < EAVE - 0.3; y += 0.52, r++) front.push(box(r % 2 ? 0.62 : 0.36, 0.34, 0.12, PALE, m * (NAVE - (r % 2 ? 0.31 : 0.18)), y + 0.17, 0.03)); // toothed stone at the corners of the nave
  } else for (const m of [-1, 1]) front.push(box(0.4, EAVE - 4.6, 0.1, PALE, m * (NAVE - 0.2), (EAVE + 4.6) / 2, 0.03));
  for (const m of [-1, 1]) {
    front.push(box(0.5, 4.4, 0.14, STONE, m * (NAVE - 0.05), 2.2, 0.04), box(0.4, LOW[0], 0.12, STONE, m * (SIDE - 0.2), LOW[0] / 2, 0.03));
    front.push(climb(m * 0.45, APEX - 0.25, m * (NAVE - 0.3), EAVE + 0.05, 8), climb(m * (NAVE + 0.5), LOW[1] - 0.1, m * (SIDE - 0.35), LOW[0] + 0.1, 2));
    const s = Math.atan2(APEX - EAVE, NAVE), l = Math.hypot(NAVE, APEX - EAVE) + 0.5; // the stone edge of the gable
    front.push(put(box(l, 0.3, 0.5, PALE), { at: [(m * (NAVE + 0.4)) / 2, (APEX + EAVE) / 2 - 0.02, 0.12], rot: [0, 0, -m * s] }));
    const t = Math.atan2(LOW[1] - LOW[0], SIDE - NAVE), u = Math.hypot(SIDE - NAVE, LOW[1] - LOW[0]) + 0.3;
    front.push(put(box(u, 0.22, 0.4, PALE), { at: [(m * (NAVE + SIDE + 0.2)) / 2, (LOW[0] + LOW[1]) / 2 + 0.05, 0.1], rot: [0, 0, -m * t] }));
    front.push(put(hole(0.42, 0.3, 0.12, PALE, 8), { at: [(m * (NAVE + SIDE)) / 2, 5.6, 0.03] }));
    add('window', on(0, 0, 0, put(disc(0.3, GLASS, 8), { at: [(m * (NAVE + SIDE)) / 2, 5.6, 0.02] })));
  }
  // the cross on the gable
  front.push(box(0.5, 0.3, 0.4, PALE, 0, APEX + 0.3, 0.1), box(0.2, 1.15, 0.18, STONE, 0, APEX + 1.0, 0.1), box(0.9, 0.2, 0.18, STONE, 0, APEX + 1.1, 0.1), put(hole(0.34, 0.22, 0.14, STONE, 12), { at: [0, APEX + 1.1, 0.1] }));
  // the rose window
  const ROSE = 11.2;
  front.push(put(hole(1.75, 1.3, 0.3, PALE), { at: [0, ROSE, 0.08] }), put(hole(1.32, 1.18, 0.2, STONE), { at: [0, ROSE, 0.02] }), put(hole(0.42, 0.3, 0.14, STONE, 12), { at: [0, ROSE, 0] }));
  for (let i = 0; i < 8; i++) front.push(put(hole(0.3, 0.22, 0.14, STONE, 10), { at: [Math.cos((i * Math.PI) / 4) * 0.8, ROSE + Math.sin((i * Math.PI) / 4) * 0.8, 0] }));
  add('plain', on(0, 0, 0, put(disc(1.3, 0x6f6553), { at: [0, ROSE, -0.09] })));
  add('window', on(0, 0, 0, put(disc(0.3, GLASS, 12), { at: [0, ROSE, -0.05] }), Array.from({ length: 8 }, (_, i) => put(disc(0.22, GLASS, 10), { at: [Math.cos((i * Math.PI) / 4) * 0.8, ROSE + Math.sin((i * Math.PI) / 4) * 0.8, -0.05] }))));
  // the doorway: rings of stone that step back, a red one outside, a painted arch over the doors
  const DW = 2.3, DH = 3.7;
  front.push(put(hoop(DW + 1.5, DH + (DW + 1.5) / 2 + 0.75, 0.16, 0.2, RED), { at: [0, 0, 0.08] }));
  [[1.0, 0.3, PALE], [0.5, 0.42, STONE], [0, 0.3, PALE]].forEach(([o, d, hex], i) => front.push(put(hoop(DW + o, DH + (DW + o) / 2 + o / 2, 0.26, d, hex), { at: [0, 0, 0.28 - i * 0.14] })));
  for (const m of [-1, 1]) for (const [x, r] of [[DW / 2 + 0.2, 0.11], [DW / 2 + 0.62, 0.13]]) front.push(cyl(r, r, DH - 0.5, 0xaaa08b, far ? 5 : 9, m * x, 0.5 + (DH - 0.5) / 2, 0.3), box(r * 3, 0.24, r * 3, PALE, m * x, DH + 0.12, 0.3), box(r * 3.2, 0.5, r * 3.2, GREY, m * x, 0.25, 0.3));
  front.push(box(DW + 0.3, 0.26, 0.3, PALE, 0, DH + 0.13, 0.05));
  add('stone', on(0, 0, 0, front));
  add('paint', on(0, 0, 0, box(DW, DH, 0.1, WOOD, 0, DH / 2, 0.02), far ? [] : [box(0.05, DH, 0.12, 0x17110d, 0, DH / 2, 0.04), ...[-1, 1].flatMap(m => [0.9, 2.5].map(y => box(DW / 2 - 0.3, 1.2, 0.12, 0x3a2b20, (m * DW) / 4, y, 0.04)))]));
  add('plain', on(0, 0, 0, put(arch(DW, DW / 2, 0xc59a3a), { at: [0, DH + 0.26, 0.05] }), put(disc(0.5, 0x3d6c8e, 12), { at: [0, DH + 0.72, 0.07] }), put(disc(0.3, 0xe8e2d2, 12), { at: [0, DH + 0.72, 0.09] })));
  for (let i = 0; i < 5; i++) add('stone', box(6.4 - i * 0.5, i ? 0.16 : 0.76, 2.3 - i * 0.36, i % 2 ? 0x98938a : 0x8f8a80, 0, i ? 0.08 + i * 0.16 : -0.22, 0.05 + (2.3 - i * 0.36) / 2)); // the lowest step goes down into the square, which falls away from the door
  add('stone', on(0, 0, 0, box(SIDE * 2 + 0.2, 0.7, 0.16, GREY, 0, -0.35, 0.02)));

  // ---------- the long sides, the transept and the east end
  const bays = far ? 0 : 6, panes = [], body = [], W = ARM[1] - LONG, zc = -(LONG + ARM[1]) / 2, CH = END - ARM[1], zh = -(ARM[1] + END) / 2;
  const cross = x => EAVE + (APEX - EAVE) * (1 - Math.abs(x) / (W / 2));
  for (const m of [-1, 1]) {
    const ry = (m * Math.PI) / 2, low = g => on(m * SIDE, -LONG / 2, ry, g), high = g => on(m * NAVE, -LONG / 2, ry, g);
    body.push(low([wall(-LONG / 2, LONG / 2, 0, LOW[0], 10 + m), box(LONG, 1.3, 0.12, GREY, 0, 0.65, 0.02), box(LONG, 0.2, 0.3, PALE, 0, LOW[0] - 0.1, 0.06)]), high([wall(-LONG / 2, LONG / 2, LOW[1] - 0.3, EAVE, 20 + m), box(LONG, 0.24, 0.3, PALE, 0, EAVE - 0.12, 0.06)]));
    for (let i = 0; i < bays; i++) {
      const x = -LONG / 2 + ((i + 0.5) * LONG) / bays, post = x + LONG / bays / 2;
      panes.push(low(put(arch(0.8, 2.4, GLASS), { at: [x, 3, 0.015] })), high(put(arch(1.0, 3.1, GLASS), { at: [x, 10.6, 0.015] })));
      body.push(low([put(hoop(0.8, 2.4, 0.16, 0.1, PALE), { at: [x, 3, 0.01] }), i < bays - 1 && box(0.5, LOW[0], 0.3, STONE, post, LOW[0] / 2, 0.1)]), high([put(hoop(1.0, 3.1, 0.18, 0.1, PALE), { at: [x, 10.6, 0.01] }), i < bays - 1 && box(0.5, EAVE - LOW[1], 0.24, STONE, post, (EAVE + LOW[1]) / 2, 0.08)]));
    }
    // the aisle's lean-to roof
    const s = Math.atan2(LOW[1] - LOW[0], SIDE - NAVE), l = Math.hypot(SIDE - NAVE, LOW[1] - LOW[0]) + 0.3;
    add('roof', put(box(l, 0.14, LONG, TILE), { at: [m * ((NAVE + SIDE) / 2 + 0.12), (LOW[0] + LOW[1]) / 2 + 0.08, -LONG / 2], rot: [0, 0, -m * s] }));
    // the arm of the transept: a gable that looks sideways and the walls that carry it
    const xa = (m * (NAVE + ARM[0])) / 2, ha = (ARM[0] - NAVE) / 2;
    body.push(on(m * ARM[0], zc, ry, [wall(-W / 2, 0, 0, APEX, 30 + m, cross), wall(0, W / 2, 0, APEX, 32 + m, cross), put(hole(1.5, 1.1, 0.24, PALE), { at: [0, 11.4, 0.05] }), climb(0.45, APEX - 0.25, W / 2 - 0.3, EAVE + 0.05, 7), climb(-0.45, APEX - 0.25, -W / 2 + 0.3, EAVE + 0.05, 7), box(W, 1.3, 0.12, GREY, 0, 0.65, 0.02), ...[-1, 1].map(q => box(0.5, EAVE, 0.16, STONE, q * (W / 2 - 0.25), EAVE / 2, 0.03))]));
    body.push(on(xa, -LONG, 0, wall(-ha, ha, 0, EAVE, 34 + m)), on(xa, -ARM[1], Math.PI, wall(-ha, ha, 0, EAVE, 36 + m)));
    panes.push(on(m * ARM[0], zc, ry, put(disc(1.12, GLASS), { at: [0, 11.4, 0.02] })));
    // the chapels beside the chancel, and the sides of the apse
    body.push(on(m * SIDE, zh, ry, wall(-CH / 2, CH / 2, 0, LOW[1], 40 + m)), on((m * (SIDE + APSE[0])) / 2, -END, Math.PI, wall(-(SIDE - APSE[0]) / 2, (SIDE - APSE[0]) / 2, 0, LOW[1], 42 + m)), on(m * NAVE, zh, ry, wall(-CH / 2, CH / 2, LOW[1] - 0.2, EAVE, 44 + m)), on(m * APSE[0], -(END + APSE[1]) / 2, ry, wall(-(APSE[1] - END) / 2, (APSE[1] - END) / 2, 0, 12.5, 46 + m)));
    add('roof', box(SIDE - NAVE + 0.3, 0.16, CH + 0.2, TILE, m * ((SIDE + NAVE) / 2 + 0.1), LOW[1] + 0.06, zh));
  }
  body.push(on(0, -END, Math.PI, wall(-NAVE, 0, LOW[1] - 0.2, APEX, 50, rake), wall(0, NAVE, LOW[1] - 0.2, APEX, 51, rake)), on(0, -APSE[1], Math.PI, wall(-APSE[0], APSE[0], 0, 12.5, 52), put(hoop(1.1, 4, 0.18, 0.1, PALE), { at: [0, 5, 0.01] })));
  panes.push(on(0, -APSE[1], Math.PI, put(arch(1.1, 4, GLASS), { at: [0, 5, 0.015] })));
  add('stone', body);
  add('window', panes);
  add('roof', gable(NAVE, 0.15, -END - 0.15, EAVE, APEX), put(gable(W / 2, -ARM[0] - 0.15, ARM[0] + 0.15, EAVE, APEX), { at: [0, 0, zc], rot: [0, Math.PI / 2, 0] }), k.spire(APSE[0] + 0.3, 12.5, 14.2, TILE, 4, 0.2).translate(0, 0, -(END + APSE[1]) / 2));
  add('stone', box(APSE[0] * 2 + 0.5, 0.2, APSE[1] - END + 0.4, PALE, 0, 12.5, -(END + APSE[1]) / 2));

  for (const L of Object.values(parts)) put(L, { rot: [0, -YAW, 0] });
  return { parts };
}
