import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { INDEX } from '../hero/rig.js';

/** The canvas sack over her backpack. It hangs on the bone the backpack hangs on, so that it goes along on foot and on the bike. */
export class Loot {
  constructor(hero) {
    const root = this.root = new T.Group(), pad = new RoundedBoxGeometry(1, 1, 1, 2, .22), M = color => new T.MeshStandardMaterial({ color, roughness: .88 }), cloth = M(0xb79a68), strap = M(0x4a3524), note = M(0xa9c49a); root.name = 'bank loot'; root.position.set(0, -.2, .27); root.rotation.y = Math.PI; // the outside of the backpack: the bone looks down its -z
    const put = (m, x, y, z, w, h, d, turn = 0) => { const q = new T.Mesh(pad, m); q.position.set(x, y, z); q.scale.set(w, h, d); q.rotation.z = turn; q.castShadow = true; root.add(q); return q; };
    put(cloth, 0, 0, -.13, .4, .4, .26); put(cloth, 0, -.05, -.27, .28, .2, .06); for (const x of [-.12, .12]) put(strap, x, 0, -.135, .035, .41, .275); this.notes = [-.1, .02, .12].map((x, i) => put(note, x, .21 + i % 2 * .02, -.12, .1, .13, .05, (i - 1) * .3)); hero.body.bones[INDEX.bag].add(root); this.fill(0);
  }
  /** k: how full it is, from 0 to 1. */
  fill(k) { this.root.visible = k > 0; this.root.scale.set(.85 + .2 * k, .75 + .3 * k, .4 + .65 * k); this.notes.forEach((m, i) => { m.visible = k > .2 + i * .25; }); }
}
