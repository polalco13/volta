// ROSIE, the lead character: she knows every shortcut in Barcelona and never takes one. docs/HERO.md has the measures.
import { NAME } from './city.js';
import * as THREE from 'three';
import { Body } from './hero/body.js'; import { INDEX } from './hero/rig.js'; import { looks } from './hero/skin.js'; import { shape, pictures } from './hero/clothes.js'; import { Helmet } from './hero/helmet.js'; import { Face, EYES } from './hero/face.js'; import { ACTS, LENGTH, ride, sitting, solve, mix, own, stepping, OWN } from './hero/acts.js'; import { damp, clamp } from './data.js'; import { whole } from './land.js'; import { personOf } from './together/people.js';
export const HERO = { name: 'Rosie', line: `Knows every shortcut in ${NAME} and never takes one.`, sleeve: 0xd9930f, cuff: 0x17171a, glove: null, skin: 0xd6a78c, nail: 0xdfb0a3, jeans: 0x36486b, shoe: 0xe4e0d6, bag: 0x5d6243, hair: 0xc09a62 };
/** TONE: the skin of Rosie's face, linear; her hands are painted to go with it. */
const cutOf = id => personOf(id).cut ? '-' + personOf(id).cut : '', styles = l => ({ top: l.top[0], bottom: l.bottom[0], shoes: l.shoes[0] }), outfitOf = l => [...Object.values(styles(l)), cutOf(l.person)].join(), TONE = [.6172, .2874, .1812];
export class Hero {
  /** look: who she is, as for become(). Without it she is Rosie, as in the film. */
  constructor(scene, look, fabric = looks()) { this.fabric = fabric; this.body = new Body(); this.root = new THREE.Group(); this.root.name = 'hero'; this.root.rotation.order = 'YXZ'; this.root.add(this.body.root); this.skel = new THREE.Skeleton(this.body.bones); this.body.moved = () => this.face?.follow?.(this.small()); this.L = {}; this.on = true; this.t = 0; this.look = { person: 'rosie', top: ['jacket', HERO.sleeve], bottom: ['jeans', HERO.jeans], shoes: ['trainers', HERO.shoe], helmet: null, ...look }; this.s = { foot: 0, stand: 0, effort: 0, brake: 0, look: 0, bell: 0, steer: 0, lean: 0 }; this.scene = scene; whole(this.root); scene?.add(this.root); }
  /** quality: 'play' for the game (it brings its own far version), 'film' for close shots. Call once more with 'film' to raise it. */
  async load(q = 'play') { const cut = cutOf(this.look.person), [, , cloth] = await Promise.all([this.need(q), this.need('far'), pictures(styles(this.look), cut, q === 'film'), this.face ??= new Face(this, this.look.person).load().then(f => this.face = f)]); this.clothe(cloth); this.wears = outfitOf(this.look); if (!this.hat) { this.helm = new Helmet(); this.hat = this.helm.mesh; this.hat.visible = false; this.body.bones[4].add(this.hat); this.face.wearing(this.helm); } this.use(q); this.body.rest(); this.ready = true; this.dye(); return this; }
  /** Puts new pictures on the clothes and lets go of the old ones. */
  clothe(cloth) { const m = this.fabric.body; for (const k in cloth) { if (this.ready) m[k]?.dispose(); m[k] = cloth[k]; } }
  /** The colours of clothes, helmet and hands. A helmet won in the game (src/play/hats.js) goes over the chosen one, a cap leaves none. */
  dye() { const { top, bottom, shoes, helmet } = this.look, hat = this.capOn ? null : this.won ?? helmet, { skin } = personOf(this.look.person), [r, g, b] = this.face.h.d.meta.tone, tone = (skin ? new THREE.Color(skin) : new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)).toArray(); this.fabric.dye.uTop.value.set(top[1]); this.fabric.dye.uBottom.value.set(bottom[1]); this.fabric.dye.uShoes.value.set(shoes[1]); this.fabric.dye.uSkin.value.setRGB(...tone.map((v, i) => v / TONE[i])); this.hat.material.color.set(hat ?? 0xffffff); this.helmet(hat != null); this.bike?.arms.wear?.(top[0]); }
  /** Turns into somebody else, or wears something else; all at once, when everything is there. look: { person: a name in src/together/people.js; top, bottom, shoes: [style, colour]; helmet: its colour, null for none }. prepare(meshes): called before they are shown, to make them ready on the graphics card. */
  become(look, prepare) {
    const next = { ...(this.coming?.look ?? this.look), ...look };
    const { person } = next, wears = outfitOf(next);
    if (this.face.id === person && this.wears === wears) {
      this.coming = null;
      this.look = next;
      this.dye();
      return Promise.resolve(this);
    }
    if (this.coming?.person === person && this.coming.wears === wears) {
      this.coming.look = next;
      return this.coming.done;
    }
    const coming = this.coming = { person, wears, look: next, styles: styles(next), cut: cutOf(person) };
    coming.done = this.turn(coming, prepare).finally(() => {
      if (this.coming === coming) this.coming = null;
    });
    return coming.done;
  }
  /** The work of become(). If somebody else is wanted by the time all is there, it is let go again. */
  async turn(coming, prepare) {
    const { person, wears, cut } = coming, q = this.best, other = this.wears !== wears, old = this.face;
    const fresh = old.id !== person;
    const [face, near, far, cloth, arms] = await Promise.all([
      fresh ? new Face(this, person).load() : old,
      other && this.make(q, coming.styles, cut),
      other && this.make('far', coming.styles, cut),
      other && pictures(coming.styles, cut, q === 'film'),
      this.bike?.arms.fetch?.(coming.styles.top) ?? []
    ]);
    const body = other ? [near, far] : [];
    if (this.coming === coming) await prepare?.([...(fresh ? face.all : []), ...body, ...arms]);
    if (this.coming !== coming) {
      if (fresh) face.dispose();
      for (const m of body) { m.removeFromParent(); m.geometry.dispose(); }
      for (const k in cloth) cloth[k].dispose();
      return this;
    }
    this.look = coming.look;
    if (other) {
      if (this.below?.length) {
        for (const m of this.below) m.removeFromParent();
        this.below[0].geometry.dispose();
        this.below[1].material.dispose();
      }
      this.below = null;
      for (const m of Object.values(this.L).flat()) { m.removeFromParent(); m.geometry.dispose(); }
      this.L = { [q]: [near], far: [far] };
      this.wears = wears;
      this.clothe(cloth);
    } else if (this.below?.length) {
      const shadow = this.below[2];
      shadow.geometry = face.h.far;
      shadow.bind(face.skel, new THREE.Matrix4());
    }
    if (fresh) { this.face = face; old.dispose(); face.wearing(this.helm); }
    this.dye();
    if (this.bike && this.riding !== false) this.who(this.bike);
    else this.show(this.on);
    return this;
  }
  async make(q, what, cut) { const m = new THREE.SkinnedMesh(await shape(what, cut, q), this.fabric.body); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; this.root.add(m); m.bind(this.skel, new THREE.Matrix4()); return m; }
  async need(q) { return this.L[q] ??= [await this.make(q, styles(this.look), cutOf(this.look.person))]; }
  use(q) { this.best = q === 'far' ? this.best : q; this.now = q; this.show(this.on); }
  /** A local activity can borrow the skeleton without changing the saved or shared outfit. Pass null to dress for the street. */
  activity(mesh) {
    if (this.kit === mesh) return;
    if (this.kit) this.kit.visible = false;
    this.kit = mesh;
    this.helmet(this.hatOn);
  }
  show(on) { this.on = on; if (this.kit) this.kit.visible = on; for (const k in this.L) for (const m of this.L[k]) m.visible = on && !this.kit && k === this.now; this.face?.show?.(on && !this.fabric.stir.uEyes.value); if (this.hat) this.hat.visible = !!(on && !this.kit && this.hatOn && !this.fabric.stir.uEyes.value); }
  /** What of her is there while the game looks through her eyes: her legs and the hem of her coat, for a look down, and the shade of all of her, which nobody sees but the road. Hands and sleeves are src/rider.js. */
  lap(on) { const q = this.below ??= this.parts() || []; for (const m of q) m.visible = !!on; if (!on) this.own = false; }
  parts() { const f = this.L.play?.[0], a = this.L.far?.[0]; if (!f || !a) return null; const g = f.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, out = [], ok = new Set(['hips', 'spine', 'chest', ...['L', 'R'].flatMap(s => ['hip', 'thigh', 'knee', 'shin', 'foot', 'toe'].map(b => b + s))].map(b => INDEX[b])), mine = v => { let k = 0; for (let j = 0; j < 4; j++) if (ok.has(si.getComponent(v, j))) k += sw.getComponent(v, j); return k > .5; }; const keep = new Uint8Array(si.count); for (let v = 0; v < si.count; v++) keep[v] = mine(v); for (let i = 0; i < ix.count; i += 3) if (keep[ix.getX(i)] && keep[ix.getX(i + 1)] && keep[ix.getX(i + 2)]) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
    const l = new THREE.BufferGeometry(); Object.assign(l.attributes, g.attributes); l.setIndex(out); const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }); none.name = 'heroUnseen'; const mk = (geo, mat, cast, skel = this.skel) => { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = !cast; m.visible = false; (this.bike?.root || this.root).add(m); /* on the bike, so that the film, which hides the game's bike, hides them too */ m.bind(skel, new THREE.Matrix4()); return m; }; return [mk(l, this.fabric.body, false), mk(a.geometry, none, true), mk(this.face.h.far, none, true, this.face.skel)]; }
  /** Seen from the saddle, or, while the camera is still on its way down to her, from outside? */
  away(bike) { const c = this.cam?.position, p = bike.root.position; return !this.seat && !!c && !!bike.hands.layers.mask /* the film puts the game's bike away */ && (bike.eye ? c.distanceTo(bike.eye) > .75 /* a flight of the camera has not reached her eyes yet; leaning far into a turn, on one wheel or in a fall she still looks through them */ : Math.hypot(c.x - p.x, c.y - p.y - 1.5, c.z - p.z) > 1.7); }
  inside(bike) { if (this.away(bike) !== this.out) this.who(bike); if (this.own) { const a = Math.abs(Math.atan2(Math.sin(bike.look), Math.cos(bike.look))); if (this.below[0]) this.below[0].visible = a < 1.45 && (bike.camPitch || 0) < -.08; /* looking ahead none of it is in the picture */ bike.arms.visible = a < 1.85; } /* over her shoulder the cut edges of coat and sleeves would come into the picture */ }
  who(bike) { if (!this.film) this.out = this.away(bike); const me = this.riding !== false, eye = me && !this.seat && !this.out; this.own = eye; this.show(me && !eye); this.lap(eye); bike.hands.visible = bike.arms.visible = eye; }
  /** The materials of all of her, head, hair and helmet: made ready together and shown together, or a body rides about without a head. */
  get worn() { const S = new Set(); this.root.traverse(o => { if (o.material) S.add(o.material); }); return S; }
  /** a helmet for the game; none in the film */
  helmet(on) { this.hatOn = !!on; this.fabric.stir.uHelm.value = on && !this.kit ? 1 : 0; this.show(this.on); }
  /** see through her: her own arms, coat and legs stay, her head is left out. Put the camera at eye() */
  eyes(on) { this.fabric.stir.uEyes.value = on ? 1 : 0; this.show(this.on); }
  /** Puts her on the game's bike. After this she follows bike.pose, bike.setView and bike.rider by herself; the old capsule rider goes. */
  attach(bike) { this.bike = bike; const keep = n => bike[n]?.bind(bike), pose = keep('pose'), view = keep('setView'), rider = keep('rider'); for (const o of [bike.body, bike.far, ...(bike.legs || []).flatMap(l => [l.t, l.k])]) if (o) o.traverse(m => m.layers.set(31)); // drawn by no camera, but still there for whoever moves them
    this.seat = bike.view !== 0; bike.pose = (dt, ...a) => { pose(dt, ...a); if (this.riding !== false && !this.film) this.update(dt, bike); }; bike.setView = v => { view(v); this.seat = v !== 0; this.who(bike); }; bike.rider = on => { this.riding = on; rider(on); this.who(bike); }; const cam = keep('camera'); if (cam) bike.camera = (c, ...a) => { this.cam = c; cam(c, ...a); }; this.lap(false); this.who(bike); bike.arms.wear?.(this.look.top[0]); return this; }
  /** One frame on the bike. s is the game's bike, or any { v, crank, effort, stand, steer, lean, look, ... }. */
  update(dt, b = this.bike) { const s = this.s, t = this.t += dt, v = Math.abs(b.v || 0), slow = (v < .35 || b.walk) && !(b.effort > .3); this.film = null; s.foot = damp(s.foot, slow ? 1 : 0, slow ? 3.5 : 6, dt); s.stand = b.stand || 0; s.effort = b.effort || 0; const dv = dt > 0 ? (v - (this.v0 ?? v)) / dt : 0; this.v0 = v; s.brake = damp(s.brake, dv < -2.5 ? 1 : 0, 9, dt); s.steer = (b.steer || 0) * 1.15; s.lean = b.lean || 0; const lk = b.look ? Math.atan2(Math.sin(b.look), Math.cos(b.look)) : 0; s.look = damp(s.look, clamp(lk, -1.25, 1.25), 6, dt); s.bell = damp(s.bell, this.ring > t ? 1 : 0, 9, dt);
    const o = { ...s, t, v, crank: b.crank || 0, air: b.air > 0 ? 1 : 0, bump: b.bump || 0, wave: b.wave || 0 }; let P = ride({ ...o, foot: 0 }); if (this.own) P = own(P, o, s.foot); else if (s.foot > .001) P = mix(P, sitting(o), s.foot); s.walk = damp(s.walk || 0, b.walk ? 1 : 0, 10, dt); if (s.walk > .01) P = stepping(P, b.paces || 0, s.walk); s.walk = damp(s.walk || 0, b.walk ? 1 : 0, 10, dt); if (s.walk > .01) P = stepping(P, b.paces || 0, s.walk); if (this.trick) P = this.trick(P, o); if (b.root) { this.root.position.copy(b.root.position); this.root.quaternion.copy(b.root.quaternion); } this.stir(dt, v, dv); solve(this.body, P); if (this.own) this.stoop(); this.far(); }
  /** ... and her shoulders sink below her own eye, or it would sit inside her collar */
  stoop() { const B = this.body.bones; B[INDEX.chest].position.y -= OWN.sink * .6; B[INDEX.spine].position.y -= OWN.sink * .4; }
  bell() { this.ring = this.t + .5; }
  /** A film action at time t: hire, go, wheelie, wave, bell, ride, idle. o.frame = {x, z, yaw} where the bike stands at first (yaw in radians, game sense: a compass bearing); o.eye = [x, y, z] in that frame, whom she looks at. Moves the bike too. Returns the bike's place. */
  play(name, t, o = {}) { const A = ACTS[name]; if (!A) throw new Error('no action ' + name); const f = o.frame || { x: 0, z: 0, yaw: 0 }, r = A(clamp(t, 0, LENGTH[name]), o), b = r.bike; this.film = name; this.root.position.set(f.x, f.y || 0, f.z); this.root.rotation.set(0, -(f.yaw || 0), 0); this.wind(t, b.v || 0); solve(this.body, r.pose); const w = new THREE.Vector3(b.x, b.y || 0, b.z).applyQuaternion(this.root.quaternion).add(this.root.position), out = { x: w.x, y: w.y, z: w.z, yaw: (f.yaw || 0) - (b.yaw || 0), pitch: b.pitch || 0, lean: b.lean || 0, steer: b.steer || 0, roll: b.roll || 0, crank: b.crank || 0, v: b.v || 0, len: r.len }; if (this.bike) this.put(this.bike, out); return out; }
  /** stands a bike (the game's, or a bare model) where an action wants it */
  put(b, p) { const R = b.root || b, m = b.m || (b.tick ? b : null); R.rotation.order = 'YXZ'; R.position.set(p.x, p.y, p.z); R.rotation.set(p.pitch, -p.yaw, p.lean); m?.tick?.(0, { steer: p.steer, roll: p.roll, crank: p.crank }); if (b.pos) { b.pos.set(p.x, 0, p.z); b.yaw = p.yaw; b.v = p.v; b.steer = p.steer / 1.15; b.lean = -p.lean; b.crank = p.crank; b.pitch = p.pitch; b.y = p.y; } }
  /** back to the game after a film action */
  release() { this.film = null; }
  /** where her eyes are, in the world */
  eye(out = new THREE.Vector3()) { this.root.updateWorldMatrix(true, true); return out.copy(EYES).applyMatrix4(this.body.bones[4].matrixWorld.clone().multiply(this.skel.boneInverses[4])); }
  stir(dt, v, dv) { this.fabric.stir.uStir.value = damp(this.fabric.stir.uStir.value, clamp(v / 11, 0, 1.2), 4, dt); this.fabric.stir.uFlap.value += dt * (4 + v * 2.2); const w = this.fabric.stir.uSway.value, b = Math.sin(this.t * 7.3) * .003 * clamp(v / 8, 0, 1); w.x = damp(w.x, (this.s.lean || 0) * -.03, 5, dt); w.y = damp(w.y, -.002 + Math.abs(b), 8, dt); w.z = damp(w.z, clamp(v * .0021 + dv * .0025, -.02, .032), 5, dt); }
  wind(t, v) { this.fabric.stir.uStir.value = clamp(v / 11, 0, 1.2); this.fabric.stir.uFlap.value = t * 13; this.fabric.stir.uSway.value.set(0, 0, v * .0021 + Math.sin(t * 6.1) * .002); }
  /** how small she is on the screen: metres from the camera, times half its field; 0 without a camera of the game */
  small() { return this.cam && !this.film ? this.cam.position.distanceTo(this.root.position) * Math.tan(this.cam.fov * .00873) : 0; }
  /** the light version when she is small on the screen */
  far() { if (!this.cam || !this.on) return; const q = this.small() > 9 ? 'far' : this.best; if (q !== this.now) { this.now = q; this.show(true); } }
}
export { ACTS, LENGTH };
