import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const AMBER = 0xffc225, BLACK = 0x101217, WHITE = 0xfffaeb;

export function spikeSign(side) {
  const parts = [];
  function face(shape, colour, z) {
    const g = new THREE.ShapeGeometry(shape).translate(0, 0, z);
    const rgb = new THREE.Color(colour), colours = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < colours.count; i++) colours.setXYZ(i, rgb.r, rgb.g, rgb.b);
    parts.push(g.setAttribute('color', colours));
  }
  const polygon = points => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const panel = (x, y, w, h, colour, z) => face(polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), colour, z);
  panel(-.055, 0, .11, 1.4, WHITE, 0);
  for (const y of [.15, .55, .95]) panel(-.055, y, .11, .2, 0xea3815, .01);
  panel(-.61, 1.24, 1.22, 1.38, BLACK, .02);
  panel(-.56, 1.29, 1.12, 1.28, AMBER, .03);
  panel(-.51, 1.96, 1.02, .56, BLACK, .04);
  for (const x of [-.32, 0, .32]) face(polygon([[x - .16, 1.38], [x, 1.87], [x + .16, 1.38]]), BLACK, .04);
  const tyre = new THREE.Shape();
  tyre.absarc(-.24, 2.24, .216, 0, Math.PI * 2);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4;
    const spoke = new THREE.Path().moveTo(-.24 + .042 * Math.cos(a), 2.24 + .042 * Math.sin(a));
    spoke.absarc(-.24, 2.24, .14, a + .46, a - .46, true);
    tyre.holes.push(spoke);
  }
  face(tyre, WHITE, .05);
  if (side === 'left') face(polygon([[.07, 2.46], [.18, 2.46], [.18, 2.13], [.43, 2.13], [.43, 2.02], [.07, 2.02]]), WHITE, .05);
  else {
    const r = polygon([[.07, 2.02], [.07, 2.46], [.36, 2.46], [.44, 2.39], [.44, 2.26], [.35, 2.19], [.46, 2.02], [.32, 2.02], [.22, 2.18], [.18, 2.18], [.18, 2.02]]);
    r.holes.push(polygon([[.18, 2.36], [.18, 2.27], [.32, 2.27], [.32, 2.36]]));
    face(r, WHITE, .05);
  }
  return mergeGeometries(parts);
}
