// The diada itself: she comes in through the crowd, the colla asks her what to try, she calls the pinya together, takes her place in it and holds the tower: against its lean, and in time with the gralla. Three rounds and a pilar; between them the other groups have their turn.
// Known: three rounds and a last one of pilars (Catalan Wikipedia, "Diada castellera"); the four groups are those of 2026 (diada-square.js); the gralles begin with the terços or a higher storey, trill for the aleta and turn while they come down (Catalan Wikipedia, "Música de castells").
// INVENTED: that she may choose, every face, what the other groups try here and that it all takes four minutes. Nobody ever falls: a tower that cannot be held is taken down in order.
import * as THREE from 'three';
import { H } from '../land.js'; import { cellOf } from '../pack.js'; import { emit } from '../play/bus.js';
import { Colla, rnd } from './figarot-people.js'; import { Tower } from './figarot-tower.js'; import { Toc } from './figarot-music.js'; import { WORDS } from './figarot-words.js'; import { panel, pushing } from './figarot.js'; import { gralla, lead, timbal } from './figarot-poses.js';
import { Throng } from './diada-crowd.js'; import { BAND, balconies, COLLES, HER, LANE, LEAD, T, homes, places } from './diada-square.js'; import { BEST, CALLS, CASTELLS, PILARS, POINTS, SAY } from './diada-castells.js'; import { SquareSound } from './diada-sound.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, soft = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, off = a => Math.atan2(Math.sin(a), Math.cos(a));
const HERE = 1.6, BAR = 1.2, PLACE = [T[0] + Math.sin(HER) * HERE, T[1] + Math.cos(HER) * HERE], FREE = [T[0] + Math.sin(HER) * 4.95, T[1] + Math.cos(HER) * 4.95], PLAYS = [['gralla', 5]], RESTS = [['down', 13]]; // where she stands in the pinya, and between two rounds
const TABLES = ['taula_terrassa', 'terrassa_petita'], num = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

export class Day {
  constructor(G) {
    Object.assign(this, { G, F: G.foot, on: false, soon: [], clock: 0, joy: 0, height: 0 }); const S = G.streets, y0 = this.y0 = S.height(...T) + H(...T);
    /** The square as the tower wants a floor: places are those of the world, and whoever stands low stands on the paving. */
    this.S = { world: (x, y, z, yaw) => ({ x, y: y + (y < y0 + 2 ? (S.height(x, z) + H(x, z) - y0) * (1 - Math.max(0, y - y0) / 2) : 0), z, yaw }) };
    this.F.more.push({ key: k => this.key(k), hint: () => this.hint() }); this.F.before.add(dt => { if (this.on) this.step(dt); }); G.below.use({ frame: dt => { if (this.on) this.draw(dt); } });
    addEventListener('keydown', e => { if (e.code === 'KeyV' && this.game && !e.repeat && G.mode === 'ride') this.look = (this.look + 1) % 4; });
  }
  async build() { const { G } = this, c = this.colla = new Colla(G, G.scene, 250); c.C.renderer = G.renderer; this.throng = await new Throng(G, G.scene, c, T).cast(); await G.firsts.ready(this.throng.group, G.scene); for (const o of c.parts) await G.firsts.ready(o, G.scene); c.hide(); return this; }

