export const BLOCK = 64;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TABLE = Float32Array.from({ length: 4098 }, (_, i) => Math.sin(i / 4096 * Math.PI * 2));
export const sine = p => { const x = (p - (p | 0)) * 4096, i = x | 0; return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (x - i); };
export const soft = x => { const y = clamp(x, -3, 3); return y * (27 + y * y) / (27 + 9 * y * y); };

export class Band {
  constructor(rate, f, q) { this.rate = rate; this.a = this.b = 0; this.tune(f, q); }
  tune(f, q = this.q) { this.f = f; this.q = q; const g = Math.tan(Math.PI * clamp(f, 10, this.rate * .45) / this.rate), k = this.k = 1 / q; this.g = g; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2; return this; }
  mid(x) { const v = x - this.b, m = this.a1 * this.a + this.a2 * v, l = this.b + this.a2 * this.a + this.a3 * v; this.a = 2 * m - this.a; this.b = 2 * l - this.b; return m * this.k; }
  low(x) { const v = x - this.b, m = this.a1 * this.a + this.a2 * v, l = this.b + this.a2 * this.a + this.a3 * v; this.a = 2 * m - this.a; this.b = 2 * l - this.b; return l; }
  get even() { return 1 / Math.sqrt(Math.PI / 3 * this.f / this.q / this.rate); }
}

export class Slide {
  constructor(rate, sec, v = 0) { this.v = this.at = v; this.d = 0; this.k = 1 - Math.exp(-BLOCK / rate / sec); }
  to(goal, k = this.k) { this.at += (goal - this.at) * k; this.d = (this.at - this.v) / BLOCK; }
  next() { return this.v += this.d; }
}
