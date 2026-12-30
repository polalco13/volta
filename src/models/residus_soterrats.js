// Four inlets of the underground rubbish containers on their steel plate, 5 by 1.8 m: seen from the air in 2010 beside three places of Rambla de Nostra Senyora. The shape of the inlets and their colours are estimated. Along x, the flaps towards -z.
export const meta = { id: 'residus_soterrats', name: 'Underground containers', kind: 'street', about: 'Four steel mouths, and three cubic metres of darkness under each.' };
export function build(k, detail) {
  const { box, lathe, put } = k, far = !!detail, metal = [box(5, .02, 1.8, 0x8b9091, 0, .012, 0)], paint = []; [0x2f5f3a, 0xc9a21a, 0x1f4f86, 0x6a4a30].forEach((c, i) => { const x = -1.8 + i * 1.2; metal.push(lathe([[.3, .02], [.3, .95], [.27, 1.05], [.16, 1.12], [0, 1.13]], 0xa3a8a9, far ? 8 : 24, x, 0, 0)); paint.push(lathe([[.302, .72], [.306, .73], [.306, .9], [.302, .91]], c, far ? 8 : 24, x, 0, 0)); if (!far) { metal.push(box(1.12, .012, 1.6, 0x787d7e, x, .026, 0)); paint.push(put(box(.36, .24, .05, 0x3a3e40), { at: [x, .58, -.285] })); metal.push(put(box(.3, .02, .05, 0xc3c7c7), { at: [x, .72, -.31] })); } });
  return { parts: { metal, paint } };
}
