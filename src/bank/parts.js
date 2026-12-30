import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit } from '../poblenou/kit.js';
import { finishes, plaque } from './finishes.js';

const pi = Math.PI;
/** Round things have a radius of one: their first and last size are radii. */
const shapes = {
  box: () => new T.BoxGeometry(),
  pad: () => new RoundedBoxGeometry(1, 1, 1, 2, .13),
  tube: () => new T.CylinderGeometry(1, 1, 1, 28),
  rod: () => new T.CylinderGeometry(1, 1, 1, 8),
  disc: () => new T.CylinderGeometry(1, 1, 1, 48).rotateX(pi / 2),
  bolt: () => new T.CylinderGeometry(1, 1, 1, 6).rotateX(pi / 2),
  hoop: () => new T.TorusGeometry(1, .029, 6, 56),
  sheet: () => new T.PlaneGeometry().rotateX(-pi / 2),
  ball: () => new T.SphereGeometry(1, 12, 8),
  ingot() {
    const g = new RoundedBoxGeometry(1, 1, 1, 1, .065), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const k = 1 - .16 * (p.getY(i) + .5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); return g;
  },
};

/** The Kit of Poblenou with metal, marble and round shapes. All parts of one shape and one finish are drawn at once. */
export class Parts extends Kit {
  constructor(floors, looks = finishes()) { super(floors); this.looks = looks; this.euler = new T.Euler(0, 0, 0, 'YXZ'); }
  /** x y z: its middle. yaw, tilt and roll turn it round y, x and z as three.js does. */
  put(color, x, y, z, w, h, d, shape = 'box', look = 'matte', yaw = 0, tilt = 0, roll = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(this.euler.set(tilt, yaw, roll)).scale(new T.Vector3(w, h, d)).setPosition(x, y, z).premultiply(this.frame), key = shape + '|' + look;
    if (!this.batches.has(key)) this.batches.set(key, []); this.batches.get(key).push([m, color]);
  }
  /** A mesh of one's own, facing +z before it is turned. */
  hang(mesh, x, y, z, yaw = 0) { mesh.position.set(x, y, z); mesh.rotation.y = yaw; mesh.updateMatrix(); mesh.applyMatrix4(this.frame); this.root.add(mesh); return mesh; }
  label(x, y, z, w, h, text, sub, yaw = 0, o) { return this.hang(plaque(w, h, text, sub, o), x, y, z, yaw); }
  finish() {
    const color = new T.Color();
    for (const [key, parts] of this.batches) {
      const [shape, look] = key.split('|'), material = this.looks[look], mesh = new T.InstancedMesh(shapes[shape](), material, parts.length); mesh.name = 'bank ' + key;
      parts.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, color.setHex(c)); });
      mesh.receiveShadow = look !== 'glass' && look !== 'glow'; mesh.castShadow = mesh.receiveShadow && shape !== 'box'; mesh.computeBoundingSphere(); this.root.add(mesh);
    }
    this.batches.clear(); return this.root;
  }
}