  // ---------- the square is made ready, and given back
  async play() {
    this.stop(); this.on = this.busy = true; const id = this.id = Symbol('day'), G = this.G, veil = this.veil; veil.style.opacity = 1; const over = new Promise(ok => { this.over = ok; });
    try { await this.houses(); if (this.id !== id) return null; this.clear(); this.people(); const [a, b] = LANE, yaw = Math.atan2(b[0] - a[0], a[1] - b[1]); await G.walk.set(...a, yaw, true); if (this.id !== id) return null; this.F.view = 1; G.bike.camYaw = G.walk.head = yaw; G.camera.userData.cut = true; } finally { if (this.id === id) { this.busy = false; setTimeout(() => { if (!this.veiled) veil.style.opacity = 0; }, 350); } }
    this.rounds = []; this.round = 0; this.phase = 'in'; G.ui.toast('Plaça de la Vila, full', 'They make way for whoever wears a sash. Walk through to the green shirts: they need arms.', '', 6500); return over;
  }
  /** The walls of the houses come with their cells: without them people would be put into the shops. */
  async houses() { const C = this.G.cells, k = cellOf, t = performance.now(), all = () => [-30, 45].every(a => [-30, 45].every(b => { const c = C.live.get(`${k(T[0] + a)}_${k(T[1] + b)}`); return !c || c.state === 'ready'; })); await this.G.there(); while (!all() && performance.now() - t < 9000) await new Promise(r => setTimeout(r, 120)); }
  /** Takes away what does not stand there on this day: the tower of the album, the tables, whoever strolls about. */
  clear() {
    const { G } = this, m = G.world.marks.find(q => q.id === 'castell_vilafranca'), P = G.traffic.people, K = this.kept = { m, sight: m?.sight, reach: m?.reach, hush: P.hush, tables: [] }; if (m) { m.sight = 0; m.reach = -1; if (m.near) m.near.visible = false; } P.hush = true; if (G.game?.houses) G.game.houses.quiet = Infinity; /* nobody reads out the fronts of the houses today */ G.vila.place = this.plate = { street: 'Plaça de la Vila', hood: 'Sant Fèlix, 30 August', cross: '', two: true };
    for (const id of TABLES) { const f = G.props.squares?.f.get(id); if (!f) continue; for (const q of f.grid.near(T[0], T[1], 62)) if (!q.gone && Math.hypot(q.x - T[0], q.z - T[1]) < 62) { q.gone = true; K.tables.push([f, q]); } f.dirty = true; }
  }
  people() {
    const c = this.colla, { S } = this; this.throng.fill([...balconies(this.G), ...places(this.G.streets)]); this.homes = homes(); const put = (x, z, o) => { const w = S.world(x, this.y0, z, Math.atan2(T[0] - x, z - T[1])), p = c.add({ low: 1, live: 1, ...o }); if (p) Object.assign(p, w); return p; };
    this.band = BAND.map(([x, z, k], i) => put(x, z, { n: 30 + i, hat: 'band', pose: k === 'g' ? gralla : timbal, wear: k === 'g' ? RESTS : [['timbal', 0], ['stickR', 13], ['stickL', 9]], hit: [0, 0], who: ['polo_man', 'linen_woman', 'office_man', 'chore_man', 'student_f'][i] })); this.head = put(...LEAD, { n: 40, who: 'old_man', pose: lead, hat: null }); this.colla.shade = 11; this.raise(CASTELLS[0]); this.G.vila.figarot?.sash(1);
    const m = this.G.sound?.m; if (m) { this.toc = new Toc(m.c, m.lim); this.noise = new SquareSound(m.c, m.lim); this.talk = .55; }
  }
  /** The people of a tower, waiting about its place. */
  raise(c, o = {}) { this.tower?.clear(); const t = this.tower = new Tower(this.colla, this.S, [T[0], this.y0, T[1]], { n: c.n, high: c.high, folre: c.folre, pace: 2.5, called: 1, gap: HER, turn: c.n === 1 ? HER + PI : HER + PI / c.n, homes: this.homes, ...o }); for (const p of [...t.ring, ...t.fol]) p.rough = 7.5; /* so many, and half hidden: the plain figure does from here on */ t.lean = HER + PI / 2; t.on = (what, name, l) => this.told(what, name, l); return t; }
  /** Ends it at once, at any moment, and gives the square back as it was. */
  stop() {
    if (!this.on) return; const { G, F } = this, K = this.kept; this.on = this.busy = false; this.id = null; this.soon.length = 0; this.phase = ''; this.release(); this.tower?.clear(); this.tower = null; this.throng.empty(); this.colla.clear(); this.band = this.head = null; G.vila.figarot?.sash(0); if (F.ask.open && this.asked === F.ask.now) F.ask.close(); this.asked = null; F.ask.chase('');
    if (K) { if (K.m) { K.m.sight = K.sight; K.m.reach = K.reach; } G.traffic.people.hush = K.hush; if (G.game?.houses) G.game.houses.quiet = performance.now() + 4000; for (const [f, q] of K.tables) { q.gone = false; f.dirty = true; } this.kept = null; if (G.vila.place === this.plate) G.vila.place = null; } if (this.toc) { this.toc.part = null; this.toc.heard(0); } this.noise?.stop(); this.noise = this.toc = null; if (/^Plaça de la Vila, full/.test(G.ui.toastEl.textContent)) G.ui.toastEl.classList.add('off'); const v = this.veil; this.veiled = false; v.style.opacity = 0; const o = this.over; this.over = null; o?.(null);
  }
  /** Her hands and the camera are her own again. */
  release() { const F = this.F; if (this.own) F.view = this.eyes; this.game = null; this.throng.bare = .8; this.panel?.remove(); this.panel = null; if (F.act?.name === 'diada') F.act = null; if (F.shot === this.own) F.shot = null; this.own = null; }
  finish(r) { const o = this.over; this.over = null; o?.(r); }

