// The music, made note by note in the browser: house at 124 beats a minute that turns round every 64 bars, groove, break, build and drop. Where it is follows the clock on the wall, so everybody hears the same bar and whoever walks in hears a song that was already going.
export const BPM = 124, BAR = 4, CYCLE = 64 * BAR;
const BEAT = 60 / BPM, STEP = BEAT / 4, PARTS = [['groove', 16], ['break', 8], ['build', 8], ['drop', 32]];
const seconds = () => (performance.timeOrigin + performance.now()) / 1000;
/** Beats since the song last turned round, with decimals. */
export const beatNow = () => seconds() / BEAT % CYCLE;
/** What the song is doing: { part, k: how far through the part, energy, pulse: 1 on the beat and falling, bar }. */
export function moment(beat = beatNow()) {
  const bar = Math.floor(beat / BAR); let from = 0;
  for (const [part, n] of PARTS) { if (bar < from + n) { const k = (beat / BAR - from) / n; return { beat, bar, part, first: from, n, k, energy: part === 'drop' ? 1 : part === 'build' ? .45 + .5 * k : part === 'break' ? .25 : .65, pulse: part === 'break' ? 0 : Math.exp(-(beat % 1) * 5) }; } from += n; }
}
/** Root and triad: Am F C G. */
const CHORDS = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], hz = n => 440 * 2 ** ((n - 69) / 12);

