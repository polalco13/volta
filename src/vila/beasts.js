// The beasts of the Festa Major, set out on the squares of the old town. E looks at one closely; who has looked at all four has the mission.
import { Fleet } from '../world.js'; import { project } from '../city.js'; import { BEASTS } from '../cities/vilafranca-missions.js'; import { emit } from '../play/bus.js';
const REACH = { drac_vilafranca: [.62, 2, 1.35, 3.9], aliga_vilafranca: [.66, .6, 1.5, 3.6], gegants_vilafranca: [1.5, .7, 2.9, 6], nans_vilafranca: [1.4, .55, 1.55, 4] }; // half their width, half their length, how high one looks (over their middle: the words lie above) and from how far

export class Beasts {
  constructor(G) {
    this.G = G; this.F = G.foot; this.seen = G.ui.saved.beasts ||= []; this.all = BEASTS.map(b => { const [x, z] = project(...b.at); return { ...b, x, z, yaw: b.yaw * Math.PI / 180 }; });
    this.F.more.push({ key: k => this.key(k), hint: () => { const b = this.near(); return b ? `<kbd class="tap">E</kbd> Look at ${b.name}` : ''; }, landing: p => this.all.find(b => Math.hypot(b.x - p.x, b.z - p.z) < 7)?.name });
  }
  async start() {
    const { world, streets: S, scene } = this.G; for (const b of this.all) { const f = await new Fleet(world.scene, b.id, [{ x: b.x, y: S.height(b.x, b.z), z: b.z, yaw: b.yaw }], { near: 45, far: 300 }).load(); if (!f) continue; for (const c of [f.a, f.b]) for (const m of c?.meshes || []) await this.G.firsts.ready(m, world.scene); f.dirty = true; world.fleets.push(f);
      const [w, l] = REACH[b.id], c = Math.cos(b.yaw), s = Math.sin(b.yaw), P = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [b.x + c * u - s * v, b.z + s * u + c * v]); P.forEach((p, i) => S.wall(...p, ...P[(i + 1) % 4])); }
    return this;
  }
  near() { const F = this.F; if (!F.on || F.floor || F.away || F.act || F.shot || F.air || F.ask.open) return null; let b = null, d = 4.4; for (const q of this.all) { const r = Math.hypot(q.x - F.pos.x, q.z - F.pos.z); if (r < d) { d = r; b = q; } } return b; }
  key(k) {
    const b = k === 'use' && this.near(); if (!b) return false; const F = this.F, S = this.G.streets, y = S.height(b.x, b.z), [, , up, d] = REACH[b.id], s = Math.sin(b.yaw), c = Math.cos(b.yaw), from = [b.x + s * d - c * d * .42, y + up * .92 + .35, b.z - c * d - s * d * .42]; // from before it, a little to its left
    const T = performance.now(); F.shot = { from, at: [b.x + s * .35, y + up, b.z - c * .35], fov: 44 }; if (!this.seen.includes(b.id)) { this.seen.push(b.id); this.G.ui.save(); } const n = this.seen.length; this.G.ui.toast(`${b.name} · ${n} of ${this.all.length}`, b.text, '', 6500); this.G.sound.ping?.(660, .3, .05); if (n === this.all.length) emit('vila', { id: 'beasts' });
    const mine = F.shot, end = () => { if (F.shot === mine) F.shot = null; }; setTimeout(end, 5200); const look = setInterval(() => { const I = this.G.I; if (F.shot !== mine) return clearInterval(look); if (performance.now() - T > 700 && (this.G.K.go || this.G.K.left || this.G.K.right || this.G.K.back)) { end(); clearInterval(look); } }, 60); return true;
  }
}
