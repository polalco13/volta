// Treasure: the fireworks of the devils' dance in a tin box, with the lid well open and a match nowhere near.
export const meta = {
  id: 'carretilles_box', name: 'Powder for the devils',
  about: 'Some thirty people dance the Ball de Diables of Vilafranca. They fetch their fire from the candle of Sant Fèlix in the basilica.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { box, put, cyl, tube, hash, card, rod, ball, plate } = k, far = detail > 0, W = .3, D = .2, H = .12, P = { paint: [], matte: [], cloth: [], metal: [] }, red = 0xb3161c;
  P.paint.push(box(W, .006, D, red, 0, .003, 0), box(W, H, .005, red, 0, H / 2, D / 2), box(W, H, .005, red, 0, H / 2, -D / 2), box(.005, H, D, red, W / 2, H / 2, 0), box(.005, H, D, red, -W / 2, H / 2, 0), put(box(W + .008, .005, D + .008, red), { at: [0, H + .088, D / 2 + .056], rot: [-1.05, 0, 0] }));
  for (const s of [-1, 1]) { const f = [[0, .052], [.02, .02], [.034, .03], [.03, -.01], [.02, -.035], [0, -.042], [-.02, -.035], [-.03, -.01], [-.034, .03], [-.02, .02]]; P.paint.push(put(plate(f, .002, 0xf4c21d), { at: [0, H * .52, s * (D / 2 + .0035)], rot: [0, s > 0 ? 0 : Math.PI, 0] }), put(plate(f.map(([x, y]) => [x * .5, y * .5 - .012]), .003, 0xe2611a), { at: [0, H * .52, s * (D / 2 + .0045)], rot: [0, s > 0 ? 0 : Math.PI, 0] })); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = (i - 3.5) * .034, z = (j - 2) * .036, h = .1 + hash(i, j) * .02, c = [0xc9a46a, 0xb98d52, 0xd7b87f][(i + j) % 3]; P.matte.push(cyl(.0145, .0145, h, c, far ? 6 : 12, x, .01 + h / 2, z), cyl(.0148, .0148, .012, (i * 3 + j) % 4 ? 0xb3161c : 0x23262b, far ? 6 : 12, x, h - .012, z)); if (!far) P.cloth.push(tube([[x, h + .008, z], [x + .004, h + .025, z + .003], [x + (hash(i, j + 9) - .5) * .02, h + .036, z + (hash(j, i + 9) - .5) * .02]], .0014, 0x6b6f63, 5, 4)); }
  for (const s of [-1, 1]) P.metal.push(tube([[s * (W / 2 + .003), .07, -.035], [s * (W / 2 + .022), .062, -.03], [s * (W / 2 + .022), .062, .03], [s * (W / 2 + .003), .07, .035]], .0035, 0x8d9296, far ? 6 : 14, 5)); return { parts: P };
}
