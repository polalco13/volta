// What a jump sounds like, all of it made here: the air rushing past, the bag torn open, cloth that beats and fills, webbing that creaks, the landing.
// Nothing exists while nothing is heard.
import { clamp } from '../data.js';
import { DEPLOY } from './flight.js';

const rnd = Math.random;
export class JumpSound {
  /** sound: src/audio.js. */
  constructor(sound) { this.sound = sound; this.was = ''; this.at = -1; this.t = 0; }
  get m() { return this.sound.m; }
  noise() {
    const c = this.m.c; if (this.buf?.sampleRate === c.sampleRate) return this.buf; const n = c.sampleRate * 2, b = this.buf = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i++) { l = l * .9 + (rnd() * 2 - 1) * .1; d[i] = l * 3.5; } for (let i = 0; i < 2000; i++) d[n - 2000 + i] = d[n - 2000 + i] * (1 - i / 2000) + d[i] * i / 2000; return b;
  }
  /** One puff of filtered noise. */
  puff(at, type, f0, f1, len, vol, rise = .005, pan = 0) {
    const c = this.m.c, n = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.noise(); f.type = type; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + len);
    g.gain.setValueAtTime(1e-4, n); g.gain.exponentialRampToValueAtTime(vol, n + rise); g.gain.exponentialRampToValueAtTime(1e-4, n + len); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(this.m.bike); s.start(n, rnd() * 1.4, len + .05); s.onended = () => p.disconnect();
  }
  boom(at, f0, f1, len, vol) { const c = this.m.c, n = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + len); g.gain.setValueAtTime(1e-4, n); g.gain.exponentialRampToValueAtTime(vol, n + .008); g.gain.exponentialRampToValueAtTime(1e-4, n + len); o.connect(g).connect(this.m.bike); o.start(n); o.stop(n + len + .05); o.onended = () => g.disconnect(); }
  /** Webbing drawn tight: quick clicks that come ever more slowly. */
  creak(at, vol) { const pan = (rnd() - .5) * .8; for (let i = 0; i < 8; i++) { this.puff(at, 'bandpass', 1500 - i * 60, 900, .022, vol * (1 - i / 10), .002, pan); at += .018 + i * .004 + rnd() * .006; } }
  /** The pull: a metal click, the flap, and the lines that leave the bag one after another. */
  rip() { this.puff(0, 'highpass', 5200, 4200, .03, .2, .001); for (let i = 0; i < 6; i++) this.puff(.05 + i * .022, 'highpass', 2600, 1800, .04, .15, .002); this.puff(.18, 'bandpass', 500, 2400, .38, .22, .2); for (let i = 0; i < 5; i++) this.puff(.3 + i * .05, 'bandpass', 1900 - i * 150, 700, .045, .13, .002, i % 2 ? .3 : -.3); }
  /** The canopy fills: a crack, a low thump, cloth that springs back, and the harness under the pull. */
  pop() { this.puff(0, 'highpass', 3200, 1400, .07, .2, .002); this.puff(0, 'lowpass', 2200, 180, .5, .42, .004); this.boom(0, 95, 36, .5, .3); this.puff(.27, 'lowpass', 1100, 160, .32, .22, .02, -.25); this.puff(.56, 'lowpass', 850, 150, .3, .11, .03, .25); this.creak(.12, .1); this.creak(.75, .05); }
  /** Feet on the ground, buckles, and the cloth that comes down after. */
  land(soft) { if (!this.m) return; this.boom(0, soft ? 80 : 110, 45, .22, .22); this.puff(0, soft ? 'bandpass' : 'lowpass', soft ? 1500 : 900, soft ? 500 : 150, soft ? .4 : .28, .22, .004); this.puff(.32, 'highpass', 4600, 3800, .03, .07, .001); this.puff(.4, 'bandpass', 620, 220, 1.2, .1, .3); this.puff(1, 'lowpass', 500, 140, .7, .08, .12, -.3); }

  /** Air and beating cloth, which last. */
  bed() {
    const c = this.m.c, loop = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g); s.start(0, rnd() * 1.5); return { s, b, g }; };
    const wind = loop('bandpass', 400, .5), flap = loop('bandpass', 240, 1.1), am = c.createGain(), lfo = c.createOscillator(), deep = c.createGain(); am.gain.value = .5; deep.gain.value = .5; lfo.type = 'triangle'; lfo.frequency.value = 9; lfo.connect(deep).connect(am.gain); lfo.start(); wind.g.connect(this.m.bike); flap.g.connect(am).connect(this.m.bike); return { wind, flap, lfo, am };
  }
  hush() { const B = this.on; if (!B) return; this.on = null; const c = this.m.c, n = c.currentTime; for (const q of [B.wind, B.flap]) { q.g.gain.setTargetAtTime(0, n, .12); q.s.stop(n + .8); } B.lfo.stop(n + .8); B.wind.s.onended = () => { B.wind.g.disconnect(); B.am.disconnect(); }; }
  /** state: '' | 'free' | 'open'. effort: 0..1, how hard she pulls at a line. */
  update(state, sink, deploy, effort = 0) {
    if (!this.m) return; const was = this.was, at = this.at; this.was = state; this.at = deploy; if (!state) { this.hush(); return; }
    if (state === 'open' && was !== 'open') this.rip(); if (state === 'open' && at < DEPLOY.snivel + .1 && deploy >= DEPLOY.snivel + .1) this.pop(); if (state === 'open' && effort > .55 && !this.tight && deploy > 3) this.creak(0, .05); this.tight = effort > .35;
    const B = this.on ??= this.bed(), n = this.m.c.currentTime, v = clamp(sink / 54, 0, 1), opening = state === 'open' && deploy < DEPLOY.inflate, full = state === 'open' && !opening;
    B.wind.g.gain.setTargetAtTime(full ? .05 + .03 * effort : .02 + .42 * v ** 1.3, n, .12); B.wind.b.frequency.setTargetAtTime(full ? 340 + 160 * effort : 320 + 1100 * v, n, .15);
    B.flap.g.gain.setTargetAtTime(opening ? deploy > DEPLOY.lines ? .4 : .18 : full ? .035 + .07 * effort : .1 * v, n, .06); B.lfo.frequency.setTargetAtTime(opening ? deploy > DEPLOY.lines ? 24 : 11 : full ? 5 + 5 * effort : 17, n, .08);
  }
}
