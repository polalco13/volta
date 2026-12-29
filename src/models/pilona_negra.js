// The stout black bollard at the kerbs of the old town. .85 m tall: estimated from photographs.
export const meta = { id: 'pilona_negra', name: 'Black bollard', kind: 'street', about: 'As wide as a loaf and much harder.' };
export function build(k, detail) {
  const far = !!detail, IRON = 0x1d2021, g = k.lathe([[.1, 0], [.1, .05], [.085, .07], [.078, .64], [.09, .655], [.09, .68], [.078, .695], [.078, .74], [.092, .755], [.088, .8], [.05, .845], [0, .855]], IRON, far ? 6 : 22);
  if (!far) { const mud = new k.THREE.Color(0x544c3f); k.shade(g, (x, y, z, c) => { if (y < .3) c.lerp(mud, .45 * (1 - Math.max(0, y) / .3)); if (y > .75 && k.hash(Math.round(x * 60), Math.round(z * 60)) > .6) c.multiplyScalar(1.7); }); } return { parts: { paint: [g] } };
}
