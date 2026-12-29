import { blue, claret, ivory, steel, glass, turn, oval, fascia, footballPitch } from './_espai.js';

const yaw = .376, orient = turn(.3, 1, yaw), tau = Math.PI * 2;
const outline = (a, b) => Array.from({ length: 64 }, (_, i) => orient(oval(a, b, 2.5, i * tau / 64)));
const museum = [[-34, -56], [34, -56], [34, 56], [-34, 56]].map(turn(-233, 67, yaw));
const formerPalau = [70176, 70177, 71284, 71286, 71287, 71295, 71296, 71297, 71298, 71299, 71300];
export const meta = {
  id: 'camp_nou', name: 'Camp Nou', kind: 'landmark', at: [41.3809, 2.1228],
  about: 'A preview of the finished Spotify Camp Nou. A cable roof shelters three tiers of fans. On foot outside the ground, press E to take five penalties.',
  covers: [outline(131, 154), museum], solid: [outline(124, 147), museum], replaces: formerPalau, open: formerPalau,
};

export const tiers = [
  [[43, 61, 5, 1.4], [66, 86, 3.4, 12], 28],
  [[67, 87, 3.4, 15], [91, 116, 2.8, 28], 32],
  [[90, 115, 2.8, 34], [122, 146, 2.5, 52], 36],
];

export function seat(row, t) {
  const [a, b, power, y] = row, [x, z] = oval(a, b, power, t);
  return [x, y, z];
}

/** Pitch coordinates in metres, with the goals on the z axis. The street model and the penalty camera share these stands and the roof. */
export function bowl(k, far) {
  const plain = [], matte = [], metal = [], window = [], glow = [], n = far ? 48 : 120;
  const shell = (rows, color) => k.skin(rows.map(row => Array.from({ length: n }, (_, j) => seat(row, tau * j / n))), color, { closeU: true, smooth: false });
  for (const [level, [front, back, rows]] of tiers.entries()) {
    const count = far ? 4 : rows, steps = [front];
    for (let i = 1; i <= count; i++) {
      const p = front.map((a, j) => a + (back[j] - a) * i / count);
      steps.push([...steps.at(-1).slice(0, 3), p[3]], p);
    }
    const bank = shell(steps, level === 1 ? claret : blue);
    const color = bank.attributes.color, aisle = new k.THREE.Color(0x9c9b9a), stripe = new k.THREE.Color(level === 1 ? blue : claret);
    for (let j = 0; j < color.count; j += 6) {
      const bay = j / 6 % n, tint = bay % 10 === 0 ? aisle : bay % 10 < 4 ? stripe : null;
      if (tint) for (let v = 0; v < 6; v++) color.setXYZ(j + v, tint.r, tint.g, tint.b);
    }
    matte.push(bank);
    const [a, b, power, h] = front;
    plain.push(shell([[a, b, power, h - 1.35], front, [a + .5, b + .5, power, h]], ivory));
    if (level) {
      const last = tiers[level - 1][1];
      window.push(shell([last, [a, b, power, h - 1.35]], glass));
      if (level === 2) plain.push(shell([[89.9, 114.9, power, 30], [89.9, 114.9, power, 30.55]], ivory));
    }
  }
  const inner = [44, 62, 4, 53], lip = [54, 72, 3.5, 54], crown = [99, 120, 2.65, 60], edge = [130, 153, 2.5, 58];
  plain.push(shell([inner, lip, crown, edge], 0xedece7), shell([[130, 153, 2.5, 56.3], [99, 120, 2.65, 59], [54, 72, 3.5, 53.3], [44, 62, 4, 51.8], inner], 0xb9c2c8));
  plain.push(shell([edge, [130, 153, 2.5, 56.3], [126, 149, 2.5, 55.8]], ivory));
  const solar = [[76, 96, 3, 57.16], [98, 119, 2.65, 60.2]];
  for (let i = 0; i < n; i++) {
    const a = i * tau / n, b = (i + 1) * tau / n;
    if (i % (n / 4) > 0) window.push(k.skin(solar.map(r => [seat(r, a + .002), seat(r, b - .002)]), i % 2 ? 0x3a5167 : 0x475f76));
    if (!far) {
      metal.push(k.rod(seat(inner, a), seat(crown, a), .105, steel, .16, 4), k.rod(seat(crown, a), seat(edge, a), .14, steel, .14, 4));
      if (i % 2 === 0) {
        const pier = seat([124, 147, 2.5, 52], a);
        metal.push(k.rod(pier, seat(edge, b), .24, steel, .2, 5), k.rod(pier, seat(edge, a - tau / n), .24, steel, .2, 5));
        glow.push(k.rod(seat([45, 63, 4, 51.8], a), seat([45, 63, 4, 51.8], b), .26, 0xfff6df, .26, 5));
      }
    }
  }
  return { plain, matte, metal, window, glow };
}

