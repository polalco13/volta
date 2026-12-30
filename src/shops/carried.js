// What she holds: the red basket on the way through the shop, the scene at the till, and the paper bag on the way home.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RELAX, FIST, mixGrip } from '../hero/body.js';
import { handling } from '../play/moves.js';
import { aloof } from '../land.js';

const S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, GRIP = mixGrip(RELAX, FIST, .72);
const RIM = .4, DEEP = .19; // from the hand down to the rim of the basket, and its own height

function shell(list, material) {
  const m = new THREE.Mesh(mergeGeometries(list.map(q => q.index ? q.toNonIndexed() : q)), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Hangs from its handle at the origin. Its long side points ahead. */
function basket() {
  const parts = [], bar = (x, y, z, w, h, d) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y - RIM, z));
  bar(0, -DEEP, 0, .25, .012, .37);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      bar(s * (.128 + i * .004), -.165 + i * .046, 0, .01, .026, .385 + i * .008);
      bar(0, -.165 + i * .046, s * (.19 + i * .004), .262 + i * .008, .026, .01);
    }
    for (let i = 0; i < 6; i++) bar(s * .134, -.095, -.17 + i * .068, .012, .19, .012);
    bar(s * .145, 0, 0, .022, .02, .425);
    bar(0, 0, s * .204, .3, .02, .022);
  }
  const arc = new THREE.CatmullRomCurve3([[-.145, 0, 0], [-.14, .22, 0], [-.07, .375, 0], [0, .4, 0], [.07, .375, 0], [.14, .22, 0], [.145, 0, 0]].map(([x, y, z]) => new THREE.Vector3(x, y - RIM, z)));
  parts.push(new THREE.TubeGeometry(arc, 24, .008, 6));
  return shell(parts, new THREE.MeshStandardMaterial({ color: 0xb3171f, roughness: .45 }));
}

function kraft(title, line) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 416;
  const g = c.getContext('2d'), shade = g.createLinearGradient(0, 0, 512, 0);
  for (const [x, color] of [[0, '#a87849'], [.065, '#d7ad78'], [.46, '#e1bd89'], [.92, '#cea36b'], [1, '#a2764a']]) shade.addColorStop(x, color);
  g.fillStyle = shade;
  g.fillRect(0, 0, 512, 416);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i & 1 ? '#4624001c' : '#fff6db28';
    g.fillRect(i * 197 % 512, i * 83 % 416, 1 + i % 3, 1.3);
  }
  g.fillStyle = '#123e33';
  g.beginPath();
  g.roundRect(56, 135, 400, 128, 12);
  g.fill();
  g.textAlign = 'center';
  g.fillStyle = '#ffe2a1';
  g.font = '900 60px Arial, sans-serif';
  g.fillText(title, 256, 206, 370);
  g.font = 'bold 25px Arial, sans-serif';
  g.fillText(line, 256, 245, 370);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
