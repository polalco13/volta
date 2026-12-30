// The people in the bank: four at the counters, a few customers, and a guard on his round. They are lent by the crowd of the street, as in the rooms of Poblenou.
import { angleTo, clamp, damp } from '../data.js';
import { H } from '../land.js';
import { CHAT, ROUND, TELLERS } from './plan.js';

/** His pace, how far he sees, and how far to each side. */
const PACE = 1.15, SIGHT = 11.5, CONE = .62;
const GUESTS = [['old_woman', -6.9, -6.55, 0], ['tourist_man', 4.2, -6.6, 0], ['old_man', -7.75, -3.4, Math.PI / 2, .53], ['office_woman', 7.75, -5.2, -Math.PI / 2, .53]];

export class Staff {
  /** Null if the crowd is lent to somebody else. */
  static of(bank) { const P = bank.G.traffic.people; return P.crowd && !P.lent ? new Staff(bank, P) : null; }
  constructor(bank, P) {
    this.bank = bank; this.P = P; this.F = bank.room.floors; const { p, last, k, cam } = P, { parent, visible } = P.crowd; this.kept = { p, last, k, cam }; this.home = { parent, visible };
    P.p = []; P.lent = true; bank.stage.scene.add(P.crowd); P.crowd.visible = true;
    ['office_woman', 'suit_man', 'boss_woman', 'office_man'].forEach((id, i) => { const p = this.come(id, ...TELLERS[i], Math.PI); if (p) p.works = i; });
    for (const [id, x, z, yaw, sit] of GUESTS) this.come(id, x, z, yaw, sit);
    this.guard = this.come('polo_man', ROUND[0][0], ROUND[0][1], Math.PI); this.at = 0; this.wait = ROUND[0][3]; this.turned = 0;
  }
  come(id, x, z, yaw, sit = 0) {
    const [a, b] = this.F.out(x, z), p = this.P.make({ id, x: a, z: b, y: this.F.fy - H(a, b), yaw: this.F.fa + yaw, mode: sit ? 'sit' : 'stand', sit, how: 'inside', home: [a, b, this.F.fa + yaw], style: 0 }); if (!p) return null;
    p.has = []; p.L = p.R = p.s0.L = p.s0.R = sit ? 'lap' : null; p.own = [x, z]; return p;
  }
  /** A clang behind him: he looks round before long. */
  noise() { if (this.turned <= 0) this.turned = 3.4; }
  /** While the vault is open he has a chat at the counter. */
  chat() { this.chatting = true; this.turned = 0; if (this.at !== CHAT) { this.at = CHAT; this.wait = 0; } }
  /** Does he have her before his eyes? own: [x, z] in the bank; y: metres above its floor. */
  sees(own, y) {
    const g = this.guard; if (!g || y < -1.2) return false; const dx = own[0] - g.own[0], dz = own[1] - g.own[1], d = Math.hypot(dx, dz); if (d > SIGHT || Math.abs(angleTo(g.yaw - this.F.fa, Math.atan2(dx, -dz))) > CONE) return false;
    const ux = (this.bank.foot.pos.x - g.x) / d, uz = (this.bank.foot.pos.z - g.z) / d; return this.F.room(g.x, this.F.fy + 1.6, g.z, ux, uz, d) > d - .4;
  }
  step(dt) {
    const g = this.guard; if (!g) return; const face = to => { const a = angleTo(g.yaw, this.F.fa + to); g.yaw += clamp(a, -2.6 * dt, 2.6 * dt); return Math.abs(a); };
    if (this.turned > 0) { this.turned -= dt; g.v = damp(g.v, 0, 7, dt); if (this.turned < 2.7) face(Math.atan2(-g.own[0], g.own[1] + 11.5)); return; }
    const [x, z, look, rest] = ROUND[this.at], dx = x - g.own[0], dz = z - g.own[1], d = Math.hypot(dx, dz);
    if (d > .12) { const off = face(Math.atan2(dx, -dz)); g.v = damp(g.v, off > .8 ? .1 : PACE, 4, dt); const m = Math.min(d, g.v * dt); g.own[0] += dx / d * m; g.own[1] += dz / d * m; [g.x, g.z] = this.F.out(...g.own); g.y = this.F.fy - H(g.x, g.z); g.home = [g.x, g.z, g.yaw]; return; }
    g.v = damp(g.v, 0, 7, dt); if (look !== undefined) face(look); if ((this.wait -= dt) > 0 || (this.chatting && rest)) return; this.at = (this.at + 1) % ROUND.length; this.wait = ROUND[this.at][3] || 0;
  }
  draw(camera, dt) {
    const P = this.P, all = P.p; P.cam = camera; for (const p of all) { p.t += dt; if (p.works !== undefined) p.s0.at = [[-.2 + .05 * Math.sin(p.t * 5 + p.works), 1.16, -.36], [.2, 1.16 + .02 * Math.sin(p.t * 7), -.38]]; }
    P.p = all.filter(p => Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > .5); P.draw(dt, this.bank.foot.pos, P.clock || 0); P.p = all;
  }
  leave() { const P = this.P; for (const p of P.p) P.free.push(p.row); Object.assign(P, this.kept, { lent: false }); this.home.parent.add(P.crowd); P.crowd.visible = this.home.visible; }
}
