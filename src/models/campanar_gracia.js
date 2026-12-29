// Campanar de Gràcia, the clock tower in the middle of the Plaça de la Vila de Gràcia, Antoni Rovira i Trias 1862-64: an octagon of rubble and brick, 33 m to the top of its iron belfry.
// Drawn in its own metres (wide faces look along x and z), then turned into the map by YAW.
const YAW = -0.705,
  K = Math.SQRT2 / (1 + Math.SQRT2), // half a wide face, for an across-flats half-width of 1: narrow faces are half as long as wide ones
  BASE = 2.6, // half-width of the pavilion at the foot
  FOOT = 0.25,
  EAVES = 4.55,
  SHAFT = [5.95, 23.7], // the tapering shaft, with the zodiac band round it
  BAND = [11.7, 13.2],
  WIDE = [1.75, 1.5], // its half-width at foot and top
  DECK = 24.8, // floor of the balcony
  STAGE = 1.42, // half-width of the clock stage
  ROOF = 29.75;
const oct = (a, h = a * K) => [[h, a], [a, h], [a, -h], [h, -a], [-h, -a], [-a, -h], [-a, h], [-h, a]],
  turn = ([x, z]) => [+(x * Math.cos(YAW) - z * Math.sin(YAW)).toFixed(2), +(x * Math.sin(YAW) + z * Math.cos(YAW)).toFixed(2)];

export const meta = {
  id: 'campanar_gracia',
  name: 'Campanar de Gràcia',
  about: 'Rovira i Trias gave the town of Gràcia this clock tower in the 1860s; its bell rang through the conscription revolt of 1870.',
  kind: 'landmark',
  at: [41.4002, 2.157604],
  covers: [oct(4.2).map(turn)],
  solid: [oct(BASE + 0.15).map(turn)],
};

