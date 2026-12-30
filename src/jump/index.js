// Parachute jumps from four towers: docs/PARACHUTE.md. This small part is always there: the signs on the map, and who is near a tower. All the rest is fetched on the way to one.
import { PLACES } from './places.js';

const NEAR = 170, KEY = { use: 'E', hop: 'Space' };
export class Jumps {
  constructor(below) {
    this.below = below; this.G = below.G; this.foot = below.foot; this.jump = null; this.t = 0; this.foot.more.push(this);
    for (const q of PLACES) this.G.gps?.add({ id: 'jump ' + q.id, x: q.lift.x, z: q.lift.z, icon: 'door', label: 'Parachute jump · ' + q.name, data: { text: 'Walk up to the lift and press E. Space jumps, and opens the parachute.', search: ['Parachute', 'Skydive', 'Jump'] } });
  }
  key(k) { return this.jump?.key(k) || false; }
  hint() { const a = this.jump?.act; return a ? `<kbd class="tap">${KEY[a[0]]}</kbd> ${a[1]}` : ''; }
  update(dt) {
    const J = this.jump; J?.update(dt); if ((this.t -= dt) > 0) return; this.t = .5; const p = this.foot.pos, q = this.foot.on && PLACES.find(q => Math.hypot(q.x - p.x, q.z - p.z) < NEAR) || null;
    if (J) J.near(q, p); else if (q && !this.asked) { this.asked = true; import('./jump.js').then(m => { this.jump = new m.Jump(this.G, this.below); }).catch(e => { console.error('parachute', e); setTimeout(() => this.asked = false, 9000); }); }
  }
  frame(dt, camera) { this.jump?.frame(dt, camera); }
}
