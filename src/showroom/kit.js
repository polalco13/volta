import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FONT } from '../kit.js';

/** Pieces by material, joined into one mesh each at the end. */
export class Pieces {
  parts = new Map();
  add(mat, g) { const q = g.index ? g.toNonIndexed() : g; if (this.parts.has(mat)) this.parts.get(mat).push(q); else this.parts.set(mat, [q]); }
  /** A box of lx by ly by lz with its foot at y; tile: metres after which the picture repeats. */
  box(mat, x, y, z, lx, ly, lz, tile = 0) {
    const g = new THREE.BoxGeometry(lx, ly, lz);
    if (tile) { const uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.abs(n.getX(i)) > .5 ? lz : lx) / tile, uv.getY(i) * (Math.abs(n.getY(i)) > .5 ? lz : ly) / tile); }
    this.add(mat, g.translate(x, y + ly / 2, z));
  }
  meshes() {
    return [...this.parts].map(([mat, list]) => { const m = new THREE.Mesh(mergeGeometries(list), mat); for (const g of list) g.dispose(); m.castShadow = !mat.transparent && !mat.isMeshBasicMaterial; m.receiveShadow = true; return m; });
  }
}

export function painted(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const font = (c, size, weight = 700) => { c.font = `${weight} ${size}px ${FONT}`; };

/** The house's own badge: the eight sides of an Eixample block, with a wheel inside. */
export function badge(c, x, y, r) {
  c.lineWidth = r * .16; c.beginPath();
  for (let i = 0; i < 8; i++) c.lineTo(x + r * Math.cos((i + .5) * Math.PI / 4), y + r * Math.sin((i + .5) * Math.PI / 4));
  c.closePath(); c.stroke(); c.beginPath(); c.arc(x, y, r * .46, 0, Math.PI * 2); c.stroke();
}

const VERT = 'varying vec3 q; void main() { q = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }';
const FRAG = 'varying vec3 q; uniform vec3 c, e; void main() { gl_FragColor = vec4(c, 1. / distance(q, e)); }';
/**
 * How the hall looks from its middle, for whatever shines in it: a box with lamps in the ceiling, drawn once. Alpha is one over the distance, as src/drive/reflect.js wants it.
 * Returns { cube, soft, dispose }: the sharp picture for the cars and a filtered one for everything else.
 */
export function roomLight(renderer, { x, y, z, yaw, half, high, deep, strips }) {
  const scene = new THREE.Scene(), eye = new THREE.Vector3(x, y, z), made = [], room = new THREE.Group(); room.position.set(x, 0, z); room.rotation.y = yaw; scene.add(room);
  const mat = (hex, k) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, toneMapped: false, uniforms: { c: { value: new THREE.Color(hex).multiplyScalar(k) }, e: { value: eye } } }); made.push(m); return m; };
  const face = (w, h, m, place) => { const g = new THREE.PlaneGeometry(w, h), o = new THREE.Mesh(g, m); place(o); o.frustumCulled = false; room.add(o); made.push(g); };
  const foot = y - 1.5, top = foot + high, mid = foot + high / 2, wall = mat('#d8d3c8', .55);
  face(2 * half, deep, mat('#8f8c86', .3), o => { o.rotation.x = Math.PI / 2; o.position.y = foot; });
  face(2 * half, deep, mat('#efece4', .62), o => { o.rotation.x = Math.PI / 2; o.position.y = top; });
  for (const s of [-1, 1]) face(deep, high, wall, o => { o.rotation.y = Math.PI / 2; o.position.set(s * half, mid, 0); });
  face(2 * half, high, mat('#7a5334', .4), o => o.position.set(0, mid, -deep / 2));
  face(2 * half, high, mat('#cfdcea', 1), o => o.position.set(0, mid, deep / 2));
  for (const u of strips) face(.5, deep - 3, mat('#fff6ea', 9), o => { o.rotation.x = Math.PI / 2; o.position.set(u, top - .05, 0); });
  const cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const cam = new THREE.CubeCamera(.1, 100, cube); cam.position.copy(eye); cam.update(renderer, scene);
  const filter = new THREE.PMREMGenerator(renderer), soft = filter.fromCubemap(cube.texture); filter.dispose();
  for (const q of made) q.dispose();
  return { cube: cube.texture, soft: soft.texture, dispose() { cube.dispose(); soft.dispose(); } };
}
