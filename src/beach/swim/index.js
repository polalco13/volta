// Into the sea from any of the nine beaches. She wades down the sand, swims where the water reaches her chest, dives, and wades out again. See docs/SWIMMING.md.
// Ported from Barcelona Open City. There a physics body floats; here the sea is one of the carriers of src/play/foot.js: aboard it the bottom is her floor, and swimming is something she does there, like rowing on the lake.
import * as THREE from 'three';
import { clamp, damp, angleTo } from '../../data.js';
import { WATER } from '../../road/sand.js';
import { STIR } from '../../hero/skin.js';
import { Sea, LIMIT, bedDepth } from './sea.js';
import { swimPose } from './pose.js';
import { SwimSound } from './sound.js';
import { Water } from './water.js';
import { Under } from './view.js';

/** Metres of still water: she lets herself in at one and stands up again at the other. */
const FLOAT = 1.12,
  STAND = 0.95;
/** Metres a second. */
const PACE = { calm: 2, fast: 3.4, dive: 1.9, diveFast: 2.9, back: 0.5, down: 1.5, up: 1.7, drift: 0.2 };
/** Seconds that one breath lasts, and that it takes to get it back. There is no harm in running out: she comes up. */
const BREATH = 30,
  REFILL = 4,
  /** Seconds until her clothes are dry. */
  DRY = 100;
const soft = THREE.MathUtils.smoothstep,
  { sin, cos, min, max } = Math;
const CSS = `#ui.swimming .wind { bottom: 96px } #ui.swimming .wind::before { content: 'Breath'; position: absolute; left: 0; bottom: 12px; font: 600 13px/1 var(--font-sans); text-shadow: 0 1px 4px #000b } #ui.swimming .wind:not(.low) i { background: #6fc7e8 }`;

export class Swim {
  /** beaches: src/beach/index.js. G: the parts of the game, as src/main.js hands them out. */
  constructor(beaches, G) {
    Object.assign(this, { G, foot: G.foot, ui: G.ui });
    this.sea = new Sea(beaches.layout.beaches, G.streets);
    this.car = { matrix: new THREE.Matrix4(), flat: true, outside: true, doors: [], keys: 'foot' };
    this.car.floor = { at: 0, height: (x, z) => this.floor(x, z), sound() {}, resolve() {}, room: (x, y, z, dx, dz, want) => want, piece: () => null };
    this.on = false; // she swims, rather than stands
    this.breath = 1;
    this.t = this.down = 0;
    this.row = { d: 0 };
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
    this.hook();
  }
  /** She stands or swims in the sea. */
  get inside() {
    return this.foot.car === this.car;
  }
  get under() {
    return this.on && this.down > 0.4;
  }
  hook() {
    const F = this.foot,
      W = this.G.walk,
      wrap = (o, n, f) => {
        const was = o[n].bind(o);
        o[n] = (...a) => f(was, ...a);
      };
    F.before.add((dt) => this.step(dt));
    // water holds her back as she wades
    wrap(F, 'push', (was, d) => was(this.inside ? d * (1 - 0.5 * soft(this.depth(), 0.1, 1.1)) : d));
    wrap(F, 'step', (was, half) => (this.inside && this.depth() > 0.04 ? this.wade() : was(half)));
    wrap(F, 'key', (was, k) => (k === 'recover' && this.inside ? (this.ashore(), true) : was(k)));
    wrap(W, 'pace', (was, on) => this.on || was(on)); // C dives here
    wrap(W, 'go', (was, way) => {
      if (this.on) return this.ui.toast('Swim ashore first', 'Or press R to get back to the beach.', '', 2600);
      if (this.inside) this.ashore();
      return was(way);
    });
  }

  // ---------- her floor
  /** Still water over the bottom where she is. */
  depth(x = this.foot.pos.x, z = this.foot.pos.z) {
    const { d } = this.sea.at(x, z);
    return d < 0 ? 0 : bedDepth(d);
  }
  floor(x, z) {
    if (this.on) return this.y;
    return this.sea.open(x, z) ? this.sea.bed(x, z) : null;
  }

