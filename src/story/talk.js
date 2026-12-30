// Two people talk: they are set face to face in the dark of a blink, the picture is cut from one to the other, and E brings the next line. Answers are chosen on the card of the walk (src/play/ask.js).
import { gait } from '../play/gait.js';
import { clamp } from '../data.js';
const APART = 1.5, turn = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);

export class Talk {
  constructor(story) { this.S = story; this.G = story.G; this.F = story.G.foot; }
  async begin(step) {
    const { S, G, F } = this, token = S.token, p = S.actor(step.with); this.over = false; this.p = this.shot = null; this.lines = [...step.lines]; this.with = step.with; S.hud.hush(); S.hud.talking(true); await S.hud.dark(true); if (token !== S.token) return;
    S.out(); if (G.drive.on) G.drive.leave(true); if (!G.walk.free) G.walk.begin(true); const q = p ?? S.actor(step.with, true); this.p = q; if (!q) return void this.stop(); /* nobody can be made just now: the story goes on without the words */
    [q.x, q.z] = q.home; /* back from wherever a passer-by had pushed them */
    // she stands before them where there is room, first where they look
    let at = null; for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const w = q.home[2] + a, o = { x: q.x + Math.sin(w) * APART, z: q.z - Math.cos(w) * APART }, r = { ...o }; if (G.streets.resolve(r, .4) || G.streets.bumpPosts(r, .35) || S.vanNear(o, 1.2)) continue; at = o; break; } at ??= { x: q.x + Math.sin(q.home[2]) * APART, z: q.z - Math.cos(q.home[2]) * APART };
    F.ask.close(); F.act = null; G.drive.theft.busy = false; /* a theft that this cuts short never ends by itself */ F.pos.set(at.x, 0, at.z); F.yaw = F.yaw0 = G.bike.camYaw = turn(at, q); F.v = 0; F.y = F.ground(); q.yaw = q.home[2] = turn(q, at);
    F.start('story', Infinity, { pose: () => gait({ t: F.t, cycle: 0, v: 0, cut: F.cut }) }); F.act.private = true; F.act.hurry = () => this.next(); this.side = this.free(q, at); this.room(); this.next(); await S.hud.dark(false);
  }
  /** Two others talk, in the room she is in: she listens from where she stands. */
  async overhear(step) {
    const { S, G, F } = this, token = S.token, R = G.vila[step.room]; this.over = false; this.p = this.shot = null; this.lines = [...step.lines]; S.hud.hush(); S.hud.talking(true); await S.hud.dark(true); if (token !== S.token) return; if (!R.on) await R.enter(R.post); if (token !== S.token) return;
    const [x, y, z, yaw] = R.nook, d = APART * .42, c = Math.cos(yaw), s = Math.sin(yaw), P = G.traffic.people, w = R.S.world(x, y, z, 0); for (const q of P.p) if (Math.hypot(q.x - w.x, q.z - w.z) < 2.3) q.gone = 1; this.two = {};
    step.who.forEach((id, i) => { const A = S.book.actors[id], m = i ? 1 : -1, k = P.k; P.k = A.seed; const p = R.stand({ id: A.look, style: A.style, pal: A.colours, x: x + c * d * m, y, z: z + s * d * m, yaw: yaw - m * Math.PI / 2, role: 'idle' }); P.k = k; if (p) { p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; this.two[id] = p; } }); if (step.who.some(id => !this.two[id])) return void this.stop();
    [this.p, this.q] = step.who.map(id => this.two[id]); F.act = null; F.start('story', Infinity, { pose: () => gait({ t: F.t, cycle: 0, v: 0, cut: F.cut }) }); F.act.private = true; F.act.hurry = () => this.next(); this.side = R.nookSide ?? 1; this.next(); await S.hud.dark(false);
  }
  /** On which side of the two the lens has more room. */
  free(q, at) { const w = turn(at, q), room = s => { const dx = Math.cos(w) * s, dz = Math.sin(w) * s; return this.G.bike.feel.room(at.x, 1.6, at.z, dx - Math.sin(w), dz + Math.cos(w), 2) + this.G.bike.feel.room(q.x, 1.6, q.z, dx + Math.sin(w), dz - Math.cos(w), 2); }; return room(1) >= room(-1) ? 1 : -1; }
  next() {
    const { S, F } = this; if (this.over || F.ask.open) return; const l = this.lines.shift(); if (!l) return this.close();
    if (l.choose) { this.frame('you'); return F.ask.show({ chat: true, who: S.name(this.with), title: 'What do you say?', options: l.choose.map(c => ({ text: c.say, go: () => { this.lines.unshift({ who: 'you', say: c.say }, ...(c.then || [])); this.next(); } })) }); }
    this.frame(l.who); S.hud.say(S.name(l.who), l.say); this.G.sound.ping?.(l.who === 'you' ? 520 : 440, .05, .03, 'triangle'); if (l.gesture && this.p) this.G.street.bodies.gest(this.p, l.gesture, 2);
  }
  /** The lens looks over the shoulder of whoever listens. */
  frame(who) { this.who = who; this.t = 0; this.aim(); }
  aim() {
    const { F, p } = this, q = this.two && this.q, me = q ? { x: q.x, z: q.z, y: q.y } : { x: F.pos.x, z: F.pos.z, y: F.y }, it = { x: p.x, z: p.z, y: p.y }, mine = this.who === 'you' || q && this.two[this.who] === q, [a, b] = mine ? [it, me] : [me, it], w = turn(a, b), s = this.side * (mine ? -1 : 1), near = .85 - .16 * clamp(this.t / 6, 0, 1), fx = Math.sin(w), fz = -Math.cos(w), rx = -fz * s, rz = fx * s;
    const h = mine ? 1.56 : 1.55 * p.scale; F.shot = this.shot = { from: [a.x - fx * near + rx * .55, a.y + 1.66, a.z - fz * near + rz * .55], at: [b.x + rx * .12, b.y + h - .07, b.z + rz * .12], fov: 36 };
  }
  /** Whoever speaks stays where they stand and looks at her: the crowd would let them step aside for a passer-by, and turn round to greet one. */
  hold() { if (this.two) return; const p = this.p, [x, z, yaw] = p.home; p.x = x; p.z = z; p.yaw = yaw; p.v = 0; }
  /** Nobody else stands between the two and the lens. */
  room() { const { p, F } = this; for (const q of this.G.traffic.people.p) if (q !== p && !q.g && Math.min(Math.hypot(q.x - p.x, q.z - p.z), Math.hypot(q.x - F.pos.x, q.z - F.pos.z)) < 2.6) q.gone = 1; }
  step(dt) { this.t += dt; if (!this.over && this.p && this.shot) { if (this.F.act?.name !== 'story' || this.G.drive.on) this.close(); /* she has gone: bike, pigeon, car or map */ else this.hold(); } if (!this.over && this.p && this.F.shot === this.shot && this.shot) this.aim(); return this.over; }
  close() { if (this.over) return; this.over = true; this.stop(); }
  /** Ends it, however far it has come; may be called twice. */
  stop() { const F = this.F; this.over = true; if (F.act?.name === 'story') { F.act = null; F.ask.close(); F.glide(); } if (F.shot === this.shot) F.shot = null; this.shot = null; if (this.two) for (const p of Object.values(this.two)) p.gone = 1; this.two = this.q = null; this.S.hud.talking(false); }
}
