import { bird } from '../pigeon/bird.js';
import { SITE } from './site.js';

const COME = 260, GO = 340;

/** Saló Motors, seen from the rest of the game: nothing is loaded until the player comes near, and all of it goes again. Made with the other extras of driving, so that it is stepped once for every step of the world. */
export class Showroom {
  constructor(drive, o) {
    this.drive = drive; this.o = o; this.hall = null; this.loading = false; this.wait = 0;
    o.foot.more.push({ hint: () => this.hall?.hint() || '', key: k => k === 'use' && !!this.hall?.use() });
  }
  get far() { const p = bird.on ? bird.pos : this.drive.bike.pos; return Math.hypot(p.x - SITE.x, p.z - SITE.z); }
  step(dt) {
    this.hall?.step(dt);
    if ((this.wait -= dt) > 0) return; this.wait = .4;
    const far = this.far;
    if (this.hall && far > GO) { this.hall.dispose(); this.hall = null; }
    if (this.hall || this.loading || far > COME) return;
    this.loading = true;
    import('./hall.js').then(m => m.open(this.drive, this.o)).then(h => { this.hall = h; }).catch(e => { console.warn('Saló Motors', e); this.wait = 20; }).finally(() => { this.loading = false; });
  }
}
