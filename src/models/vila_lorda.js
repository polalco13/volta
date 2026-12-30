// The outside of Vil·la Lorda: podium, steps, pool, glass hall and the bedrooms that reach out over them. The measures are in src/villa/plan.js, the rooms in src/villa/rooms.js.
// Heights here are counted from the foot of the steps; the origin of the model is the lowest corner of the plot.
import { ORIGIN, TURN, CORNER, RISE, LEVEL, HALL, WING, STEPS, INNER, POOL, POND, GLASS, BALCONY, DOORS, PLOT, plotRight, hill, toWorld } from '../villa/plan.js';

const corner = toWorld(...CORNER), AT = [ORIGIN[0] - corner[0], RISE, ORIGIN[1] - corner[1]];
const ground = ring => ring.map(([u, w]) => { const [x, z] = toWorld(u, w); return [x - corner[0], z - corner[1]]; });
// The plot, with a dent at the steps: on foot one walks in there, and src/villa takes over.
const outline = [PLOT[0], [STEPS.u0, 0], [STEPS.u0, 0.95], [STEPS.u1, 0.95], [STEPS.u1, 0], ...PLOT.slice(1)];

export const meta = {
  id: 'vila_lorda', name: 'Vil·la Lorda', kind: 'landmark',
  about: 'Nobody lives here: the house is invented. The empty hillside plot it stands on is real.',
  at: [41.39853945, 2.10631878], // to the centimetre: the rooms must fit inside
  covers: [],
  solid: [ground(outline)],
};

const TRAVERTINE = 0xc2b7a2, RENDER = 0xd6d0c4, PAVING = 0xb9b1a2, BRONZE = 0x4f3c29, TEAK = 0x9a6d45, DARK = 0x35312e, GRASS = 0x4c5f2c, LAMP = 0xffc98c;

