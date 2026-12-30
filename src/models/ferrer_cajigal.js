const bays = 27, span = 1.38 / bays;
const arc = (i, setback = 0) => {
  const a = i * span - .55;
  return [(60 + setback) * Math.sin(a) - .4, 61.35 - (60 + setback) * Math.cos(a)];
};
const rear = [[52.7, 17.5], [62.9, 15.2], [65.3, 12.5], [63.1, 9.1], [47, -7.5], [32.6, -22.4], [24.1, -14.2], [8, -18.7], [1.5, -12.8], [-7, -19.9], [-20, -17.3], [-31.5, -15.2], [-43.1, -.2]];
const curve = setback => Array.from({ length: bays + 1 }, (_, i) => arc(i, setback));
const outline = [...curve(0), ...rear];

export const meta = {
  id: 'ferrer_cajigal', name: 'Edificis Ferrer-Cajigal', kind: 'landmark',
  about: 'Look above the balconies facing the garden: a dark dome in the middle and a pair of open lanterns at the corners.',
  at: [41.3932852, 2.144505], covers: [outline],
};

export function build(k, detail) {
  const { box, cyl, lathe, prism, plate, archPts, hash } = k;
  const stone = [], plain = [], window = [], metal = [], roof = [], glass = [], glow = [];
  const ivory = 0xe2d7bf, shade = 0xb5a991, trim = 0xcfc2a9, iron = 0x393832, slate = 0x56545a;
  const strip = (a, b) => [...curve(a), ...curve(b).reverse()];
  stone.push(prism(outline, 0, 26.38, 0xcfbfa5));
  roof.push(prism([...curve(.45), ...rear], 26.38, 30.25, slate));
  plain.push(prism([...curve(.45), ...rear], 30.25, 30.46, 0xb79a7f));
  for (const [y, w, h] of [[5.68, .47, .31], [6.11, .26, .13], [20.68, .42, .24], [21.01, .28, .15], [25.32, .54, .24], [25.65, .34, .18], [26.31, .46, .18], [30.44, -.14, .26], [31.02, -.09, .12]]) {
    if (!detail || h > .2) plain.push(prism(strip(-w, .75), y, y + h, ivory));
  }
  const fronts = Array.from({ length: bays }, (_, i) => [...arc(i + .5), .55 - (i + .5) * span]);
  for (const [[x, z], [u, v]] of [[arc(bays), rear[0]], [rear[0], rear[1]], [rear.at(-1), arc(0)]]) {
    const n = Math.round(Math.hypot(u - x, v - z) / 3.2);
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n;
      fronts.push([x + (u - x) * f, z + (v - z) * f, Math.atan2(z - v, u - x)]);
    }
  }
  for (const [i, [x, z, a]] of fronts.entries()) {
    const C = Math.cos(a), S = Math.sin(a);
    const block = (w, h, d, color, y, out, u = 0) => box(w, h, d, color, x + u * C + out * S, y, z - u * S + out * C, 0, a);
    const arch = (w, h, color, y, out) => plate(archPts(w, h, 'round', detail ? 4 : 9), .1, color).rotateY(a).translate(x + S * out, y, z + C * out);
    const bay = i === 0 || i === 26 || i === 6 || i === 20, middle = i >= 12 && i <= 14;
    const face = bay ? .66 : middle ? .35 : 0;
    if (i >= bays) for (const y of [5.82, 20.86, 25.52, 26.38, 30.42]) plain.push(block(3.66, .32, .62, ivory, y, .09));
    if (face) stone.push(block(3.12, 19.2, face + .12, trim, 15.65, face / 2 - .06));
    const portal = i % 6 === 1 || i === 26;
    glass.push(portal ? arch(2.76, 5.13, 0x2d3031, 0, .09) : block(2.72, 4.62, .13, 0x383936, 2.32, .07));
    plain.push(block(.44, 5.72, .42, trim, 2.86, .12, -1.5));
    if (!detail) {
      metal.push(block(2.63, .115, .085, iron, 3.36, .19), block(.06, 3.3, .11, iron, 1.7, .17));
      if (!portal) {
        const fascia = [0x884735, 0x37484e, 0x514b44, 0x3c4536, 0x413b32][Math.floor(i / 3) % 5];
        metal.push(block(2.84, .57, .3, fascia, 4.45, .21));
        plain.push(block(2.7, .36, .31, shade, .21, .08));
        glow.push(block(2.45, .08, .055, 0xf0cd91, 3.18, .19));
        for (const s of [-1, 1]) metal.push(block(.048, 1.21, .13, 0xb49769, 1.39, .24, s * .13));
        if (i % 3) roof.push(block(2.77, .12, 1.35, 0x64594e, 3.35, .76));
      }
      for (const y of [.44, 4.76, 5.49]) plain.push(block(.58, .22, .58, ivory, y, .19, -1.5));
    }
    for (let j = 0; j < 6; j++) {
      const attic = j === 5, high = j >= 4, arched = high && !middle;
      const y = [6.29, 9.96, 13.62, 17.29, 21.48, 26.51][j], h = attic ? 2.56 : high ? 3.02 : 2.8, w = middle || bay ? 2.18 : 1.5;
      const out = attic ? (i < bays ? -.17 : .08) : face, tint = hash(i + 11, j + 48);
      if (detail) {
        window.push(block(w, h, .16, tint < .35 ? 0x948b80 : 0x46484a, y + h / 2, out + .19));
        continue;
      }
      if (arched) {
        plain.push(arch(w + .44, h + .23, ivory, y - .025, out + .11));
        window.push(arch(w, h, tint < .33 ? 0x837f77 : 0x46484a, y, out + .19));
        plain.push(block(.26, .35, .23, trim, y + h + .1, out + .22));
      } else {
        plain.push(block(w + .31, h + .32, .18, shade, y + h / 2, out + .09));
        window.push(block(w, h, .09, 0x45484b, y + h / 2, out + .21));
        plain.push(block(w + .46, .17, .41, ivory, y + h + .18, out + .2));
      }
      const depth = out + .28;
      for (const s of [-1, 1]) plain.push(block(.107, h - (arched ? w * .5 : 0), .14, ivory, y + h / 2 - (arched ? w * .25 : 0), depth, s * w * .51));
      plain.push(block(.075, h, .085, ivory, y + h / 2, depth), block(w, .086, .09, ivory, y + h - .64, depth));
      if (!high && tint < .62) {
        const blind = h * (.21 + 1.2 * tint);
        plain.push(block(w - .06, blind, .073, tint < .34 ? 0xc7bba6 : 0xada491, y + h - blind / 2, depth + .09));
        metal.push(block(w, .047, .09, iron, y + h - blind, depth + .1));
      }
      const rail = !attic && (high || middle || bay || (i + j) % 4 !== 1);
      const ledge = rail ? (middle || bay ? .8 : .58) : .15;
      plain.push(block(w + .55, .16, ledge + .32, trim, y - .06, out + .16 + ledge / 2));
      if (rail) {
        for (const dy of [.13, .78, .93]) metal.push(block(w + .45, .045, .05, iron, y + dy, depth + ledge));
        for (let m = -4; m <= 4; m++) metal.push(block(.033, .92, .033, iron, y + .47, depth + ledge, m * (w + .4) / 8));
        for (const s of [-1, 1]) metal.push(block(.05, .05, ledge, iron, y + .93, depth + ledge * .5, s * (w + .4) / 2));
      }
    }
    if (!detail) {
      for (let j = -4; j <= 4; j++) plain.push(block(.13, .57, .15, trim, 26.05, .23, j * .34));
      plain.push(block(.22, 3.7, .23, ivory, 23.1, face + .13, 1.4));
      for (const y of [21.37, 24.77]) plain.push(block(.41, .18, .42, ivory, y, face + .17, 1.4));
    }
    if (bay || middle) {
      plain.push(block(3.14, 1.04, .82, trim, 30.74, -.12), block(3.35, .18, 1, ivory, 31.25, -.1));
      if (!detail) plain.push(k.pediment(3.2, .79, .37, ivory, shade).rotateY(a).translate(x + S * .19, 29.45, z + C * .19));
    }
    if (!detail && i < bays && i % 4 === 2) {
      plain.push(block(2.74, 1.11, 3.23, trim, 30.94, -9), block(3.01, .19, 3.45, ivory, 31.52, -9));
      roof.push(block(2.3, .15, 2.91, slate, 31.67, -9));
      for (const u of [-.6, .6]) plain.push(block(.51, 2, .5, trim, 31.34, -4, u), block(.71, .18, .73, shade, 32.39, -4, u));
    }
  }
  for (const [i, p] of rear.entries()) {
    if (!i || i === rear.length - 1) continue;
    const [x, z] = p, [u, v] = rear[i + 1], w = Math.hypot(u - x, v - z), a = Math.atan2(z - v, u - x), n = Math.round(w / 3.6);
    for (let j = 0; j < n; j++) {
      const f = (j + .5) / n;
      for (let floor = 0; floor < 6; floor++) window.push(box(1.48, 2.04, .18, 0x525354, x + f * (u - x), 4.1 + floor * 3.95, z + f * (v - z), 0, a));
    }
  }
  for (const i of [.45, 13.5, 26.55]) {
    const [x, z] = arc(i, i === 13.5 ? 3.4 : 1.4), center = i === 13.5, r = center ? 3.65 : 1.93;
    const top = center ? 34.58 : 34.15, n = detail ? 12 : 28;
    plain.push(cyl(r + .16, r + .21, .53, ivory, n, x, 30.87, z), cyl(r + .17, r + .24, .38, ivory, n, x, top, z));
    if (center) stone.push(cyl(r, r, 3.3, trim, n, x, 32.7, z));
    const count = center ? 12 : 8;
    for (let j = 0; j < count; j++) {
      const a = j * Math.PI * 2 / count, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r;
      if (center) {
        window.push(plate(archPts(1.15, 2.35, 'round', 6), .25, 0x373a3d).rotateY(a).translate(u, 31.52, v));
        plain.push(box(.084, 2.35, .4, ivory, u, 32.69, v, 0, a));
      } else plain.push(cyl(.14, .18, 3.12, ivory, 8, u, 32.56, v));
    }
    const crown = center ? Array.from({ length: 10 }, (_, j) => [r * Math.cos(j * Math.PI / 18), r * Math.sin(j * Math.PI / 18)]) : [[r + .19, 0], [r + .16, .22], [r * .7, .87], [.24, 1.94], [0, 2.04]];
    roof.push(lathe(crown, center ? 0x464853 : 0xb39678, n, x, top + .17, z));
    metal.push(lathe([[.29, 0], [.15, .41], [.24, .56], [.13, .74], [0, 1.31]], iron, 8, x, top + (center ? r : 2.04), z));
  }
  return { parts: { stone, plain, window, metal, roof, glass, glow } };
}
