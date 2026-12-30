// Hire boats: a motorboat and a jet ski at two moorings. Nothing but this file is loaded until the player comes near one of them. See docs/BOATS.md.
import { MOORINGS } from './moorings.js';

/** NEAR: metres from a mooring at which the boats are made. FAR: at which they are cleared away. */
const NEAR = 240, FAR = 420;

export class Boats {
  /** world: { scene, foot, streets, port, life, river: { v, i } }; river: the triangles of the sea and the harbour. */
  constructor(world) {
    this.world = world; this.fleet = null; this.making = false; const { foot } = world;
    foot.more.push(this); foot.before.add(dt => this.fleet?.step(dt));
  }
  /** For the speedometer: the boat she drives. */
  get aboard() { const h = this.fleet?.on?.hull; return h ? { v: h.speed } : null; }
  landing(p) { return this.fleet?.landing(p) ?? ''; }
  hint() { return this.fleet?.hint() ?? ''; }
  key(k) { return this.fleet?.key(k) ?? false; }
  update(eye, dt) {
    if (this.fleet) {
      this.fleet.update(eye, dt); if (!this.fleet.wanted(eye, FAR)) { this.fleet.dispose(); this.fleet = null; }
    } else if (!this.making && eye.y < 200 && MOORINGS.some(m => Math.hypot(m.x - eye.x, m.z - eye.z) < NEAR)) {
      this.making = true; import('./fleet.js').then(m => m.makeFleet(this.world, MOORINGS)).then(f => { this.fleet = f; this.making = false; }, e => console.error('hire boats', e));
    }
  }
}