  // ---------- each step of the world, before she moves
  step(dt) {
    const F = this.foot;
    this.t = F.t;
    this.clock = this.G.clock;
    if (!this.inside) {
      if (this.on) this.leave();
      return this.enter();
    }
    this.build();
    if (this.on) return this.swim(dt);
    const o = this.sea.at(F.pos.x, F.pos.z);
    if (o.d < -1.2) {
      F.alight(null);
      if (this.wetTo > 0.3) this.drip();
      return;
    }
    const deep = this.depth();
    if (this.flew && !F.air && deep > 0.1) this.plunge(F.pos.x, F.pos.z, 0.25);
    this.flew = F.air > 0;
    this.wetTo = max(this.wetTo || 0, soft(deep, 0.5, 1.1));
    if (deep > FLOAT && !F.act && !F.air) this.start();
  }
  /** Over the water's edge: the edge is a wall for everybody else, so she is let through where the sand slopes into the sea. */
  enter() {
    const F = this.foot;
    if (!F.on || F.away || F.act || F.shot || F.ask.open || Math.abs(F.v) < 0.15) return;
    const { x, z } = F.pos;
    if (![4, -1].includes(this.G.streets.surface(x, z))) return;
    const o = this.sea.at(x, z),
      s = Math.sign(F.v);
    if (o.d > -14 && o.d < 2) this.build(); // on the wet sand, so that all of it stands ready when she dives
    if (o.d < -0.9 || o.d > 2 || -(sin(F.yaw) * o.inx - cos(F.yaw) * o.inz) * s < 0.12) return;
    F.board(this.car);
    if (!this.told) {
      this.told = true;
      this.ui.toast('Into the sea', 'Keep walking until the water carries you.', '', 3600);
    }
  }
  /** Back onto dry sand, from wherever she is. */
  ashore() {
    const F = this.foot,
      o = this.sea.at(F.pos.x, F.pos.z),
      yaw = Math.atan2(o.inx, -o.inz);
    if (this.on) this.leave();
    F.glide();
    F.alight(null);
    F.land(null, o.x + o.inx * 2.2, o.z + o.inz * 2.2, undefined, yaw);
    this.G.walk.head = yaw;
    this.drip();
  }

