// The lamp of Rambla de Nostra Senyora: a grey pole on a dark cone with two flat oval heads, the high one over the road (-z) and the low one over the promenade (+z). Shape from photographs on Commons and of the Cadastre; its heights (7.4 and 5 m) are estimated from people and trees.
export const meta = { id: 'fanal_rambla', name: 'Lamp of the Rambla', kind: 'street', about: 'One light for the road and one for those who walk. The planes decide how much of it arrives.' };
const GREY = 0x8d989c, DARK = 0x31363a;
export function build(k, detail) {
  const { lathe, rod, put } = k, far = !!detail, n = far ? 6 : 18, paint = [lathe([[.15, 0], [.15, .04], [.12, .5], [.085, 1.05], [.075, 1.08]], DARK, n), lathe([[.075, 1.06], [.055, 7.4], [0, 7.42]], GREY, n)], glow = [];
  for (const [y, s] of [[7.2, -1], [5, 1]]) {
    paint.push(rod([0, y, 0], [0, y + .03, s * .3], .028, GREY, .024, far ? 3 : 8), put(lathe([[0, .1], [.14, .085], [.25, .045], [.29, 0], [.285, -.03]], DARK, far ? 8 : 24), { at: [0, y + .02, s * .56], scale: [.82, 1, 1.12] })); glow.push(put(lathe([[.245, -.03], [.12, -.045], [0, -.05]], 0xffdca6, far ? 8 : 20), { at: [0, y + .02, s * .56], scale: [.82, 1, 1.12] }));
    if (!far) paint.push(lathe([[.085, y - .07], [.09, y - .06], [.09, y + .07], [.085, y + .08]], DARK, 16));
  }
  return { parts: { paint, glow } };
}
