// A day of the grape harvest among the vines below Sant Pau: the foreman hands over the shears, the ripe bunches are dark, the green ones stay on the vine, and at the end he says whether one is hired. The grapes only hang while one works.
// The game is INVENTED, and so is the season: the real harvest runs from the end of July to October.
import * as THREE from 'three';
import { Fleet } from '../world.js'; import { project } from '../city.js'; import { hash } from '../data.js'; import { HARVEST } from '../cities/vilafranca-missions.js'; import { emit } from '../play/bus.js'; import { handling } from '../play/moves.js'; import { paint, rod, box, merge } from '../shapes.js';
const NEED = 12, RIPE = 20, GREEN = 9, TIME = 75, DARK = [0x24153a, 0x33204c, 0x1f1838, 0x432850], PALE = [0x9fb650, 0x88a63f, 0xb3c25e];

/** One bunch, hanging from its stalk at the origin. */
function bunch(hexes, seed) {
  const g = [rod([0, 0, 0], [.008, .09, .01], .005, 0x6b7a34)]; for (let i = 0; i < 70; i++) { const t = i / 70, y = -.015 - t * .25, r = .078 * Math.sqrt(1 - t * .93) * (.75 + .4 * hash(i, seed)), a = i * 2.39996; g.push(paint(new THREE.SphereGeometry(.0205, 7, 5), hexes[Math.floor(hash(i, seed + 2) * hexes.length)], Math.sin(a) * r, y, Math.cos(a) * r)); }
  g.push(box(.1, .003, .085, 0x6f8f34, .05, .07, .02, .5, .4, .3)); return g;
}

