// The two halts next to Vilafranca have no way out in the game, so one goes over to the other platform there: E, the dark of a blink, and she stands across the tracks and can ride home.
import { T, point, track } from '../transit/timetable.js';

export class Platforms {
  constructor(G) { this.G = G; this.F = G.foot; this.F.more.push({ key: k => this.key(k), hint: () => this.at() ? '<kbd class="tap">E</kbd> Cross to the other platform' : '' }); }
  /** The halt she stands on and the two tracks beside her, or null. */
  at() {
    const F = this.F, b = this.G.below; if (!F.deep || F.car || F.act || F.sat) return null; const S = [...b.here].find(s => s.floors === F.floor); if (!S || S.facts.halls?.length || !S.station) return null;
    const L = T.tracks.flatMap((t, i) => t.stops.filter(s => s.stop.station === S.id).map(s => { const W = track(i), p = F.pos; let o = null, d = 1e9; for (let q = -60; q <= 60; q += 2) { const c = point(W, s.m - t.length / 2 + q, {}), r = Math.hypot(c.x - p.x, c.z - p.z); if (r < d) { d = r; o = c; } } return o; })); return L.length === 2 ? { S, L } : null;
  }
  key(k) {
    const q = k === 'use' && !this.busy && this.at(); if (!q) return false; const F = this.F, { S, L: [a, b] } = q, c = Math.cos(a.yaw), s = Math.sin(a.yaw), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, side = (F.pos.x - mx) * c + (F.pos.z - mz) * s, veil = this.G.below.trains.ride.veil;
    this.busy = true; veil.style.opacity = 1; setTimeout(() => { F.land(S.floors, F.pos.x - 2 * side * c, F.pos.z - 2 * side * s, F.y, F.yaw + Math.PI); this.G.bike.camYaw = F.yaw; this.busy = false; setTimeout(() => { veil.style.opacity = 0; }, 180); }, 240); return true;
  }
}