/** .32 × .17 at the foot, .27 high, hanging from its cords at the origin. */
function paperBag(print, { title, line }, goods, packs = print.carried) {
  const root = new THREE.Group(), top = -.13, foot = -.4, wide = .16, deep = .084;
  const paper = new THREE.MeshStandardMaterial({ map: kraft(title, line), roughness: .95, side: THREE.DoubleSide }), plain = new THREE.MeshStandardMaterial({ color: 0xc79a62, roughness: .95, side: THREE.DoubleSide });
  const sheet = (nx, ny, place) => { // drawn in at the top, where the cords pull
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i) + .5;
      p.setXYZ(i, ...place(p.getX(i) * 2, h, lerp(foot, top, h)));
    }
    g.computeVertexNormals();
    return g;
  };
  const thick = h => deep - .022 * h * h, across = h => wide * (1 - .05 * h);
  const fronts = [1, -1].map(s => shell([sheet(8, 6, (u, h, y) => [u * across(h) * s, y, s * (thick(h) + .004 * Math.sin(h * 9 + u * 3) * (1 - u * u))])], paper));
  const sides = [1, -1].map(s => sheet(2, 6, (u, h, y) => [s * (across(h) - (1 - Math.abs(u)) * .035 * h), y, -s * u * thick(h)]));
  const cords = [1, -1].map(s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.073, top - .02, s * .064], [-.066, top + .07, s * .04], [0, 0, s * .008], [.066, top + .07, s * .04], [.073, top - .02, s * .064]].map(q => new THREE.Vector3(...q))), 20, .0045, 6));
  root.add(...fronts, shell([...sides, new THREE.PlaneGeometry(wide * 2, deep * 2).rotateX(-Math.PI / 2).translate(0, foot + .002, 0)], plain), shell(cords, new THREE.MeshStandardMaterial({ color: 0x154738, roughness: .9 })));
  const heads = [...goods].sort((a, b) => b.h - a.h).slice(0, 4).map((q, i) => print.piece(q, i & 1).translate([-.09, .06, -.02, .1][i], Math.max(foot + .01, top + .07 - q.h), [.02, -.02, -.035, .025][i]));
  if (heads.length) root.add(shell(heads, packs));
  return root;
}

function drop(o) {
  o?.traverse(m => {
    if (!m.isMesh) return;
    m.geometry.dispose();
    if (m.material.userData.shared) return;
    m.material.map?.dispose();
    m.material.dispose();
  });
  o?.removeFromParent();
}

export class Carried {
  LONG = 1.15;
  constructor(hero, print, name) {
    this.hero = hero;
    this.print = print;
    this.name = name;
    this.hand = 'L';
    this.thing = basket();
    this.goods = [];
    this.swing = 0;
    this.p = new THREE.Vector3();
    this.q = new THREE.Vector3();
    hero.root.add(this.thing);
  }
  mesh(q, pale, material = this.print.carried) { return shell([this.print.piece(q, pale)], material); }

  /** Everything in the basket is one mesh, made anew when something is added. */
  fill(cart) {
    this.goods = [...cart];
    drop(this.load);
    this.load = null;
    if (!cart.length) return;
    const parts = cart.map((q, i) => {
      const lies = q.h > .2, bread = q.shape === 'loaf', col = i % 3 - 1, row = Math.floor(i / 3) % 2, layer = Math.floor(i / 6), g = this.print.piece(q, i & 1);
      if (lies) g.translate(0, -q.h / 2, 0).rotateX(bread ? -.95 : .16 - Math.PI / 2).translate(0, bread ? .16 : q.d / 2 + .01, 0);
      return g.rotateY((i * .7) % .5 - .2).translate(col * .078, layer * .085 - DEEP - RIM + .012, (row - .5) * (lies ? .05 : .17));
    });
    this.load = shell(parts, this.print.carried);
    this.thing.add(this.load);
  }

  /** From the shelf into the basket. piece: { item, pale, at: [x, y, z] in the world, y true } */
  reach(f, { item, pale, at }) {
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = at[0] - f.pos.x, dz = at[2] - f.pos.z, near = Math.min(1, .6 / Math.max(.01, Math.hypot(dx, dz)));
    const to = new THREE.Vector3(Math.max(-.12, (dx * c + dz * s) * near), at[1] - f.y, (dz * c - dx * s) * near);
    const low = Math.max(0, Math.min(1, (.95 - to.y) / .75)), home = new THREE.Vector3(-.13, .78, -.3), hand = new THREE.Vector3(), thing = this.moving = this.mesh(item, pale);
    thing.visible = false;
    this.hero.root.add(thing);
    return {
      pose: t => {
        const out = S(t, .05, .4), into = S(t, .52, .95), k = out * (1 - S(t, .95, this.LONG));
        hand.lerpVectors(to, home, into);
        const pose = handling(f.t, low * out * (1 - into), null, hand.toArray(), Math.max(k, .001));
        thing.visible = t > .38 && t < .98;
        thing.position.copy(pose.handR.p);
        thing.position.y -= item.h * .55;
        thing.position.z -= .06;
        return pose;
      },
      end: () => { drop(thing); if (this.moving === thing) this.moving = null; },
    };
  }

