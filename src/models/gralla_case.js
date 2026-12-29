// Treasure: a gralla, the shawm that human towers and giants move to, in its open case with two spare reeds.
export const meta = {
  id: 'gralla_case', name: 'Gralla',
  about: 'A shawm with a double reed, louder than it looks. At midnight on Sant Fèlix the shawm players of the town and their guests play the Ball de Gralles on Plaça de Sant Joan.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { box, put, lathe, cyl, torus, tube, ball, rbox } = k, far = detail > 0, S = far ? 10 : 24, P = { leather: [], cloth: [], timber: [], metal: [], matte: [] }, W = .46, D = .15, lie = { rot: [0, 0, -Math.PI / 2] };
  P.leather.push(box(W, .05, .008, 0x1f1d20, 0, .025, D / 2), box(W, .05, .008, 0x1f1d20, 0, .025, -D / 2), box(.008, .05, D, 0x1f1d20, W / 2, .025, 0), box(.008, .05, D, 0x1f1d20, -W / 2, .025, 0), put(box(W + .008, .012, D + .008, 0x1f1d20), { at: [0, .115, D / 2 + .042], rot: [-1.15, 0, 0] })); P.cloth.push(box(W - .01, .028, D - .01, 0x7a1620, 0, .015, 0), put(box(W - .02, .006, D - .02, 0x7a1620), { at: [0, .111, D / 2 + .034], rot: [-1.15, 0, 0] }));
  const horn = [[0, 0], [.036, 0], [.04, .004], [.037, .02], [.026, .06], [.0195, .11], [.0165, .2], [.0145, .3], [.0165, .305], [.0165, .318], [.013, .322], [0, .322]]; P.timber.push(put(lathe(horn, 0x5b3018, S), { ...lie, at: [-.2, .058, -.012] }));
  for (const [x, r] of [[-.196, .0385], [-.13, .0245], [.108, .0172]]) P.metal.push(put(cyl(r, r, .012, 0xc9ccd0, S), { ...lie, at: [x, .058, -.012] })); for (let i = 0; i < 7; i++) P.matte.push(put(cyl(.0042, .0042, .003, 0x140b06, 9), { at: [-.075 + i * .025, .058 + .0185 - i * .00035, -.012] }));
  P.metal.push(put(cyl(.004, .006, .05, 0xd0b060, 9), { ...lie, at: [.147, .058, -.012] })); P.timber.push(put(box(.03, .003, .013, 0xd9b36c), { at: [.183, .058, -.012] }), put(box(.03, .003, .013, 0xd9b36c), { at: [.05, .034, .045], rot: [0, .3, 0] }), put(box(.03, .003, .013, 0xcfa65e), { at: [.1, .034, .048], rot: [0, -.2, 0] }));
  P.cloth.push(tube([[-.2, .03, .05], [-.12, .036, .04], [-.06, .033, .055], [-.02, .034, .045]], .0035, 0xc8102e, far ? 6 : 20, 5), tube([[-.2, .034, .056], [-.13, .038, .05], [-.07, .036, .046], [-.03, .033, .052]], .0035, 0xf2c230, far ? 6 : 20, 5)); for (const s of [-1, 1]) P.metal.push(box(.02, .014, .005, 0xb9bcc0, s * .13, .04, -D / 2 - .004));
  return { parts: P };
}