export function build(k, detail) {
  const far = detail > 0, parts = bowl(k, far), { plain, matte, metal, window, glow } = parts, n = far ? 48 : 96;
  const curve = (rows, color) => k.skin(rows.map(([a, y]) => Array.from({ length: n }, (_, i) => seat([a, a + 23, 2.5, y], -tau * i / n))), color, { closeU: true, smooth: false });
  matte.push(k.box(85, .12, 122, 0x396232, 0, .06, 0), ...footballPitch(k, 68, 105, .2, far));
  window.push(curve([[115, 0], [115, 9], [111, 9.5], [111, 34], [121, 51.8]], glass));
  for (const [y, a] of [[9, 126], [18, 127], [27, 128], [36, 127], [44, 125], [52, 124]]) {
    plain.push(curve([[110, y - 1.3], [a - 3, y - 1.3], [a, y - .6], [a, y + .24], [110, y + .24]], ivory));
    if (!far) {
      window.push(curve([[a - .35, y + .24], [a - .35, y + 1.35]], 0x566971));
      metal.push(curve([[a - .24, y + 1.34], [a - .24, y + 1.47]], 0xbac1c4));
      glow.push(curve([[a - 1.95, y - 1.15], [a - 1.35, y - 1.04]], 0xffddaa));
    }
  }
  for (let i = 0; i < n; i++) {
    const t = tau * i / n, p = (a, y, r = t) => seat([a, a + 23, 2.5, y], r);
    plain.push(k.rod(p(122, 0), p(122, 18), .68, 0xc3bfb9, .52, 7));
    metal.push(k.rod(p(122, 18), p(124, 57), .34, steel, .3, 5));
    if (!far) {
      for (const y of [18, 27, 36, 44]) metal.push(k.rod(p(121.8, y), p(121.8, y + 8, t + (i % 2 ? -1 : 1) * tau / n), .16, steel, .16, 4));
      const [x, , z] = p(122, 0), angle = Math.atan2(x, z);
      matte.push(k.box(1.9, 6, .18, i % 2 ? blue : claret, x * 1.007, 5, z * 1.007, 0, angle));
      metal.push(k.box(.12, 7.3, .15, steel, x * .945, 3.65, z * .945));
    }
  }
  for (const g of Object.values(parts).flat()) k.put(g, { at: [.3, 0, 1], rot: [0, yaw, 0] });
  const hall = [k.box(68, 13, 112, glass, 0, 6.5), k.box(74, 1.1, 119, ivory, 0, 13.4), k.box(71, .7, 116, ivory, 0, 5.7)];
  for (let j = 0; j < 8; j++) hall.push(k.box(6.5, .25, 99, 0x405975, (j - 3.5) * 8, 14.15));
  if (!far) for (let i = 0; i < 56; i++) for (const s of [-1, 1]) hall.push(k.box(.88, 6.9, .45, i % 4 < 2 ? claret : blue, 34.55 * s, 9.5, (i - 27.5) * 2, 0, .52));
  plain.push(...k.put(hall, { at: [-233, 0, 67], rot: [0, yaw, 0] }));
  const extra = [];
  if (!far) {
    const faces = [0, 1, 2, 3].map(i => {
      const a = i * Math.PI / 2, [x, z] = orient(oval(128.7, 151.7, 2.5, a));
      return [x, 30.8, z, Math.PI / 2 - a + yaw];
    });
    extra.push(fascia(k, 'Spotify Camp Nou', 44, 5.5, ...faces), fascia(k, 'BARÇA MUSEUM', 37, 4.6, [-212, 9.5, 119.5, yaw]));
  }
  return { parts, extra };
}