  /** The things go over the counter one by one, then into the bag. */
  till(room, cart, sound) {
    const shown = cart.slice(0, 7), each = .42, scan = .7 + shown.length * each, long = scan + 2.3, root = this.moving = new THREE.Group(), { belt } = room.till, packs = this.print.standing;
    drop(this.load);
    this.load = null;
    this.thing.visible = false;
    const meshes = shown.map((q, i) => {
      const m = this.mesh(q, i & 1, packs);
      if (q.shape === 'loaf') m.geometry.translate(0, -q.h / 2, 0).rotateZ(Math.PI / 2).translate(0, q.w / 2, 0); // bread lies on the belt
      return m;
    });
    const bag = paperBag(this.print, this.name, cart, packs);
    bag.traverse(o => { if (o.isMesh && o.material !== packs) aloof(o.material); }); // it stands in the room, not on her: true heights
    bag.position.set(...belt.bag);
    bag.position.y += .4;
    bag.rotation.y = belt.turn;
    root.add(...meshes, bag);
    room.root.add(root);
    const a = new THREE.Vector3(...belt.from), b = new THREE.Vector3(...belt.to), rung = new Set();
    let paid = false;
    return {
      long,
      pose: t => {
        meshes.forEach((m, i) => {
          const start = .35 + i * each, u = S(t, start, start + 1), into = S(t, start + 1, start + 1.35);
          m.position.lerpVectors(a, b, u).lerp(bag.position, into);
          m.position.y += .3 * Math.sin(Math.PI * into) - .35 * into;
          m.rotation.y = belt.turn + (i % 3 - 1) * .3;
          m.visible = t > start - .3 && into < .98;
          if (u > .8 && !rung.has(i)) {
            rung.add(i);
            sound.ping(1870, .09, .03, 'square');
          }
        });
        const card = S(t, scan + .5, scan + .9) * (1 - S(t, scan + 1.5, scan + 1.9)), put = S(t, 0, .3) * (1 - S(t, .55 + shown.length * .1, .95 + shown.length * .1));
        if (card > .95 && !paid) {
          paid = true;
          sound.ping(1319, .12, .045);
          sound.ping(1760, .25, .045, 'sine', .13);
        }
        return handling(t, .12 * put, put > 0 ? [-.12, 1.02, -.42] : null, card > 0 ? [.14, 1.08, -.46] : put > 0 ? [.12, 1.02, -.42] : null, Math.max(put, card));
      },
      end: () => { drop(root); this.moving = null; },
    };
  }

  /** The basket stays at the till; from now on it is the bag, in her right hand. */
  pack() {
    drop(this.thing);
    this.load = null;
    this.thing = paperBag(this.print, this.name, this.goods);
    this.hand = 'R';
    this.packed = true;
    this.hero.root.add(this.thing);
  }

  /** After her pose of this picture: the hand closes round the handle, and the load hangs straight down and swings a little behind her pace. */
  follow(f) {
    const B = this.hero.body, s = this.hand, { p, q } = this;
    if (!f.act || f.act.name === 'shelf') {
      B.fingers(s, GRIP);
      B.commit();
    }
    p.copy(B.P('hand' + s)).lerp(q.copy(B.P('middle1' + s)), .85);
    this.thing.position.copy(p);
    this.thing.position.y -= .015;
    this.thing.position.x += (s === 'L' ? -1 : 1) * (this.packed ? .03 : .07); // clear of her leg
    this.swing += ((f.gain ?? 0) * .02 + Math.sin(f.far * Math.PI * 2) * .05 * Math.min(1, Math.abs(f.v) / 1.7) - this.swing) * .15;
    this.thing.rotation.set(this.swing, this.packed ? Math.PI / 2 : 0, 0);
  }
  dispose() {
    drop(this.moving);
    drop(this.thing);
    this.thing = this.load = this.moving = null;
  }
}
