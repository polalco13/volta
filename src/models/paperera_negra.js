// The dark box of a litter bin of the squares, with a lid and a slot on either side. 1 m tall: estimated from photographs.
export const meta = { id: 'paperera_negra', name: 'Black litter bin', kind: 'street', about: 'It takes everything except advice.' };
export function build(k, detail) {
  const { box, rbox, cyl } = k, far = !!detail, B = 0x222627, paint = far ? [box(.42, .92, .36, B, 0, .5, 0)] : [rbox(.42, .7, .36, .02, B, 0, .4, 0), box(.05, .26, .34, B, -.185, .86, 0), box(.05, .26, .34, B, .185, .86, 0), rbox(.46, .05, .4, .015, 0x303536, 0, 1, 0), box(.36, .03, .3, 0x303536, 0, .035, 0), box(.01, .56, .004, 0x3d4344, .13, .4, -.182), box(.4, .012, .004, 0x3d4344, 0, .7, -.182)];
  const matte = far ? [] : [box(.32, .2, .28, 0x0c0d0d, 0, .84, 0), cyl(.02, .02, .008, 0x8b9091, 10, .15, .62, -.183, Math.PI / 2)];
  if (!far) { const mud = new k.THREE.Color(0x524a3d); for (const g of paint) k.shade(g, (x, y, z, c) => { if (y < .35) c.lerp(mud, .4 * (1 - y / .35)); }); } return { parts: { paint, ...(far ? {} : { matte }) } };
}