export function build(k, detail) {
  const far = detail > 0, { THREE, box, hash } = k, P = {}, extra = [];
  const add = (slot, ...g) => { (P[slot] ??= []).push(...g.flat()); };
  const { garden, main, ceil, beds, top, roof } = LEVEL, H = HALL, W = WING, S = STEPS, N = INNER;
  const block = (slot, u0, u1, y0, y1, w0, w1, hex) => add(slot, box(u1 - u0, y1 - y0, w1 - w0, hex, (u0 + u1) / 2, (y0 + y1) / 2, -(w0 + w1) / 2));
  const flat = (slot, u0, u1, w0, w1, y, hex, down) => add(slot, k.paint(new THREE.PlaneGeometry(u1 - u0, w1 - w0), hex, (u0 + u1) / 2, y, -(w0 + w1) / 2, down ? Math.PI / 2 : -Math.PI / 2));
  const front = (slot, u0, u1, y0, y1, w, hex, back) => add(slot, k.paint(new THREE.PlaneGeometry(u1 - u0, y1 - y0), hex, (u0 + u1) / 2, (y0 + y1) / 2, -w, 0, back ? Math.PI : 0));
  const side = (slot, w0, w1, y0, y1, u, hex, left) => add(slot, k.paint(new THREE.PlaneGeometry(w1 - w0, y1 - y0), hex, u, (y0 + y1) / 2, -(w0 + w1) / 2, 0, left ? -Math.PI / 2 : Math.PI / 2));
  /** A wall whose top slopes from yA at wA to yB at wB. */
  const wedge = (slot, u0, u1, wA, yA, wB, yB, foot, hex) => {
    const g = box(1, 1, 1, hex), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const near = p.getZ(i) > 0; p.setXYZ(i, p.getX(i) < 0 ? u0 : u1, p.getY(i) < 0 ? foot : near ? yA : yB, -(near ? wA : wB)); }
    g.computeVertexNormals(); add(slot, g);
  };
  /** Slabs of stone with open joints; from afar one sheet. */
  const slabs = (u0, u1, w0, w1, y, size = 1.2) => {
    if (far) return flat('plain', u0, u1, w0, w1, y, PAVING);
    flat('matte', u0, u1, w0, w1, y - 0.012, 0x57524a); const n = Math.max(1, Math.round((u1 - u0) / size)), m = Math.max(1, Math.round((w1 - w0) / size / 0.5)), a = (u1 - u0) / n, b = (w1 - w0) / m, c = new THREE.Color();
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = 0.93 + 0.13 * hash(i + Math.round(u0 * 7), j + Math.round(w0 * 11)); c.set(PAVING).multiplyScalar(t); flat('plain', u0 + i * a + 0.005, u0 + (i + 1) * a - 0.005, w0 + j * b + 0.005, w0 + (j + 1) * b - 0.005, y, c.getHex()); }
  };
  /** Planks along the house, no two of one colour. */
  const deck = (u0, u1, w0, w1, y) => { const n = far ? 1 : Math.round((w1 - w0) / 0.15), a = (w1 - w0) / n; for (let i = 0; i < n; i++) flat('timber', u0, u1, w0 + i * a, w0 + (i + 1) * a - (far ? 0 : 0.008), y, far ? TEAK : [0x9a6d45, 0x8f633d, 0xa3764e, 0x946842][(i * 3 + (i >> 2)) % 4]); if (!far) flat('matte', u0, u1, w0, w1, y - 0.015, 0x3a2c20); };
  const low = (u0, u1, w0, w1) => { let y = 1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) y = Math.min(y, hill(u0 + (u1 - u0) * i / 6, w0 + (w1 - w0) * j / 6)); return y - 0.8; };
  /** Glass to hold on to, with a bronze rail: along u at w, or along w at u. */
  const rail = (way, a, b, at, y) => {
    if (far) return;
    if (way === 'u') { front('clear', a, b, y, y + 1.02, at, 0xcfe0dc); block('metal', a, b, y + 1.02, y + 1.06, at - 0.025, at + 0.025, BRONZE); for (let u = a + 0.1; u < b; u += 1.6) block('metal', u - 0.02, u + 0.02, y, y + 0.12, at - 0.03, at + 0.03, BRONZE); }
    else { side('clear', a, b, y, y + 1.02, at, 0xcfe0dc); block('metal', at - 0.025, at + 0.025, y + 1.02, y + 1.06, a, b, BRONZE); for (let w = a + 0.1; w < b; w += 1.6) block('metal', at - 0.03, at + 0.03, y, y + 0.12, w - 0.02, w + 0.02, BRONZE); }
  };
  const pane = far ? 'window' : 'clear', PANE = far ? 0x2a3438 : 0xbfd2ce;

  // ---- the podium on the street, with a garden on top
  {
    const b = low(3.5, 44, 0, 10);
    front('stone', 3.5, 44, b, garden, 0, TRAVERTINE); side('stone', 0, 10, b, garden, 3.5, TRAVERTINE, true); side('stone', 0, 10, b, garden, 44, TRAVERTINE);
    slabs(3.5, 44, 0.9, 1.6, garden); slabs(3.5, 6, 1.6, 6.8, garden); slabs(42, 44, 1.6, 6.8, garden); slabs(3.5, 44, 6.8, 7.2, garden, 0.8); slabs(3.5, 7.8, 7.2, 10, garden); slabs(40.2, 44, 7.2, 10, garden);
    add('cloth', turf(6, 42, 1.6, 6.8, garden + 0.015));
    block('stone', 3.5, 44, garden - 0.02, garden + 0.45, 0, 0.9, TRAVERTINE);
    const { u0, u1, w0, w1, water } = POND;
    flat('plain', u0, u1, w0, w1, garden + 0.01, DARK); block('stone', u0 - 0.2, u1 + 0.2, garden, garden + 0.3, w0 - 0.2, w0, 0xaaa294);
    for (const u of [u0 - 0.2, u1]) block('stone', u, u + 0.2, garden, garden + 0.3, w0, w1, 0xaaa294);
    flat('water', u0, u1, w0, w1, water, 0x27484a);
    // the bronze gate of the garage stays shut
    const gate = Math.min(hill(28, 0), hill(36, 0)) + 0.1;
    block('metal', 28, 36, gate, gate + 3.1, -0.03, 0.02, 0x3a2c1f); block('metal', 27.8, 36.2, gate + 3.1, gate + 3.3, -0.14, 0.02, BRONZE);
    if (!far) for (let u = 28.06; u < 36; u += 0.16) block('metal', u, u + 0.09, gate, gate + 3.1, -0.09, -0.03, hash(Math.round(u * 50), 3) > 0.5 ? 0x5d4831 : 0x54412c);
    block('glow', 28, 36, gate + 3.05, gate + 3.1, -0.13, -0.1, LAMP); block('glow', 3.6, 43.9, garden - 0.12, garden - 0.06, -0.06, 0, LAMP);
    const y = hill(7, 0) + 1.75; block('metal', 4.9, 10.1, y, y + 0.95, -0.06, 0.02, 0x2a2521);
    extra.push(k.decal(k.card(5, 0.8, 7.5, y + 0.475, 0.07), 1000, 160, (c, w, h) => { c.fillStyle = '#2a2521'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9b27c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 96px ${k.FONT}`; c.letterSpacing = '14px'; c.fillText('VIL·LA LORDA', w / 2, h / 2 + 6); }, { key: 'vila-lorda-name', glow: 1 }));
    rail('u', 3.5, 44, 0.75, garden + 0.42); rail('w', 0.9, S.land, 3.6, garden); rail('w', 0.9, 10, 43.9, garden);
    for (const [a, c, drop] of [[9, 26, 2.5], [37, 43.6, 3.3]]) add('leaf', vine(a, c, garden + 0.62, drop));
    add('leaf', vine(3.8, 43.8, garden + 0.7, 0.3, 0.35));
  }

  // ---- steps along the left edge
  {
    const flight = (u0, u1, wA, yA, wB, yB) => {
      const n = far ? 8 : Math.round((yB - yA) / 0.166), run = (wB - wA) / n, rise = (yB - yA) / n;
      for (let i = 0; i < n; i++) { const w = wA + i * run, y = yA + (i + 1) * rise; block('plain', u0, u1, y - 0.6, y, w, w + run + 0.03, i % 2 ? PAVING : 0xb3ab9c); if (!far && i % 3 === 1) block('glow', u0 + 0.02, u0 + 0.05, y + 0.22, y + 0.29, w + run * 0.2, w + run * 0.8, LAMP); }
    };
    flight(S.u0, S.u1, S.foot, 0.12, S.land, garden); flight(S.u0, 4, S.turn, garden, S.top, main);
    block('plain', S.u0, S.u1, -1, 0.12, -0.2, S.foot, PAVING); block('plain', S.u0, 4, garden - 1, garden, S.land, S.turn, PAVING);
    const b = -1.6, u = -0.2; wedge('stone', u, S.u0, -0.05, 1.1, S.land, garden + 1, b, TRAVERTINE); wedge('stone', u, S.u0, S.land, garden + 1, S.turn, garden + 1, b, TRAVERTINE); wedge('stone', u, S.u0, S.turn, garden + 1, S.top, main + 1, b, TRAVERTINE);
    for (const [p, q] of [[0.42, 0.56], [3.44, 3.58]]) block('metal', p, q, 0, 2.75, -0.08, 0.1, BRONZE); block('metal', 0.42, 3.58, 2.75, 2.9, -0.08, 0.1, BRONZE);
    if (!far) for (const p of [0.58, 3.36]) for (let w = 0.12; w < 1.5; w += 0.13) block('metal', p, p + 0.04, 0.2 + Math.max(0, w - S.foot) * 0.69, 2.7, w, w + 0.07, BRONZE);
  }

  // ---- the main terrace and its pool
  {
    const Q = POOL, b = low(4, 48.5, 10, 38);
    front('stone', 4, 44.5, garden, main - (far ? 0 : 0.02), 10, TRAVERTINE); side('stone', 10, S.top, b, main, 4, TRAVERTINE, true); side('stone', 10, S.top, b, main, 44.5, TRAVERTINE); front('stone', 44, 48.5, b, main, S.top, TRAVERTINE);
    front('stone', 44, 44.5, b, main, 10, TRAVERTINE); side('stone', S.top, 38, b, main, 0.2, TRAVERTINE, true); side('stone', S.top, 38, b, main, 48.5, TRAVERTINE); front('stone', 0.2, 48.5, b, main, 38, TRAVERTINE, true); front('stone', 0.2, 4, b, main, S.top, TRAVERTINE);
    for (const q of [[4, Q.u0, 10, Q.w1], [Q.u1, 44.5, 10, Q.w1], [4, H.u0, H.w0, S.top], [H.u1, 44.5, H.w0, S.top], [0.2, H.u0, S.top, 38], [H.u1, 48.5, S.top, 38], [H.u0, H.u1, H.w1, 38]]) slabs(...q, main);
    deck(4, 44.5, Q.w1, H.w0, main); // to lie in the sun
    // The bottom has the colour, the water only a little of it. The outer lip lies lower: there it runs over.
    flat('plain', Q.steps, Q.u1, Q.w0, Q.w1, Q.floor, 0x5fb0b4); front('plain', Q.u0, Q.u1, Q.floor, main, Q.w1, 0x6cbabd); front('plain', Q.u0, Q.u1, Q.floor, Q.water, Q.w0, 0x6cbabd, true); side('plain', Q.w0, Q.w1, Q.floor, main, Q.u0, 0x6cbabd); side('plain', Q.w0, Q.w1, Q.floor, main, Q.u1, 0x6cbabd, true);
    for (let i = 1; i <= 6; i++) { const a = Q.u0 + (Q.steps - Q.u0) * (i - 1) / 6, y = main - (main - Q.floor) * i / 6; block('plain', a, Q.steps, Q.floor - 0.3, y, Q.w0, Q.w1, i % 2 ? 0x74c0c2 : 0x68b4b8); }
    block('plain', Q.u0, Q.u1, Q.water - 0.35, Q.water - 0.05, 9.98, Q.w0, 0x4a6e70); flat(far ? 'water' : 'clear', Q.u0, Q.u1, 9.98, Q.w1, Q.water, far ? 0x3f9aa2 : 0x4fb9c2);
    for (const [a, c, d, e] of [[Q.u0, Q.u1, Q.w1, Q.w1 + 0.35], [Q.u0 - 0.35, Q.u0, 10, Q.w1 + 0.35], [Q.u1, Q.u1 + 0.35, 10, Q.w1 + 0.35]]) block('plain', a, c, main - 0.1, main + 0.02, d, e, 0xa9a192);
    for (let u = Q.u0 + 3; u < Q.u1; u += 4) block('glow', u - 0.2, u + 0.2, main - 0.62, main - 0.46, Q.w1 - 0.04, Q.w1, 0x9fe9ff);
    rail('w', 10, S.top, 4.1, main); rail('u', 4, Q.u0, 10.1, main); rail('u', Q.u1, 44.5, 10.1, main); rail('w', 10, S.top, 44.4, main); rail('u', 44.5, 48.5, S.top + 0.1, main); rail('w', S.top, 38, 48.4, main); rail('u', 0.2, 48.5, 37.9, main);
    block('stone', 0.2, 0.8, main, main + 0.5, 28, 38, TRAVERTINE);
    // the ring of stone round the fire
    block('stone', 40, 43, main, main + 0.4, 21.8, 24.2, 0x8d8679); flat('matte', 40.25, 42.75, 22.05, 23.95, main + 0.405, 0x211d1b);
  }

  // ---- the hall: stone at the back, glass towards the sea
  {
    const y0 = main, y1 = ceil, bay = (H.u1 - H.u0) / 12, a = H.u0 + bay * 5, b = H.u0 + bay * 7;
    block('stone', H.u0 - 0.4, H.u0, y0, y1, H.w0, H.w1 + 0.4, TRAVERTINE); block('stone', H.u0, H.u1, y0, y1, H.w1, H.w1 + 0.4, TRAVERTINE); block('stone', H.u1, H.u1 + 0.4, y0, y1, 30, H.w1 + 0.4, TRAVERTINE);
    front(pane, H.u0, a, y0, y1, H.w0, PANE); front(pane, b, H.u1, y0, y1, H.w0, PANE); side(pane, H.w0, 30, y0, y1, H.u1, PANE); if (!far) front(pane, b, b + bay * 2, y0, y1, H.w0 + 0.14, PANE); else front('matte', a, b, y0, y1, H.w0 + 0.3, 0x2b2620);
    for (let i = 0; i <= 12; i++) block('metal', H.u0 + bay * i - 0.03, H.u0 + bay * i + 0.03, y0, y1, H.w0 - 0.06, H.w0 + 0.06, BRONZE);
    if (!far) { for (const u of [b + 0.03, b + bay, b + bay * 2]) block('metal', u - 0.025, u + 0.025, y0, y1, H.w0 + 0.11, H.w0 + 0.17, BRONZE); block('metal', H.u0, H.u1, y0, y0 + 0.02, H.w0 - 0.08, H.w0 + 0.2, BRONZE); block('metal', H.u0, H.u1, y1 - 0.07, y1, H.w0 - 0.08, H.w0 + 0.2, BRONZE); }
    for (let w = H.w0; w <= 30.01; w += 2.75) block('metal', H.u1 - 0.06, H.u1 + 0.06, y0, y1, w - 0.03, w + 0.03, BRONZE);
  }

  // ---- the bedrooms: a white box that sticks out on three sides
  {
    for (const q of [[W.u0, W.u1, W.w0, N.w0], [W.u0, N.u0, N.w0, W.w1], [N.u1, W.u1, N.w0, W.w1]]) block('plain', q[0], q[1], ceil, beds - 0.01, q[2], q[3], RENDER);
    // timber under the overhang, with light along its rim
    const under = ceil - 0.012; flat('timber', W.u0 + 0.35, W.u1 - 0.35, W.w0 + 0.35, H.w0, under, TEAK, true); flat('timber', W.u0 + 0.35, H.u0 - 0.4, H.w0, W.w1 - 0.3, under, TEAK, true); flat('timber', H.u1 + 0.4, W.u1 - 0.35, H.w0, W.w1 - 0.3, under, TEAK, true);
    if (!far) for (let w = W.w0 + 0.5; w < H.w0; w += 0.24) block('timber', W.u0 + 0.35, W.u1 - 0.35, under - 0.02, under, w, w + 0.2, w % 0.48 < 0.24 ? 0x94683f : 0x8a6039);
    block('glow', W.u0 + 0.35, W.u1 - 0.35, under - 0.04, under, W.w0 + 0.29, W.w0 + 0.35, LAMP); for (const u of [W.u0 + 0.32, W.u1 - 0.32]) block('glow', u - 0.03, u + 0.03, under - 0.04, under, W.w0 + 0.35, W.w1 - 0.3, LAMP);
    if (!far) for (let u = 4; u < 44; u += 3.2) block('glow', u - 0.06, u + 0.06, under - 0.035, under - 0.02, 16.9, 17.02, LAMP);
    block('plain', W.u0, W.u1, top, roof, W.w0, W.w1, RENDER); block('plain', W.u0, W.u0 + 0.3, beds, top, W.w0, W.w1, RENDER); block('plain', W.u1 - 0.3, W.u1, beds, top, W.w0, W.w1, RENDER); block('plain', W.u0, W.u1, beds, top, W.w1 - 0.3, W.w1, RENDER);
    front('plain', N.u0, N.u1, ceil, beds, W.w1, RENDER, true);
    for (const q of [[W.u0, W.u1, W.w0, W.w0 + 0.25], [W.u0, W.u1, W.w1 - 0.25, W.w1], [W.u0, W.u0 + 0.25, W.w0, W.w1], [W.u1 - 0.25, W.u1, W.w0, W.w1]]) block('plain', q[0], q[1], roof, roof + 0.35, q[2], q[3], RENDER);
    let u = W.u0 + 0.3; for (const [a, b] of [...BALCONY, [W.u1 - 0.3, W.u1]]) {
      front(pane, u, a, beds, top, GLASS, PANE); if (far && b < 43) front('matte', a, b, beds, top, GLASS + 0.2, 0x2b2620); const n = Math.max(1, Math.round((a - u) / 2.3)); for (let i = 0; i <= n; i++) block('metal', u + (a - u) * i / n - 0.03, u + (a - u) * i / n + 0.03, beds, top, GLASS - 0.05, GLASS + 0.05, BRONZE);
      if (b < 43 && !far) front(pane, b + 0.05, b + 2, beds, top, GLASS + 0.1, PANE); u = b;
    }
    if (!far) { block('metal', W.u0 + 0.3, W.u1 - 0.3, top - 0.05, top, GLASS - 0.06, GLASS + 0.14, BRONZE); block('metal', W.u0 + 0.3, W.u1 - 0.3, beds, beds + 0.02, GLASS - 0.06, GLASS + 0.14, BRONZE); }
    deck(W.u0 + 0.3, W.u1 - 0.3, W.w0, GLASS, beds); flat('timber', W.u0 + 0.3, W.u1 - 0.3, W.w0 + 0.01, GLASS, top - 0.008, TEAK, true); rail('u', 14, W.u1 - 0.3, W.w0 + 0.08, beds);
    for (let i = 0; i < (far ? 24 : 52); i++) { const a = W.u0 + 0.45 + i * (far ? 0.56 : 0.26); if (a < 14) block('timber', a, a + (far ? 0.2 : 0.07), beds, top, W.w0 + 0.05, W.w0 + 0.2, TEAK); }
    if (!far) { for (const x of [14, 28]) block('plain', x - 0.09, x + 0.09, beds, top, GLASS + 0.02, 32, RENDER); let a0 = W.u0 + 0.3; for (const [a, b] of [...DOORS, [W.u1 - 0.3, W.u1]]) { block('plain', a0, a, beds, top, 31.91, 32.09, RENDER); if (b < 43) block('plain', a, b, beds + 2.3, top, 31.91, 32.09, RENDER); a0 = b; } }
    // roof: grey sheet and a pad for a helicopter that never comes
    flat('plain', W.u0 + 0.25, W.u1 - 0.25, W.w0 + 0.25, W.w1 - 0.25, roof + 0.01, 0x7f7a72);
    extra.push(k.decal(k.card(12, 12, 36, roof + 0.03, -25.5, -Math.PI / 2), 512, 512, (c, w) => {
      c.fillStyle = '#7f7a72'; c.fillRect(0, 0, w, w); c.fillStyle = '#6a665f'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.485, 0, 7); c.fill(); c.strokeStyle = '#d9d5c8'; c.lineWidth = w * 0.022; c.beginPath(); c.arc(w / 2, w / 2, w * 0.46, 0, 7); c.stroke();
      c.lineWidth = w * 0.05; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(w / 2 + s * w * 0.11, w * 0.34); c.lineTo(w / 2 + s * w * 0.11, w * 0.66); } c.moveTo(w * 0.39, w / 2); c.lineTo(w * 0.61, w / 2); c.stroke();
    }, { key: 'vila-lorda-pad' }));
    if (!far) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add('glow', k.cyl(0.07, 0.09, 0.08, 0xbfe8ff, 8, 36 + Math.cos(a) * 5.85, roof + 0.05, -25.5 + Math.sin(a) * 5.85)); }
    add('metal', k.cyl(0.03, 0.04, 3.2, 0x8a8d8e, 8, 3.53, roof + 1.6, -34.4)); add('cloth', k.cyl(0.12, 0.27, 1.4, 0xd8611f, 10, 4.25, roof + 3, -34.4, 0, 0, Math.PI / 2));
  }

  // ---- the wall round the garden follows the hill
  for (const [[ua, wa], [ub, wb]] of [[[-10, 50], [-0.4, 1]], [[55, 50], [-10, 50]], [[plotRight(10) + 0.2, 10], [55, 50]]]) {
    const L = Math.hypot(ub - ua, wb - wa), n = Math.ceil(L / (far ? 7 : 3)), turn = Math.atan2(wb - wa, ub - ua);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = ua + (ub - ua) * t, w = wa + (wb - wa) * t; add('plain', box(L / n + 0.05, 3.4, 0.3, RENDER, u, hill(u, w) + 0.4, -w, 0, turn)); if (!far) add('stone', box(L / n + 0.05, 0.08, 0.4, 0xaaa294, u, hill(u, w) + 2.14, -w, 0, turn)); }
  }

  /** Mown grass: a sheet in stripes, uneven in colour. */
  function turf(u0, u1, w0, w1, y) { const g = new THREE.PlaneGeometry(u1 - u0, w1 - w0, far ? 1 : 48, far ? 1 : 8); return k.shade(k.paint(g, GRASS, (u0 + u1) / 2, y, -(w0 + w1) / 2, -Math.PI / 2), (x, _, z, c) => c.multiplyScalar(0.82 + 0.3 * hash(Math.round(x * 3), Math.round(z * 3)) + (Math.floor(x / 1.5) % 2 ? 0.08 : 0))); }
  /** Bougainvillea over the edge of the wall: small leaves, more flower than green towards the light. */
  function vine(a, b, y, drop, deep = 0.22) {
    const n = Math.round((b - a) * (far ? 7 : 60) * Math.max(0.5, drop / 2.6)), s = far ? 0.55 : 0.17, p = [], q = [], c = [], col = new THREE.Color(), up = new THREE.Vector3(), t = new THREE.Vector3(), o = new THREE.Vector3(), e = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const h1 = hash(i, 11), h2 = hash(i, 23), h3 = hash(i, 37), u = a + (b - a) * h1, curtain = drop * (0.45 + 0.55 * Math.abs(Math.sin(u * 1.7) * Math.sin(u * 0.63 + 1))), f = h2 ** 1.5, z = 0.04 + deep * (0.3 + 0.7 * h3) * (1 - f * 0.6);
      o.set(u, y - f * curtain, z); e.set(hash(i, 5) - 0.5, 0.2 + hash(i, 6) * 0.6, 1).normalize(); t.set(1, hash(i, 7) * 2 - 1, 0).cross(e).normalize(); up.crossVectors(e, t); const r = s * (0.7 + 0.6 * hash(i, 9));
      const v = [[-1, 0], [0, -0.8], [1, 0], [0, 0.8]].map(([m, l]) => [o.x + (t.x * m + up.x * l) * r / 2, o.y + (t.y * m + up.y * l) * r / 2, o.z + (t.z * m + up.z * l) * r / 2]);
      col.set(hash(i, 13) < 0.36 ? 0x3f5a2a : hash(i, 14) < 0.5 ? 0xb02a68 : 0xc23f84).multiplyScalar(0.7 + 0.45 * hash(i, 15)); for (const j of [0, 1, 2, 0, 2, 3]) { p.push(...v[j]); q.push(e.x, e.y, e.z); c.push(col.r, col.g, col.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g;
  }

  // Up close the shapes keep the frame of the house, so that courses and planks run along its walls. From afar they join the skyline's own batch.
  if (!far) return { joints: { house: { at: AT, rot: [0, TURN, 0], parts: P, extra } } };
  const place = { at: AT, rot: [0, TURN, 0] }; for (const L of Object.values(P)) k.put(L, place); for (const e of extra) k.put(e.geo, place);
  return { parts: P, extra };
}
