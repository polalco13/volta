// The clothes stall of the Saturday market: rails of shirts, piles of jumpers, and the red and white scarves of the castellers' week. INVENTED, see market_stall.js.
import { booth, slate } from './market_stall.js';
export const meta = {
  id: 'market_stall_cloth', name: 'Clothes stall', kind: 'street',
  about: 'Three for ten euros, two for eight, and no, there is no changing room.',
};
const DYES = [0x2f5d8a, 0xb23a35, 0xe7dfcf, 0x2f7a56, 0xd9a13b, 0x6b4a73, 0x21262c, 0xc98a95, 0x5f7f8c, 0x8a5a3a];
export function build(k, detail) {
  const { box, rod, put, hash, plate } = k, far = detail > 0, P = booth(k, detail, { a: 0x24507c, b: 0xe8e3d6, cloth: 0x3a4450 });
  // folded piles
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const n = 3 + Math.floor(hash(i, j) * 4), x = -1.45 + i * .485, z = -.9 + j * .5; if (far) P.cloth.push(box(.36, n * .035, .32, DYES[(i * 3 + j) % 10], x, .82 + n * .0175, z)); else for (let l = 0; l < n; l++) P.cloth.push(box(.36 + hash(i, l) * .03, .03, .32, DYES[(i * 3 + j * 5 + l) % 10], x + (hash(l, i) - .5) * .02, .836 + l * .034, z, 0, (hash(l, j) - .5) * .12, 0)); }
  // a rail of shirts along the back and one across each end
  const shirt = (hex, s = 1) => far ? [box(.03, .62, .42, hex, 0, -.36, 0)] : [put(plate([[-.2, -.72], [.2, -.72], [.2, -.2], [.33, -.34], [.4, -.26], [.2, -.05], [.07, 0], [-.07, 0], [-.2, -.05], [-.4, -.26], [-.33, -.34], [-.2, -.2]].map(([x, y]) => [x * s, y * s]), .035, hex), { rot: [0, Math.PI / 2, 0] })].flat();
  P.metal.push(rod([-1.7, 1.92, .85], [1.7, 1.92, .85], .014, 0xb9bdbf)); const N = far ? 12 : 26; for (let i = 0; i < N; i++) { const x = -1.6 + i * 3.2 / (N - 1); P.cloth.push(...put(shirt(DYES[(i * 7 + 3) % 10]), { at: [x, 1.88, .85], rot: [0, (hash(i, 3) - .5) * .3, 0] })); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) P.cloth.push(...put(shirt(DYES[(i * 4 + (s > 0 ? 1 : 6)) % 10], .95), { at: [s * 1.62, 2.05, -.95 + i * .5], rot: [0, Math.PI / 2, 0] }));
  // the scarves of the Festa Major hang in front
  if (!far) for (let i = 0; i < 6; i++) { const x = -1.2 + i * .48; P.cloth.push(put(plate([[-.13, 0], [.13, 0], [0, -.3]], .012, i % 2 ? 0xb8262c : 0x2f7d4f), { at: [x, 2.1, -1.17] })); P.matte.push(...(i % 2 ? slate(k, x, .92, -1.05, i) : [])); }
  return { parts: P };
}
