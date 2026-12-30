// Banc Barcelona on Plaça de Catalunya: a bank that does not exist, in a house that does. docs/BANK.md. This file is all that is loaded before somebody comes near.
import { H } from '../land.js';
import { BANK, HALL, RESERVE, STEP, toOwn, toWorld } from './plan.js';

const SEEN = 130;

function floorMap(floors) {
  return {
    names: [[0, -5.5, 'Hall'], [0, -23, 'Reserves']].map(([a, b, text]) => { const [x, z] = floors.out(a, b); return { x, z, text, turn: floors.fa }; }),
    draw(g, x, z, k, cx, cy, w, h, night) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = night ? '#222931' : '#c7dad6'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, cx - x * k, cy - z * k); g.fillStyle = night ? '#3d4449' : '#fff8ed';
      for (const ring of [[[-8.7, 0], [8.7, 0], [8.7, -12.3], [-8.7, -12.3]], [[-1.9, -12], [1.9, -12], [1.9, -19.1], [-1.9, -19.1]], [[-4.8, -19], [4.8, -19], [4.8, RESERVE.back], [-4.8, RESERVE.back]]]) { g.beginPath(); for (const p of ring) g.lineTo(...floors.out(...p)); g.closePath(); g.fill(); }
      g.strokeStyle = night ? '#bcbcaf' : '#757673'; g.lineWidth = .3; g.beginPath(); for (const q of floors.walls) if (!q.gate) { g.moveTo(q.ax, q.az); g.lineTo(q.bx, q.bz); } g.stroke();
    },
  };
}

export class Bank {
  constructor(below) {
    this.b = below; this.G = below.G; this.foot = below.foot; this.caper = null; this.busy = false; this.foot.more.push(this);
    const [x, z] = toWorld(0, STEP); this.G.gps?.add({ id: 'bank', x, z, icon: 'door', label: BANK.name, data: { text: 'Walk up to the door and press E. The round door at the back of the hall opens to patient fingers.', address: BANK.street, visit: () => this.visit() } });
  }
  get room() { return this.caper?.room; }
  get on() { return !!this.room && this.foot.floor === this.room.floors; }
  get place() { return { street: BANK.name, hood: this.foot.y - this.room.floors.fy < -2 ? 'Reserves · Floor −1' : BANK.street, cross: '', two: true }; }
  get plan2d() { return this.room.map ??= floorMap(this.room.floors); }
  /** Height of the pavement before the door, above the sea. */
  get level() { const [x, z] = toWorld(0, STEP); return H(x, z) + this.G.streets.height(x, z); }

  /** Is p before the door? */
  landing(p) { if (Math.abs(p.x - BANK.x) > 9 || Math.abs(p.z - BANK.z) > 9) return ''; const [x, z] = toOwn(p); return Math.abs(x) < 1.9 && z > -.5 && z < 3.1 ? BANK.name : ''; }
  action() { if (this.on) return this.foot.act || this.foot.sat ? null : this.caper.action(); const f = this.foot; return !f.away && !f.act && !this.busy && this.landing(f.pos) && !this.caper?.rules.bag && !f.near() ? ['Enter ' + BANK.name, () => this.enter()] : null; }
  hint() { const a = this.action(); return a ? '<kbd class="tap">E</kbd> ' + a[0] : ''; }
  key(k) { if (k !== 'use') return false; const a = this.action(); if (!a) return this.busy; a[1](); return true; }
  /** From the map: before the door, wherever she was, and in. */
  async visit() {
    const { walk, drive, ui } = this.G; if (this.busy || this.foot.tied()) return; if (this.foot.away || drive?.races.on) return ui.toast(BANK.name, 'Return to the street first.', '', 2600); if (drive?.on) drive.leave(false);
    const [x, z] = toWorld(0, STEP); await walk.set(x, z, BANK.yaw); walk.glide(0); await this.enter();
  }

  async enter() {
    if (this.busy || this.on) return; this.busy = true; const f = this.foot;
    try {
      const { Caper } = await import('./caper.js'); this.caper ??= new Caper(this); const room = await this.caper.open(this.level); if (f.away || !f.on || !this.landing(f.pos)) return this.caper.drop(room);
      this.caper.enter(room); const [x, z] = room.floors.out(0, HALL); f.loss.stop(); f.land(room.floors, x, z, room.floors.fy, BANK.yaw); this.look(); this.b.mode = 'below'; this.G.sound.one('knock', .14, { rate: .6, send: .4 });
    } catch (e) { console.error(BANK.name, e); this.G.ui.toast(BANK.name, 'The door is stuck. Press E to try again.', '', 3500); } finally { this.busy = false; }
  }
  /** Onto the pavement. calm: nobody is after her, and her own bike is anybody's again. */
  out(calm) { const f = this.foot, [x, z] = toWorld(0, STEP); f.land(null, x, z, undefined, BANK.yaw + Math.PI); f.last = null; f.ask.close(); this.look(); if (calm && f.left && !f.left.away && !f.left.dock) f.loss.start(); this.caper.end(); this.G.sound.one('knock', .1, { rate: .6, send: .4 }); }
  look() { const { walk, bike } = this.G; this.foot.blend = null; walk.head = this.foot.yaw; bike.look = bike.camPitch = 0; }

  update(dt) { this.caper?.step(dt); }
  frame(dt) {
    if (this.room && !this.on) this.caper.quit(); this.caper?.ride(dt); const p = this.G.camera.position, near = Math.hypot(p.x - BANK.x, p.z - BANK.z) < SEEN;
    if (near && !this.front) this.front = import('./front.js').then(async m => { const root = m.front(), [x, z] = toWorld(0, m.OUT); root.position.set(x, this.level, z); root.rotation.y = -BANK.yaw; root.updateMatrixWorld(true); this.fence(m.OUT + .3); await this.G.firsts.ready(root, this.b.street); this.b.street.add(root); this.shown = root; }).catch(e => console.error('front of the bank', e));
    if (this.shown) this.shown.visible = near;
  }
  /** The front stands before the wall of the house: walls of its own keep her, bikes and the eye behind her out of it. */
  fence(out) { const S = this.G.streets, own = S.own, w = BANK.width / 2, P = [[-w, 0], [-w, out], [w, out], [w, 0]].map(p => toWorld(...p)); S.own = null; /* of no cell */ for (let i = 0; i < 3; i++) S.wall(...P[i], ...P[i + 1], true); S.own = own; }
  render(finish, camera, dt) { this.caper.draw(finish, camera, dt); }
}