  get veil() { return this.G.below.trains.ride.veil; }
  /** Behind a short dark moment something else stands there. */
  cut(work, then) { const v = this.veil; this.veiled = true; v.style.opacity = 1; this.after(.34, () => { work(); this.G.camera.userData.cut = true; this.after(.16, () => { this.veiled = false; v.style.opacity = 0; then?.(); }); }); }
  after(s, f) { this.soon.push([this.clock + s, f]); }

  // ---------- once a step, and once a picture
  step(dt) {
    this.clock += dt; if (this.busy) return; const F = this.F, d = Math.hypot(F.pos.x - T[0], F.pos.z - T[1]); for (let i = 0; i < this.soon.length; i++) if (this.soon[i][0] <= this.clock) { const [, f] = this.soon.splice(i--, 1)[0]; f(); if (!this.on) return; }
    if (F.floor || F.car || d > 46) return this.finish(null); if (!F.act) F.v = Math.min(F.v, d < 34 ? 1.9 : 9); // nobody runs through two thousand people
    if (this.phase === 'in') { const near = Math.hypot(F.pos.x - LEAD[0], F.pos.z - LEAD[1]) < 2.4; F.ask.chase(near || F.ask.open ? '' : 'Through to the green shirts', `${Math.round(d)} m`, off(Math.atan2(LEAD[0] - F.pos.x, F.pos.z - LEAD[1]) - this.G.bike.camYaw)); if (near && !this.met) { this.met = 1; this.choose(); } } else this.met = 0;
    this.hold(dt); this.sound(dt);
  }
  draw(dt) {
    const F = this.F, t = this.tower; if (!this.busy && !F.on) return this.finish(null); if (this.G.mode !== 'ride') dt = 0; const h = !t || t.state === 'home' ? .06 : t.load; this.height += (h - this.height) * Math.min(1, dt * 1.5); this.joy = Math.max(0, this.joy - dt / 7); const cheer = clamp(this.joy * 2.4, 0, 1);
    if (t) for (const p of t.men) if (p.mode === 'home') { p.up_ = this.height; p.clap = cheer; } if (this.head) { this.head.on = !!t && t.state !== 'home'; this.head.up_ = this.height; } this.throng.draw(dt, { gaze: this.height, joy: cheer, her: this.game || F.act ? null : F.pos }); this.colla.draw(dt);
  }
  /** What one hears: talk, hush, gralla. */
  sound(dt) {
    const c = this.toc, q = this.noise, g = this.game, on = !!c?.on, b = on ? c.beat : this.clock / .6; if (q) { this.talk += ((g?.quiet ? .02 : this.phase === 'others' ? .4 : g ? .3 : .62) - this.talk) * Math.min(1, dt * 1.6); q.heard(true, this.talk); } if (c) { c.heard(.42, 9000); c.play(); }
    for (const [i, p] of (this.band || []).entries()) if (p) { p.on = on; p.beat = b + i * .07; if (i < 3) p.wear = on ? PLAYS : RESTS; else { const s = b * 4 % 8; p.hit[0] = on ? Math.max(0, 1 - (s % 4) * .8) : 0; p.hit[1] = on ? Math.max(0, 1 - ((s + 2) % 4 % 2) * .8) : 0; } }
  }

