// A film before or after a mission, played in the town itself and not from a recording: shots from a file in cities/<name>/data/story, each set up behind black, with a moving lens, words under the picture and music. Space, Enter or E leaves it.
//   await film.play('opening')   'seen' or 'skipped'; after 'seen' she stands where the last shot left her
// A shot: set (one of SETS), sec, eye and look (places the lens goes through and looks at), lens (degrees, from and to), say [[from, to, words]], card [from, to, name, line], music (a phrase of theme.js). Places are metres of the town, y counted from the street; at the station they are [metres behind the front of the standing train, metres from the edge, metres over her eyes' floor].
import { bird } from '../pigeon/bird.js'; import { gait } from '../play/gait.js'; import { clamp, lerp } from '../data.js'; import { Theme } from './theme.js';
const DIM = .3, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
/** A smooth way through all points: u 0..1. */
const along = (P, u) => { const n = P.length - 1, s = Math.min(n - 1e-6, u * n), i = Math.floor(s), t = s - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
/** It sets off and lands softly, and never stands: at either end it still goes at a third of its pace. */
const glide = u => { const e = u * u * (3 - 2 * u); return lerp(u, e, .66); };

export class Film {
  constructor(story) { this.S = story; this.G = story.G; this.on = false; }
  async play(M) {
    const { S, G } = this, F = G.foot, token = S.token; this.on = true; this.quit = this.off = false; this.shot = null; this.drawn = null; S.hud.film(true, () => this.skip()); this.fire = M.shots.some(s => s.set === 'fire') && import('../vila/festa-foc.js').then(async m => { const A = m.foc(G); await A.need(); return A; }).catch(e => { console.error('film', e); return null; }); /* the devils dress while the first pictures run */
    try {
      for (const s of M.shots) {
        if (this.quit || token !== S.token) break; if (s.clock && G.ui.saved.clock !== s.clock) G.play.A.when(s.clock); if (s.set !== 'platform') this.place = null; /* metres of the town, unless a station says otherwise */ await SETS[s.set].call(this, s); if (this.quit || token !== S.token) break; if (s.missing) continue;
        this.next = M.shots[M.shots.indexOf(s) + 1]; this.act(); G.fly = null; F.blend = null; this.t = 0; this.shot = s; this.aim(); await wait(s.settle ?? 220); if (this.quit || token !== S.token) break; this.theme ??= G.sound.m ? new Theme(G.sound.m.c, G.sound.m.lim) : null; this.theme?.play(s.music); S.hud.dark(false);
        await new Promise(ok => this.over = ok); if (!this.quit && s !== M.shots.at(-1)) await S.hud.dark(true); SETS[s.set].end?.call(this);
      }
    } finally { this.end(); } return this.quit || token !== S.token ? 'skipped' : 'seen';
  }
  /** She stands still and nothing else has the keys. */
  act() { const F = this.G.foot; F.act = null; F.start('story', Infinity, { pose: () => gait({ t: F.t, cycle: 0, v: 0, cut: F.cut }) }); F.act.private = true; F.act.hurry = () => this.skip(); }
  /** Once a picture, while the game runs: behind the menu it waits. */
  step(dt) {
    const s = this.shot; if (!s || !this.over) return; const F = this.G.foot; if (F.act?.name !== 'story' || !F.on || this.G.drive.on || bird.on) { this.off = true; return this.skip(); } /* she went off on her own */ this.t += dt; const t = this.t; this.theme?.tick(); this.live?.(dt); this.aim();
    const l = s.say?.find(([a, b]) => t >= a && t < b), c = s.card && t >= s.card[0] && t < s.card[1] ? s.card : null; this.S.hud.caption(l?.[2]); this.S.hud.card(c); if (t >= s.sec - DIM) { const f = this.over; this.over = null; f(); }
  }
  aim() {
    const s = this.shot, u = glide(clamp(this.t / s.sec, 0, 1)), k = still() ? .5 : u, e = along(s.eye, k), l = along(s.look, k), place = this.place ?? (p => p), a = place(e), b = place(l), far = Math.hypot(a[0] - b[0], a[2] - b[2]) * .0022, t = this.t; /* a hand holds it */
    if (!still()) { b[0] += far * Math.sin(t * .83); b[1] += far * .7 * Math.sin(t * 1.13 + 1); b[2] += far * Math.sin(t * .71 + 2); } this.G.foot.shot = this.view = { from: a, at: b, fov: lerp(...s.lens, k) };
  }
  skip() { if (!this.on || this.quit) return; this.quit = true; const f = this.over; this.over = null; f?.(); }
  end() { if (!this.on) return; const F = this.G.foot; this.next = null; for (const k in SETS) SETS[k].end?.call(this); this.theme?.stop(); this.theme = null; this.on = false; this.live = this.place = this.over = null; if (F.shot === this.view) F.shot = null; if (F.act?.name === 'story') { F.act = null; if (!this.quit) F.glide(); } this.shot = null; this.S.hud.film(false); }
}

/** Behind black: each brings the town, the hour and whoever plays to where the shot begins. end(): puts away what it brought. */
const SETS = {
  async open(s) { await this.G.walk.set(...s.stand, 0); await wait(500); },
  /** Two people among the vines. with: { who, at, yaw }: somebody of story.json beside her. */
  async vines(s) {
    const { G, S } = this, F = G.foot, [x, z] = s.stand, rad = Math.PI / 180, q = s.with, at = { x: q.at[0], z: q.at[1], yaw: q.yaw * rad }; if (Math.hypot(F.pos.x - x, F.pos.z - z) > 3 || F.deep) { await G.walk.set(x, z, s.yaw * rad); await wait(900); }
    F.act = null; F.pos.set(x, 0, z); F.yaw = F.yaw0 = G.bike.camYaw = s.yaw * rad; F.y = F.ground(); const p = this.other ??= S.person(q.who, at); this.live = () => { if (!p) return; p.x = at.x; p.z = at.z; p.yaw = at.yaw; p.v = 0; for (const o of G.traffic.people.p) if (o !== p && !o.g && Math.hypot(o.x - x, o.z - z) < 9) o.gone = 1; }; this.live();
  },
  /** The last minute of the Ball de Foc, as the feast itself plays it (src/vila/festa-foc.js), without its game. from: the second of the finale at which it begins. */
  async fire(s) {
    await this.G.walk.set(...s.stand, 0); const A = await this.fire; if (!A || this.quit) return void (s.missing = !A); const { RING } = await import('../vila/festa-way.js'); A.play(); await wait(0); A.phase = 'end'; A.e = s.from; A.told = 0; A.t = 12; A.S = 1e3; A.put(...s.stand, 1.6);
    for (const p of A.devils) { const a = p.i / 14 * Math.PI * 2; A.folk.put(p, RING.x + Math.sin(a) * 5.6, RING.z - Math.cos(a) * 5.6, a + Math.PI); } this.devils = A; this.G.traffic.people.clear();
  },
  /** A train of the R4 comes in. to: where it goes on to, which says on whose platform she gets off; before: seconds until it stands. */
  async train(s) {
    const { G } = this, F = G.foot, R = G.below.trains, [{ net, departures, runs, point }, Clock, { survey }] = await Promise.all([import('../transit/timetable.js'), import('../transit/clock.js'), import('../transit/kit/platform.js')]); await net(); if (this.quit) return; const id = 'vilafranca', St = await G.below.enter({ station: id }), now = Clock.now(); if (this.quit) return;
    const D = departures(id, { day: now.day, s: now.s - 1900 }, 12, P => P.line.id === 'R4' && P.to === s.to).sort((a, b) => Math.abs(a.s - now.s) - Math.abs(b.s - now.s))[0]; if (!D) return void (s.missing = true); /* the nearest one before or after the hour of the story: the light outside hardly changes */
    Clock.at(now.day, D.s - 20); const run = runs(Clock.now(), r => r.id === D.run)[0], i = run.pattern.stops.findIndex(q => q.station === id), arrives = run.base + run.R.arr[i], leaves = run.base + run.R.dep[i], q = survey(id, St.facts.parts.find(p => p.line.includes('R4'))).all.find(q => q.i === run.pattern.way), side = R.sideOf(run.pattern.way, run.pattern.stops[i]) === -1 ? -1 : 1, head = run.pattern.at[i];
    const spot = (back, off, up = 0) => { const p = point(q.W, head - back, {}), k = side * (1.45 + off); return { x: p.x + Math.cos(p.yaw) * k, y: p.y + 1.05 + up, z: p.z + Math.sin(p.yaw) * k, yaw: p.yaw }; }; this.rail = { Clock, day: now.day, arrives, leaves, side, spot, St }; this.place = ([a, b, c]) => { const p = spot(a, b, c); return [p.x, p.y - F.lift, p.z]; };
    const me = spot(-14, 2.4); F.land(St.floors, me.x, me.z, me.y, me.yaw); Clock.at(now.day, arrives - s.before - 1.5); for (let n = 0; n < 60 && !(R.views.has(run.id) && [...R.tunnels.on.values()].every(c => c.mesh)); n++) await wait(50); if (!this.quit) Clock.at(now.day, arrives - s.before);
  },
  /** She has got off, and it leaves behind her. at: where she stands; leaves: seconds until it goes. */
  async platform(s) { const L = this.rail, F = this.G.foot; if (!L) return void (s.missing = true); const me = L.spot(...s.at); F.act = null; F.land(L.St.floors, me.x, me.z, me.y, me.yaw); this.G.bike.camYaw = me.yaw; this.G.bike.look = 0; L.Clock.at(L.day, L.leaves - s.leaves); },
};
/** She stays for the next shot of the same place, and goes with the film. */
SETS.vines.end = function () { this.live = null; if (this.on && !this.quit && this.next?.set === 'vines') return; if (this.other) this.other.gone = 1; this.other = null; };
SETS.fire.end = function () { this.devils?.stop(); this.devils = null; };
