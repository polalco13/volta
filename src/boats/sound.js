// The engine of the boat, made on the spot like that of the car: three oscillators through a filter that opens with the throttle, and noise for the water along the hull.
/** idle, full: the pitch in hertz at rest and at full revolutions. open: how far the filter opens. engine, water: loudness. */
const VOICE = { rib: { idle: 31, full: 104, open: 1250, engine: .16, water: .20 }, jet: { idle: 52, full: 188, open: 2100, engine: .115, water: .17 } };
let noise = null;
function hiss(c) {
  if (noise?.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

export class Engine {
  /** sound: the game's Sound; its mixer is there once the player has touched something. */
  constructor(sound) { this.sound = sound; this.revs = this.t = 0; }
  start(kind) { this.kind = kind; this.on = true; this.revs = 0; }
  build(m) {
    const c = m.c, V = VOICE[this.kind], gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filter = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    const out = gain(0, m.bike), low = filter('lowpass', 400, .9, out), body = filter('peaking', V.idle * 5, 1.2, low); body.gain.value = 7;
    const wave = (type, v) => { const o = c.createOscillator(); o.type = type; o.frequency.value = V.idle; o.connect(gain(v, body)); o.start(); return o; }, firing = wave('sawtooth', .5), half = wave('square', .3), beat = wave('triangle', .5);
    const loop = (rate, to) => { const s = c.createBufferSource(); s.buffer = hiss(c); s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(); return s; };
    const rush = gain(0, m.bike), band = filter('bandpass', 1500, .5, rush), deep = gain(0, m.bike), hull = filter('lowpass', 260, .7, deep), rough = gain(.12, low);
    this.n = { m, V, out, low, body, firing, half, beat, rush, band, deep, sources: [firing, half, beat, loop(1, band), loop(.6, hull), loop(.23, rough)] };
  }
  /** Once a picture while somebody is aboard. */
  step(dt, hull) {
    const m = this.sound.m; if (!m || !this.on) return; if (this.n?.m !== m) { this.quiet(); this.build(m); }
    const { V, out, low, body, firing, half, beat, rush, band, deep } = this.n, v = Math.abs(hull.speed), run = Math.min(1.25, v / hull.d.top), load = Math.abs(hull.gas);
    const want = load * .62 + run * .38 * (.4 + .6 * load); this.revs += (want - this.revs) * (1 - Math.exp(-dt * (want > this.revs ? 2.6 : 3.4))); this.t += dt;
    const f = (V.idle + (V.full - V.idle) * this.revs) * (1 + .012 * Math.sin(this.t * 23) * (1 - this.revs) + hull.surge * .004);
    for (const [o, q] of [[firing, 1], [half, .5], [beat, 2.01]]) m.to(o.frequency, f * q, .04); m.to(body.frequency, f * 4.5, .06);
    m.to(low.frequency, 260 + V.open * (this.revs * .45 + load * .55), .06); m.to(out.gain, V.engine * (.42 + .58 * Math.max(this.revs, load * .8)), .06);
    m.to(rush.gain, V.water * Math.min(1, run) ** 1.5 * (.8 + .4 * Math.abs(hull.helm)), .1); m.to(band.frequency, 700 + 1500 * run, .1); m.to(deep.gain, .22 * Math.min(1, v / 6) * (.75 + .25 * Math.sin(this.t * 5.1) * Math.sin(this.t * 3.3)), .08);
  }
  stop() { this.on = false; this.quiet(); }
  quiet() {
    const n = this.n; if (!n) return; this.n = null; const now = n.m.c.currentTime, all = [n.out, n.rush, n.deep];
    for (const g of all) g.gain.setTargetAtTime(0, now, .12); for (const s of n.sources) s.stop(now + .7); n.sources[0].onended = () => { for (const g of all) g.disconnect(); };
  }
}
