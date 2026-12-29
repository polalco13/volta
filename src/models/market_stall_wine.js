// The third stall of the Saturday market: wine and cava, cheese, llonganissa and olives. INVENTED, see market_stall.js.
import { booth, slate } from './market_stall.js';
export const meta = {
  id: 'market_stall_wine', name: 'Wine and cheese stall', kind: 'street',
  about: 'You may try before you buy. That is how people come home at two with one cheese and no idea where the car is.',
};
export function build(k, detail) {
  const { box, cyl, rod, lathe, put, hash, paint, THREE, tube } = k, far = detail > 0, P = booth(k, detail, { a: 0x7a1f2b, b: 0xeadfc6, cloth: 0xe2d8c2 }), S = far ? 6 : 12; P.glass = [];
  const bottle = (x, z, y, hex, foil, label) => { const at = { at: [x, y, z] }; P.glass.push(put(lathe([[0, 0], [.038, 0], [.04, .006], [.04, .18], [.034, .205], [.015, .245], [.0135, .29], [0, .29]], hex, S), at)); P.paint.push(put(lathe([[.0405, .06], [.0405, .14]], label, S), at)); P.metal.push(put(lathe([[.0165, .235], [.0155, .3], [0, .302]], foil, S), at)); };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if (!far || (i + j) % 2) bottle(-1.5 + i * .115 + j * .05, -.42 + j * .13, .82 + j * .1, i < 5 ? 0x18301c : 0x3a1016, i < 5 ? 0xc9a23c : 0x7a1f2b, i % 2 ? 0xf1ead8 : 0xe6d9b8); P.plain.push(box(1.1, .1, .16, 0xa57f50, -1, .87, -.29));
  // cheeses, whole and cut
  for (let i = 0; i < 7; i++) { const x = -.2 + (i % 4) * .29, z = -.88 + Math.floor(i / 4) * .32, r = .09 + hash(i, 2) * .035, h = .07 + hash(i, 4) * .04, q = i % 3 === 1 ? new THREE.CylinderGeometry(r, r, h, S * 2, 1, false, .5, 5.1) : new THREE.CylinderGeometry(r, r, h, S * 2); P.matte.push(paint(q, [0xd9b46a, 0xe8d9ae, 0xb98a4a, 0x6e6a62][i % 4], x, .82 + h / 2, z)); if (i % 3 === 1) P.matte.push(box(r * .98, h * .96, .004, 0xf3e8c4, x + r * .24, .82 + h / 2, z + r * .43, 0, -1.07), box(r * .98, h * .96, .004, 0xf3e8c4, x + r * .47, .82 + h / 2, z + r * .03, 0, .1)); if (!far && i % 2 === 0) P.matte.push(...slate(k, x, .82 + h + .05, z + .02, i)); }
  // sausages from the bar
  for (let i = 0; i < (far ? 5 : 11); i++) { const x = -1.4 + i * (far ? .6 : .27), L = .34 + hash(i, 6) * .16, hex = [0x7a2f28, 0x8f4436, 0xd8c9b4][i % 3]; P.matte.push(rod([x, 2.12 - L, -1.06], [x + .01, 2.12, -1.06], .021, hex, .019, 7)); }
  // olives in earthenware bowls
  for (let i = 0; i < 4; i++) { const x = 1.02 + (i % 2) * .34, z = -.9 + Math.floor(i / 2) * .36; P.matte.push(lathe([[.05, 0], [.1, .02], [.145, .09], [.15, .1], [.135, .1], [.09, .035], [0, .03]], 0xa5562f, S + 4, x, .82, z)); for (let j = 0; j < (far ? 7 : 34); j++) { const a = j * 2.4, r = .115 * Math.sqrt(j / 34); P.paint.push(paint(new THREE.SphereGeometry(.014, 6, 4), [0x6b7a2a, 0x39213a, 0x8a8f3a, 0x4d5a22][i], x + Math.cos(a) * r, .9 + (j % 3) * .006, z + Math.sin(a) * r)); } }
  if (!far) { P.plain.push(cyl(.27, .27, .8, 0x8a6238, 18, 1.35, .4, .42), cyl(.285, .285, .05, 0x3a3d40, 18, 1.35, .18, .42), cyl(.285, .285, .05, 0x3a3d40, 18, 1.35, .62, .42)); P.glass.push(put(lathe([[0, 0], [.06, 0], [.075, .02], [.08, .07], [.045, .13], [.022, .16], [.024, .23], [.03, .24]], 0x9fb8a8, 14), { at: [1.3, .8, .4] }), tube([[1.36, .87, .4], [1.46, .92, .4], [1.55, 1.01, .4]], .008, 0x9fb8a8, 8, 5)); }
  return { parts: P };
}
