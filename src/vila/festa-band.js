// The music and the noise of the Festa Major, played live by WebAudio: gralles in thirds, a flabiol, drums, the blows of the sticks, and fire: hissing, crackling, whistling, banging. The reed is that of the Toc de Castells (figarot-music.js).
// The three tunes are our own, written for this game in the manner of a passada; none is the real music of a ball of Vilafranca, and no recording is used. INVENTED.
import { Toc } from './figarot-music.js';
export const BEAT = .5; // seconds from one step to the next
const NOTE = { G4: 67, A4: 69, B4: 71, C5: 72, 'C#5': 73, D5: 74, E5: 76, F5: 77, 'F#5': 78, G5: 79, A5: 81, 'Bb4': 70 }, hz = n => 440 * 2 ** ((n - 69) / 12), THIRD = { 67: 71, 69: 72, 71: 67, 72: 69, 73: 69, 74: 71, 76: 72, 77: 74, 78: 74, 79: 76, 81: 78, 70: 67 };
const read = s => { let t = 0; const N = []; for (const q of s.replace(/\|/g, ' ').trim().split(/\s+/)) { const [n, l] = q.split(':'), d = +l || .5; if (NOTE[n]) N.push([t, d, NOTE[n]]); t += d; } return { N, len: t }; };
const SONGS = {
  // the giants: broad, for something of nearly four metres
  gegants: { ...read('G4:1 B4 C5 | D5:1 D5 E5 | D5 C5 B4 C5 | D5:2 | E5:1 C5 D5 | E5 D5 C5 B4 | A4 B4 C5 A4 | B4:1 D5:1 | G4:1 B4 C5 | D5:1 G5:1 | F#5 E5 D5 C5 | B4 C5 D5:1 | E5 F#5 G5 E5 | D5 C5 B4 A4 | B4 G4 A4 F#5 | G4:1 G4:1 | B4:.75 C5:.25 D5:1 | B4:.75 C5:.25 D5:1 | E5 D5 C5 B4 | A4:2 | C5:.75 D5:.25 E5:1 | C5:.75 D5:.25 E5:1 | D5 C5 B4 A4 | G4:1 D5:1'), voice: 'gralla', drum: [.8, 0, .28, .28, .55, 0, .28, 0] },
  // the sticks: quick, with a blow on every beat
  bastons: { ...read('D5:.25 E5:.25 D5:.25 C5:.25 B4 D5 | G5 D5 B4 G4 | A4:.25 B4:.25 C5:.25 A4:.25 B4 G4 | A4 D5 A4:1 | D5:.25 E5:.25 D5:.25 C5:.25 B4 D5 | G5 D5 B4 G4 | C5 A4 B4 F#5 | G5 G4 G4:1 | B4 B4 C5:.25 B4:.25 A4 | B4 D5 G5:1 | E5 E5 F#5:.25 E5:.25 D5 | E5 C5 A4:1 | D5 G5 F#5 E5 | D5 C5 B4 A4 | G4 B4 A4 F#5 | G5 G4 G4:1'), voice: 'gralla', drum: [.7, .2, .4, .2, .7, .2, .4, .35] },
  // the dragon: a flabiol alone over its little drum, and it goes round
  drac: { ...read('A4 D5 E5 F5 | E5:.25 D5:.25 E5 A4:1 | A4 D5 E5 F5 | G5:.25 F5:.25 E5 D5:1 | F5 F5 G5 A5 | G5:.25 F5:.25 G5 C5:1 | F5 E5 D5 C#5 | D5:1 A4:1'), voice: 'flabiol', drum: [.9, 0, .5, 0, .9, 0, .5, .4] },
  // the devils have no tune, only drums
  diables: { N: [], len: 8, voice: 'none', deep: true, drum: [1, 0, .45, .45, 1, 0, .8, .3, 1, .3, .45, .45, 1, .6, .8, .8] },
};
export class Band extends Toc {
  constructor(c, out) {
    super(c, out); this.song = null; this.next = 0; const R = c.sampleRate, noise = (sec, f) => { const l = Math.round(sec * R), b = c.createBuffer(1, l, R), d = b.getChannelData(0); let s = 77; for (let i = 0; i < l; i++) { s = (s * 16807) % 2147483647; d[i] = f(i / R, s / 1073741823.5 - 1, i); } return b; }, G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.air = G(1, out); let p = 0, q = 0; this.wood = noise(.12, (t, x) => (Math.sin(t * 2 * Math.PI * 980) * .6 + Math.sin(t * 2 * Math.PI * 1720) * .4 + x * .3) * Math.exp(-t * 55)); this.deep = noise(.8, (t, x) => { p += (52 + 70 * Math.exp(-t * 30)) / R; return Math.sin(p * 2 * Math.PI) * Math.exp(-t * 6.5) + x * Math.exp(-t * 90) * .3; }); this.bang = noise(1.7, (t, x) => { q += (x - q) * (.5 * Math.exp(-t * 5) + .02); return (x * Math.exp(-t * 55) * 1.1 + q * 2.6 * Math.exp(-t * 3.6)) * Math.min(1, t * 2500); });
    // the bed of fire: a hiss, and crackles strewn over it
    let k = 0; const hiss = noise(3, (t, x) => { if (Math.abs(x) > .9993) k = x; k *= .984; return x * .16 + k * 1.2; }), s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = 'highpass'; f.frequency.value = 1500; this.burn = G(0, this.air); s.connect(f).connect(this.burn); s.start(); this.bed = s;
  }
  /** A song from this beat on, or none. */
  sing(name, beat = 0) { this.song = SONGS[name] || null; this.from = Math.ceil(beat / 2) * 2; this.next = this.from; }
  /** Once a frame: writes what comes in the next quarter of a second. beat: where the act is. */
  tick(beat) {
    const S = this.song, c = this.c; if (!S || c.state !== 'running') { this.next = Math.max(this.next, Math.ceil(beat * 4) / 4); return; } const to = beat + .26 / BEAT, at = b => c.currentTime + Math.max(0, (b - beat) * BEAT); if (this.next < beat - .5) this.next = Math.ceil(beat * 4) / 4;
    for (; this.next < to; this.next += .25) { const b = this.next - this.from; if (b < 0) continue; const i = b % S.len, t = at(this.next); for (const [n, d, m] of S.N) if (Math.abs(n - i) < .01) this.note(S.voice, m, t, d * BEAT); if (b * 2 % 1 === 0) { const g = S.drum[b * 2 % S.drum.length]; if (g) S.deep ? this.shot(this.deep, g * .62, t, g > .7 ? 1 : 1.5, this.air) : this.beat1(t, g * .62, S.voice === 'flabiol' ? 1.5 : 1); } }
  }
  note(v, m, t, l) { if (v === 'gralla') { this.blow(m, t, l, .15, -4); this.blow(m, t + .009, l, .1, 7); this.blow(THIRD[m], t + .005, l, .11, 1); } else { const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(); o.frequency.setValueAtTime(hz(m + 12) * 1.03, t); o.frequency.exponentialRampToValueAtTime(hz(m + 12), t + .03); o2.frequency.value = hz(m + 24); o2.type = 'triangle'; g2.gain.value = .14; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + .012); g.gain.setTargetAtTime(.17, t + .02, .05); g.gain.setTargetAtTime(0, t + Math.max(.05, l * .82), .02); o.connect(g); o2.connect(g2).connect(g); g.connect(this.door); for (const q of [o, o2]) { q.start(t); q.stop(t + l + .15); } } }
  shot(b, g, t = this.c.currentTime, rate = 1, to = this.air, pan = 0) { const c = this.c, s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(to); } else v.connect(to); s.start(t); }
  clack(g = .5, rate = 1) { this.shot(this.wood, g, this.c.currentTime, rate); }
  boom(g = .5, rate = 1, pan = 0) { this.shot(this.bang, g, this.c.currentTime, rate, this.air, pan); }
  /** A carretilla goes off with a whistle. */
  whistle(g = .05, pan = 0) { const c = this.c, t = c.currentTime, o = c.createOscillator(), v = c.createGain(), p = c.createStereoPanner(), l = .5 + Math.random() * .5, f = 1900 + 900 * Math.random(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.5, t + l * .3); o.frequency.exponentialRampToValueAtTime(f * .62, t + l); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .03); v.gain.linearRampToValueAtTime(0, t + l); p.pan.value = pan; o.connect(v).connect(p).connect(this.air); o.start(t); o.stop(t + l + .05); }
  /** How much is burning round her, 0..1. */
  fire(k) { if (Math.abs(k - (this.k0 ?? -1)) < .02) return; this.k0 = k; this.burn.gain.setTargetAtTime(k * .5, this.c.currentTime, .12); }
  stop() { this.song = null; this.fire(0); this.heard(0); }
}
/** The band of the game, made at the first sound; null as long as the browser keeps still. */
export const band = G => { const m = G.sound?.m; if (!m) return null; return G.vila.band ??= new Band(m.c, m.lim); };
