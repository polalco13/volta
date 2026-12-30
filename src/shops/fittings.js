// The furniture of the shops: shelves, fridges, crates and counters, each filled as it is built. Every handful of one product is a slot that she can take from.
import * as THREE from 'three';
import { Kit } from '../poblenou/kit.js';
import { aloof } from '../land.js';

export const C = { dark: 0x272f33, steel: 0xa2a9a9, cream: 0xe9e6da, white: 0xf4f2ea, wood: 0xb58251, pale: 0xd8b98a, red: 0xb3171f, green: 0x17604a };
const BAY = .8, PULL = .11, half = Math.PI / 2;
const mix = (a, i) => a[((i % a.length) + a.length) % a.length];

export class Fittings extends Kit {
  constructor(floors, print, goods) {
    super(floors);
    this.print = print;
    this.goods = goods;
    this.slots = [];
    this.balls = [];
    this.loaves = [];
  }
  /** A sign with a back; it looks towards +z. */
  board(text, x, y, z, w, h, back = '#17604a', ink = '#fff') {
    this.box(x, y, z - .03, w + .05, h + .05, .05, C.dark);
    this.print.put(this.frame, this.print.label(text, back, ink, Math.min(820, Math.round(60 * w / h))), x, y, z, w, h);
  }
  slot(item, x, y, z, w, h, up = false) {
    const m = this.frame.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), p = new THREE.Vector3().setFromMatrixPosition(m), n = up ? new THREE.Vector3() : new THREE.Vector3(0, 0, 1).transformDirection(this.frame);
    if (up) m.multiply(new THREE.Matrix4().makeRotationX(-half));
    const s = { item, x: p.x, y: p.y, z: p.z, nx: n.x, nz: n.z, m, w, h, up, faces: [], gone: [] };
    this.slots.push(s);
    return s;
  }

  /** One row of packs from a to b along x, their fronts at z, standing on y. Every bay another product. */
  row(ids, a, b, y, z, first = 0, tag = .067) {
    const bays = Math.max(1, Math.round((b - a) / BAY)), bay = (b - a) / bays, { print } = this;
    for (let i = 0; i < bays; i++) {
      const q = this.goods[mix(ids, first + i)], mid = a + (i + .5) * bay;
      print.put(this.frame, print.tag(q), mid, y - .03, z + tag, .115, .047);
      if (q.shape === 'loaf') {
        this.lie(q, mid, bay, y, z);
        continue;
      }
      const n = Math.max(1, Math.floor((bay - .05) / (q.w + .012))), pitch = (bay - .05) / n, slot = this.slot(q, mid, y + q.h / 2 + .02, z + .012, bay - .03, q.h + .02);
      for (let j = 0; j < n; j++) {
        const x = mid + (j - (n - 1) / 2) * pitch, pale = (first + i + (j >= n / 2 ? 1 : 0)) & 1, body = pale ? 0xefe4c8 : q.color, solid = [], r = q.w / 2;
        const part = (...o) => {
          const shape = o[7] ?? 'box';
          solid.push([shape, this.batches.get(shape)?.length ?? 0]);
          this.box(...o);
        };
        let quad;
        if (q.shape === 'pack') {
          part(x, y + q.h / 2, z - q.d / 2, q.w, q.h, q.d, body);
          this.box(x, y + q.h / 2, z - q.d * 1.55, q.w * .98, q.h * .985, q.d, body); // the next one waits behind it
          quad = print.put(this.frame, print.face(q, pale), x, y + q.h / 2, z + .0025, q.w * .985, q.h * .985);
        } else {
          const bottle = q.shape === 'bottle', tall = q.h * (bottle ? .76 : .9), cap = q.w * (bottle ? .42 : 1.03);
          part(x, y + tall / 2, z - r, q.w, tall, q.w, body, 'drum');
          if (bottle) {
            part(x, y + q.h * .84, z - r, q.w * .58, q.h * .18, q.w * .58, body, 'drum');
            this.box(x, y + tall / 2, z - q.w * 1.62, q.w * .96, tall, q.w * .96, body, 'drum');
          }
          part(x, y + q.h * .955, z - r, cap, q.h * .09, cap, bottle ? 0xf0ece6 : 0xb9bcbc, 'drum');
          quad = print.put(this.frame, print.face(q, pale), x, y + tall * .5, z + .003, q.w * 1.12, tall * .8, r + .003);
        }
        slot.faces.push({ solid, quad, pale });
      }
    }
  }
  /** Loaves side by side in two layers, their ends to the front. */
  lie(q, x, bay, y, z) {
    const slot = this.slot(q, x, y + .09, z + .02, bay - .03, .16), n = Math.floor(bay / .092);
    for (let j = 0; j < 2 * n - 1; j++) {
      const up = j >= n, across = up ? j - n - (n - 2) / 2 : j - (n - 1) / 2;
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(half, 0, (j * 7 % 5 - 2) * .03)).setPosition(x + across * .092, y + (up ? .085 : .035), z - .43 - (j * 3 % 4) * .012).premultiply(this.frame);
      slot.faces.unshift({ loaf: this.loaves.length }); // from the top
      this.loaves.push([m]);
    }
  }

  /** Open shelving, its front at z = 0, facing +z. lists: the products of each shelf, from below. */
  shelf(w, depth, height, lists, { back = C.cream, trim = C.green, base = .16 } = {}) {
    const pitch = (height - base - .06) / lists.length;
    this.box(0, height / 2, -depth + .02, w, height, .04, back);
    this.box(0, base / 2, -depth / 2 - .02, w, base, depth - .04, C.dark);
    for (const s of [-1, 1]) this.box(s * (w / 2 - .015), height / 2, -depth / 2, .03, height, depth, back);
    lists.forEach((ids, i) => {
      const y = base + i * pitch;
      this.box(0, y - .012, -depth / 2 + .01, w - .06, .024, depth, C.white);
      this.box(0, y - .03, .022, w - .06, .056, .014, trim);
      this.row(ids, -w / 2 + .05, w / 2 - .05, y, -.035, i * 3);
    });
  }
  /** Two shelves back to back; its length runs along z. */
  island(x, z, length, width, height, left, right, trim) {
    for (const [s, lists] of [[-1, left], [1, right]]) this.at(x + s * width / 2, z, -s * half, () => this.shelf(length, width / 2, height, lists, { trim }));
    for (const s of [-1, 1]) this.box(x, height / 2, z + s * (length / 2 + .015), width + .02, height + .02, .03, trim);
    this.shade(x, z, width * 1.9, length * 1.16);
    this.block(x, z, width, length + .06, height);
  }

  /** Cold cupboards with glass doors side by side, fronts at z = 0. lists: for each shelf from below, one product a door. */
  fridge(doors, wide, lists, back = '#1f5d86') {
    const w = doors.length * wide, h = 2.12, depth = .68, level = i => .24 + i * (h - .26) / lists.length;
    this.box(0, h / 2, -depth, w, h, .05, 0xdfe8ea);
    this.box(0, .1, -depth / 2, w, .2, depth, C.dark);
    this.box(0, h + .17, -depth / 2, w, .38, depth + .04, C.dark);
    for (const s of [-1, 1]) this.box(s * w / 2, h / 2, -depth / 2, .05, h, depth, C.dark);
    lists.forEach((_, i) => {
      this.box(0, level(i) - .012, -depth / 2, w - .06, .02, depth - .1, 0xd3dcde);
      this.box(0, level(i) - .032, -.1, w - .06, .05, .012, C.white);
    });
    doors.forEach((text, i) => {
      const x = (i + .5) * wide - w / 2;
      lists.forEach((ids, j) => this.row([mix(ids, i)], x - wide / 2 + .06, x + wide / 2 - .06, level(j), -.13, 0, .042));
      this.board(text, x, h + .17, .055, wide - .12, .24, back);
      this.box(x, h / 2 + .1, .01, wide - .05, h - .2, .016, 0xbfe0e6, 'glass');
      for (const s of [-1, 1]) this.box(x + s * (wide / 2 - .02), h / 2 + .1, .012, .036, h - .2, .04, C.steel);
      for (const y of [.215, h - .015]) this.box(x, y, .012, wide - .02, .03, .04, C.steel);
      this.box(x + wide / 2 - .1, 1.12, .05, .022, .52, .03, C.dark, 'pad');
      this.box(x - wide / 2 + .06, h / 2, -.06, .018, h - .3, .02, 0xf4fbff, 'light');
    });
    this.shade(0, .1, w * 1.05, 1.5);
    this.block(0, -depth / 2 + .02, w, depth + .06, h);
  }

  /** A crate of fruit, .56 by .38, its rim at y; its little sign looks towards +z. */
  crate(id, x, y, z) {
    const q = this.goods[id], w = .56, d = .38, slot = this.slot(q, x, y + .035, z, w + .02, d + .02, true);
    this.box(x, y - .13, z, w - .02, .02, d - .02, C.pale);
    for (const s of [-1, 1]) {
      this.box(x, y - .07, z + s * d / 2, w, .13, .014, C.pale);
      this.box(x + s * w / 2, y - .07, z, .014, .13, d, C.pale);
    }
    this.box(x, y - .06, z, w - .03, .06, d - .03, new THREE.Color(q.color).multiplyScalar(.45).getHex());
    const nx = Math.floor((w - .02) / (q.w * 1.02)), nz = Math.floor((d - .02) / (q.d * 1.02));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const k = i * 7 + j * 13, m = new THREE.Matrix4().makeRotationY(k);
      m.scale(new THREE.Vector3(q.w, q.h, q.d)).setPosition(x + (i - (nx - 1) / 2) * (w - .03) / nx, y - .005 + (k % 5) * .006, z + (j - (nz - 1) / 2) * (d - .03) / nz).premultiply(this.frame);
      slot.faces.push({ ball: this.balls.length });
      this.balls.push([m, new THREE.Color(q.color).multiplyScalar(.82 + (k % 7) * .05)]);
    }
    this.box(x, y + .06, z - d / 2 - .012, .008, .2, .008, C.steel);
    this.print.put(this.frame, this.print.label(q.word, '#fffdf0', '#1c3b2c', 230), x, y + .2, z - d / 2 - .006, .27, .07);
    this.print.put(this.frame, this.print.tag(q), x, y + .125, z - d / 2 - .006, .18, .072);
  }
  /** A stand of crates, cols × rows, stepping up to the back. */
  stand(ids, cols, rows, step = .13) {
    const w = cols * .6, d = rows * .44;
    for (let j = 0; j < rows; j++) {
      const y = .78 + (rows - 1 - j) * step, z = (j - (rows - 1) / 2) * .44;
      this.box(0, y / 2 - .08, z, w, y - .16, .43, j === rows - 1 ? C.wood : 0x8e6238);
      for (let i = 0; i < cols; i++) this.crate(mix(ids, i + j * cols), (i - (cols - 1) / 2) * .6, y, z);
    }
    this.shade(0, 0, w * 1.3, d * 1.6);
    this.block(0, 0, w, d, 1);
  }
  /** A round basket of loaves. */
  bread(x, z) {
    const q = this.goods.bread, slot = this.slot(q, x, .92, z, .5, .5, true);
    this.box(x, .31, z, .46, .62, .46, 0xa8733c, 'drum');
    for (const y of [.2, .4, .61]) this.box(x, y, z, .49, .03, .49, 0x7d5128, 'drum');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = .055 * Math.sqrt(i), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.16 * Math.sin(a), a, -.16 * Math.cos(a))).setPosition(x + r * Math.cos(a), .4 + (i % 3) * .03, z + r * Math.sin(a)).premultiply(this.frame);
      slot.faces.push({ loaf: this.loaves.length });
      this.loaves.push([m]);
    }
    this.print.put(this.frame, this.print.tag(q), x, .5, z + .245, .2, .08, .245);
    this.shade(x, z, .9, .9);
    this.block(x, z, .44, .44, .9);
  }
  /** Red baskets, one in the other. */
  stack(x, z, n) {
    for (let i = 0; i < n; i++) {
      const y = .1 + i * .075;
      this.box(x, y, z, .4, .17, .29, i % 2 ? 0xa9141c : C.red, 'pad');
      this.box(x, y + .085, z, .44, .02, .33, C.red);
    }
    this.box(x, .1 + n * .075, z, .36, .02, .25, 0x4d0a0e);
    this.shade(x, z, .8, .7);
    this.block(x, z, .42, .32, .6);
  }

  finish() {
    const root = super.finish(), find = n => root.children.find(o => o.name.endsWith('· ' + n));
    this.parts = { box: find('box'), drum: find('drum') };
    if (this.parts.drum) this.parts.drum.castShadow = false; // hundreds of tins
    const many = (g, material, list) => {
      const m = new THREE.InstancedMesh(g, material, list.length);
      list.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        if (color) m.setColorAt(i, color);
      });
      m.receiveShadow = true;
      root.add(m);
      return m;
    };
    if (this.balls.length) this.parts.ball = many(new THREE.SphereGeometry(.5, 9, 6), aloof(new THREE.MeshStandardMaterial({ roughness: .5 })), this.balls);
    if (this.loaves.length) this.parts.loaf = many(this.print.piece(this.goods.bread), this.print.standing, this.loaves);
    root.add(this.parts.print = this.print.finish());
    for (const o of root.children) o.name = 'shop · ' + (o.name.split('· ')[1] ?? 'part');
    return root;
  }

  /** The front one leaves its place: fruit is gone, of a row of packs the next one shows, a hand further back. */
  take(slot) {
    const face = slot.faces.find(q => !slot.gone.includes(q)) ?? slot.faces[0];
    slot.gone.push(face);
    this.move(slot, face, -1);
    return { item: slot.item, pale: face.pale };
  }
  back(slot) {
    const face = slot.gone.pop();
    if (face) this.move(slot, face, 1);
  }
  move(slot, face, way) {
    const m = new THREE.Matrix4(), dx = way * slot.nx * PULL, dz = way * slot.nz * PULL, { print } = this.parts;
    for (const [name, list] of [['ball', this.balls], ['loaf', this.loaves]]) if (face[name] !== undefined) {
      const mesh = this.parts[name];
      mesh.setMatrixAt(face[name], way < 0 ? m.makeScale(0, 0, 0) : list[face[name]][0]);
      mesh.instanceMatrix.needsUpdate = true;
      return;
    }
    for (const [shape, i] of face.solid) {
      const mesh = this.parts[shape];
      mesh.getMatrixAt(i, m);
      m.elements[12] += dx;
      m.elements[14] += dz;
      mesh.setMatrixAt(i, m);
      mesh.instanceMatrix.needsUpdate = true;
    }
    const p = print.geometry.attributes.position;
    for (let i = face.quad[0]; i < face.quad[1]; i++) p.setXYZ(i, p.getX(i) + dx, p.getY(i), p.getZ(i) + dz);
    p.needsUpdate = true;
  }
}
