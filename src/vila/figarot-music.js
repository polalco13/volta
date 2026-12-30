// The Toc de Castells, played live by WebAudio: gralles in thirds and a timbal. The tune is traditional; the notes follow the score that Francesc de Paula Bove printed in 1926 as "Tocada dels castells (Any 1834)" (public domain, https://commons.wikimedia.org/wiki/File:Partitura_del_Toc_de_castell.jpg), read by us and shortened in the held bars. No recording is used; the sound of the gralla and the strokes of the timbal are INVENTED.
// It does what it does on the square: it begins when the terços climb, so that those who see nothing down in the pinya know how far the tower has come; it trills for the aleta, turns to its second part while they come down, and ends with the sortida (Catalan Wikipedia, "Música de castells").
export const Q = .6, S16 = Q / 4; // a crotchet, a semiquaver
const hz = n => 440 * 2 ** ((n - 69) / 12), N = { G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, 'F#5': 78, G5: 79 }, BELOW = { 67: 67, 69: 66, 71: 67, 72: 69, 74: 71, 76: 72, 77: 74, 78: 74, 79: 76 };
const bar = s => s.trim().split(/\s+/).map(q => { const [n, l] = q.split(':'); return [N[n] ?? 0, +l || 1]; });
const B1 = bar('D5:3 C5 B4 D5 G5 D5'), B2 = bar('B4:3 D5 C5 B4 C5 E5 D5 E5 C5 D5'), B3 = bar('B4:2 B4 D5 G5:2 G5 D5'), B4 = bar('B4 C5 B4 C5 D5:3 B4 E5 D5 E5 C5'), B5 = bar('D5:2 B4:2 C5:4 B4 C5 D5 E5'), LONG = bar('D5:12'), UP1 = bar('D5:4 -:4 G5:4'), UP2 = bar('D5:4 -:2 G5:.67 F#5:.67 E5:.66');
const PART = {
  start: [bar('G5:2 G5:2 G5:8'), bar('D5 E5 F5 E5 D5:2 C5:4')], loop: [B1, B2, B3, B4, B5, LONG, LONG, UP1, LONG, LONG, UP2],
  wing: [bar('D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5 D5:.5 E5:.5'), bar('G5:10')], turn: [bar('G5:4 F5:4 E5:4'), bar('D5:2 E5:2 F5:2 G5:4'), bar('F5:2 E5:2 D5:2 E5:2 F5:4')], down: [B4, B5, B1, B2, B3], end: [bar('G4 A4 B4 C5 D5:2 E5 F5 E5 D5 E5:2'), bar('D5:2 D5:2 D5:2 -:2'), bar('G5:8')],
};

const NEXT = { start: 'loop', loop: 'loop', wing: 'turn', turn: 'down', down: 'down', end: null };

