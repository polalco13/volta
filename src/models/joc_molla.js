// A little horse on a spring: two such things stand in the sand of Plaça del Penedès, seen only from the air; the shape is estimated.
export const meta = { id: 'joc_molla', name: 'Horse on a spring', kind: 'street', about: 'It has crossed the square a thousand times without leaving its place.' };
export function build(k, detail) {
  const { plate, tube, rod, box, cyl } = k, far = !!detail, paint = [cyl(.22, .22, .03, 0x565c5e, far ? 8 : 20, 0, .015, 0), plate([[-.42, .46], [-.3, .4], [.28, .4], [.4, .52], [.52, .98], [.42, 1.04], [.3, .9], [.2, .68], [-.26, .66], [-.44, .76]], .1, 0xc8452f, [], far ? 0 : .012), box(.3, .04, .24, 0x2f63a0, -.04, .69, 0), rod([.24, .82, -.22], [.24, .82, .22], .017, 0x2b2f31, .017, far ? 3 : 8), rod([.02, .42, -.24], [.02, .42, .24], .017, 0x2b2f31, .017, far ? 3 : 8)];
  paint.push(far ? cyl(.09, .09, .36, 0x33383a, 6, 0, .22, 0) : tube(Array.from({ length: 41 }, (_, i) => [Math.sin(i / 40 * 31.4) * .1, .03 + i / 40 * .38, Math.cos(i / 40 * 31.4) * .1]), .016, 0x33383a, 80, 6)); if (!far) paint.push(cyl(.02, .02, .108, 0xf2efe6, 10, .42, .95, 0, Math.PI / 2)); return { parts: { paint } };
}
