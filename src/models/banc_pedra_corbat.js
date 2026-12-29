// The curved stone bench with a back that stands behind the monument to the castellers, facing the promenade. Its middle is the origin of the curve, 3.3 m before the seat; it opens towards -z.
export const meta = { id: 'banc_pedra_corbat', name: 'Curved bench of the castellers', kind: 'street', about: 'Half a circle of stone with its back to the five castellers. They do not seem to mind.' };
const STONE = 0x9f988b, DARK = 0x847d70, R = 3.3, HALF = .95; // metres to the front of the seat, half the opening in radians
export function build(k, detail) {
  const { skin } = k, far = !!detail, n = far ? 8 : 30, plain = [], at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], arc = (r, y) => Array.from({ length: n + 1 }, (_, i) => at((i / n * 2 - 1) * HALF, r, y));
  const turn = (prof, hex, a0 = -HALF, a1 = HALF, m = n) => { const rows = prof.map(([r, y]) => Array.from({ length: m + 1 }, (_, i) => at(a0 + (a1 - a0) * i / m, r, y))); for (let j = 0; j < rows.length - 1; j++) plain.push(skin([rows[j + 1], rows[j]], hex, { smooth: true })); for (const [a, dir] of [[a0, 1], [a1, -1]]) { const P = prof.map(([r, y]) => at(a, r, y)), c = [0, 1, 2].map(i => P.reduce((t, p) => t + p[i], 0) / P.length), L = P.map(() => c); plain.push(skin(dir > 0 ? [L, P] : [P, L], hex, { smooth: false })); } };
  turn([[R + .46, .37], [R - .02, .37], [R, .47], [R + .46, .47], [R + .46, .37]], STONE); turn([[R + .6, .3], [R + .44, .3], [R + .44, .86], [R + .47, .89], [R + .57, .89], [R + .6, .86], [R + .6, .3]], STONE);
  for (let i = 0; i < 5; i++) { const a = (i / 4 * 2 - 1) * (HALF - .06), w = .055; turn([[R + .56, 0], [R + .1, 0], [R + .06, .38], [R + .56, .38], [R + .56, 0]], DARK, a - w, a + w, 1); }
  if (!far) for (const g of plain) k.shade(g, (x, y, z, c) => { const a = Math.atan2(x, z), j = Math.abs(((a / HALF + 1) * 2.5) % 1 - .5) * 2; c.multiplyScalar((y > .46 ? 1.05 : .85 + .16 * y) * (.95 + .1 * k.hash(Math.round(a * 14), Math.round(y * 9))) * (j > .97 ? .7 : 1)); });
  return { parts: { plain } };
}
