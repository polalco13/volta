// Treasure: a basket of grapes, white and black, straight from the row.
import { basket } from './_basket.js';
export const meta = {
  id: 'grape_basket', name: 'The first grapes',
  about: 'Xarel·lo, macabeu and parellada: the three white grapes most cava is made of grow on the hills round Vilafranca.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { THREE, paint, hash, put, rod, plate } = k, far = detail > 0, P = { timber: basket(k, .175, .12, far), glass: [], paint: [], matte: [] }, bunch = (x, y, z, hex, i0) => { const n = far ? 12 : 46; for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.4, r = .036 * Math.sqrt(Math.max(.05, 1 - t * .85)); P.paint.push(paint(new THREE.SphereGeometry(far ? .013 : .0095, far ? 5 : 9, far ? 4 : 7), new THREE.Color(hex).multiplyScalar(.75 + .5 * hash(i + i0, 3)).getHex(), x + Math.cos(a) * r, y + Math.sin(a) * r * .7, z - .05 + t * .115)); } P.timber.push(rod([x, y + .01, z - .05], [x + .008, y + .03, z - .085], .0028, 0x7b6a34, .0022, 5)); };
  let i = 0; for (const [x, y, z, w] of [[-.09, .11, -.03, 1], [.01, .115, -.075, 0], [.1, .11, -.02, 1], [-.045, .125, .06, 0], [.06, .12, .065, 1], [.005, .15, -.005, 1]]) bunch(x, y, z, w ? 0xb9c25a : 0x36204a, i++ * 50);
  const leaf = [[0, -.045], [.02, -.02], [.046, -.022], [.038, .006], [.05, .03], [.022, .03], [0, .055], [-.022, .03], [-.05, .03], [-.038, .006], [-.046, -.022], [-.02, -.02]]; for (let j = 0; j < 7; j++) { const a = j * .9; P.matte.push(put(plate(leaf, .0015, j % 3 ? 0x567a2c : 0x7f8f35), { at: [Math.cos(a) * .155, .125 + (j % 2) * .012, Math.sin(a) * .155], rot: [-1.15 + (j % 3) * .2, a, .3], scale: 1.05 })); } return { parts: P };
}
