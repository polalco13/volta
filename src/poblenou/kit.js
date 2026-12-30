import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { aloof } from '../land.js';

const shapes = {
  box: () => new T.BoxGeometry(),
  pad: () => new RoundedBoxGeometry(1, 1, 1, 1, .14),
  drum: () => new T.CylinderGeometry(.5, .5, 1, 12),
  leaf: () => new T.IcosahedronGeometry(.5, 0),
  shade: () => new T.PlaneGeometry().rotateX(-Math.PI / 2),
};

function contact() {
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const r = Math.hypot(i % 64 - 31.5, (i >> 6) - 31.5) / 32;
    pixels[i * 4 + 1] = Math.round(255 * Math.max(0, 1 - r * r) ** 2);
  }
  const map = new T.DataTexture(pixels, 64, 64);
  map.needsUpdate = true;
  return map;
}

export function lettering(text, ink, background, aspect) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1024, Math.round(144 * aspect));
  canvas.height = 144;
  const g = canvas.getContext('2d');
  if (background) {
    g.fillStyle = background;
    g.fillRect(0, 0, canvas.width, 144);
  }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 88px system-ui, sans-serif';
  const scale = Math.min(1, canvas.width * .9 / g.measureText(text).width);
  g.font = `bold ${Math.floor(88 * scale)}px system-ui, sans-serif`;
  g.fillText(text, canvas.width / 2, 70);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export class Kit {
  constructor(floors) {
    this.floors = floors;
    this.root = new T.Group();
    this.seats = [];
    this.batches = new Map();
    this.labels = new Map();
    this.frame = new T.Matrix4();
    this.turn = 0;
  }

  /** Build in a temporary local frame. Positive yaw turns from −z towards +x, as on foot. */
  at(x, z, yaw, build) {
    const previous = this.frame;
    this.frame = previous.clone().multiply(new T.Matrix4().makeRotationY(-yaw).setPosition(x, 0, z));
    this.turn += yaw;
    build();
    this.turn -= yaw;
    this.frame = previous;
  }

  point(x, z) {
    const p = new T.Vector3(x, 0, z).applyMatrix4(this.frame);
    return [p.x, p.z];
  }

  block(x, z, w, d, h) {
    if (!this.floors) return;
    const ring = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => this.point(x + i*w/2, z + j*d/2));
    ring.forEach((p,i) => this.floors.wall(p, ring[(i+1)%4], 0, h));
  }

  seat(x, z, high, name) {
    if (!this.floors) return;
    const [a, b] = this.floors.out(...this.point(x, z));
    this.seats.push({ x: a, z: b, high, name, yaw: this.turn });
  }

  box(x, y, z, w, h, d, color, shape = 'box', yaw = 0, tilt = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, -yaw, tilt, 'YXZ'));
    m.scale(new T.Vector3(w, h, d)).setPosition(x, y, z).premultiply(this.frame);
    if (!this.batches.has(shape)) this.batches.set(shape, []);
    this.batches.get(shape).push([m, color]);
  }

  rod([x,y,z], [u,v,w], diameter, colour) {
    const yaw = Math.atan2(w-z,u-x), tilt = Math.atan2(v-y,Math.hypot(u-x,w-z));
    this.box((x+u)/2,(y+v)/2,(z+w)/2,diameter,Math.hypot(u-x,v-y,w-z),diameter,colour,'drum',yaw,tilt-Math.PI/2);
  }

  shade(x, z, w, d) { this.box(x, .009, z, w, 1, d, 0x251712, 'shade'); }

  /** The face looks towards local +z. Identical signs on this floor share a texture. */
  sign(text, x, y, z, w, h, ink = '#fff', background = '#173631') {
    const id = [text, ink, background, w/h].join('|');
    if (!this.labels.has(id)) this.labels.set(id, aloof(new T.MeshBasicMaterial({ map: lettering(text, ink, background, w/h), alphaTest:background ? 0 : .42 })));
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), this.labels.get(id));
    mesh.position.set(x, y, z);
    mesh.applyMatrix4(this.frame);
    this.root.add(mesh);
  }

  finish() {
    for (const [kind, parts] of this.batches) {
      const custom = typeof kind === 'function' && kind();
      let material;
      if (custom) material = custom.material;
      else if (kind === 'glass') material = new T.MeshStandardMaterial({ transparent: true, opacity: .16, roughness: .18, depthWrite: false });
      else if (kind === 'light') material = new T.MeshBasicMaterial();
      else if (kind === 'shade') {
        material = new T.MeshBasicMaterial({ transparent: true, opacity: .45, depthWrite: false, alphaMap: contact() });
      } else material = new T.MeshStandardMaterial({ roughness: .78 });
      const geometry = custom ? custom.geometry : (shapes[kind] ?? shapes.box)();
      const mesh = new T.InstancedMesh(geometry, aloof(material), parts.length);
      mesh.name = 'Poblenou · ' + (custom ? kind.name : kind);
      parts.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, new T.Color(color)); });
      mesh.receiveShadow = !material.transparent;
      mesh.castShadow = custom ? custom.shadow !== false : ['pad','leaf','drum','furniture'].includes(kind);
      this.root.add(mesh);
    }
    this.batches.clear();
    return this.root;
  }
}

export function dispose(root) {
  const materials = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    materials.add(o.material);
  });
  for (const m of materials) {
    m.map?.dispose();
    m.aoMap?.dispose();
    m.alphaMap?.dispose();
    m.dispose();
  }
  root.removeFromParent();
}