export class Music {
  /** m: the mixer of src/audio.js. Volume, pause and the limiter of the game apply. */
  constructor(m) {
    this.m = m; const c = this.c = m.c, gain = (v, ...to) => { const g = c.createGain(); g.gain.value = v; for (const q of to) g.connect(q); return g; };
    this.out = gain(0, m.ui); this.wall = this.pass('lowpass', 300, .7, this.out); this.master = c.createDynamicsCompressor(); this.master.threshold.value = -14; this.master.ratio.value = 4; this.master.attack.value = .003; this.master.release.value = .2; this.master.connect(this.wall);
    const n = Math.floor(c.sampleRate * 2.2), room = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const d = room.getChannelData(q); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    const hall = c.createConvolver(); hall.buffer = room; hall.connect(this.master); this.wet = gain(.22, hall); this.duck = gain(1, this.master); this.pads = this.pass('lowpass', 900, 3, this.duck, this.wet);
    this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.next = 0; this.level = 0; this.long = new Set();
  }
  pass(type, f, q, ...to) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; for (const t of to) b.connect(t); return b; }
  /** level 0..1; open 0 behind the wall .. 1 in the room. */
  hear(level, open) { const { m } = this; this.level = level; m.to(this.out.gain, level * .62, .16); m.to(this.wall.frequency, open > .5 ? 18000 : 190 + 220 * open, .16); if (!level) this.hush(); }
  hush() { for (const g of this.long) g.gain.setTargetAtTime(0, this.c.currentTime, .06); this.long.clear(); }
  /** Once a frame: writes the notes of the next moment. */
  tick() {
    const { c } = this; if (c.state !== 'running' || this.level < .002) { this.next = 0; return; }
    const gap = seconds() - c.currentTime; this.gap = Math.abs(gap - (this.gap ?? 1e9)) > .04 ? gap : this.gap + (gap - this.gap) * .03; // the clocks of the sound and of the wall drift, and the sound's moves in blocks
    const now = c.currentTime + this.gap; let n = Math.ceil(now / STEP); if (this.next > n) n = this.next; else if (this.next && this.next < n) this.hush(); const fresh = n !== this.next;
    for (let first = fresh; n * STEP < now + .14; n++, first = false) this.step(n % (CYCLE * 4), Math.max(c.currentTime, n * STEP - this.gap), first); this.next = n;
  }
  step(n, t, first) {
    const s = n % 16, { part, bar, first: from, n: bars, k } = moment(n / 4 + 1e-6), inPart = bar - from, chord = CHORDS[(bar >> 1) % 4], beat = part === 'groove' || part === 'drop', notes = chord.slice(1);
    if (part !== 'break' && s % 4 === 0 && !(part === 'build' && inPart === bars - 1 && s >= 8)) { this.kick(t); const g = this.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(.25, t); g.linearRampToValueAtTime(1, t + BEAT * .6); }
    if (part !== 'break') s % 4 === 2 ? this.noise(t, 'highpass', 7000, part === 'drop' ? .22 : .16, .18) : this.noise(t, 'highpass', 9000, s % 2 ? .045 : .07, .04);
    if (beat && s % 8 === 4) { for (let i = 0; i < 3; i++) this.noise(t + i * .011, 'bandpass', 1500, .3, .012, .8); this.noise(t + .034, 'bandpass', 1500, .3, .17, .8, true); }
    if (beat && s % 4 === 2) this.bass(t, chord[0] + (part === 'drop' && s === 14 ? 12 : 0));
    if (beat && (s === 6 || s === 14 || part === 'drop' && s === 10)) this.stab(t, notes, part === 'drop' ? .09 : .06);
    if (part === 'drop' && inPart >= 4) this.pluck(t, notes[[0, 1, 2, 1, 0, 2, 1, 2][s % 8]] + 12, s % 4 ? .045 : .07);
    if (!beat && (first || bar % 2 === 0 && s === 0)) { const left = (32 - n % 32) * STEP; if (left > .9) this.saws(t, notes, left, this.hold(this.pads, t + left), .05, Math.min(.8, left / 3)); }
    if (part === 'break' && s === 0) this.pads.frequency.setTargetAtTime(700, t, .3);
    if (part === 'build') { this.pads.frequency.setTargetAtTime(600 + 5000 * k, t, .5); if (first || !inPart && s === 0) this.rise(t, (1 - k) * bars * BAR * BEAT, k); if (s % (k < .5 ? 4 : k < .75 ? 2 : 1) === 0) this.noise(t, 'bandpass', 2200, .05 + .16 * k, .12, 1, true); }
    if (part === 'drop' && s === 0 && inPart % 8 === 0) this.noise(t, 'highpass', 5000, .13, 1.5, 1, true);
  }
  // ---- instruments
  env(t, peak, attack, decay, ...to) { const g = this.c.createGain(); g.gain.setValueAtTime(1e-4, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(1e-4, t + attack + decay); for (const q of to) g.connect(q); return g; }
  osc(type, f, t, len, to, detune = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + len); return o; }
  /** Long notes can be cut when she leaves or the song jumps. */
  hold(to, end) { const g = this.c.createGain(); g.connect(to); this.long.add(g); setTimeout(() => this.long.delete(g), (end - this.c.currentTime + .2) * 1000); return g; }
  kick(t) { const f = this.osc('sine', 155, t, .5, this.env(t, 1, .003, .42, this.master)).frequency; f.setValueAtTime(155, t); f.exponentialRampToValueAtTime(48, t + .09); f.exponentialRampToValueAtTime(42, t + .4); this.noise(t, 'highpass', 2000, .22, .015); }
  noise(t, type, f, peak, len, q = 1, wet) { const s = this.c.createBufferSource(); s.buffer = this.hiss; s.loop = true; s.connect(this.pass(type, f, q, this.env(t, peak, .002, len, this.master, ...wet ? [this.wet] : []))); s.start(t, Math.random() * .9); s.stop(t + len + .05); }
  sweep(t, a, b, len, q, ...to) { const f = this.pass('lowpass', a, q, ...to); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); return f; }
  bass(t, n) { const len = STEP * 1.7, f = this.sweep(t, 1400, 220, len, 6, this.env(t, .32, .004, len, this.duck)), low = this.c.createGain(); low.gain.value = .5; low.connect(f); this.osc('sawtooth', hz(n), t, len + .05, f); this.osc('square', hz(n - 12), t, len + .05, low); }
  saws(t, notes, len, to, peak, attack) { const g = this.c.createGain(), v = g.gain; v.setValueAtTime(1e-4, t); v.exponentialRampToValueAtTime(peak, t + attack); v.setValueAtTime(peak, t + Math.max(attack, len - .3)); v.exponentialRampToValueAtTime(1e-4, t + len); g.connect(to); for (const n of notes) for (const d of [-11, 0, 9]) this.osc('sawtooth', hz(n), t, len + .05, g, d); }
  stab(t, notes, v) { this.saws(t, notes, .2, this.sweep(t, 3200, 500, .18, 1, this.duck, this.wet), v, .005); }
  pluck(t, n, v) { this.osc('square', hz(n), t, .2, this.sweep(t, 4000, 600, .12, 1, this.env(t, v, .002, .14, this.duck, this.wet))); }
  rise(t, len, k) { if (len < .3) return; const s = this.c.createBufferSource(), to = this.hold(this.master, t + len), f = this.pass('bandpass', 300 * 30 ** k, 4), g = this.c.createGain(); s.buffer = this.hiss; s.loop = true; f.frequency.setValueAtTime(300 * 30 ** k, t); f.frequency.exponentialRampToValueAtTime(9000, t + len); g.gain.setValueAtTime(1e-4 * 1600 ** k, t); g.gain.exponentialRampToValueAtTime(.15, t + len); g.gain.exponentialRampToValueAtTime(1e-4, t + len + .06); s.connect(f); f.connect(g); g.connect(to); s.start(t); s.stop(t + len + .1); }
  stop() { this.hush(); this.out.gain.setTargetAtTime(0, this.c.currentTime, .05); setTimeout(() => this.out.disconnect(), 400); }
}