export class Harvest {
  constructor(G) { this.G = G; this.F = G.foot; [this.x, this.z] = project(...HARVEST.at); this.job = null; this.t = 0; this.F.more.push({ key: k => this.key(k), hint: () => this.hint() }); this.F.before.add(dt => this.step(dt)); }
  async start() {
    const { world, streets: S } = this.G, V = this.G.vines; let b = null; const L = this.vines = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = V.square(Math.floor(this.x / 24) + i, Math.floor(this.z / 24) + j).a; for (let n = 0; n < q.length; n += 3) L.push([q[n], q[n + 1], q[n + 2]]); }
    for (const v of L) { const d = Math.hypot(v[0] - this.x, v[1] - this.z); if (!b || d < b.d) b = { v, d }; } this.yaw = b.v[2]; // the rows run along (cos, sin) of this
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), off = v => (v[1] - b.v[1]) * c - (v[0] - b.v[0]) * s, rows = [...new Set(L.map(v => Math.round(off(v) * 10) / 10))].sort((a, q) => a - q), here = (this.z - b.v[1]) * c - (this.x - b.v[0]) * s, hi = rows.find(r => r > here) ?? 0, lo = [...rows].reverse().find(r => r <= here) ?? 0;
    this.lane = (hi + lo) / 2; this.half = Math.max(.9, (hi - lo) / 2); this.o = b.v; const at = (u, w) => [b.v[0] + c * u - s * w, b.v[1] + s * u + c * w]; this.at = at; const u0 = (this.x - b.v[0]) * c + (this.z - b.v[1]) * s; this.u0 = u0; this.boss = [...at(u0 + .2, this.lane + .35)];
    this.spots = L.filter(v => { const w = off(v); return Math.abs(w - hi) < .2 || Math.abs(w - lo) < .2; }).map(v => ({ v, u: (v[0] - b.v[0]) * c + (v[1] - b.v[1]) * s, w: off(v), side: Math.sign(this.lane - off(v)) })).filter(q => q.u - u0 > 2 && q.u - u0 < 46).sort((a, q) => a.u - q.u);
    const [cx, cz] = at(u0 - 1.7, this.lane - .1), f = await new Fleet(world.scene, 'harvest_crates', [{ x: cx, y: S.height(cx, cz), z: cz, yaw: this.yaw }], { near: 30, far: 160 }).load(); if (f) { for (const q of [f.a, f.b]) for (const m of q?.meshes || []) await this.G.firsts.ready(m, world.scene); f.dirty = true; world.fleets.push(f); }
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }); this.kinds = [bunch(DARK, 3), bunch(DARK, 9), bunch(PALE, 5)].map(g => { const m = new THREE.Mesh(merge(g), skin); m.castShadow = m.receiveShadow = true; return m; }); const g = this.group = new THREE.Group(); world.scene.add(g); for (const m of this.kinds) { m.position.set(this.x, -40, this.z); g.add(m); await this.G.firsts.ready(m, world.scene); } return this;
  }
  /** The foreman and two who are at it already stand there whenever she comes near. */
  crew() {
    const P = this.G.traffic.people, c = Math.cos(this.yaw), s = Math.sin(this.yaw), who = [['chore_man', ...this.boss, Math.atan2(c, -s) - 1.1], ['shopper_woman', ...this.at(this.u0 + 9, this.lane + this.half * 2 + .5), Math.atan2(-s, -c)], ['old_man', ...this.at(this.u0 + 15, this.lane - this.half * 2 - .5), Math.atan2(s, c)]]; this.men ||= [];
    who.forEach(([id, x, z, yaw], i) => { if (this.men[i] && P.p.includes(this.men[i])) return; this.men[i] = P.make({ id, x, z, yaw, mode: 'stand', how: 'work', spot: 8.2e6 + i, home: [x, z, yaw] }); });
  }
  step(dt) {
    const p = this.F.pos, d = Math.hypot(p.x - this.x, p.z - this.z); if (!this.kinds) return; if ((this.t += dt) > 1) { this.t = 0; if (d < 90) this.crew(); }
    const J = this.job; if (!J) return; J.left -= dt; if (!this.F.on || d > 75 || this.F.floor) return this.end(true); if (J.left <= 0 || J.good >= J.need && !this.F.act) return this.end();
    let b = null, bd = 1e9; for (const q of J.hang) if (q.ripe) { const r = Math.hypot(q.x - p.x, q.z - p.z); if (r < bd) { bd = r; b = q; } } if (!b) return this.end(); const a = Math.atan2(b.x - p.x, p.z - b.z) - (this.G.bike.camYaw || 0), T = Math.ceil(J.left); this.F.ask.chase(`${J.good} of ${J.need} ripe bunches`, `${Math.floor(T / 60)}:${String(T % 60).padStart(2, '0')}`, a);
  }
  near() { const J = this.job, p = this.F.pos; let b = null, d = 1.25; for (const q of J.hang) { const r = Math.hypot(q.x - p.x, q.z - p.z); if (r < d) { d = r; b = q; } } return b; }
  free() { const F = this.F; return F.on && !F.floor && !F.away && !F.act && !F.shot && !F.ask.open; }
  hint() { if (!this.kinds || !this.free()) return ''; if (this.job) { const q = this.near(); return q ? `<kbd class="tap">E</kbd> Cut the ${q.ripe ? 'ripe' : 'green'} bunch` : ''; } return this.close() ? '<kbd class="tap">E</kbd> Ask for a day’s work' : ''; }
  close() { return Math.hypot(this.F.pos.x - this.boss[0], this.F.pos.z - this.boss[1]) < 2.6; }
  key(k) {
    if (k !== 'use' || !this.kinds || !this.free()) return false; const F = this.F; if (this.job) { const q = this.near(); if (!q) return false; this.cut(q); return true; } if (!this.close()) return false; if (this.G.vila.work?.of('harvest').shifts || this.hired) { this.G.vila.work.ask('harvest'); return true; }
    F.ask.show({ chat: true, who: 'The foreman', title: 'Bon dia. Looking for work?', text: `Two rows, ${NEED} bunches, and we see. The ripe ones are dark. The green ones stay where they are: every green one in the box counts against you.`, options: [{ text: 'Give me the shears', go: () => this.begin() }, { text: 'Another day', go: () => {} }] }); return true;
  }
  /** A paid day: more bunches in less time with every step up. */
  shift(level) { return new Promise(ok => { this.begin(level, ok); }); }
  begin(level = 0, ok = null) {
    const S = this.G.streets, L = this.spots, c = Math.cos(this.yaw), s = Math.sin(this.yaw), seed = Math.floor(Math.random() * 1e4), order = L.map((q, i) => [hash(i, seed), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, RIPE + GREEN), hang = order.map((q, i) => { const ripe = i < RIPE, du = (hash(i, seed + 1) - .5) * 1.4, w = q.w + q.side * (.44 + .1 * hash(i, seed + 2)), [x, z] = this.at(q.u + du, w), m = this.kinds[ripe ? i % 2 : 2].clone(); m.position.set(x, S.height(x, z) + .84 + .22 * hash(i, seed + 3), z); m.rotation.y = hash(i, 4) * 6; m.scale.setScalar(1.4); this.group.add(m); return { x, z, m, ripe }; });
    this.job = { left: TIME - level * 4, need: NEED + level * 2, good: 0, bad: 0, hang, ok }; this.F.yaw = this.G.bike.camYaw = Math.atan2(c, -s); this.G.ui.toast('Into the rows!', 'Follow the arrow to the next ripe bunch. E cuts it.', '', 3200);
  }
  cut(q) {
    const F = this.F, J = this.job, V = (...a) => new THREE.Vector3(...a); F.yaw = Math.atan2(q.x - F.pos.x, F.pos.z - q.z); J.hang.splice(J.hang.indexOf(q), 1); const y0 = q.m.position.y;
    F.start('cut', .62, { pose: t => { const k = Math.sin(Math.PI * Math.min(1, t / .62)) ** .6; return handling(F.t, k * .75, V(-.09, .8, -.48), V(.1, 1.02, -.46)); }, move: t => { if (t > .26) q.m.position.y = y0 - (t - .26) * 1.4; }, end: () => { q.m.removeFromParent(); } }); setTimeout(() => this.G.sound.one?.('knock', .12, { rate: 2.2 }), 240);
    if (q.ripe) { J.good++; this.G.sound.ping?.(700 + J.good * 45, .12, .05); } else { J.bad++; this.G.ui.toast('That one was green', 'The foreman saw it.', '', 1600); }
  }
  end(gone) {
    const J = this.job; this.job = null; this.F.ask.chase(''); for (const q of J.hang) q.m.removeFromParent(); if (gone) return J.ok ? J.ok(null) : void this.G.ui.toast('Off without a word', 'The foreman takes his shears back.', '', 2600);
    if (J.ok) return J.ok({ score: Math.max(0, Math.min(1, J.good / J.need) - J.bad * .12), tips: J.good >= J.need ? Math.floor(J.left / 8) : 0, note: `${J.good} of ${J.need} ripe bunches${J.bad ? `, and ${J.bad} green ${J.bad === 1 ? 'one' : 'ones'} that should have stayed` : ' and not one green'}${J.good >= J.need ? `, with ${Math.ceil(J.left)} seconds to spare` : ''}.` });
    const ok = J.good >= NEED && J.bad < 3, said = ok ? (J.bad ? `${J.good} ripe, ${J.bad} green. I have seen worse, and he is still here. Be here at seven.` : `${J.good} ripe and not one green. Where have you been all summer? Be here at seven.`) : J.good >= NEED ? `${J.bad} green ones. That is not wine, that is vinegar. Come back next year.` : `${J.good} of ${NEED}. My grandmother picks faster, and she is only here for the shade.`;
    this.hired = ok; emit('vila', { id: 'harvest', hired: ok }); this.F.ask.show({ chat: true, sudden: true, who: 'The foreman', title: ok ? 'Hired' : 'Not this time', text: said, options: ok ? [{ text: 'And the wage?', go: () => this.G.vila.work.ask('harvest') }, { text: 'At seven, then', go: () => {} }] : [{ text: 'One more round', go: () => this.begin() }, { text: 'Fair enough', go: () => {} }] });
  }
}
