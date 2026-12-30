export function studio(k, parts, extra, floor, front) {
  const { box, cyl, rod, put, card, decal } = k;
  const { plain, matte, glow, metal, glass, clear } = parts;
  const white = 0xe7e6df, black = 0x23252b, led = 0xfff0d7, felt = 0x807d79;
  const at = (x, y, z) => [x, floor + y, front + z];
  const panel = (w, h, d, color, x, y, z) => box(w, h, d, color, ...at(x, y, z));
  const sign = (w, h, x, y, z, draw, key) => extra.push(decal(put(card(w, h), { at: at(x, y, z), rot: [0, Math.PI, 0] }), 1024, 256, draw, { key, glow: .65 }));
  const depth = 7.6;
  matte.push(panel(16, .11, depth, 0x39383a, 0, -.055, depth / 2), panel(16, .12, depth, 0x242528, 0, 2.92, depth / 2));
  plain.push(panel(16, 3, .15, felt, 0, 1.49, depth), panel(.14, 3, depth, felt, -7.93, 1.49, depth / 2), panel(.14, 3, depth, felt, 7.93, 1.49, depth / 2));
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * .92;
    plain.push(panel(.58, .08, 7.5, 0xaba9a4, x, 2.82, 3.8));
    glow.push(panel(.09, .04, 7.45, led, x - .26, 2.765, 3.8));
  }
  for (const x of [-7.8, 7.8]) for (let i = 0; i < 6; i++) {
    const y = 1.15 + i % 2 * .96, z = 1 + i * 1.1;
    glow.push(panel(.04, .75, .75, led, x, y, z));
    matte.push(panel(.075, .67, .67, felt, x, y, z));
  }
  plain.push(panel(.14, .96, depth, white, 2.55, .48, depth / 2), panel(.14, .54, depth, white, 2.55, 2.55, depth / 2));
  clear.push(panel(.025, 1.32, depth, 0x99b3bd, 2.55, 1.62, depth / 2));
  for (const z of [.12, 1.9, 5.9, 7.46]) metal.push(panel(.15, 2.85, .09, black, 2.55, 1.43, z));
  for (const z of [1.15, 6.66]) for (const y of [1.32, 2.08]) {
    matte.push(panel(.11, .75, 1.25, black, 2.42, y, z));
    glow.push(panel(.035, .66, 1.14, 0x576986, 2.35, y, z));
    for (let j = -3; j <= 3; j++) glow.push(panel(.015, .034, .88 - .1 * (j % 3), 0xaccfe3, 2.32, y + j * .078, z));
  }
  for (const x of [-5.8, .58]) for (const z of [2.26, 5.19]) {
    metal.push(panel(.28, .18, .24, black, x, 2.73, z));
    matte.push(cyl(.089, .124, .23, black, 9, ...at(x, 2.55, z)));
    glow.push(cyl(.096, .096, .03, led, 9, ...at(x, 2.43, z)));
  }
  sign(9.9, 2.48, -2.64, 1.42, depth - .1, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#3998df'); sky.addColorStop(.55, '#93caeb'); sky.addColorStop(.75, '#ec887e'); sky.addColorStop(1, '#5e3649');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 138; i++) {
      c.fillStyle = ['#495278', '#563e5b', '#926072'][i % 3];
      const top = h * (.7 + .13 * k.hash(i, 2));
      c.fillRect(i * 8, top, 10, h - top);
      c.fillStyle = '#e3b794';
      for (let j = 0; j < 8; j++) if (k.hash(i, j) < .37) c.fillRect(i * 8 + 2, top + 5 + j * 7, 3, 2);
    }
    for (const x of [0, w - 158]) {
      c.fillStyle = '#211f24'; c.fillRect(x, 0, 158, h);
      c.save(); c.translate(x + 115, h - 15); c.rotate(-Math.PI / 2);
      c.fillStyle = '#fff6e2'; c.font = 'bold 84px sans-serif'; c.fillText('RAC', 0, 0, 165);
      c.fillStyle = '#ee2735'; c.fillText('1', 170, 0); c.restore();
    }
  }, 'rac1-studio');
  const table = [[-3.98, 1.98], [-1.22, 1.98], [-.7, 2.55], [-.7, 5.17], [-1.52, 5.93], [-3.68, 5.93], [-4.5, 5.17], [-4.5, 2.55]];
  plain.push(k.prism(table.map(([x, z]) => [x, front + z]), floor + .72, floor + .8, white), panel(1.48, .7, 2.45, white, -2.6, .35, 3.86));
  matte.push(panel(.86, .04, 2.3, black, -2.6, .81, 3.9));
  for (let i = 0; i < 3; i++) {
    const x = -3 + .4 * i;
    plain.push(panel(.36, .014, .26, 0xf6f5f0, x, .811, 5.52));
    for (let j = 0; j < 7; j++) matte.push(panel(.31 - j % 3 * .041, .005, .006, 0x82858a, x, .82, 5.45 + j * .021));
  }
  function chair(x, z, a) {
    const piece = (w, h, d, y, v) => box(w, h, d, black, ...at(x + Math.sin(a) * v, y, z + Math.cos(a) * v), 0, a);
    const back = k.rbox(.53, .63, .075, .07, black).rotateX(.13).rotateY(a).translate(...at(x + Math.sin(a) * .27, .84, z + Math.cos(a) * .27));
    matte.push(piece(.55, .1, .53, .47, 0), back, cyl(.055, .065, .4, black, 6, ...at(x, .23, z)));
    for (const s of [-1, 1]) matte.push(piece(.05, .055, .34, .68, 0).translate(.27 * s * Math.cos(a), 0, -.27 * s * Math.sin(a)), piece(.038, .24, .047, .58, .08).translate(.27 * s * Math.cos(a), 0, -.27 * s * Math.sin(a)));
    for (let j = 0; j < 3; j++) metal.push(box(.64, .04, .045, 0x5b6065, ...at(x, .065, z), 0, j * Math.PI / 3));
  }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + .31, s = Math.sin(a), c = Math.cos(a), x = -2.6 + 1.28 * s, z = 3.97 + 1.34 * c;
    chair(x + s * 1.11, z + c * 1.14, a);
    const tip = at(x + .31 * s, 1.21, z + .31 * c);
    const hinge = at(x, 1.11, z);
    matte.push(cyl(.09, .11, .035, black, 10, ...at(x, .82, z)), rod(at(x, .83, z), hinge, .016, black, .013, 6), rod(hinge, tip, .015, black, .013, 6), cyl(.03, .03, .054, black, 7, ...hinge));
    glow.push(k.lathe([[0, -.086], [.048, -.086], [.072, -.058], [.073, .045], [.06, .076], [.036, .088], [0, .09]], 0xe41532, 10).rotateX(.82).rotateY(a).translate(...tip));
    if (i % 2) {
      const u = x + s * .23 - c * .26, v = z + c * .23 + s * .26;
      matte.push(k.torus(.115, .014, black, ...at(u, .825, v), Math.PI / 2));
      for (const p of [-1, 1]) matte.push(cyl(.057, .059, .076, black, 9, ...at(u + p * .082, .844, v - .082)));
    }
    if (i % 2 === 0) {
      matte.push(box(.43, .28, .04, black, ...at(x - s * .26, .98, z - c * .26), 0, a));
      glow.push(box(.39, .23, .015, 0x5480a4, ...at(x - s * .23, .99, z - c * .23), 0, a));
    }
  }
  plain.push(panel(4.5, .12, 1.25, 0xad9a85, 5.22, .76, 3.48));
  for (const x of [3.19, 7.25]) metal.push(panel(.09, .72, 1.15, black, x, .36, 3.48));
  for (const x of [3.36, 4.29, 5.22, 6.15, 7.08]) {
    matte.push(panel(.87, .55, .085, black, x, 1.16, 3.85), panel(.84, .07, .54, black, x, .85, 3.14));
    glow.push(panel(.8, .48, .02, 0x24486a, x, 1.16, 3.8));
    for (let j = 0; j < 10; j++) {
      const u = x - .34 + j * .075;
      glow.push(panel(.044, .06 + .23 * k.hash(j, x * 100), .012, j < 6 ? 0x48cbab : 0xe8a04a, u, 1.12, 3.78), panel(.046, .02, .055, j % 3 ? 0x9acfef : 0xff7048, u, .894, 3.05));
    }
    if (x === 4.29 || x === 6.15) chair(x, 2.38, Math.PI);
  }
  glass.push(panel(4.4, 1.44, .07, 0x202c36, 5.22, 1.65, 7.38));
  sign(3.88, .97, 5.22, 1.65, 7.33, (c, w, h) => {
    c.fillStyle = '#171a22'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9152e'; c.fillRect(30, 52, 300, 150);
    c.fillStyle = '#fff'; c.font = 'bold 114px sans-serif'; c.fillText('AIRE', 53, 166); c.font = 'bold 92px sans-serif'; c.fillText('CONTROL 1', 378, 160);
  }, 'rac1-control');
}
