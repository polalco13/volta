// The low black iron bowl with flowers in the middle of the promenade of Plaça de Jaume I.
export const meta = { id: 'test_ferro', name: 'Iron bowl of flowers', kind: 'street', about: 'It weighs more than whatever hits it.' };
export function build(k, detail) {
  const far = !!detail, H = k.hash, paint = [k.lathe([[.2, 0], [.24, .05], [.2, .1], [.22, .14], [.42, .3], [.5, .42], [.54, .44], [.54, .47], [.48, .47], [.46, .42]], 0x1a1c1d, far ? 8 : 26)], matte = [k.cyl(.46, .46, .02, 0x2e2318, far ? 8 : 24, 0, .43, 0)], leaf = [], n = far ? 26 : 260;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / n) * .47, red = i % 4 === 0, w = far ? .15 : red ? .045 : .06; leaf.push(k.put(k.paint(new k.THREE.PlaneGeometry(w, w * (red ? 1 : 1.5)), red ? [0xb3322a, 0xc4473a, 0xd98a8a][i % 3] : [0x4a6340, 0x587046, 0x3d5536][i % 3]), { at: [Math.sin(a) * r, .47 + (.17 - r * r * .3) * (red ? 1 : H(i, 3)) + .02, Math.cos(a) * r], rot: [red ? -1.3 + H(i, 5) * .7 : H(i, 5) * 2 - 1, H(i, 6) * 6.3, 0] })); }
  return { parts: { paint, matte, leaf } };
}
