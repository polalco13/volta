import { clamp } from '../../data.js';
import { ahead } from './block.js';
import { RollingWall } from './wall.js';

const WINDUP = 1.65, STRIKE = .8;

function lane(u, t, offset, speed) {
  const a = u.ahead + Math.max(8, t.speed * .63);
  u.order = { x: t.x + t.fx * a - t.fz * offset, z: t.z + t.fz * a + t.fx * offset, speed };
}

export class Tactics {
  constructor() { this.wall = new RollingWall(); this.rest = this.nextCut = 0; }

  step(dt, chase, t) {
    const heat = Math.floor(chase.heat), moving = chase.state === 'hunt' && chase.seen && !t.afoot && t.speed >= 8 && t.vx * t.fx + t.vz * t.fz > 5;
    const close = [];
    for (const u of chase.units) {
      u.heat = heat;
      if (!moving || u.dead || u.back > 0) continue;
      const x = u.x - t.x, z = u.z - t.z;
      u.ahead = x * t.fx + z * t.fz; u.side = z * t.fx - x * t.fz;
      if (u.sees && Math.abs(u.ahead) < 48 && Math.abs(u.side) < 6 && u.body.fx * t.fx + u.body.fz * t.fz > .78) close.push(u);
    }
    this.rest -= dt; this.nextCut -= dt;
    if (moving && heat >= 5) this.intercept(chase, t); else this.cut = null;
    if (moving && heat >= 4 && !this.attack && this.wall.step(dt, chase, t, close)) { this.front = null; this.rest = 1.5; return; }
    if (!moving || heat < 4) this.wall.stop();
    if (!moving || heat < 3) this.attack = null;
    else if (this.flank(dt, t, close, heat)) { this.front = null; return; }
    if (!moving || heat < 2) { this.front = null; return; }
    this.pass(t, close);
  }

  pass(t, close) {
    const canPass = u => u.ahead > -22 && !u.order;
    if (!close.includes(this.front) || !canPass(this.front)) {
      this.front = close.filter(canPass).sort((a, b) => b.ahead - a.ahead)[0];
      this.braking = false; this.side = Math.sign(this.front?.side || 1);
    }
    const u = this.front; if (!u) return;
    if (u.ahead >= 10) this.braking = true;
    if (u.ahead < 4) this.braking = false;
    if (this.braking) lane(u, t, 0, t.speed * (u.ahead < 18 ? .68 : .86));
    else lane(u, t, this.side * (t.hw + u.body.hw + .85), t.speed + 9);
  }

  flank(dt, t, close, heat) {
    if (!this.attack && this.rest <= 0) {
      const u = close.find(q => !q.order && q.ahead > -14 && q.ahead < 2 && Math.abs(q.side) < 5 && q.body.v > t.speed - 5);
      if (u) this.attack = { u, side: Math.abs(u.side) > .5 ? Math.sign(u.side) : u.n % 2 ? -1 : 1, elapsed: 0 };
    }
    if (!this.attack) return false;
    const { u, side } = this.attack, time = this.attack.elapsed += dt, strike = time >= WINDUP;
    if (!close.includes(u) || u.order || u.side * side < -.5 || u.ahead < (strike ? -5 : -16) || u.ahead > 3 || time >= WINDUP + STRIKE) {
      this.attack = null; this.rest = 2.4; return false;
    }
    u.attackSide = side < 0 ? 'left' : 'right';
    lane(u, t, side * (strike ? .45 : t.hw + u.body.hw + .8), t.speed + clamp((strike ? 1 : -1) - u.ahead, -4, 10));
    if (heat >= 4) {
      const partner = close.find(q => !q.order && q.side * side < .5 && Math.abs(q.ahead) < 20);
      if (partner) lane(partner, t, -side * (t.hw + partner.body.hw + .45), t.speed + clamp(3 - partner.ahead, -5, 11));
    }
    return true;
  }

  intercept(chase, t) {
    if (!this.cut && this.nextCut <= 0) {
      this.nextCut = .75;
      const candidates = chase.units.filter(u => !u.dead && u.back <= 0 && u.ahead > 8 && Math.abs(u.side) > 6 && u.far(t) < 150);
      if (!candidates.length) return;
      const distance = Math.max(36, t.speed * 2.6), point = ahead(chase.streets, t.x, t.z, t.yaw, distance, distance + 55)[0];
      if (!point) return;
      const u = candidates.sort((a, b) => a.far(point) - b.far(point))[0];
      if (u.far(point) < 90) this.cut = { u, point, until: chase.t + 4.5 };
    }
    if (!this.cut) return;
    const { u, point, until } = this.cut, x = point.x - t.x, z = point.z - t.z;
    if (u.dead || u.back > 0 || !chase.units.includes(u) || until < chase.t || x * t.fx + z * t.fz < 1 || Math.abs(z * t.fx - x * t.fz) > 24) {
      this.cut = null; this.nextCut = 3; return;
    }
    const distance = u.far(point), arrival = (x * t.fx + z * t.fz) / t.speed;
    const speed = distance < 2 ? 0 : Math.min(distance / Math.max(.25, arrival - .3), Math.sqrt(15 * distance), t.speed + 14);
    u.order = { x: point.x, z: point.z, speed, cutoff: point };
  }
}