  // ---------- what will they try?
  free() { const F = this.F; return this.on && !this.busy && !this.game && !F.act && !F.shot && !F.ask.open; }
  hint() { return this.free() && Math.hypot(this.F.pos.x - LEAD[0], this.F.pos.z - LEAD[1]) < 3 ? `<kbd class="tap">E</kbd> ${this.round ? 'On with the diada' : 'Talk to whoever leads the colla'}` : ''; }
  key(k) { if (k !== 'use' || !this.hint()) return false; this.choose(); return true; }
  ask(o) { this.F.ask.show({ chat: true, sudden: true, ...o }); this.asked = this.F.ask.now; if (o.source) this.F.ask.card.querySelector('.src').firstChild.textContent = 'Points: '; }
  get points() { return this.rounds.reduce((s, r) => s + r.points, 0); }
  choose() {
    const last = this.round >= 3, done = new Set(this.rounds.filter(r => r.points).map(r => r.id)), L = (last ? PILARS : CASTELLS).filter(c => !done.has(c.id)), was = this.rounds.at(-1);
    this.ask({ who: 'Whoever leads the green shirts', title: last ? 'And to end, a pilar' : ['First round', 'Second round', 'Third round'][this.round], text: this.round ? `${was?.points ? `${was.name} is in the bag.` : 'That one did not want to stand.'} ${num(this.points)} points so far. ${last ? 'How high do we dare?' : 'What now?'}` : 'You wear a sash, so you have arms. Look at the square, look at us, and say: what do we begin with?',
      options: [...L.map(c => ({ text: c.name, note: `${num(c.all)} points`, go: () => this.begin(c) })), { text: this.round ? 'Leave it at that' : 'Let me look around first', go: () => this.round ? this.end() : 0 }], source: [POINTS.name, POINTS.url] });
  }

  // ---------- the pinya: she calls them in, from the inside outwards
  begin(c) {
    const F = this.F, g = this.game = { c, t: 0, a: 0, v: 0, push: 0, over: 0, h: 0, cut: -9, kick: rnd(this.clock) * 50, firm: 1, grip: .5, good: 0, all: 0, call: 0 }; this.phase = 'tower'; this.look = 0; this.eyes = F.view; /* V turns that one too */ this.raise(c); this.throng.wear('green'); this.stand(PLACE); this.panel = pane(this.G.ui.root, d => { g.hand = d; }, () => this.beat()); this.panel.gauge(null); this.panel.tell(c.name, c.text, this.where()); F.shot = this.own = { from: [0, 0, 0], at: [0, 0, 0], fov: 56 }; this.aim(0); this.G.camera.userData.cut = true;
    F.start('diada', 1e9, { pose: () => pushing(this.clock, g.push, soft(.4, 1.6, g.t)), end: () => {} }); F.act.private = true; F.act.hurry = () => this.beat(); F.ask.chase(''); this.G.ui.toastEl.classList.add('off'); this.tower.gather(); this.after(.9, () => this.call());
  }
  where() { return `${this.round < 3 ? `Round ${this.round + 1} of 3` : 'Pilars'} · ${num(this.points)} points`; }
  stand([x, z]) { const F = this.F; F.pos.set(x, 0, z); F.v = 0; F.y = this.G.streets.height(x, z); F.yaw = this.G.bike.camYaw = this.G.walk.head = Math.atan2(T[0] - x, z - T[1]); }
  call() {
    const g = this.game; if (!g || g.call > 2) return; const L = CALLS.map((q, i) => ({ q, i, o: rnd(this.clock + i * 7.3) })).filter(q => q.i >= g.call).sort((a, b) => a.o - b.o), next = right => { const q = CALLS[g.call++]; this.tower.call(q.ring); if (q.ring > 5) { this.throng.close = 1; g.quiet = 1; } this.panel?.tell(right ? q.text : 'Not yet!', right ? q.say : `They bump into one another and sort it out: ${q.text.toLowerCase()} first. The pinya sits less firmly.`, this.where()); if (g.call < 3) this.after(right ? .75 : 1.5, () => this.call()); };
    if (L.length === 1) return next(true); g.asks = { next }; this.ask({ who: 'Place the pinya', title: 'Who goes in next?', text: g.call ? '' : 'From the inside outwards.', options: L.map(({ q, i }) => ({ text: q.text, note: q.note, go: () => { g.asks = null; if (i !== g.call) g.firm -= .13; next(i === g.call); } })) }); g.asks.card = this.F.ask.now;
  }

