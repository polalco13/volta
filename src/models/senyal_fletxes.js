// The fingerpost of the old town: a bronze-coloured tube 3.3 m tall with maroon arms. Seen on photographs of Rambla de Nostra Senyora; what the arms say was too small to read, so they only carry lines.
export const meta = { id: 'senyal_fletxes', name: 'Fingerpost', kind: 'street', about: 'Everything is five minutes away. In Vilafranca that is true.' };
export function build(k, detail) {
  const { box, cyl, put } = k, far = !!detail, paint = [cyl(.055, .055, 3.3, 0x7c6a4c, far ? 6 : 16, 0, 1.65, 0), cyl(.06, .06, .26, 0x6d1520, far ? 6 : 16, 0, 3.17, 0)];
  for (const [y, a] of [[3.08, .2], [2.93, 2.1], [2.78, 3.5]]) paint.push(put(box(.72, .12, .025, 0x6d1520, .42, 0, 0), { at: [0, y, 0], rot: [0, a, 0] }), ...(far ? [] : [put(box(.46, .018, .028, 0xe9e2d6, .46, .012, 0), { at: [0, y, 0], rot: [0, a, 0] }), put(box(.3, .012, .028, 0xe9e2d6, .38, -.025, 0), { at: [0, y, 0], rot: [0, a, 0] })]));
  return { parts: { paint } };
}
