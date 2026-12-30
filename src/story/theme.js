// The music of the story, made by WebAudio as the picture runs: a plucked string, a soft choir of strings and a low drum, in D minor. Our own tune; no recording.
const hz = n => 440 * 2 ** ((n - 69) / 12), BEAT = 60 / 76;
/** pad: [beat, beats, notes]; pluck: [beat, note, loudness]; drum: [beat, loudness]. */
const PHRASES = {
  vines: { pad: [[0, 5.4, [38, 45, 53, 60]], [5.4, 5.6, [34, 41, 50, 57]]], pluck: [[.5, 69, .7], [1.5, 74, .8], [2.5, 72, .6], [3, 69, .7], [5.5, 65, .7], [6.5, 67, .6], [7.5, 69, .8], [9, 62, .5]] },
  town: { pad: [[0, 5, [41, 48, 57, 64]], [5, 5.4, [40, 48, 55, 62]]], pluck: [[.5, 72, .7], [1, 74, .7], [2, 76, .9], [3.5, 72, .6], [5.2, 67, .7], [6, 69, .7], [7, 72, .8], [8.5, 64, .5]], drum: [[0, .35], [5, .35]] },
  fire: { pad: [[0, 9, [26, 38, 45]]], pluck: [], drum: [[0, .9], [1, .4], [1.5, .5], [2, .8], [3, .4], [3.5, .5], [4, .95], [4.5, .4], [5, .6], [5.5, .6], [6, 1], [6.5, .6], [7, .7], [7.5, .7], [8, 1]] },
  train: { pad: [[0, 9.6, [38, 45, 50]]], pluck: [[5.4, 69, .4], [7.4, 65, .4]] },
  dawn: { pad: [[0, 4.6, [41, 48, 57, 64]], [4.6, 5, [43, 50, 55, 62]]], pluck: [[.5, 72, .6], [1.5, 76, .7], [2.5, 74, .6], [4.8, 71, .6], [5.8, 74, .7], [7, 67, .5]] },
  end: { pad: [[0, 4, [34, 41, 50, 57]], [4, 3.6, [36, 43, 52, 60]], [7.6, 6, [38, 45, 54, 57, 62]]], pluck: [[.5, 69, .7], [1.5, 74, .8], [2.5, 77, .8], [4.2, 76, .8], [5.2, 72, .6], [6.2, 74, .7], [7.8, 78, .9], [9, 74, .6], [10.2, 69, .5]], drum: [[0, .3], [4, .3], [7.6, .45]] },
  home: { pad: [[0, 5, [34, 41, 50, 57]], [5, 6.4, [33, 45, 52, 55, 62]]], pluck: [[.8, 69, .7], [1.8, 74, .8], [2.8, 72, .6], [3.3, 69, .7], [5.2, 67, .7], [6.2, 65, .6], [7.4, 64, .7], [9.2, 69, .5]] },
};
export class Theme {
  constructor(c, out) {
    this.c = c; this.out = c.createGain(); this.out.gain.value = .8; this.out.connect(out); const R = c.sampleRate, l = Math.round(R * 2.6), b = c.createBuffer(2, l, R); let s = 7; for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < l; i++) { s = (s * 16807) % 2147483647; y += (s / 1073741823.5 - 1 - y) * .45; d[i] = y * Math.exp(-i / R * 2.6); } }
    this.hall = c.createConvolver(); this.hall.buffer = b; const w = c.createGain(); w.gain.value = .5; this.hall.connect(w).connect(this.out); this.strings = new Map(); this.phrase = null;
  }
  /** A string of this pitch, plucked: noise that goes round in a loop as long as the string. */
  string(n) { let b = this.strings.get(n); if (b) return b; const R = this.c.sampleRate, N = R / hz(n), l = Math.round(R * 2.2), m = Math.round(N - .5), d = (b = this.c.createBuffer(1, l, R)).getChannelData(0); let s = 31 + n, y = 0; for (let i = 0; i < l; i++) { if (i < m) { s = (s * 16807) % 2147483647; y += (s / 1073741823.5 - 1 - y) * .5; d[i] = y; } else d[i] = .4975 * (d[i - m] + (i > m ? d[i - m - 1] : 0)); } for (let i = 0; i < 400; i++) d[l - 1 - i] *= i / 400; this.strings.set(n, b); return b; }
  play(name) { this.phrase = PHRASES[name] ?? null; this.from = this.c.currentTime + .08; this.done = new Set(); this.tick(); }
  /** Once a picture: writes what comes in the next third of a second, so that nothing plays on behind the menu. */
  tick() {
    const P = this.phrase, c = this.c; if (!P || c.state !== 'running') return; const now = c.currentTime; if (this.seen && now - this.seen > .5) this.from += now - this.seen; this.seen = now;
    for (const k of ['pad', 'pluck', 'drum']) for (const e of P[k] || []) { const t = this.from + e[0] * BEAT; if (this.done.has(e) || t > now + .33) continue; this.done.add(e); this[k](Math.max(now, t), ...e.slice(1)); }
  }
  voice(t, g, to = this.out) { const v = this.c.createGain(); v.gain.setValueAtTime(g, t); v.connect(to); v.connect(this.hall); return v; }
  pluck(t, n, g) { const s = this.c.createBufferSource(); s.buffer = this.string(n); s.connect(this.voice(t, g * .5)); s.start(t); }
  pad(t, beats, N) { const c = this.c, l = beats * BEAT, f = c.createBiquadFilter(), v = this.voice(t, 0); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1100, t + l * .6); f.frequency.linearRampToValueAtTime(500, t + l + 1); v.gain.linearRampToValueAtTime(.075, t + Math.min(1.4, l * .4)); v.gain.setValueAtTime(.075, t + l * .8); v.gain.linearRampToValueAtTime(0, t + l + .9); f.connect(v); for (const n of N) for (const d of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + l + 1); } }
  drum(t, g) { const c = this.c, o = c.createOscillator(), v = this.voice(t, g * .55); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(52, t + .09); v.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(v); o.start(t); o.stop(t + .6); }
  /** It dies away in a second and a half; the next film makes its own. */
  stop() { this.phrase = null; const g = this.out.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 1.6); setTimeout(() => this.out.disconnect(), 2500); }
}
