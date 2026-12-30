const podium = [[20.6, -20.1], [25.5, -4.5], [22.1, -3.6], [24.8, 7.9], [24, 12.1], [20.9, 16.9], [4.8, 32.3], [-6.1, 22.1], [-19.9, 9.3], [-15.7, 1.5], [-12.9, -7.4], [-11.5, -16.6], [0, -20], [5, -20.5]];

export const meta = {
  id: 'francesc_macia_10', name: 'Francesc Macià 10', kind: 'landmark',
  about: 'The curved aluminium shades over the windows earned the old Winterthur building the nickname Casa de les Celles, the House of Eyebrows.',
  at: [41.3925469, 2.1453419], covers: [podium],
};

function bow(start, control, end, count) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / count, u = 1 - t;
    return start.map((v, j) => u * u * v + 2 * t * u * control[j] + t * t * end[j]);
  });
}

const north = [-1.6, -16.9], south = [-11.6, 19.9], rim = [
  ...bow(north, [-20.1, -5.2], south, 12), [-7, 18.2],
  ...bow([-5, 21.1], [14.2, 8.6], [3.8, -18.3], 12), [3.8, -18.3], [.2, -15.1],
];
const inset = f => rim.map(([x, z]) => [-4.6 + (x + 4.6) * f, 1.5 + (z - 1.5) * f]);

export function build(k, detail) {
  const { box, cyl, prism, hash, skin } = k;
  const plain = [], glass = [], metal = [], window = [], glow = [], matte = [];
  const graphite = 0x393a3b, aluminium = 0x898784, dark = 0x232627, pale = 0xbbb7aa;
  const height = 7.65, pitch = 3.19, roof = height + 8 * pitch;
  plain.push(prism(podium, height - .59, height, pale), prism(podium, 4.04, 4.4, graphite), prism(rim, height, height + .27, graphite));
  glass.push(prism(podium.map(([x, z]) => [x * .978, z * .976]), 0, 4.04, 0x273337), prism(podium.map(([x, z]) => [x * .963, z * .962]), 4.4, height - .59, 0x354549));
  for (let i = 0; i < podium.length; i++) {
    const [x, z] = podium[i], [u, v] = podium[(i + 1) % podium.length], dx = u - x, dz = v - z;
    const n = Math.ceil(Math.hypot(dx, dz) / 3.5), a = Math.atan2(-dz, dx);
    for (let j = 0; j < n; j++) {
      const p = x + dx * j / n, q = z + dz * j / n;
      plain.push(cyl(.185, .22, height, graphite, detail ? 5 : 10, p, height / 2, q));
      if (!detail) {
        const w = Math.hypot(dx, dz) / n;
        metal.push(box(.075, 3.94, .08, aluminium, .978 * (p + dx / n / 2), 2, .976 * (q + dz / n / 2), 0, a));
        glow.push(box(w - .23, .046, .08, 0xffe6c6, p + dx / n / 2, 3.89, q + dz / n / 2, 0, a));
      }
    }
  }
  const sweep = (offset, thickness) => Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, j = Math.min(2, Math.floor(i / 8)), f = i / 8 - j;
    const [x, z] = podium[8 + j], [u, v] = podium[9 + j];
    return [x + (u - x) * f - offset, 7.24 - 3.18 * t ** 2 + thickness, z + (v - z) * f - offset * .23];
  });
  plain.push(skin([sweep(-1, .16), sweep(2.07, .16)], pale), skin([sweep(2.07, .16), sweep(2.07, -.15)], aluminium), skin([sweep(2.07, -.15), sweep(-1, -.15)], graphite));
  if (!detail) {
    for (let i = 0; i < 7; i++) {
      const x = -11.21 + 1.67 * i, z = -16.19 - .49 * i;
      metal.push(box(.091, 3.86, .23, 0x997755, x, 1.94, z, 0, .29));
      glow.push(box(1.48, .059, .1, 0xffe6be, x + .8, 3.59, z - .28, 0, .29));
    }
    for (const z of [-3.88, -2.13]) {
      const x = -14.9 - z * .31;
      metal.push(box(.31, 3.7, .14, 0xb39465, x, 1.87, z, 0, .3));
      metal.push(cyl(.035, .035, 1.22, 0xd5ab75, 8, x - .32, 1.53, z));
      for (const y of [.98, 2.08]) metal.push(box(.31, .038, .038, 0xb39465, x - .19, y, z));
    }
  }
  for (const [i, [x, z]] of rim.entries()) {
    const [u, v] = rim[(i + 1) % rim.length], a = Math.atan2(z - v, u - x), w = Math.hypot(u - x, v - z);
    const member = (b, h, d, color, y, out = 0) => box(b, h, d, color, (x + u) / 2 + out * Math.sin(a), y, (z + v) / 2 + out * Math.cos(a), 0, a);
    const full = i < 12 || i >= 14 && i < 26;
    if (!full) {
      plain.push(member(w + .08, roof - height, .26, graphite, (roof + height) / 2));
      continue;
    }
    metal.push(box(.115, roof - height, .73, aluminium, x, (roof + height) / 2, z, 0, a));
    if (detail) window.push(member(w, roof - height, .12, 0x53676e, (roof + height) / 2));
    for (let j = 0; j < 8; j++) {
      const y = height + pitch * j;
      if (detail) {
        plain.push(member(w, .76, .64, graphite, y + pitch - .38));
        continue;
      }
      const tint = hash(i, j);
      window.push(member(w, pitch, .1, tint < .17 ? 0x748688 : tint < .46 ? 0x566974 : 0x40525c, y + pitch / 2));
      metal.push(member(.051, pitch, .15, graphite, y + pitch / 2), member(w, .095, .25, dark, y + .14, .06));
      for (const h of [pitch - .78, pitch - .37]) {
        const row = (dy, projection) => Array.from({ length: 9 }, (_, t) => {
          const f = t / 8, arch = 4 * f * (1 - f), d = projection * (.29 + .27 * arch);
          return [x + (u - x) * f + Math.sin(a) * d, y + h + .21 * arch + dy, z + (v - z) * f + Math.cos(a) * d];
        });
        const edge = row(0, 1);
        metal.push(skin([edge, row(.21, 1)], 0xa39e98), skin([row(.21, 1), row(.25, 0)], aluminium));
        matte.push(skin([row(-.095, 0), edge], dark));
      }
    }
  }
  plain.push(prism(rim, roof - .24, roof, graphite), prism(inset(.79), roof, roof + 2.42, 0x50616a), prism(inset(.94), roof + 2.42, roof + 2.7, 0x454749), prism(inset(.91), roof + 2.7, roof + 2.78, pale));
  if (!detail) {
    for (const [x, z] of inset(.88)) metal.push(cyl(.045, .045, 2.5, 0xb5b7b5, 6, x, roof + 1.25, z));
    for (let j = -3; j < 4; j++) {
      const x = -4.6 - j * .62, z = 1 + j * 2.6;
      plain.push(box(3.6, .9, 2.2, aluminium, x, roof + 3.21, z, 0, -.22));
      for (const s of [-1, 1]) metal.push(cyl(.71, .71, .16, graphite, 12, x + s * .85, roof + 3.71, z + s * .19));
    }
    for (const [x, z] of [[11, 6], [13, 12], [8, 18], [3, 23]]) {
      plain.push(cyl(2.22, 2.22, .45, pale, 14, x, 7.86, z));
      matte.push(cyl(1.82, 2.14, .75, 0x52613a, 14, x, 8.38, z));
    }
  }
  return { parts: { plain, glass, window, metal, matte, glow } };
}