  // ---------- the tower
  word(k) { const w = SAY[k] || WORDS[k]; return w ? [w[0], w[1], this.where()] : ['', '', '']; }
  told(what, name) {
    const g = this.game, P = this.panel, M = this.toc, q = this.noise; if (what === 'home') { this.tower.wob = 0; return; } if (this.phase === 'others') { if (what === 'landed') this.tower.open(); return; } if (!g) return; const say = k => { const w = this.word(k); if (w[0]) P.tell(...w); }, jolt = k => { g.v += (rnd(g.t, 3) < .5 ? -1 : 1) * k * g.c.hard; };
    if (what === 'ready') { say('hush'); g.quiet = 1; this.after(this.throng.shut > .9 ? 1.2 : 2.4, () => { if (this.game === g && !g.back) this.tower.rise(); }); }
    if (what === 'climb') { if (name === g.c.music) { say('music'); g.music = true; M?.go('start'); } else say(name === 'segons' ? 'segon' : name === 'quint' || name === 'sisè' ? 'tronc' : name); jolt(name === 'folre' ? .05 : .13); } if (what === 'up') jolt(.08);
    if (what === 'full') { g.top = g.t; M?.go('wing'); if (M) M.high = 0; } if (what === 'down' && name === 'aixecador' && !g.back) say('tronc');
    if (what === 'landed') { g.landed = g.t; g.music = g.quiet = false; M?.go(g.back ? 'stop' : 'end'); this.tower.open(); this.throng.close = 0; if (g.back) { this.joy = .3; q?.shout('roar', .25); M?.cheer(.7); return; } this.joy = 1.15; q?.shout('roar', 1); M?.cheer(1.3); this.after(.7, () => this.toc?.cheer(1)); say('down'); }
  }
  /** The next bar on which all press together, by the clock of the music, or by her own count where no sound runs. Low down it is every second bar, high up each one. */
  due() {
    const g = this.game, M = this.toc, c = M?.c, live = c?.state === 'running' && M.part !== null; if (!g.music) return null; g.half = g.h > .6; if (!live) { const now = this.clock, step = g.half ? BAR : BAR * 2; g.t0 ??= now + BAR; let a = g.t0; while (a < now - .26) a += step; g.t0 = a; return { at: a, in: a - now }; }
    const now = c.currentTime, L = g.bars ??= [], last = M.log.at(-1)?.[1]; if (last !== undefined && last > now - 1 && L.at(-1)?.at !== last) L.push({ at: last, n: g.nb = (g.nb ?? -1) + 1 }); while (L.length && L[0].at < now - .26) L.shift(); const all = [...L, { at: M.t, n: (g.nb ?? -1) + 1 }], q = all.find(b => g.half || b.n % 2 === 0); return q ? { at: q.at, in: q.at - now } : { at: -1, in: 9 };
  }
  beat() {
    const g = this.game; if (!g) { if (this.phase === 'others') this.skip?.(); return; } const d = this.due(); if (!d || d.at < 0 || g.wing && !g.loaded || Math.abs(d.at - (g.last ?? -9)) < .5) return; if (d.in > .75) return; g.last = d.at; g.all++; if (Math.abs(d.in) < .21) { g.good++; g.grip = Math.min(1, g.grip + .5); g.v *= .55; this.panel.flash(true); this.G.sound.one?.('brush', .16, { rate: .8 }); } else { g.grip *= .6; g.v += .1 * Math.sign(g.a || 1) * g.c.hard; this.panel.flash(false); }
  }
  hold(dt) {
    const t = this.tower, g = this.game; if (!t) return; if (!g) { if (t.state !== 'home') { t.tilt *= Math.exp(-dt * 3); t.tick(dt, this.phase === 'others' ? 1.2 : 1); } if (this.own && this.phase === 'others') this.aim(dt); return; } if (this.F.act?.name !== 'diada') return this.leave(); g.t += dt; const h = t.load, F = this.F; g.h += (h - g.h) * Math.min(1, dt * 1.2);
    if (g.asks && F.ask.now !== g.asks.card) { const n = g.asks.next; g.asks = null; n(true); } /* she closed the question: he calls them himself */
    const live = t.state === 'rise' || t.state === 'full' || t.state === 'lower', steer = clamp(F.I.steer + (g.hand || 0), -1, 1), s = g.kick + g.t, blow = Math.sin(s * .83) + .7 * Math.sin(s * 1.37 + 2) + .5 * Math.sin(s * .41 + 4), hard = g.c.hard / g.firm; g.push += (steer - g.push) * Math.min(1, dt * 7); g.grip *= Math.exp(-dt * .16);
    // as at the rehearsal it wants to go on the way it leans; how much depends on how high it is, how well the pinya was laid, and on whether they press together
    if (live) { const loose = 1.18 - .5 * g.grip; g.v += (g.a * (.2 + .6 * h) * hard * loose + blow * (.09 + .24 * h) * hard * loose + steer * 1.55 - g.v * 1.5) * dt; g.a += g.v * dt; if (t.state === 'lower' && Math.abs(g.a) > .85) { g.a = clamp(g.a, -.85, .85); g.v *= .5; } } else { g.a *= Math.exp(-dt * 2.5); g.v = 0; }
    g.a = clamp(g.a, -1.15, 1.15); t.tilt = g.a * .042 * t.top; t.wob = .0025 * t.top * h * Math.sin(g.t * 6.1) * (.4 + Math.abs(g.a)); for (const p of t.ring) p.push = g.push; const calm = clamp(1.28 - Math.abs(g.a) * 1.1, .25, 1) * (.86 + .3 * g.grip); t.tick(dt, calm); if (this.game !== g) return;
    const d = this.due(); if (d && live) { if (d.at > 0 && d.in < -.21 && Math.abs(d.at - (g.last ?? -9)) > .5) { g.last = d.at; g.all++; g.grip *= .55; g.v += .07 * Math.sign(g.a || 1) * hard; this.panel.flash(false); } this.panel.beat(Math.abs(d.at - (g.last ?? -9)) < .5 ? 9 : d.in); } else this.panel.beat(null); this.panel.gauge(g.call > 2 ? live ? g.a : 0 : null, g.push, live);
    if (live && Math.abs(g.a) > .74 && !(g.oh > g.t)) { g.oh = g.t + 3.2; this.noise?.shout('oh', .9); }
    if ((t.state === 'rise' || t.state === 'full' && !g.wing) && !g.back) { g.over = Math.abs(g.a) > .97 ? g.over + dt : 0; if (g.over > .45) { g.back = true; this.toc?.go('stop'); g.music = false; this.panel.tell(...this.word('back')); t.lower(); } }
    if (t.state === 'full' && !g.back) { const M = this.toc, run = M?.c.state === 'running'; if (!g.wing && g.t - g.top > .8 && (run && M.high && M.c.currentTime > M.high - .2 || g.t - g.top > (run ? 4.4 : 1.6))) { g.wing = g.t; this.panel.tell(...this.word('aleta')); this.joy = 1; this.noise?.shout('roar', .85); this.toc?.cheer(.9); } if (g.wing) { this.wing(g.t - g.wing); if (g.t - g.wing > 1.3 && !g.loaded) { g.loaded = 1; const w = this.word('carregat'); this.panel.tell(w[0], `${num(g.c.load)} points if it ended here, ${num(g.c.all)} once all are on the ground. Bring them down as they went up.`, w[2]); } if (g.t - g.wing > 2.7) t.lower(); } }
    this.aim(dt); if (g.landed && g.t - g.landed > (g.back ? 2.2 : 4.2)) this.settle();
  }
  wing(t) { const e = this.tower.tier.at(-1).men[0]; if (e) e.wing = clamp(t / .5, 0, 1) * (1 - clamp((t - 2) / .5, 0, 1)); }
  /** She was taken out of it: by the map, by another ride. */
  leave() { this.release(); this.tower?.lower(); this.toc?.go('stop'); this.throng.close = 0; this.phase = 'rest'; }

