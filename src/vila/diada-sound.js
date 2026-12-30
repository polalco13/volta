// What a full square sounds like: a murmur that never stands still, the hush before the gralla, a breath held when the tower leans, and the roar. All of it is noise through a few filters; no recording is used. INVENTED by ear. The gralles and the timbal are those of the rehearsal (figarot-music.js).
export class SquareSound {
  constructor(c, out) {
    this.c = c; const R = c.sampleRate, G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }; this.level = G(0, out); this.far = G(0, this.level); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const make = (sec, f) => { const b = c.createBuffer(1, Math.round(sec * R), R), d = b.getChannelData(0); f(d); return b; }; this.hiss = make(5.3, d => { let a = 0; for (let i = 0; i < d.length; i++) { const w = rnd() * 2 - 1; a = a * .82 + w * .18; d[i] = a * 1.9; } });
    // many people talking: the loudness of each group wanders four times a second, never two alike
    this.loops = [[260, 1.1, -.7, .9, 7.1], [520, 1.6, .1, 1, 5.7], [980, 1.8, .7, .5, 6.3], [1750, 2, -.2, .2, 4.9]].map(([f, q, pan, g, long]) => {
      const src = c.createBufferSource(); src.buffer = this.hiss; src.loop = true; src.playbackRate.value = .9 + rnd() * .2; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const v = G(0, this.far), p = c.createStereoPanner(); p.pan.value = pan; src.connect(b).connect(p).connect(v);
      const e = c.createBufferSource(); e.buffer = make(long, d => { const n = Math.round(long * 5.2), P = Array.from({ length: n }, () => .25 + .75 * rnd() ** 1.6); for (let i = 0; i < d.length; i++) { const x = i / d.length * n, k = Math.floor(x), t = x - k, u = t * t * (3 - 2 * t); d[i] = (P[k] * (1 - u) + P[(k + 1) % n] * u) * g; } }); e.loop = true; e.connect(v.gain); src.start(); e.start(); return [src, e];
    });
  }
  /** on: is there a square at all; talk 0..1: how loud they talk. */
  heard(on, talk) { const t = this.c.currentTime, a = on ? 1 : 0; if (a !== this.a0) this.level.gain.setTargetAtTime(this.a0 = a, t, .25); if (Math.abs(talk - (this.k0 ?? -1)) > .01) this.far.gain.setTargetAtTime((this.k0 = talk) * .55, t, talk < .1 ? .5 : .9); }
  /** Two thousand mouths at once. kind: 'roar' (open, long), 'oh' (short, held back) */
  shout(kind = 'roar', g = 1) {
    const c = this.c, t = c.currentTime, oh = kind === 'oh', L = oh ? [[420, 5, 1], [820, 6, .5]] : [[640, 2.4, .8], [1150, 2.8, .75], [2500, 2.2, .35], [300, 1.4, .5]], long = oh ? 1.3 : 7; for (const [i, [f, q, k]] of L.entries()) { const s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(), p = c.createStereoPanner(); s.buffer = this.hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * (oh ? 1.1 : .8), t); b.frequency.linearRampToValueAtTime(f, t + (oh ? .3 : .6)); b.frequency.linearRampToValueAtTime(f * .8, t + long); p.pan.value = i % 2 ? .4 : -.4; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(k * g * (oh ? .35 : 1.05), t + (oh ? .16 : .45)); if (!oh) v.gain.setValueAtTime(k * g, t + 2.2); v.gain.exponentialRampToValueAtTime(.001, t + long); s.connect(b).connect(p).connect(v).connect(this.level); s.start(t, i * .9); s.stop(t + long + .1); }
  }
  stop() { this.level.gain.setTargetAtTime(0, this.c.currentTime, .15); this.a0 = 0; for (const L of this.loops) for (const s of L) try { s.stop(this.c.currentTime + .9); } catch { /* it was over already */ } }
}
