// The music of the Casino: disco house at 121 beats a minute, played live by WebAudio while she is near. No recording and nobody's tune: drums, bass, chords and the line of the strings were written for this room (INVENTED).
// The lights, the crowd and the dance ask it for the beat, so all of them keep the time that is heard.
export const BPM = 121, BEAT = 60 / BPM, BARS = 64;
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/** One chord a bar: root of the bass, the notes of the piano, the notes of the strings. */
const CHORDS = [[38, [60, 65, 69, 76], [57, 64, 65, 72]], [31, [59, 65, 69, 76], [59, 64, 65, 69]], [36, [59, 64, 67, 74], [55, 64, 67, 71]], [33, [60, 64, 67, 71], [57, 64, 67, 72]]];
/** The line of the strings over four bars: [sixteenth, note, how many sixteenths]. */
const LINE = [[0, 76, 3], [3, 74, 3], [6, 72, 5], [12, 69, 2], [14, 72, 2], [16, 71, 6], [22, 74, 5], [28, 76, 4], [32, 79, 3], [35, 76, 3], [38, 74, 5], [44, 71, 2], [46, 74, 2], [48, 72, 9], [58, 69, 3], [61, 71, 3]];
const STAB = [0, 3, 6, 10, 13], SCRATCH = [2, 3, 6, 7, 10, 11, 14, 15];
/** What is played in which bar of the sixty-four. */
export const PARTS = [['groove', 0], ['piano', 8], ['strings', 16], ['break', 32], ['build', 36], ['drop', 40], ['groove', 56]];
export const part = bar => { const b = ((bar % BARS) + BARS) % BARS; let n = PARTS[0]; for (const p of PARTS) if (b >= p[1]) n = p; return n[0]; };

/** Short sounds, worked out once. */
function drums(c) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1, R = c.sampleRate, make = (sec, f) => { const n = Math.round(sec * R), b = c.createBuffer(1, n, R), d = b.getChannelData(0); let hp = 0, was = 0; for (let i = 0; i < n; i++) { const t = i / R, x = rnd(); hp = .86 * (hp + x - was); was = x; d[i] = f(t, x, hp) * Math.min(1, (n - i) / 200); } return b; }; let ph = 0;
  return {
    kick: make(.34, t => { ph += (46 + 150 * Math.exp(-t * 34)) / R; return Math.tanh(1.7 * Math.sin(ph * 2 * Math.PI) * Math.exp(-t * 9.5)) * .95 + Math.exp(-t * 900) * .3; }),
    clap: make(.3, (t, x, h) => { const e = [0, .011, .022].reduce((a, q) => a + (t >= q ? Math.exp(-(t - q) * 190) : 0), 0) * .55 + (t > .024 ? Math.exp(-(t - .024) * 17) * .5 : 0); return (h * .8 + x * .15) * e; }),
    hat: make(.06, (t, x, h) => h * Math.exp(-t * 85)), open: make(.26, (t, x, h) => h * Math.exp(-t * 13) * Math.min(1, t * 900)),
    snare: make(.18, (t, x, h) => (h * .7 + Math.sin(t * 2 * Math.PI * 190) * .5) * Math.exp(-t * 24)), crash: make(1.9, (t, x, h) => h * Math.exp(-t * 2.3) * .8), tom: make(.3, t => Math.sin(2 * Math.PI * (95 * t + 6 * (1 - Math.exp(-t * 18)))) * Math.exp(-t * 11)),
    hiss: make(2, (t, x) => x), room: null,
  };
}