  // ---------- the camera: behind her; from inside the pinya up the trunk; from the balcony of the town hall; from the crowd. V goes round, and at the great moments it goes by itself
  view() { const g = this.game, t = this.tower; if (this.phase === 'others') return 'balcony'; if (this.look) return ['', 'inside', 'balcony', 'square'][this.look]; if (g.wing && g.t - g.wing < 2.3) return 'top'; const l = t.state === 'rise' ? t.tier.findIndex((q, i) => i && !q.done) : 0; if (l && l === t.tier.length - 2) return 'inside'; if (t.state === 'lower' && !g.back && g.h > .55) return 'balcony'; if (g.landed && !g.back && g.t - g.landed > 1.3) return 'square'; return 'behind'; }
  aim(dt) {
    const g = this.game || this.scene, t = this.tower, h = g.h ?? 1, V = this.view(), top = t.top, time = this.clock, at = (a, d) => [T[0] + Math.sin(a) * d, T[1] + Math.cos(a) * d]; let w; // x, height, z; x, height, z; fov
    if (V === 'behind') { const q = HER - .16 + .08 * Math.sin(time * .11), k = soft(.1, .95, h), [x, z] = at(q, lerp(5.6, 10.4, k)); w = [x, lerp(2.7, 2.9, k), z, T[0], lerp(1.2, top * .43, soft(.05, .8, h)), T[1], lerp(54, 68, k)]; }
    if (V === 'inside') { const y = (this.game?.c.folre ? 3.15 : 1.82), [x, z] = at(HER + .35, y > 2 ? 1.4 : 1.12), [u, v] = at(HER + .35, 0); w = [x, y, z, u, y + (top - y) * .36, v, 88]; }
    if (V === 'balcony') { const q = HER + PI + .3 + .05 * Math.sin(time * .2), [x, z] = at(q, 8.7); w = [x, 6.6, z, T[0], lerp(1.6, top * .52, h), T[1], 62]; }
    if (V === 'square') { const [x, z] = at(HER - 1.15 + .02 * time % .3, 8.6); w = [x, 2.15, z, T[0], lerp(1.4, top * .5, h), T[1], 68]; }
    if (V === 'top') { const [x, z] = at(HER - 1.0 + .12 * (g.t - g.wing), 5.2); w = [x, top - .2 + .14 * (g.t - g.wing), z, T[0], top - .55, T[1], 46]; }
    this.throng.bare = V === 'balcony' ? 6 : .8; const e = g.eye ??= w.slice(), k = g.seen === V ? 1 - Math.exp(-dt * 2.2) : 1; if (g.seen !== V && g.seen) this.G.camera.userData.cut = true; g.seen = V; for (let i = 0; i < 7; i++) e[i] += (w[i] - e[i]) * k; const low = H(e[0], e[2]), o = this.own; if (!o) return; o.from = [e[0], this.y0 + e[1] - low, e[2]]; o.at = [e[3] + t.tilt * .4 * Math.cos(t.lean) * h, this.y0 + e[4] - low, e[5] + t.tilt * .4 * Math.sin(t.lean) * h]; o.fov = e[6]; if (k === 1) this.G.camera.fov = e[6];
  }