export class Toc {
  constructor(c, out) {
    this.c = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; this.level = G(0, out); this.door = c.createBiquadFilter(); this.door.type = 'lowpass'; this.door.frequency.value = 9000; this.door.connect(this.level);
    // the voice of the gralla: a double reed, pressed and nasal, through three fixed colours
    this.reed = c.createGain(); const press = c.createWaveShaper(), n = 257, k = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / 128 - 1; k[i] = Math.tanh(2.6 * x + .5) - .46; } press.curve = k; this.reed.connect(press); for (const [f, q, g] of [[950, 1.1, .5], [1900, 2.4, .62], [3300, 3, .34]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; press.connect(b); b.connect(G(g, this.door)); }
    const m = Math.round(c.sampleRate * .9), ir = c.createBuffer(2, m, c.sampleRate); let s = 11; for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); for (let i = 0; i < m; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.exp(-i / m * 8); } } const yard = c.createConvolver(); yard.buffer = ir; this.door.connect(yard); yard.connect(G(.09, this.level));
    const R = c.sampleRate, make = (sec, f) => { const l = Math.round(sec * R), b = c.createBuffer(1, l, R), d = b.getChannelData(0); let q = 5; for (let i = 0; i < l; i++) { q = (q * 16807) % 2147483647; d[i] = f(i / R, q / 1073741823.5 - 1) * Math.min(1, (l - i) / 300); } return b; }; let ph = 0; this.skin = make(.3, (t, x) => { ph += (150 + 110 * Math.exp(-t * 40)) / R; return Math.sin(ph * 2 * Math.PI) * Math.exp(-t * 15) * .8 + x * Math.exp(-t * 60) * .55; });
    this.part = null; this.want = null; this.log = [];
  }
  /** 'start' begins it; 'wing' (the aleta), 'end' and 'stop' take over from the next bar on. */
  go(name) { if (this.part !== null) { this.want = name; return; } if (name !== 'start') return; this.part = name; this.i = 0; this.high = 0; this.t = Math.max(this.t || 0, this.c.currentTime + .08); this.beat0 = this.t; }
  get on() { return this.part !== null || (this.t || 0) > this.c.currentTime; }
  /** Crotchets since it began. */
  get beat() { return Math.max(0, (this.c.currentTime - (this.beat0 || 0)) / Q); }
  heard(gain, low = 9000) { if (gain === this.g0 && low === this.l0) return; this.g0 = gain; this.l0 = low; const t = this.c.currentTime; this.level.gain.setTargetAtTime(gain, t, .2); this.door.frequency.setTargetAtTime(low, t, .2); }
  play(ahead = .3) {
    const now = this.c.currentTime; if (this.part === null) return; if (this.t < now - .3) this.t = now + .05;
    while (this.part !== null && this.t < now + ahead) { if (this.want) { this.part = this.want === 'stop' ? null : this.want; this.want = null; this.i = 0; continue; } if (this.part === 'wing' && this.i) this.high = this.t; this.write(PART[this.part][this.i], this.t, this.part); if (++this.i >= PART[this.part].length) { this.i = 0; this.part = NEXT[this.part]; } }
  }
  /** One bar: the tune, the third below it, the timbal. */
  write(b, t, part) {
    const slow = part === 'turn' ? 1.35 : part === 'end' ? 1.06 : 1, t0 = t, roll = part === 'wing' || (b.length === 1 && b[0][1] >= 8); for (const [n, l] of b) { const s = l * S16 * slow; if (n) { this.blow(n, t, s, .2, -4); this.blow(n, t + .008, s, .13, 7); this.blow(BELOW[n], t + .004, s, .15, 1); } t += s; } this.t = t; const len = t - t0, one = S16 * slow; this.log.push([part, +t0.toFixed(2)]); if (this.log.length > 60) this.log.shift();
    if (roll) for (let x = 0; x < len - .02; x += .075) this.beat1(t0 + x, .16 + .2 * x / len, 1.1); else for (let i = 0; i * one < len - .02; i++) { const k = i % 8; if ([0, 2, 4, 5, 6, 7].includes(k)) this.beat1(t0 + i * one, k === 0 ? .75 : k === 2 ? .6 : .26, k < 3 ? .92 : 1.15); }
  }
  blow(n, t, l, g, cents) { const c = this.c, v = c.createGain(), e = Math.max(.05, l - .02); for (const [w, k] of [['sawtooth', .6], ['square', .3]]) { const o = c.createOscillator(), a = c.createGain(); a.gain.value = k; o.type = w; o.frequency.setValueAtTime(hz(n) * .975, t); o.frequency.exponentialRampToValueAtTime(hz(n), t + .035); o.detune.value = cents; if (l > .5) { const q = c.createOscillator(), d = c.createGain(); q.frequency.value = 5.4; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(14, t + .45); q.connect(d).connect(o.detune); q.start(t); q.stop(t + l + .1); } o.connect(a).connect(v); o.start(t); o.stop(t + l + .1); } v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * 1.15, t + .016); v.gain.setTargetAtTime(g, t + .02, .06); v.gain.setTargetAtTime(0, t + e, .018); v.connect(this.reed); }
  beat1(t, g, rate) { const c = this.c, s = c.createBufferSource(), v = c.createGain(); s.buffer = this.skin; s.playbackRate.value = rate; v.gain.value = g; s.connect(v).connect(this.door); s.start(t); }
  /** The hall claps and shouts. */
  cheer(g = 1) { const c = this.c, t = c.currentTime; if (!this.hiss) { const l = c.sampleRate * 2, b = this.hiss = c.createBuffer(1, l, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < l; i++) d[i] = Math.random() * 2 - 1; } for (let i = 0; i < 150; i++) { const s = c.createBufferSource(), v = c.createGain(), f = c.createBiquadFilter(), at = t + Math.random() ** .8 * 3.6; s.buffer = this.hiss; f.type = 'bandpass'; f.frequency.value = 1100 + 1500 * Math.random(); f.Q.value = 1.4; v.gain.setValueAtTime(.34 * g * (1 - (at - t) / 4.4) * (.4 + .6 * Math.random()), at); v.gain.exponentialRampToValueAtTime(.001, at + .05); s.connect(f).connect(v).connect(this.level); s.start(at, Math.random() * 1.8, .07); } }
}
