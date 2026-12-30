// Gathers many small shapes and gives back one mesh for each material.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { baseDepth } from '../land.js';

const box = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  flat = new T.PlaneGeometry().rotateX(-Math.PI / 2),
  round = new T.CylinderGeometry(1, 1, 1, 20),
  thin = new T.CylinderGeometry(1, 1, 1, 8),
  globe = new T.SphereGeometry(1, 16, 10),
  bead = new T.IcosahedronGeometry(1, 0),
  one = new T.Vector3(1, 1, 1),
  colour = new T.Color(),
  place = new T.Matrix4(),
  turn = new T.Quaternion(),
  angles = new T.Euler(),
  at = new T.Vector3(),
  size = new T.Vector3();
/** Pictures that come with their own corners; all others are laid on in metres. */
const OWN = new Set(['picture', 'shade', 'pool', 'hall', 'sign']);

export class Build {
  constructor() {
    this.parts = new Map();
    this.seats = [];
    this.frame = new T.Matrix4();
    this.yaw = 0;
  }
  /** Whatever make() adds stands at x, y, z and is turned by yaw, counter-clockwise from above. */
  at(x, y, z, yaw, make) {
    const { frame, yaw: was } = this;
    this.frame = frame.clone().multiply(place.compose(at.set(x, y, z), turn.setFromEuler(angles.set(0, yaw, 0)), one));
    this.yaw = was + yaw;
    make();
    this.frame = frame;
    this.yaw = was;
  }
  /** Somebody can sit here; she looks along +z of the piece. high: metres from the floor to the cushion. */
  seat(name, x, high, z) {
    at.set(x, 0, z).applyMatrix4(this.frame);
    this.seats.push({ name, x: at.x, y: at.y, z: at.z, high, face: Math.PI - this.yaw });
  }

  /** shape: size, or null; tilt about x, then turned about y. */
  put(g, mat, ink, x, y, z, scale = [1, 1, 1], tilt = 0, yaw = 0) {
    let q = this.parts.get(mat);
    if (!q) this.parts.set(mat, (q = { p: [], n: [], uv: [], c: [], ix: [] }));
    angles.set(tilt, yaw, 0, 'YXZ');
    const own = new T.Matrix4().compose(at.set(x, y, z), turn.setFromEuler(angles), size.set(...scale)),
      all = own.clone().premultiply(this.frame),
      nm = new T.Matrix3().getNormalMatrix(all),
      { position: P, normal: N, uv: V } = g.attributes,
      v = new T.Vector3(),
      n = new T.Vector3(),
      from = q.p.length / 3,
      ownPicture = OWN.has(mat);
    colour.set(ink);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      n.fromBufferAttribute(N, i);
      if (ownPicture) q.uv.push(V.getX(i), V.getY(i));
      else {
        // in metres on the side of the box that this corner belongs to, the longer way of the piece along u
        const a = Math.abs(n.x),
          b = Math.abs(n.y),
          px = v.x * scale[0],
          py = v.y * scale[1],
          pz = v.z * scale[2],
          [e, f] = b >= a && b >= Math.abs(n.z) ? [px, pz] : a > Math.abs(n.z) ? [pz, py] : [px, py],
          along = b >= a ? scale[0] >= scale[2] : Math.max(scale[0], scale[2]) >= scale[1];
        if (g === round || g === thin || g === globe || !along) q.uv.push(f + x, e + z);
        else q.uv.push(e + x, f + z + y);
      }
      v.applyMatrix4(all);
      n.applyMatrix3(nm).normalize();
      q.p.push(v.x, v.y, v.z);
      q.n.push(n.x, n.y, n.z);
      q.c.push(colour.r, colour.g, colour.b);
    }
    if (g.index) for (const i of g.index.array) q.ix.push(from + i);
    else for (let i = 0; i < P.count; i++) q.ix.push(from + i);
    return this;
  }
  box(mat, ink, x, y, z, w, h, d, yaw = 0, tilt = 0) {
    return this.put(box, mat, ink, x, y, z, [w, h, d], tilt, yaw);
  }
  /** A box between two corners. */
  slab(mat, ink, x0, y0, z0, x1, y1, z1) {
    return this.box(mat, ink, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  }
  /** A box with rounded edges: cushions, table tops. */
  soft(mat, ink, x, y, z, w, h, d, r = 0.04, tilt = 0) {
    const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
    return this.put(g, mat, ink, x, y, z, undefined, tilt);
  }
  drum(mat, ink, x, y, z, r, h) {
    return this.put(r < 0.05 ? thin : round, mat, ink, x, y, z, [r, h, r]);
  }
  ball(mat, ink, x, y, z, rx, ry = rx, rz = rx) {
    return this.put(rx < 0.04 ? bead : globe, mat, ink, x, y, z, [rx, ry, rz]);
  }
  /** One flat picture: lying, or upright and looking along +z. */
  sheet(mat, ink, x, y, z, w, h, upright = false, yaw = 0) {
    return upright ? this.put(plane, mat, ink, x, y, z, [w, h, 1], 0, yaw) : this.put(flat, mat, ink, x, y, z, [w, 1, h], 0, yaw);
  }
  /** The soft dark a piece of furniture leaves on the floor. */
  shade(x, z, w, d, y = 0.012) {
    return this.sheet('shade', 0xffffff, x, y, z, w, d);
  }
  tube(mat, ink, points, r) {
    const way = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return this.put(new T.TubeGeometry(way, points.length * 5, r, 6), mat, ink, 0, 0, 0);
  }
  /** profile: [radius, height] from the bottom up. */
  lathe(mat, ink, profile, x, y, z) {
    return this.put(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 20), mat, ink, x, y, z);
  }

  /** finishes.get(name) gives a material. */
  finish(finishes, name) {
    const root = new T.Group();
    root.name = name;
    for (const [mat, q] of this.parts) {
      const g = new T.BufferGeometry();
      for (const [k, list, n] of [['position', q.p, 3], ['normal', q.n, 3], ['uv', q.uv, 2], ['color', q.c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(list, n));
      g.setIndex(q.ix);
      const material = finishes.get(mat),
        mesh = new T.Mesh(g, material),
        { shadow = true, order = 0 } = material.userData;
      mesh.name = `${name} · ${mat}`;
      mesh.castShadow = shadow;
      mesh.receiveShadow = !material.isMeshBasicMaterial;
      if (shadow) mesh.customDepthMaterial = baseDepth();
      mesh.renderOrder = order;
      root.add(mesh);
    }
    this.parts.clear();
    return root;
  }
}
