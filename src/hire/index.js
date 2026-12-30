// The choice of a hire scheme at work in the game: the old hire ends, other signs stand on the maps, and a word at a bike that is not for her. The rules themselves are in docs/HIRE.md.
import { BCN } from '../city.js';
import { ICONS } from '../play/blips.js';
import { euro } from '../play/bikeloss.js';
import { bill } from '../play/fare.js';
import { BRANDS, hire, mine, rideWith } from './brands.js';
import { PENALTY } from './penalty.js';
if (!BCN) Object.assign(BRANDS.bicing, { name: 'Hire bike', colour: '#35595f', said: 'A hire bike. A grey-green one.', hue: 'Grey-green', rest: 'not many' }); // the town has no public bikes: no scheme's name. Said here because the cover, which reads brands.js, may not import anything
const ROOM = 170; // metres round her in which stands with room show on the maps

export class Schemes {
  /** o: { bike, game, foot, walk, ui, props, A, gps(), again(): back on the street from a dock } */
  constructor(o) {
    Object.assign(this, o); this.was = hire.brand; this.drawn = new Set(); this.near = new Set(); this.t = 0; this.A.scheme = id => this.choose(id); addEventListener('brand', () => this.change()); const word = this.foot.hint.bind(this.foot), key = this.foot.key.bind(this.foot);
    this.foot.ended = () => this.end(); this.foot.tied = () => this.tied(); this.foot.hint = () => word() || this.word(); this.foot.key = k => k === 'use' && this.foot.active && !word() && this.word(true) || key(k); const beat = this.game.update.bind(this.game); this.game.update = (dt, ...a) => { this.step(dt); return beat(dt, ...a); };
  }
  /** From the menu. A bike that stands in the street, on the meter, ties her to its scheme. */
  choose(id) {
    if (!BRANDS[id] || id === hire.brand) return false; const L = this.foot.left; if (this.foot.active && L && !L.dock) { this.ui.toast('End this hire first', `Your ${mine().name} is still out there, and the meter runs.`, '', 3600); return false; } rideWith(id); return true;
  }
  change() {
    const G = this.game, F = this.foot, now = hire.brand, was = this.was; if (now === was) return; this.was = now; const back = s => { if (s.rack) this.props.racks.hand(s, was); else { s.b.gone = false; s.p.state.light = 0; for (const f of [this.props.dockPosts, this.props.dockBikes]) if (f) f.dirty = true; } };
    if (G.docked) { const s = G.docked.slot; this.again(); back(s); } else if (F.active) { if (F.left?.slot) { back(F.left.slot); F.left = null; this.walk.begin(true); /* no bike, no hire, no meter */ } this.bike.locked = false; } else G.trip = { from: 'the street', t: 0, m: 0 };
    this.signs(true); this.ui.toast(BRANDS[now].name, now === 'bicing' ? `Hire and return at the ${BCN ? 'red ' : ''}docks.` : 'Take one and leave it at the bike stands, never at a Bicing dock.', now === 'bicing' ? '' : 'Only bikes of this company open for you.', 5200);
  }
  /** She wants to go on without her bike. A shared one on the meter does not find its own way home as Bicing's does: true if she has to say first where it stays. */
  tied() {
    const F = this.foot, L = F.left, fee = PENALTY[hire.brand]; if (!fee || F.on && (!L || L.dock || L.away)) return false;
    if (F.on) F.ask.show({ title: `Your ${mine().name} is on the meter`, text: 'It is not at a bike stand. Fetch it, or end the hire where it stands.', ...F.loss.warning(), options: [{ text: 'Let the meter run' }, { text: 'End the hire there', note: `${euro(fee.euros)} extra`, go: () => this.end() }] });
    else if (Math.abs(this.bike.v) > 2.2) this.ui.toast('Stop first', 'Then lock it at a bike stand, or leave it here.', '', 2400); else if (F.near0(F.pos.x, F.pos.z)) this.ui.toast('Lock it first', 'You are at the bike stands. There the hire ends without a penalty.', '', 3200); else F.offer(); return true;
  }
  /** The hire ends away from the stands: the penalty of the company goes on the bill, and the bike waits in the street for whoever comes next. */
  end() {
    const F = this.foot, T = this.game.trip, L = F.left, fee = PENALTY[hire.brand], rows = [...bill(F.loss.minutes, T.fines), ['Not at a bike stand', fee.euros]], total = rows.reduce((a, q) => a + q[1], 0), S = this.ui.saved;
    S.trips = (S.trips || 0) + 1; S.spent = (S.spent || 0) + total; this.ui.save(); F.loss.stop(); this.props.racks.abandon({ x: L.x, y: L.y, z: L.z, yaw: L.yaw }, hire.brand); F.left = null; this.walk.begin(true);
    F.ask.show({ title: 'Hire ended in the street', text: 'At a bike stand it would have cost nothing extra.', rows: [...rows.map(([a, b]) => [a, euro(b)]), ['To pay', euro(total)]], sum: true, source: fee.source, options: [{ text: 'Pay, and walk on' }] });
  }
  /** What somebody on foot is told beside a bike that is not hers to take. aloud: she tried. */
  word(aloud) {
    const F = this.foot, p = F.pos; if (F.away || F.busy || this.walk.drive?.on || F.ask.open || F.left && !F.left.dock) return ''; let b = null, bd = 1.5; const fx = Math.sin(F.yaw), fz = -Math.cos(F.yaw); for (const s of this.props.racks.near(p.x, p.z, 2)) { if (s.b.gone || s.hers) continue; const x = s.b.x - p.x, z = s.b.z - p.z, d = Math.hypot(x, z), at = d - .6 * (x * fx + z * fz) / d; /* they stand close: the one she looks at */ if (at < bd) { bd = at; b = s; } }
    const other = b && BRANDS[b.b.brand], dock = !b && hire.brand !== 'bicing' && this.props.docks.some(d => Math.abs(d.x - p.x) < 30 && Math.abs(d.z - p.z) < 30 && d.slots.some(q => !q.b.gone && Math.hypot(q.b.x - p.x, q.b.z - p.z) < 1.9)); if (!b && !dock) return ''; const name = other?.name || (dock ? 'Bicing' : '');
    if (aloud) { this.ui.toast(name ? `This one is a ${name}` : 'Somebody’s own bicycle', name ? `You ride with ${mine().name}. Change it in the menu, under Ride.` : 'Locked. As it should be.', '', 3200); this.foot.sound.one('gear', .12, { rate: .7 }); return true; } return name ? `A ${name}. You ride with ${mine().name}` : '';
  }
  step(dt) { if ((this.t -= dt) > 0) return; this.t = .5; this.signs(); }
  /** Every bike of her scheme in the city, and the stands with room round about. Bicing has its docks on the maps already. */
  signs(anew) {
    const G = this.gps(), R = this.props.racks; if (!G) return; const shared = hire.brand !== 'bicing';
    if (anew || this.of !== hire.brand || this.seen !== R.version && performance.now() - this.when > 3000) { this.seen = R.version; this.when = performance.now(); if (this.of !== hire.brand) { this.of = hire.brand; Object.assign(ICONS.share, { c: mine().colour, name: `${mine().name} bikes` }); G.blips.sprites.clear(); } const old = this.drawn, all = this.drawn = new Set(); if (shared) for (const { x, z, n } of R.standing(hire.brand)) { const id = `share ${x} ${z}`; all.add(id); if (G.blips.get(id)?.count !== n) G.add({ id, x, z, icon: 'share', label: `${mine().name}, bike stands`, count: n, least: .13, data: { text: n === 1 ? 'One bike.' : `${n} bikes.` } }); } for (const id of old) if (!all.has(id)) G.remove(id); }
    const p = this.bike.pos, old = this.near, now = this.near = new Set(); if (shared && !this.foot.active) for (const d of R.here) { const n = d.slots.filter(q => q.b.gone && !q.hers).length; if (!n || Math.hypot(d.x - p.x, d.z - p.z) > ROOM) continue; const id = 'stands ' + d.id; now.add(id); if (G.blips.get(id)?.count !== n) G.add({ id, x: d.x, z: d.z, icon: 'stands', label: d.name, count: n, data: { text: `Room for ${n}.` } }); } for (const id of old) if (!now.has(id)) G.remove(id);
  }
}
