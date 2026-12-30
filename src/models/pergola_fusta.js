// The timber pergola over a terrace of Rambla de Nostra Senyora, 6.6 by 3 m: posts, beams, slats and pale cloth drawn between them. Places and sizes from the orthophoto of winter 2010, shape from photographs of the Cadastre, 2.75 m tall estimated. Long side along x.
export const meta = { id: 'pergola_fusta', name: 'Pergola of a terrace', kind: 'street', about: 'Shade for when the planes have none. In August nobody needs it and everybody wants the table under it.' };
export function build(k, detail) {
  const { box, skin } = k, far = !!detail, W = [0x7d654c, 0x70593f, 0x896f54], timber = [], cloth = [], H = k.hash, L = 6.6, D = 3;
  for (const x of [-3.2, 0, 3.2]) { for (const z of [-1.4, 1.4]) timber.push(box(.14, 2.6, .14, W[0], x, 1.3, z)); timber.push(box(.09, .16, D + .1, W[1], x, 2.52, 0)); } for (const z of [-1.4, 1.4]) timber.push(box(L + .2, .18, .1, W[2], 0, 2.68, z));
  const n = far ? 9 : 27; for (let i = 0; i < n; i++) timber.push(box(far ? .1 : .045, .09, D + .3, W[Math.floor(H(i, 1) * 3)], -L / 2 + .06 + i * (L - .12) / (n - 1), 2.81, 0));
  for (const x of [-1.6, 1.6]) { const m = far ? 4 : 18, rows = [-1.3, 1.3].map(z => Array.from({ length: m + 1 }, (_, i) => [x - 1.5 + 3 * i / m, 2.44 - (far ? .03 : .11 * Math.abs(Math.sin(i / m * Math.PI * 4))), z])); cloth.push(...k.both(skin(rows, 0xe9e4d6))); }
  if (!far) for (const x of [-3.2, 0, 3.2]) for (const z of [-1.4, 1.4]) timber.push(box(.18, .05, .18, 0x4a4d4e, x, .025, z));
  return { parts: { timber, matte: cloth } };
}