  // ---------- after a round
  settle() {
    const g = this.game; if (g.settled) return; g.settled = true; const k = this.round++, r = { id: g.c.id, name: g.c.name, points: g.back ? 0 : g.c.all, time: g.all ? g.good / g.all : 0 }; this.rounds.push(r); if (!g.back) emit('vila', { id: 'colla' }); if (k >= 3) return this.end(); this.release(); this.others(k);
  }
  /** Another group has its turn: seen from the balcony at the moment that counts. E goes on. */
  others(k) {
    const c = COLLES[1 + k], F = this.F; this.phase = 'others'; this.eyes = F.view; F.start('diada', 1e9, { pose: () => pushing(this.clock, 0, 0), end: () => {} }); F.act.private = true; F.act.hurry = () => this.beat(); F.shot = this.own = { from: [0, 0, 0], at: [0, 0, 0], fov: 60 }; const back = () => { this.skip = null; this.cut(() => { this.release(); this.scene = null; this.phase = 'rest'; this.throng.wear('green'); this.throng.jump(0); this.raise(CASTELLS[0]); this.stand(FREE); this.toc?.go('stop'); }, () => this.choose()); };
    this.scene = { t: 0, h: 1 }; this.aim(0); this.cut(() => { this.raise(k === 1 ? CASTELLS[1] : CASTELLS[k ? 0 : 2], { dress: c.shirt, n0: 4000 * (k + 1), gap: 9 }).whole(); this.throng.wear(c.shirt); this.throng.jump(1); this.height = 1; this.panel = pane(this.G.ui.root); this.panel.gauge(null); this.panel.tell(c.name, ['They have the next turn, and the whole square holds its breath for them too.', 'Another shirt, the same silence.', 'The last ones of the round. Look at the hands of those below.'][k], 'E goes on'); this.toc?.go('start'); }, () => { this.skip = back; });
    this.after(2.2, () => { this.toc?.go('wing'); }); const on = this.scene; this.after(3.2, () => { if (this.scene !== on) return; this.joy = 1; this.noise?.shout('roar', .8); this.toc?.cheer(.8); const t0 = this.clock, up = () => { if (this.scene !== on || this.clock - t0 > 2.6) return; this.wing(this.clock - t0); this.after(.001, up); }; up(); }); this.after(5.6, () => { if (this.scene === on) this.tower.lower(); }); this.after(7.4, () => { if (this.scene === on && this.skip) this.skip(); });
  }
  end() {
    const sum = this.points, good = this.rounds.filter(r => r.points), k = sum / BEST, time = this.rounds.length ? this.rounds.reduce((s, r) => s + r.time, 0) / this.rounds.length : 0; this.phase = 'end'; const rows = [...this.rounds.map(r => [r.name, r.points ? num(r.points) : 'taken down']), ['Points, table of 2026', num(sum)]];
    const note = !this.rounds.length ? 'You looked, and let the others do it. The square is full of people who do the same.' : k > .95 ? 'Nobody asked for more, because there is no more: the best day this game has. The vermouth is on the colla.' : k > .7 ? 'A great day. Tomorrow your arms will remember every storey.' : good.length > 2 && good.length === this.rounds.length ? 'All of them up, all of them down. A diada has no winner, only people who come home hoarse.' : good.length ? 'Some stood and some did not. What is taken down in order can be tried again.' : 'Not one of them today. They walk home with whole bones, and on Monday there is rehearsal.';
    this.cut(() => { this.veil.style.opacity = 1; this.release(); this.stand(FREE); this.finish({ score: clamp(k, 0, 1), note: `${note}${time > .75 ? ' You pressed with the music from the first bar to the last.' : ''}`, rows }); });
  }
}

