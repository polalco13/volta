// The sea from a swimmer's place, made on the spot like the town's other sounds: noise through a filter that moves. Under water everything else goes dull.
export class SwimSound {
  /** m: the mixer of src/sound/mixer.js. */
  constructor(m) {
    const c = (this.c = m.c);
    this.m = m;
    const gain = (this.gain = (v, to) => {
        const g = c.createGain();
        g.gain.value = v;
        if (to) g.connect(to);
        return g;
      }),
      filter = (this.filter = (type, f, q = 0.7) => {
        const b = c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        return b;
      });
    // two seconds of white and of brown noise
    const n = c.sampleRate * 2,
      make = (f) => {
        const b = c.createBuffer(1, n, c.sampleRate),
          d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = f();
        return b;
      };
    let low = 0;
    this.white = make(() => Math.random() * 2 - 1);
    this.brown = make(() => (low = (low + 0.02 * (Math.random() * 2 - 1)) / 1.02) * 3.5);
    this.bus = gain(0, m.trim);
    // everything else goes through this filter, which closes when her head is under. It sits behind the limiter, because the metro and the car lead the town's own sound their own way
    this.ears = filter('lowpass', 20000, 0.3);
    m.lim.disconnect(m.trim);
    m.lim.connect(this.ears).connect(m.trim);
    this.loops = [];
    this.rumble = this.loop(this.brown, filter('lowpass', 190, 0.6)); // the weight of the water on her ears
    this.lap = this.loop(this.white, (this.lapping = filter('bandpass', 700, 0.8))); // small waves round her neck
  }
  loop(buffer, f) {
    const s = this.c.createBufferSource(),
      g = this.gain(0, this.bus);
    s.buffer = buffer;
    s.loop = true;
    s.connect(f).connect(g);
    s.start();
    this.loops.push(s);
    return g.gain;
  }
  /** A burst of noise: loudness, seconds, from one pitch to another. */
  burst(v, len, from, to, { type = 'bandpass', q = 0.8, rise = 0.012, at = 0, buffer = this.white } = {}) {
    if (v < 0.002) return;
    const { c } = this,
      t = c.currentTime + at,
      s = c.createBufferSource(),
      f = this.filter(type, from, q),
      g = this.gain(0, this.bus);
    s.buffer = buffer;
    s.loop = true;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g);
    s.onended = () => g.disconnect();
    s.start(t, Math.random() * 1.5);
    s.stop(t + len + 0.05);
  }
  /** A drop or a bubble: a short tone that slides up. */
  blip(v, f, len, at = 0, up = 1.7) {
    const { c } = this,
      t = c.currentTime + at,
      o = c.createOscillator(),
      g = this.gain(0, this.bus);
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * up, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    o.onended = () => g.disconnect();
    o.start(t);
    o.stop(t + len + 0.03);
  }
  /** size: 0 to 1. */
  splash(size) {
    this.burst(0.3 * size, 0.35 + 0.5 * size, 1500, 420, { q: 0.4 });
    this.burst(0.35 * size, 0.3, 240, 90, { type: 'lowpass', buffer: this.brown });
    this.burst(0.12 * size, 0.7, 4200, 2200, { at: 0.08, rise: 0.08 });
    this.drip(3 + 5 * size, 0.2);
  }
  /** A hand goes in. s: how hard she swims. */
  hand(s) {
    this.burst(0.05 + 0.1 * s, 0.22 + 0.1 * s, 1900, 700, { q: 0.5 });
    if (s > 0.2) this.drip(2, 0.1);
  }
  /** The water that an arm or both push back. */
  pull(s, under) {
    this.burst((under ? 0.2 : 0.07) * (0.6 + s), under ? 0.9 : 0.5, under ? 160 : 340, under ? 420 : 620, { q: 0.6, rise: 0.16, buffer: under ? this.brown : this.white });
  }
  wade(deep, fast) {
    const k = Math.min(1, deep / 0.6);
    this.burst(0.07 + 0.08 * k + (fast ? 0.05 : 0), 0.28 + 0.25 * k, 1700 - 900 * k, 500, { q: 0.45, rise: 0.03 });
    if (fast) this.drip(2, 0.12);
  }
  drip(n = 3, over = 0.9) {
    for (let i = 0; i < n; i++) this.blip(0.012 + 0.014 * Math.random(), 900 + 1500 * Math.random(), 0.05, Math.random() * over);
  }
  bubbles(n = 4, over = 0.5) {
    for (let i = 0; i < n; i++) this.blip(0.03 + 0.03 * Math.random(), 260 + 480 * Math.random(), 0.09, Math.random() * over, 1.9);
  }
  /** She breaks the surface and breathes in. need: 0 to 1. */
  gasp(need) {
    this.burst(0.025 + 0.06 * need, 0.35 + 0.3 * need, 900, 1900, { q: 1.6, rise: 0.12, at: 0.06 });
  }
  /** Once a picture. under: the eye is in the water. */
  update(under, swims, v) {
    const { m } = this;
    m.to(this.bus.gain, m.town.gain.value, 0.05); // quiet whenever the town is
    m.to(this.ears.frequency, under ? 420 : 20000, under ? 0.05 : 0.09);
    m.to(this.rumble, under ? 0.3 : 0, 0.15);
    m.to(this.lap, swims && !under ? 0.012 + 0.008 * Math.sin(this.c.currentTime * 2.1) + 0.006 * Math.min(3, v) : 0, 0.2);
  }
  dispose() {
    const { m } = this;
    m.lim.disconnect(this.ears);
    m.lim.connect(m.trim);
    for (const s of this.loops) s.stop();
    this.ears.disconnect();
    this.bus.disconnect();
  }
}
