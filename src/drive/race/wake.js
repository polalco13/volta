const HOLD = 1.5, SPEED = 8, GAP = 18, WIDTH = 1.3, REWARD = .2;

export class Wake {
  constructor(races) {
    this.races = races;
    this.used = new Set();
    this.notice = 0;
    this.touch();
  }

  touch() { this.rival = null; this.time = 0; this.ready = null; }

  get hint() {
    if (this.notice > 0) return this.reward;
    if (this.ready) return 'Pull out for boost';
    return this.time > .2 ? `Slipstream · ${Math.floor(this.time / HOLD * 100)}%` : '';
  }

  step(dt) {
    const R = this.races, D = R.drive, c = D.body;
    if (R.state !== 'go' || !(dt > 0)) return;
    this.notice = Math.max(0, this.notice - dt);
    if (this.sector !== R.gate) { this.sector = R.gate; this.used.clear(); this.touch(); }
    if (c.v < SPEED) return this.touch();
    let target = null, nearest = Infinity;
    for (const r of R.rivals) {
      if (this.used.has(r) || r.gate < R.gate || r.gate > R.gate + 1 || r.gate >= R.gates.length) continue;
      const b = r.body, x = b.x - c.x, z = b.z - c.z;
      if (b.v < SPEED || c.fx * b.fx + c.fz * b.fz < .92) continue;
      const gap = x * b.fx + z * b.fz - c.hl - b.hl, side = Math.abs(z * b.fx - x * b.fz);
      if (gap < .5 || gap > GAP) continue;
      if (r === this.rival && this.ready && side < 5) {
        if (side < c.hw + b.hw + .2) return;
        const start = this.ready, moved = (c.z - start.z) * start.fx - (c.x - start.x) * start.fz;
        if (Math.abs(moved) < .5) return this.touch();
        this.used.add(r);
        const gas = D.boost.gas;
        D.boost.gas = Math.min(1, gas + REWARD);
        const gain = Math.round((D.boost.gas - gas) * 100);
        this.reward = gain ? `Slipstream · +${gain}% boost` : 'Slipstream · Boost full';
        this.notice = 1.4;
        D.sound.ping(1175, .2, .06, 'triangle');
        return this.touch();
      }
      if (side <= WIDTH && gap < nearest) { target = r; nearest = gap; }
    }
    if (target !== this.rival) this.touch();
    this.rival = target;
    if (target && (this.time += dt) >= HOLD - 1e-6) this.ready = { x: c.x, z: c.z, fx: target.body.fx, fz: target.body.fz };
  }
}