const CSS = `.colla .pulse { position: relative; height: 26px; border-radius: 9px; background: #14161ae6; overflow: hidden } .colla .pulse.off { visibility: hidden } .colla .pulse b { position: absolute; left: 50%; top: 0; bottom: 0; width: 62px; margin-left: -31px; display: grid; place-items: center; font: 700 14px/1 var(--font-sans); background: #ffffff1f; transition: background .25s } .colla .pulse i { position: absolute; top: 4px; bottom: 4px; width: 5px; margin-left: -2.5px; border-radius: 3px; background: #8fe0c8 } .colla .pulse.good b { background: #1f9a78; transition: none } .colla .pulse.bad b { background: #c2542f; transition: none }`;
/** The panel of the rehearsal, and in it the bar of the music: two marks run together, and when they meet all press. */
function pane(root, hand, press) {
  if (!document.getElementById('diada-css')) { const s = document.createElement('style'); s.id = 'diada-css'; s.textContent = CSS; document.head.append(s); } const P = panel(root, hand), e = document.createElement('div'); e.className = 'pulse off'; e.innerHTML = '<i></i><i></i><b>E</b>'; P.root.insertBefore(e, P.root.lastChild); e.style.pointerEvents = 'auto'; e.onpointerdown = v => { v.preventDefault(); press?.(); }; const [l, r] = e.children; let t = 0;
  P.beat = d => { e.classList.toggle('off', d === null); if (d === null) return; const k = clamp(d / 1.5, 0, 1) * 47; l.style.left = 50 - k + '%'; r.style.left = 50 + k + '%'; l.style.opacity = r.style.opacity = d > 1.5 ? 0 : 1; }; P.flash = ok => { e.classList.remove('good', 'bad'); void e.offsetWidth; e.classList.add(ok ? 'good' : 'bad'); clearTimeout(t); t = setTimeout(() => e.classList.remove('good', 'bad'), 240); }; return P;
}
