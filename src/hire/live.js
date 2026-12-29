// Where Cooltra's bikes really stand, once a minute. The company publishes it (GBFS 3.0, CC BY 4.0); our own server passes it on, because the company's lets no other page read it (deploy/live.js).
// Lime and Bolt publish nothing for Barcelona. Without an answer, or with an empty one, the draw of the day stays.
import { BCN, project } from '../city.js';
const EVERY = 60, WAIT = 1500, still = ms => new Promise(ok => setTimeout(ok, ms));
/** The bikes one can hire now: [[id, x, z], ...]. */
async function bikes() {
  const r = await fetch('./live/cooltra.json', { signal: AbortSignal.timeout(15000) }); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw new Error(`Cooltra's bikes: ${r.status}`);
  return (await r.json()).bikes.filter(b => b[3]).map(([id, lat, lon]) => [id, ...project(lat, lon)]);
}
export class Live {
  /** Asks at once, long before there are streets to put the answer in. */
  constructor() { this.t = 0; this.n = 0; this.off = !BCN || /[?&]film/.test(location.search); this.early = this.off ? null : this.ask(); }
  async ask() { this.t = 0; try { const L = await bikes(); this.failed = null; if (this.racks) this.n = this.racks.report(L); else this.list = L; } catch (e) { this.failed = String(e.message ?? e); } }
  /** The stands are known now. An answer that is still on its way is waited for, but not for long: later ones find their place, too. */
  async first(racks) { await Promise.race([this.early, still(WAIT)]); this.racks = racks; if (this.list) this.n = racks.report(this.list); this.list = null; }
  step(dt) { if (!this.off && (this.t += dt) > EVERY && !document.hidden) this.ask(); }
}