  // ---------- swimming
  start() {
    const F = this.foot;
    this.on = true;
    this.yaw = F.yaw;
    this.v = max(0, F.v) * 0.6;
    this.turn = this.down = this.sink = this.pitch = this.bank = 0;
    this.phase = 0.05;
    this.breath = 1;
    this.spent = false;
    this.x = F.pos.x;
    this.z = F.pos.z;
    this.y = this.sea.top(this.x, this.z, this.clock);
    F.y = this.y;
    F.glide();
    F.sat = this.car;
    F.shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 56 };
    this.lens = null;
    this.camera(0);
    F.start('swim', Infinity, { pose: () => this.pose() });
    F.h = '';
    this.car.keys = 'swim';
    this.ui.root.classList.add('swimming');
    this.plunge(this.x, this.z, 0.3);
    if (!this.taught) {
      this.taught = true;
      this.ui.toast('Swimming', 'Hold C to dive and Space to come up.', 'Shift swims faster', 5200);
    }
  }
  /** She stands again, or something has taken her away. */
  leave() {
    const F = this.foot;
    this.on = false;
    this.car.keys = 'foot';
    this.wetTo = 1;
    F.wind = 1;
    this.ui.root.classList.remove('swimming');
    if (F.act?.name === 'swim') F.act = F.shot = null;
    if (F.sat === this.car) F.sat = null;
    if (!this.inside) return;
    F.y = F.eyeY = this.sea.bed(F.pos.x, F.pos.z);
    F.feet.reset();
    F.glide();
    F.v = min(1.2, this.v);
  }
  swim(dt) {
    const F = this.foot,
      { K, walk, play } = this.G,
      I = F.I,
      under = this.under,
      fast = I.sprint;
    if (F.act?.name !== 'swim') return this.leave();
    // which way: the keys turn her, or she follows the view while the mouse is held
    let go = I.go ? 1 : I.brake ? -1 : 0;
    if (walk.locked) {
      const a = (K.go ? 1 : 0) - (K.brake ? 1 : 0),
        b = I.steer;
      go = a || b ? 1 : 0;
      const e = go ? angleTo(this.yaw, walk.head + Math.atan2(b, a)) : 0;
      this.turn = damp(this.turn, clamp(e * 3, -2.4, 2.4), 9, dt);
    } else this.turn = damp(this.turn, I.steer * (go ? 1.5 : 1.9), 6, dt);
    this.yaw += this.turn * dt;
    const o = this.sea.at(this.x, this.z),
      out = -(sin(this.yaw) * o.inx - cos(this.yaw) * o.inz);
    // at the buoys she bends round, back to the beach
    if (o.d > LIMIT - 14 && out > -0.5) {
      const e = angleTo(this.yaw, Math.atan2(o.inx, -o.inz)) * (1 - Math.exp(-dt * 1.8 * soft(o.d, LIMIT - 14, LIMIT)));
      this.yaw += e;
      if (walk.locked) walk.head += e;
      if (o.d > LIMIT - 8 && !(this.warned > this.t)) {
        this.warned = this.t + 25;
        this.ui.toast('The yellow buoys', 'The bathing water ends here. Time to turn back.', '', 3600);
      }
    }
    const want = go > 0 ? (under ? (fast ? PACE.diveFast : PACE.dive) : fast ? PACE.fast : PACE.calm) : go * PACE.back;
    this.v = damp(this.v, want, want ? 1.6 : 1.1, dt);
    this.advance(this.v * dt);

    // down and up
    const top = this.sea.top(this.x, this.z, this.clock),
      room = max(0, this.depth(this.x, this.z) - 0.55),
      held = play?.keys?.held.hop;
    if (this.breath <= 0) this.spent = true;
    if (this.breath > 0.3 && !K.skid) this.spent = false; // she stays up until the key is let go
    const dive = K.skid && !this.spent && room > 0.6,
      rise = held || this.spent,
      push = dive ? PACE.down * (fast ? 1.35 : 1) : rise ? -PACE.up : -PACE.drift * (this.down < 0.9 ? 4 : 1);
    this.sink = damp(this.sink, push, 2.6, dt);
    const was = this.down;
    this.down = clamp(this.down + this.sink * dt, 0, room);
    if (this.down === 0 || this.down === room) this.sink = ((this.down - was) / max(dt, 1e-3)) * 0.5;
    this.y = THREE.MathUtils.lerp(top, WATER, min(1, this.down / 2)) - this.down;
    if (was < 0.4 && this.down >= 0.4) {
      this.sound?.splash(0.35);
      this.water.spray(this.x, top, this.z, 16, 1.7);
      this.water.rings.add(this.x, this.z, 1.3, 2);
      this.water.bubbles(this.x, this.y - 0.2, this.z, 22, 0.8);
    }
    if (was > 0.3 && this.down <= 0.3) {
      this.sound?.gasp(1 - this.breath);
      this.sound?.splash(0.12);
      this.water.spray(this.x, top, this.z, 18, 1.5);
      this.water.rings.add(this.x, this.z, 1.2, 2);
    }
    this.breath = clamp(this.breath + (this.under ? -dt / BREATH : dt / REFILL), 0, 1);
    if (this.spent && !this.gone) this.ui.toast('Out of breath', 'Up for air.', '', 1800);
    this.gone = this.spent;
    F.wind = this.breath; // the bar that shows her wind when she runs
    this.stroke(dt);

    F.pos.set(this.x, 0, this.z);
    F.y = this.y;
    F.yaw = this.yaw;
    Object.assign(F.at, { x: this.x, y: this.y, z: this.z, yaw: this.yaw });
    this.wetTo = 1;
    if (this.down < 0.3 && this.depth() < STAND) return this.leave();
    this.camera(dt);
  }
  /** Forwards by d metres, along whatever is closed. */
  advance(d) {
    const x = this.x + sin(this.yaw) * d,
      z = this.z - cos(this.yaw) * d,
      s = Math.sign(d) * 0.45,
      free = (x, z) => this.sea.open(x, z) && this.sea.open(x + sin(this.yaw) * s, z - cos(this.yaw) * s);
    if (free(x, z)) [this.x, this.z] = [x, z];
    else if (free(x, this.z)) this.x = x;
    else if (free(this.x, z)) this.z = z;
    else this.v *= 0.8;
  }
  /** The beat of her arms, and what it does to the water. */
  stroke(dt) {
    const v = Math.abs(this.v),
      under = this.under,
      rate = under ? 0.32 + v * 0.13 + 0.12 * min(1, Math.abs(this.sink)) : 0.42 + 0.17 * v,
      was = this.phase;
    this.phase = (this.phase + dt * rate) % 1;
    const passed = (u) => (was < u && this.phase >= u) || (this.phase < was && (u > was || u <= this.phase)),
      swims = soft(v, 0.35, 1.1),
      s = min(1, v / PACE.fast),
      side = (m, ahead) => [this.x + cos(this.yaw) * m * 0.22 + sin(this.yaw) * ahead, this.z + sin(this.yaw) * m * 0.22 - cos(this.yaw) * ahead];
    if (under) {
      if (passed(0.5)) this.sound?.pull(s, true);
      if (passed(0.75)) {
        const [x, z] = side(0, 0.8);
        this.water.bubbles(x, this.y + 0.05, z, 7, 0.12);
        this.sound?.bubbles(4, 0.5);
      }
    } else if (swims > 0.5) {
      for (const [u, m] of [
        [0, 1],
        [0.5, -1],
      ])
        if (passed(u)) {
          const [x, z] = side(m, 0.85);
          this.sound?.hand(s);
          this.sound?.pull(s, false);
          this.water.spray(x, this.y, z, 5 + 7 * s, 0.9 + 0.8 * s, sin(this.yaw) * v * 0.5, -cos(this.yaw) * v * 0.5);
          this.water.rings.add(x, z, 0.5 + 0.35 * s, 1.5);
        }
      // the feet
      if ((this.kick = (this.kick || 0) - dt) < 0) {
        this.kick = 0.16;
        const [x, z] = side(0, -0.95);
        this.water.spray(x, this.y, z, 2 + 4 * s, 0.7 + 0.9 * s);
      }
    } else if (passed(0.3) || passed(0.8)) {
      this.water.rings.add(this.x, this.z, 0.85, 2.2);
      if (this.phase < 0.5) this.sound?.hand(0.05);
    }
    this.pitch = damp(this.pitch, under || this.down > 0.1 ? clamp(Math.atan2(this.sink, max(v, 0.9)), -0.9, 1.05) : 0, 4, dt);
    this.bank = damp(this.bank, clamp(this.turn * min(1, v / 1.5) * 0.22, -0.4, 0.4), 4, dt);
    this.lie = damp(this.lie ?? 0, max(swims, soft(Math.abs(this.sink), 0.3, 1) * soft(this.down, 0.1, 0.5)), 4, dt);
  }
  pose() {
    const deep = soft(this.down, 0.25, 0.75),
      lie = clamp(this.lie ?? 0, 0, 1);
    return swimPose({ t: this.t, phase: this.phase, crawl: lie * (1 - deep), dive: lie * deep, tread: 1 - lie, pitch: this.pitch * lie, bank: this.bank });
  }

  // ---------- what the water makes of it
  wade() {
    const F = this.foot,
      deep = this.depth(),
      fast = Math.abs(F.v),
      { x, z } = F.pos,
      top = this.sea.top(x, z, this.clock);
    this.sound?.wade(deep, fast > 2.5);
    if (!this.water) return;
    this.water.rings.add(x, z, 0.35 + 0.35 * min(1, deep), 1.5);
    this.water.spray(x + sin(F.yaw) * 0.25, top, z - cos(F.yaw) * 0.25, 2 + fast * 3, 0.7 + fast * 0.42, sin(F.yaw) * F.v * 0.4, -cos(F.yaw) * F.v * 0.4);
  }
  plunge(x, z, size) {
    this.sound?.splash(size);
    this.water?.spray(x, this.sea.top(x, z, this.clock), z, 10 + 50 * size, 1.4 + 2.4 * size);
    this.water?.rings.add(x, z, 0.8 + size, 2);
  }
  drip() {
    this.sound?.drip(3);
    this.drops = 5;
  }

  // ---------- the eye
  camera(dt) {
    const F = this.foot,
      B = F.bike,
      { x, z, y } = this,
      a = (this.G.walk.locked ? this.G.walk.head : this.yaw) + B.look,
      s = sin(a),
      c = -cos(a),
      up = clamp(B.camPitch, -0.9, 0.8),
      deep = this.lens ? (this.sunk ? this.down > 0.35 : this.down > 0.55) : this.down > 0.5;
    if (this.lens && deep !== this.sunk) F.glide();
    this.sunk = deep;
    if (!F.view) {
      // her own eyes
      const ahead = 0.3 + 0.55 * (this.lie ?? 0);
      F.shot.from = [x + sin(this.yaw) * ahead, deep ? min(y + 0.1, this.sea.top(x, z, this.clock) - 0.25) : y + 0.26, z - cos(this.yaw) * ahead];
      F.shot.at = [F.shot.from[0] + s, F.shot.from[1] + up * 0.9 - (deep ? sin(this.pitch) * 0.8 : 0.06), F.shot.from[2] + c];
      F.shot.fov = 66;
      return;
    }
    const far = 3.2,
      cx = x - s * far,
      cz = z - c * far;
    let h = deep ? y + 0.75 - up * 2.6 + 1.1 * sin(this.pitch) : y + 1.2 - up * 1.7;
    const top = this.sea.top(cx, cz, this.clock);
    h = deep ? clamp(h, this.sea.bed(cx, cz) + 0.4, top - 0.38) : max(h, top + 0.32);
    this.lens = dt && this.lens !== null ? damp(this.lens, h - y, 5, dt) : h - y;
    // the surface moves under a camera that hangs behind: never let the glide of its height cross the line by itself
    const at = deep ? min(y + this.lens, top - 0.34) : max(y + this.lens, top + 0.28);
    F.shot.from = [cx, at, cz];
    F.shot.at = [x + s * 1.2, y + (deep ? 0.1 - sin(this.pitch) * 0.5 : 0.2) + up * 0.9, z + c * 1.2];
    F.shot.fov = 56;
  }

  // ---------- once a picture
  build() {
    if (!this.water) {
      const water = (this.water = new Water(this.sea));
      this.G.firsts.ready(water.group, this.G.scene).then(() => this.water === water && this.G.scene.add(water.group));
      this.view = new Under(this.G.finish);
    }
    if (!this.sound && this.G.sound.m) this.sound = new SwimSound(this.G.sound.m);
  }
  /** Who stirs the water, for the wakes of src/beach/surf.js. */
  stirs(rows) {
    if (!this.inside || this.down > 0.5 || !this.foot.view || this.depth() < 0.05) return rows;
    return [Object.assign(this.row, { x: this.foot.pos.x, z: this.foot.pos.z, yaw: this.foot.yaw, water: this.on ? 'swim' : 'dip' }), ...rows];
  }
  /** After the last move of the camera. t: the world's clock. */
  update(camera, t) {
    const F = this.foot,
      dt = clamp(t - (this.last ?? t), 0, 0.1);
    this.last = t;
    if (this.on && !this.inside) this.leave();
    this.dry(dt);
    if (!this.water) return;
    if (!this.inside && this.sea.at(F.pos.x, F.pos.z).d < -60) return this.dispose();
    const { x, y, z } = camera.position,
      top = this.sea.top(x, z, t),
      under = this.on && y < top && this.sea.at(x, z).d > 0;
    this.view.set(this.on && y < top + 0.36 ? top : null);
    this.rain(!under);
    this.clock = t;
    this.water.update(dt, t, { x: F.pos.x, y: this.on ? this.y : F.y + 0.6, z: F.pos.z, yaw: F.yaw, eye: camera.position }, this.on, under, top);
    this.sound?.update(under, this.on, this.on ? Math.abs(this.v) : 0);
    if (this.on && !F.view) F.bike.hero.show(false);
  }
  /** No rain falls under water. */
  rain(on) {
    this.G.sky.rain?.layers[on ? 'enable' : 'disable'](0);
  }
  /** Wet clothes are darker and shine; they drip for a while and dry slowly. */
  dry(dt) {
    const F = this.foot,
      wet = STIR.uSoak;
    if (this.wetTo > 0) {
      wet.value = damp(wet.value, this.wetTo, 3, dt);
      if (!this.inside) this.wetTo = max(0, this.wetTo - dt / DRY);
    } else if (wet.value) wet.value = wet.value < 0.01 ? 0 : damp(wet.value, 0, 0.5, dt);
    if (this.drops > 0 && this.water && F.on && !this.inside) {
      this.drops -= dt;
      if (Math.random() < dt * 5 * this.drops) this.water.dots.add(F.pos.x + (Math.random() - 0.5) * 0.4, F.y + 0.5 + Math.random() * 0.5, F.pos.z + (Math.random() - 0.5) * 0.4, 0, 0, 0, 0.014, 0.45, 0);
    }
  }
  dispose() {
    this.rain(true);
    this.water.dispose();
    this.view.dispose();
    this.sound?.dispose();
    this.water = this.view = this.sound = null;
  }
}
