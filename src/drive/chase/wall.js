import { clamp } from '../../data.js';

const FLASH = .8, CLOSE = FLASH + 1.65;

export class RollingWall {
  constructor() { this.retry = 0; }

  stop() { if (this.pair) this.retry = 10; this.pair = null; return false; }

  step(dt, chase, t, close) {
    this.retry -= dt;
    if (t.speed < 11 || this.retry > 0) return this.stop();
    if (!this.pair) {
      this.retry = .6;
      const available = close.filter(u => !u.order && u.ahead > -17 && u.ahead < 32 && u.body.v > t.speed * .63);
      if (available.length < 2) return false;
      const q = chase.streets.nearest(t.x, t.z, 7, 5); if (!q) return false;
      const dir = q.dx * t.fx + q.dz * t.fz < 0 ? -1 : 1;
      this.x = q.x; this.z = q.z; this.fx = q.dx * dir; this.fz = q.dz * dir;
      this.pair = available.sort((a, b) => b.ahead - a.ahead).slice(0, 2).sort((a, b) => a.side - b.side);
      this.half = this.pair[0].body.hw; this.lane = t.hw + this.half + .93;
      this.time = this.retry = this.check = 0; this.flashAt = null; this.passing = false;
    }
    const { x, z, fx, fz, pair, lane } = this, along = (t.x - x) * fx + (t.z - z) * fz;
    if (fx * t.fx + fz * t.fz < .92 || Math.abs((t.z - z) * fx - (t.x - x) * fz) > lane + 1.5 || pair.some(u => !close.includes(u) || u.order)) return this.stop();
    this.time += dt;
    if ((this.check -= dt) <= 0) {
      this.check = .18;
      if (!this.clear(chase, t, along)) { this.stop(); this.retry = 1.2; return false; }
    }
    const lead = clamp(t.speed * .7, 12, 21), ahead = pair.map(u => (u.x - x) * fx + (u.z - z) * fz - along);
    if (this.flashAt === null) {
      if (this.time > 7) return this.stop();
      if (Math.abs(ahead[0] - ahead[1]) < 3 && pair.every((u, i) => ahead[i] >= 9 && ahead[i] <= 24 && Math.abs((u.z - z) * fx - (u.x - x) * fz - (i ? lane : -lane)) < .55)) {
        const through = Math.max(...ahead) + 10;
        if (chase.room.open(x + fx * along, z + fz * along, fx, fz, through, { r: t.hw, low: true, mine: t }) < through) return this.stop();
        this.flashAt = this.time; this.speed = t.speed; chase.board.flash('Rolling wall', 'Take the gap or turn off', 'warn');
      }
    }
    const elapsed = this.flashAt === null ? -1 : this.time - this.flashAt;
    if (elapsed >= 0 && elapsed < CLOSE && Math.min(...ahead) < t.hl + pair[0].body.hl + 1) this.passing = true;
    if (elapsed > 4 || elapsed >= 0 && Math.max(...ahead) < -5) return this.stop();
    const width = this.passing || elapsed < CLOSE ? lane : this.half + .35;
    pair.forEach((u, i) => {
      const a = along + ahead[i] + Math.max(8, u.body.v * .62), offset = i ? width : -width;
      const speed = elapsed < 0 ? t.speed + clamp((lead - ahead[i]) * 1.2, -6, 12) : this.speed * (elapsed < FLASH ? 1 : .53);
      const flash = elapsed >= 0 && elapsed < FLASH ? Number(elapsed % .4 < .2) : null;
      u.order = { x: x + fx * a - fz * offset, z: z + fz * a + fx * offset, speed, flash };
    });
    return true;
  }

  clear(chase, t, along) {
    const { x, z, fx, fz, lane, half } = this, reach = Math.max(42, t.speed * 1.7), w = lane + half + .3;
    for (let a = along; a <= along + reach; a += 8) {
      const q = chase.streets.nearest(x + fx * a, z + fz * a, 2, 5);
      if (!q || chase.streets.w[q.e] / 2 < w + q.d || Math.abs(q.dx * fx + q.dz * fz) < .96) return false;
    }
    for (const [i, u] of this.pair.entries()) {
      const offset = i ? lane : -lane, a = along + u.ahead;
      if (chase.room.open(x + fx * a - fz * offset, z + fz * a + fx * offset, fx, fz, 16, { r: half, low: true, mine: u.body }) < 16) return false;
    }
    const a = along + Math.max(0, ...this.pair.map(u => u.ahead)) + 4;
    return chase.room.open(x + fx * a, z + fz * a, fx, fz, 14, { r: t.hw, low: true }) >= 14;
  }
}