export class Music {
  /** c: an AudioContext; out: where it goes */
  constructor(c, out) {
    this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    this.level = G(0, out); this.door = c.createBiquadFilter(); this.door.type = 'lowpass'; this.door.frequency.value = 160; this.door.Q.value = .4; this.door.connect(this.level); const squeeze = c.createDynamicsCompressor(); squeeze.threshold.value = -16; squeeze.ratio.value = 4; squeeze.attack.value = .004; squeeze.release.value = .11; squeeze.connect(this.door);
    this.drum = G(.8, squeeze); this.duck = G(1, squeeze); this.bass = G(.23, this.duck); this.keys = G(.62, this.duck); this.pad = G(.34, this.duck);
    const wet = G(.2, squeeze), hall = c.createConvolver(), n = Math.round(c.sampleRate * 1.3), ir = c.createBuffer(2, n, c.sampleRate); let s = 11; for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; lp += ((s / 1073741823.5 - 1) - lp) * .35; d[i] = lp * Math.exp(-i / n * 6.5); } } hall.buffer = ir; hall.connect(wet); this.keys.connect(hall); this.pad.connect(hall); this.send = G(.18, hall); this.drum.connect(this.send);
    this.kit = drums(c); this.step = 0; this.t0 = c.currentTime + .08; this.b0 = 0; this.want = null;
  }
  /** Beats since the first bar, as they are heard now. */
  get beat() { const late = Math.min(.12, this.c.outputLatency || this.c.baseLatency || 0); return Math.max(0, this.b0 + (this.c.currentTime - this.t0 - late) / BEAT); }
  /** From the next bar on the music goes on at this part. */
  jump(name) { this.want = PARTS.find(p => p[0] === name)[1]; }
  /** How it is heard: gain, and how much of the top comes through the walls. */
  heard(gain, low, tau = .18) { const t = this.c.currentTime; this.level.gain.setTargetAtTime(gain, t, tau); this.door.frequency.setTargetAtTime(low, t, tau); }
  /** To be called every frame while it plays. ahead: seconds to write in advance */
  play(ahead = .24) {
    const now = this.c.currentTime, S = BEAT / 4; let t = this.t0 + (this.step / 4 - this.b0) * BEAT; if (t < now - .05) { this.step = Math.ceil((this.b0 + (now - this.t0) / BEAT) * 4); t = this.t0 + (this.step / 4 - this.b0) * BEAT; }
    while (t < now + ahead) { if (this.want !== null && this.step % 16 === 0) { const to = this.want * 16 + (Math.floor(this.step / 16 / BARS) + 1) * BARS * 16; this.b0 += (to - this.step) / 4; this.step = to; this.want = null; } this.write(this.step++, t); t += S; }
  }
  hit(b, t, g, { rate = 1, to = this.drum, pan = 0 } = {}) { const s = this.c.createBufferSource(), v = this.c.createGain(); s.buffer = this.kit[b]; s.playbackRate.value = rate; v.gain.value = g; let n = s.connect(v); if (pan) { const p = this.c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(to); s.start(t); }
  /** One note: kind of wave, pitch, start, length, gain, brightness at its start and end. */
  note(w, n, t, l, g, f0, f1, to, { att = .004, cents = 0, rel = .05 } = {}) { const c = this.c, o = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(); o.type = w; o.frequency.value = hz(n); o.detune.value = cents; f.type = 'lowpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + l); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + att); v.gain.setTargetAtTime(g * .6, t + att, l * .5); v.gain.setTargetAtTime(0, t + l, rel); o.connect(f).connect(v).connect(to); o.start(t); o.stop(t + l + rel * 6); }
  /** One sixteenth. */
  write(i, t) {
    const bar = Math.floor(i / 16), s = i % 16, p = part(bar), in8 = bar % 8, [root, keys, pad] = CHORDS[bar % 4], calm = p === 'break', build = p === 'build', full = p === 'drop', sw = s % 2 ? BEAT * .018 : 0, fill = in8 === 7 && s >= 12; t += sw;
    if (!calm && !build && s % 4 === 0 && !(fill && s === 12)) { this.hit('kick', t, .8); const d = this.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(.42, t); d.linearRampToValueAtTime(1, t + BEAT * .62); }
    if ((s === 4 || s === 12) && !build) this.hit('clap', t, calm ? .4 : .95); if (!calm) { if (s % 4 === 2) this.hit('open', t, .62, { pan: .15 }); else this.hit('hat', t, s % 2 ? .2 : .38, { pan: -.2 }); } if (fill && !calm && !build) this.hit('tom', t, .5, { rate: 1.5 - (s - 12) * .16, pan: (s - 13.5) * .2 });
    if (build) { const left = 4 - in8 % 4 - s / 16; if (left > 2 ? s % 4 === 0 : left > 1 ? s % 2 === 0 : true) this.hit('snare', t, .3 + .5 * (1 - left / 4)); } if (s === 0 && in8 === 0 && p !== 'break') this.hit('crash', t, full ? .42 : .24);
    if (!calm && !build && s % 2 === 0) { const up = s % 4 === 2, walk = s === 14 && bar % 4 === 3 ? 2 : 0; this.note('sawtooth', root + (up ? 12 : 0) + walk, t, BEAT * .4, up ? .34 : .48, up ? 900 : 620, 150, this.bass); this.note('sine', root + (up ? 12 : 0) + walk, t, BEAT * .42, .4, 900, 300, this.bass); }
    if (p === 'piano' || full || (p === 'strings' && bar % 2)) { if (STAB.includes(s)) for (const [k, n] of keys.entries()) { this.note('triangle', n, t, .16, .36, 4200, 700, this.keys); this.note('sawtooth', n, t, .1, .09, 5200, 500, this.keys, { cents: k % 2 ? 5 : -5 }); } }
    if (p !== 'break' && !build && SCRATCH.includes(s)) for (const n of keys.slice(1)) this.note('square', n + 12, t, .028, s % 4 === 2 ? .05 : .028, 3600, 1500, this.keys, { rel: .012 });
    if (p !== 'groove' && s === 0) for (const n of pad) for (const c of [-9, 8]) this.note('sawtooth', n, t, BEAT * 3.9, .3, calm ? 700 : build ? 900 : 1500, calm ? 1100 : build ? 3800 : 1700, this.pad, { att: .22, cents: c, rel: .16 });
    if (p === 'strings' || full || calm) for (const [q, n, l] of LINE) if (q === i % 64) for (const c of [-7, 0, 8]) this.note('sawtooth', n + (calm ? -12 : 0), t, l * BEAT / 4, .44, 3200, 4600, this.pad, { att: .035, cents: c, rel: .09 });
    if (build && s === 0 && in8 % 4 === 0) { const c = this.c, h = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = BEAT * 16; h.buffer = this.kit.hiss; h.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(7600, t + l); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.24, t + l); g.gain.setValueAtTime(0, t + l + .01); h.connect(f).connect(g).connect(this.drum); h.start(t); h.stop(t + l + .05); }
  }
  /** The room cheers: k 0..1. */
  cheer(k = 1) {
    const c = this.c, t = c.currentTime + .02, h = c.createBufferSource(), g = c.createGain(); h.buffer = this.kit.hiss; h.loop = true; for (const [f0, q, v] of [[850, 1.1, .5], [1500, 1.5, .34], [2700, 2, .14]]) { const f = c.createBiquadFilter(), w = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(f0 * .8, t); f.frequency.linearRampToValueAtTime(f0 * 1.12, t + .35); f.frequency.linearRampToValueAtTime(f0 * .85, t + 1.9); f.Q.value = q; w.gain.value = v; h.connect(f).connect(w).connect(g); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42 * k, t + .16); g.gain.setTargetAtTime(0, t + .8, .5); g.connect(this.door); h.start(t); h.stop(t + 3.6);
    for (let i = 0; i < 5 * k; i++) { const o = c.createOscillator(), v = c.createGain(), a = t + .05 + i * .09, f = 520 + ((i * 137) % 300); o.type = 'triangle'; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * 1.7, a + .22); o.frequency.exponentialRampToValueAtTime(f * 1.25, a + .7); v.gain.setValueAtTime(0, a); v.gain.linearRampToValueAtTime(.05 * k, a + .08); v.gain.setTargetAtTime(0, a + .35, .14); o.connect(v).connect(this.door); o.start(a); o.stop(a + 1.4); }
  }
  /** Of the last beat: 1 on it, 0 long after. */
  static pulse = (b, k = 5) => Math.exp(-(b - Math.floor(b)) * k);
  static clamp = clamp;
}