export function build(k, detail) {
  const { THREE, box, cyl, prism, put, paint, plate, lathe, rod, hash, archPts } = k,
    far = detail > 0,
    parts = {},
    extra = [],
    RUBBLE = [0x8c7c66, 0x82735f, 0x978670, 0x7a6d5b, 0x9a8a6f, 0x857560],
    BRICK = 0x9c5a40,
    BRICK2 = 0x8f5039,
    ASHLAR = 0x9d968a,
    PALE = 0xb5ad9e,
    RED = 0x9f4a3d,
    DEEP = 0x823930,
    CREAM = 0xcdbb98,
    SALMON = 0xd58d62,
    LIGHT = 0xe2ad84,
    IRON = 0x1d2022,
    DARK = 0x15181a;
  const add = (slot, ...g) => {
    const L = g.flat(5).filter(Boolean);
    (parts[slot] ||= []).push(...L);
    return L;
  };
  /** The eight faces of an octagon of half-width a: where each stands, how wide it is and which way it looks. */
  const faces = a => {
    const h = a * K;
    return [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ i, wide: i % 2 === 0, ry: (i * Math.PI) / 4, d: i % 2 ? (a + h) / Math.SQRT2 : a, w: i % 2 ? (a - h) * Math.SQRT2 : 2 * h }));
  };
  /** Shapes drawn looking along +z with the wall at z = 0, set on a face. */
  const on = (f, ...g) => put(g.flat(5).filter(Boolean), { at: [Math.sin(f.ry) * f.d, 0, Math.cos(f.ry) * f.d], rot: [0, f.ry, 0] });
  const ring = (a, y0, y1, hex) => prism(oct(a), y0, y1, hex);
  /** A wall of rough stones in rows, each its own shade of brown. */
  const rubble = (w, y0, y1, seed) => {
    const P = [], C = [], U = [], c = new THREE.Color(), rows = Math.round((y1 - y0) / 0.29), rh = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      let x = -w / 2, j = 0;
      while (x < w / 2 - 0.01) {
        let l = 0.26 + hash(seed * 31 + r, j * 7 + seed) * 0.42;
        if (x + l > w / 2 - 0.16) l = w / 2 - x;
        const a = y0 + r * rh, b = a + rh, q = x + l, t = hash(r * 13 + j, seed * 5 + 3);
        c.set(RUBBLE[Math.floor(t * RUBBLE.length)]).multiplyScalar(0.9 + 0.2 * hash(j + seed, r));
        P.push(x, a, 0, q, a, 0, q, b, 0, x, a, 0, q, b, 0, x, b, 0);
        for (let v = 0; v < 6; v++) C.push(c.r, c.g, c.b);
        U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        x = q; j++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  };
  /** A round-headed strip that follows an opening w wide and h high, t wide, d thick. */
  const hoop = (w, h, t, d, hex) => plate(archPts(w + 2 * t, h + t, 'round', far ? 5 : 10), d, hex, [archPts(w, h, 'round', far ? 5 : 10).map(([x, y]) => [x, Math.max(y, 0.001)])]);
  const arch = (w, h, hex, n = far ? 5 : 10) => paint(new THREE.ShapeGeometry(new THREE.Shape(archPts(w, h, 'round', n).map(p => new THREE.Vector2(...p)))), hex);

  // ---------- the pavilion at the foot: grey stone below, red render above, an arch in every face
  add('stone', ring(BASE + 0.28, 0, FOOT * 0.5, 0x8b867c), ring(BASE + 0.12, 0, FOOT, 0x969084));
  add('stone', ring(BASE - 0.62, FOOT, EAVES, 0x857c6c)); // what shows at the back of the arches
  const H = EAVES - FOOT, SPRING = 2.25;
  for (const f of faces(BASE)) {
    const aw = f.wide ? 1.9 : 0.86, ah = f.wide ? SPRING + aw / 2 + 0.1 : 2.75, door = f.i === 4, well = f.wide && !door;
    add('plain', on(f, put(k.wallWith(f.w, H, 0.6, RED, [{ x: 0, y: 0, w: aw, h: ah }]), { at: [0, FOOT, -0.3] })));
    const side = (f.w - aw) / 2, stone = [];
    for (const s of [-1, 1]) {
      stone.push(box(0.36, H, 0.1, ASHLAR, s * (f.w / 2 - 0.18), FOOT + H / 2, 0.02)); // the pilaster at the corner
      if (side > 0.4) stone.push(box(side - 0.36, ah - aw / 2, 0.05, 0xa29b8e, s * (aw / 2 + (side - 0.36) / 2), FOOT + (ah - aw / 2) / 2, 0.015));
      if (!far) for (let y = 0.5; y < ah - aw / 2; y += 0.5) stone.push(box(side, 0.025, 0.02, 0x6f6a61, s * (aw / 2 + side / 2), FOOT + y, 0.065));
    }
    stone.push(put(hoop(aw, ah, 0.2, 0.1, PALE), { at: [0, FOOT, 0.04] }), box(f.w, 0.16, 0.12, 0x8d877c, 0, FOOT + 0.08, 0.03));
    if (well) { // the fountain: a trough, two stone faces that spout, a plaque in the arch
      stone.push(box(aw, 1.0, 0.5, 0x979186, 0, FOOT + 0.5, -0.22), box(aw + 0.1, 0.1, 0.6, PALE, 0, FOOT + 1.02, -0.2), box(aw, ah - aw / 2 - 0.2, 0.08, 0x8f897d, 0, FOOT + (ah - aw / 2 - 0.2) / 2, -0.56));
      for (const x of [-0.42, 0.42]) {
        stone.push(put(k.ball(0.17, 0xa8a193), { at: [x, FOOT + 1.6, -0.5], scale: [1, 1.2, 0.6] }));
        if (!far) add('metal', on(f, rod([x, FOOT + 1.52, -0.42], [x, FOOT + 1.46, -0.26], 0.018, 0x6d5a3c, 0.018, 5)));
      }
      add('plain', on(f, put(arch(aw - 0.05, aw / 2 + 0.1, RED), { at: [0, FOOT + ah - aw / 2 - 0.1, -0.55] }), box(0.95, 0.48, 0.05, 0xe4e0d4, 0, FOOT + ah - aw / 2 + 0.36, -0.53)));
    } else if (door) add('paint', on(f, put(arch(aw, ah, 0x4b3526), { at: [0, FOOT, -0.4] }), far ? [] : [box(0.03, ah - aw / 2, 0.03, 0x2e2018, 0, FOOT + (ah - aw / 2) / 2, -0.38)]));
    add('stone', on(f, stone));
  }
  add('stone', ring(BASE + 0.1, EAVES, EAVES + 0.14, PALE), ring(BASE + 0.34, EAVES + 0.2, EAVES + 0.36, PALE), ring(BASE + 0.4, EAVES + 0.36, EAVES + 0.42, 0xa9a192));
  add('stone', ring(BASE + 0.2, EAVES + 0.12, EAVES + 0.22, 0x8f887b));
  if (!far) for (const f of faces(BASE + 0.1)) { const n = Math.round(f.w / 0.22); for (let j = 0; j < n; j++) add('stone', on(f, box(0.1, 0.09, 0.2, PALE, -f.w / 2 + ((j + 0.5) * f.w) / n, EAVES + 0.17, 0.1))); }
  add('plain', ring(BASE - 0.04, EAVES + 0.42, EAVES + 0.98, RED), ring(2.1, EAVES + 1.02, SHAFT[0] + 0.04, DEEP));
  add('stone', ring(BASE + 0.02, EAVES + 0.98, EAVES + 1.06, 0xa9a192), ring(2.16, SHAFT[0] - 0.02, SHAFT[0] + 0.06, 0xa9a192));

  // ---------- the shaft: drawn straight, then drawn in towards the top
  const shaft = [], [S0, S1] = SHAFT, A = WIDE[0], slim = y => 1 - (1 - WIDE[1] / WIDE[0]) * ((y - S0) / (S1 - S0));
  const keep = (slot, ...g) => shaft.push(...add(slot, ...g));
  for (const f of faces(A)) {
    for (const [y0, y1, upper] of [[S0, BAND[0], 0], [BAND[1], S1, 1]]) {
      keep('stone', on(f, far ? paint(new THREE.PlaneGeometry(f.w, y1 - y0), RUBBLE[f.i % 3], 0, (y0 + y1) / 2, 0) : rubble(f.w, y0, y1, f.i * 2 + upper + 1)));
      const brick = [];
      if (!upper) { // toothed brick at the corners
        if (far) for (const s of [-1, 1]) brick.push(box(0.3, y1 - y0, 0.03, BRICK, s * (f.w / 2 - 0.15), (y0 + y1) / 2, 0));
        else for (let r = 0, n = Math.round((y1 - y0) / 0.44); r < n; r++) for (const s of [-1, 1]) {
          const l = (r + (s > 0 ? 1 : 0) + f.i) % 2 ? 0.36 : 0.2;
          brick.push(box(l, (y1 - y0) / n, 0.035, r % 2 ? BRICK : BRICK2, s * (f.w / 2 - l / 2), y0 + ((r + 0.5) * (y1 - y0)) / n, 0));
        }
      } else { // strips of brick that end in arches under the balcony
        const n = f.wide ? 3 : 1, edge = 0.2, mid = 0.13, pw = (f.w - 2 * edge - (n - 1) * mid) / n, top = y1 - 0.5, hh = 0.5 + pw / 2;
        for (const s of [-1, 1]) brick.push(box(edge, top - y0 - pw / 2 + 0.02, 0.05, BRICK, s * (f.w / 2 - edge / 2), (y0 + top - pw / 2) / 2, 0));
        for (let j = 1; j < n; j++) brick.push(box(mid, top - y0 - pw / 2 + 0.02, 0.05, BRICK2, -f.w / 2 + edge + j * (pw + mid) - mid / 2, (y0 + top - pw / 2) / 2, 0));
        brick.push(put(k.wallWith(f.w, hh, 0.05, BRICK, Array.from({ length: n }, (_, j) => ({ x: -f.w / 2 + edge + pw / 2 + j * (pw + mid), y: 0, w: pw, h: pw / 2 + 0.02 }))), { at: [0, y1 - hh, 0] }));
      }
      keep('brick', on(f, brick));
    }
    if (f.wide) for (const y of [8.25, 14.1, 19.3]) { // slits that light the stair
      keep('glass', on(f, put(arch(0.34, 0.98, DARK, 6), { at: [0, y, 0.012] })));
      if (!far) keep('brick', on(f, put(hoop(0.34, 0.98, 0.13, 0.05, BRICK2), { at: [0, y, 0.005] }), box(0.6, 0.07, 0.07, BRICK, 0, y - 0.035, 0.01)));
    }
  }
  for (const g of shaft) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = slim(p.getY(i)); p.setXYZ(i, p.getX(i) * s, p.getY(i), p.getZ(i) * s); } g.computeVertexNormals(); }
  const at = y => A * slim(y);

  // the arms of Gràcia against the foot of the shaft
  for (const f of faces(at(S0 + 0.6))) if (f.wide) add('stone', on(f, plate([[-0.62, 0.05], [0.62, 0.05], [0.74, 0.5], [0.52, 1.05], [0.28, 1.2], [0.2, 1.5], [-0.2, 1.5], [-0.28, 1.2], [-0.52, 1.05], [-0.74, 0.5]], 0.34, 0xb3aa98).translate(0, S0, 0), far ? [] : [plate([[-0.34, 0.3], [0.34, 0.3], [0.34, 0.8], [0, 1.08], [-0.34, 0.8]].reverse(), 0.5, 0xc2b9a6).translate(0, S0, 0), k.ball(0.13, 0xb9b09d).translate(0, S0 + 1.36, 0.14)]));

  // ---------- the red band with the twelve signs of the zodiac
  const [B0, B1] = BAND, ab = at(B0);
  add('plain', ring(ab + 0.2, B0, B0 + 0.12, DEEP), ring(ab + 0.13, B0 + 0.12, B0 + 0.2, 0x8c3f35), ring(ab + 0.1, B0 + 0.2, B1 - 0.22, RED), ring(ab + 0.15, B1 - 0.22, B1 - 0.12, 0x8c3f35), ring(ab + 0.24, B1 - 0.12, B1, DEEP));
  add('roof', k.spire(ab + 0.24, B1, B1 + 0.1, 0x55504a, 8, ab - 0.08));
  for (const f of faces(ab + 0.1)) for (const x of f.wide ? [-f.w / 4, f.w / 4] : [0]) {
    const s = hash(f.i, Math.round(x * 9) + 4);
    add('stone', on(f, put(cyl(0.3, 0.3, 0.07, 0xcfc4a6, far ? 8 : 16), { at: [x, (B0 + B1) / 2, 0.03], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.68] }), far ? [] : [put(k.ball(0.13, 0xc2b697), { at: [x - 0.06 + s * 0.12, (B0 + B1) / 2 - 0.02, 0.07], scale: [1.25, 0.8, 0.4] }), put(k.ball(0.07, 0xbfb394), { at: [x + (s > 0.5 ? 0.12 : -0.12), (B0 + B1) / 2 + 0.07, 0.08], scale: [1, 1, 0.5] })]));
  }

  // ---------- brick brackets and the balcony
  const at1 = at(S1);
  add('brick', ring(at1 + 0.06, S1 - 0.08, S1 + 0.2, BRICK2), ring(at1 + 0.16, S1 + 0.2, S1 + 0.34, BRICK));
  if (far) add('brick', k.spire(at1 + 0.2, S1 + 0.3, DECK - 0.3, BRICK2, 8, 1.95).rotateY(Math.PI / 8));
  else for (const f of faces(at1 + 0.16)) { const n = Math.max(2, Math.round(f.w / 0.36)); for (let j = 0; j < n; j++) { const x = -f.w / 2 + ((j + 0.5) * f.w) / n; add('brick', on(f, box(0.17, 0.22, 0.2, BRICK, x, S1 + 0.44, 0.1), box(0.17, 0.2, 0.36, BRICK2, x, S1 + 0.64, 0.18), box(0.17, 0.16, 0.5, BRICK, x, S1 + 0.8, 0.25))); } }
  add('stone', ring(2.02, DECK - 0.24, DECK - 0.1, 0x9c9588), ring(2.1, DECK - 0.1, DECK, PALE));
  for (const f of faces(2.04)) {
    const n = far ? 0 : Math.round(f.w / 0.13), iron = [box(f.w + 0.04, 0.05, 0.05, IRON, 0, DECK + 1.02, 0), box(f.w + 0.04, 0.035, 0.035, IRON, 0, DECK + 0.1, 0)];
    if (far) iron.push(box(f.w, 0.9, 0.02, 0x3a3d3e, 0, DECK + 0.55, 0));
    for (let j = 0; j <= n; j++) iron.push(box(j % n ? 0.022 : 0.045, 0.95, j % n ? 0.022 : 0.045, IRON, -f.w / 2 + (j * f.w) / n, DECK + 0.55, 0));
    add('paint', on(f, iron));
  }

  // ---------- the clock stage
  const T0 = DECK, T1 = 28.75, MID = 27.55;
  add('plain', ring(STAGE, T0 - 0.1, T1, SALMON), ring(STAGE + 0.05, T0, T0 + 0.3, 0xc07c56));
  const face = (g, w) => {
    const c = w / 2;
    g.clearRect(0, 0, w, w);
    g.fillStyle = '#f2eee2';
    g.beginPath();
    g.arc(c, c, w * 0.48, 0, 7);
    g.fill();
    g.strokeStyle = '#2a2d2f';
    g.lineWidth = w * 0.012;
    for (const r of [0.47, 0.3]) { g.beginPath(); g.arc(c, c, w * r, 0, 7); g.stroke(); }
    g.fillStyle = '#1f2224';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${w * 0.105}px Georgia, serif`;
    'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((t, i) => { g.save(); g.translate(c, c); g.rotate((i * Math.PI) / 6); g.fillText(t, 0, -w * 0.385); g.restore(); });
    for (const [a, l, t] of [[(10.15 / 12) * 2 * Math.PI, 0.25, 0.034], [(9 / 60) * 2 * Math.PI, 0.4, 0.022]]) { g.save(); g.translate(c, c); g.rotate(a); g.fillRect((-t * w) / 2, -l * w, t * w, (l + 0.07) * w); g.restore(); }
    g.beginPath(); g.arc(c, c, w * 0.03, 0, 7); g.fill();
  };
  for (const f of faces(STAGE)) {
    const pale = [], red = [];
    for (const s of [-1, 1]) pale.push(box(0.2, T1 - T0 - 0.3, 0.07, LIGHT, s * (f.w / 2 - 0.1), (T0 + 0.3 + T1) / 2, 0.01));
    if (f.wide) {
      red.push(box(f.w - 0.52, T1 - T0 - 0.75, 0.05, RED, 0, (T0 + 0.35 + T1 - 0.4) / 2, 0.01));
      pale.push(put(hoop(0.5, 1.5, 0.11, 0.1, LIGHT), { at: [0, T0 + 0.3, 0.02] }), far ? [] : put(k.torus(0.66, 0.075, 0x99443a), { at: [0, MID, 0.06] }));
      add('glass', on(f, put(arch(0.5, 1.5, DARK, 6), { at: [0, T0 + 0.3, 0.04] })));
      extra.push(k.decal(on(f, k.card(1.26, 1.26, 0, MID, 0.075))[0], 256, 256, face, { glow: 0.7, clear: true, key: 'campanar-gracia' }));
    } else {
      red.push(put(arch(0.34, 1.9, RED, 6), { at: [0, T0 + 1.1, 0.012] }));
      if (!far) pale.push(put(hoop(0.34, 1.9, 0.07, 0.05, LIGHT), { at: [0, T0 + 1.1, 0.01] }));
    }
    add('plain', on(f, pale, red));
  }
  add('plain', ring(STAGE + 0.08, T1, T1 + 0.16, LIGHT), ring(STAGE + 0.2, T1 + 0.16, T1 + 0.3, LIGHT), ring(STAGE + 0.34, T1 + 0.3, T1 + 0.46, 0xd9a47c), ring(STAGE - 0.02, T1 + 0.46, ROOF, RED), ring(STAGE + 0.05, ROOF, ROOF + 0.07, 0xa8573f));
  if (!far) for (const f of faces(STAGE + 0.08)) for (const s of [-1, 1]) add('plain', on(f, box(0.13, 0.26, 0.24, LIGHT, s * (f.w / 2 - 0.12), T1 + 0.14, 0.1)));

  // ---------- the iron belfry and its bells
  const R = 1.08, TOP = ROOF + 2.25, seg = far ? 4 : 6;
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4 + Math.PI / 8, p = (r, y) => [Math.sin(t) * r, ROOF + y, Math.cos(t) * r], q = (r, y) => [Math.sin(t + Math.PI / 4) * r, ROOF + y, Math.cos(t + Math.PI / 4) * r];
    add('paint', rod(p(R, 0), p(R, 1.05), 0.03, IRON, 0.03, seg), rod(p(R, 1.05), p(R * 0.72, 1.7), 0.028, IRON, 0.028, seg), rod(p(R * 0.72, 1.7), p(0.12, 2.25), 0.025, IRON, 0.025, seg));
    add('paint', rod(p(R, 1.05), q(R, 1.05), 0.022, IRON, 0.022, seg), rod(p(R, 0.12), q(R, 0.12), 0.022, IRON, 0.022, seg));
    if (!far) { add('paint', rod(p(R, 0.12), q(R, 1.05), 0.012, IRON, 0.012, 4), rod(q(R, 0.12), p(R, 1.05), 0.012, IRON, 0.012, 4), rod(p(R * 0.72, 1.7), q(R * 0.72, 1.7), 0.018, IRON, 0.018, 4)); add('paint', k.ball(0.07, IRON).translate(...p(R, 1.12))); }
  }
  const bell = (r, h, y, hex) => put(lathe([[0.001, h], [r * 0.3, h], [r * 0.42, h * 0.86], [r * 0.5, h * 0.5], [r * 0.72, h * 0.14], [r, 0], [r * 0.9, 0.02], [0.001, h * 0.3]], hex, far ? 8 : 16), { at: [0, y, 0] });
  add('metal', bell(0.52, 0.8, ROOF + 0.55, 0x4a4234), bell(0.26, 0.4, ROOF + 1.55, 0x514838));
  add('paint', box(1.5, 0.07, 0.07, IRON, 0, ROOF + 1.42, 0), cyl(0.03, 0.03, 0.95, IRON, 5, 0, TOP + 0.35, 0), k.ball(0.14, IRON).translate(0, TOP + 0.05, 0), box(0.5, 0.03, 0.03, IRON, 0, TOP + 0.62, 0), put(k.spire(0.07, TOP + 0.8, TOP + 1.0, IRON, 4), {}));

  for (const L of Object.values(parts)) put(L, { rot: [0, -YAW, 0] });
  for (const e of extra) put(e.geo, { rot: [0, -YAW, 0] });
  return { parts, extra };
}
