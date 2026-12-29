import { blue, claret, ivory, glass, steel, oval, turn, fascia, footballPitch } from './_espai.js';

const yaw = .35, orient = turn(0, 0, yaw), tau = Math.PI * 2;
const arena = Array.from({ length: 48 }, (_, i) => orient(oval(59, 58, 2.45, tau * i / 48)));
const school = [[-201, -77], [-69, -77], [-69, 25], [-201, 25]].map(orient);
export const meta = {
  id: 'nou_palau', name: 'Nou Palau Blaugrana', kind: 'landmark', at: [41.37972, 2.11806],
  about: 'A proposed home for Barça’s indoor sports on the old Miniestadi site. The academy plays above the ice rink and the smaller arena.',
  covers: [arena, school], solid: [arena, school],
};

export function build(k, detail) {
  const far = detail > 0, n = far ? 40 : 112, plain = [], window = [], metal = [], matte = [];
  const point = (r, h, i) => {
    const [x, z] = oval(r, r - 1, 2.45, tau * i / n);
    return [x, h, z];
  };
  const shell = (rows, color) => k.skin(rows.map(([r, h]) => Array.from({ length: n }, (_, j) => point(r, h, -j))), color, { closeU: true });
  window.push(shell([[59, 0], [59, 8], [62, 16], [63, 24]], glass));
  plain.push(shell([[59, 6], [65, 6], [66, 6.7], [66, 7.5], [59, 7.6]], ivory), shell([[62, 21], [65, 23], [65, 24], [61, 26], [46, 28.5], [22, 30], [.01, 30.5]], ivory));
  matte.push(shell([[62, 17], [63.6, 21], [63.6, 22]], blue));
  window.push(shell([[36, 29.4], [23, 30.3], [18, 30.5]], 0x516878));
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) metal.push(k.rod(point(18, 30.55, i), point(46, 28.7, i), .14, ivory, .2, 4), k.rod(point(46, 28.7, i), point(61, 26.1, i), .2, steel, .1, 4));
    const p = (r, y, j) => point(r, y, j + Math.sin(i / n * tau * 3) * .55);
    const a = i + .8, b = i + .5;
    plain.push(k.skin([[p(60, 7.5, i), p(60, 7.5, a)], [p(63, 16, b), p(63, 16, b + .8)], [p(64, 23, a), p(64, 23, a + .8)]].reverse(), i % 14 < 7 ? claret : blue, { smooth: false }));
    if (!far) {
      metal.push(k.rod(p(60, 7.5, i), p(64, 23, a), .14, ivory, .2, 4));
      metal.push(k.rod(point(58.9, 0, i), point(58.9, 6, i), .17, steel, .17, 5));
    }
  }
  const hall = (w, h, d, col, y) => k.box(w, h, d, col, -135, y, -26);
  window.push(hall(132, 11, 102, glass, 5.5));
  plain.push(hall(136, 1, 106, ivory, 11.45), hall(132.5, 4, 102.5, 0xc3c7c7, 8.6), hall(135, .6, 105, ivory, 5.8));
  matte.push(hall(132, .2, 102, 0x34633a, 12));
  for (const x of [-167, -103]) matte.push(...k.put(footballPitch(k, 55, 92, 12.2, far), { at: [x, 0, -26] }));
  if (!far) {
    for (let i = 0; i <= 22; i++) for (const z of [-77, 25]) {
      const x = -201 + i * 6;
      plain.push(k.box(.4, 11, .65, ivory, x, 5.5, z));
      metal.push(k.box(.13, 5, .13, steel, x, 14.5, z));
      if (i % 5 === 0) metal.push(k.box(.2, 12, .2, steel, x, 18, z), k.box(3, 1.6, .35, ivory, x, 24, z));
    }
    for (const z of [-77, 25]) for (const y of [14, 17]) metal.push(k.box(132, .1, .1, steel, -135, y, z));
    for (const x of [-201, -135, -69]) metal.push(k.box(.12, .12, 102, steel, x, 17, -26));
  }
  const parts = { plain, window, metal, matte };
  for (const g of Object.values(parts).flat()) g.rotateY(yaw);
  const panel = (x, y, z, angle) => { const [u, v] = orient([x, z]); return [u, y, v, angle + yaw]; };
  const extra = far ? [] : [
    fascia(k, 'PALAU BLAUGRANA', 35, 4.5, panel(64, 14, 0, Math.PI / 2), panel(0, 14, 63, 0), panel(0, 14, -63, Math.PI)),
    fascia(k, 'BARÇA ESCOLA', 25, 3.2, panel(-135, 8.2, 25.6, 0)),
  ];
  return { parts, extra };
}
