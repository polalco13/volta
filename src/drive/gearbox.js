const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const rpmPerRad = 30 / Math.PI, settle = .32, engage = .09;

/** A petrol car's automatic driver. Gear numbers start at one. RPM, load and shift time in seconds also drive the instruments and sound. */
export class Gearbox {
  constructor(engine) {
    this.engine = engine;
    this.reset();
  }
  reset() {
    this.gear = 1;
    this.rpm = this.engine.idle;
    this.shift = this.hold = this.load = this.boost = this.demand = this.slide = 0;
    this.down = false;
  }
  select(dt, shaft, gas, braking, sliding) {
    const { ratios, red, shiftTime } = this.engine;
    this.hold = Math.max(0, this.hold - dt);
    this.slide = sliding ? .46 : Math.max(0, this.slide - dt);
    this.demand += (gas - this.demand) * Math.min(1, dt * (gas > this.demand ? 13 : 2));
    const rpm = shaft * ratios[this.gear - 1];
    if (this.shift > 0 || this.hold && rpm < red && rpm > 1200) return;
    let next = this.gear;
    const up = red * (.42 + .54 * this.demand);
    if (next < ratios.length && (rpm >= red || (!this.slide && !braking && gas > .05 && rpm > up))) next++;
    else if (next > 1 && (!this.slide || rpm < 1500)) {
      const target = red * (braking ? .38 : .2 + .25 * this.demand);
      while (next > 1 && shaft * ratios[next - 1] < target && shaft * ratios[next - 2] < red * .86) next--;
    }
    if (next === this.gear) return;
    this.down = next < this.gear;
    this.gear = next;
    this.from = this.rpm;
    this.duration = this.shift = shiftTime * (this.down ? .85 : 1);
    this.hold = this.shift + settle;
  }
  /** Advance the clutch and engine once per physics step. Returns wheel thrust in m/s², before tyre grip and the road speed limit. */
  step(dt, car, forward, sideways, brake, hand) {
    const e = this.engine, gas = hand ? 0 : car.gas, speed = Math.abs(forward);
    const shaft = speed * rpmPerRad * e.final / car.radius;
    this.shift = Math.max(0, this.shift - dt);
    if (forward < .4) {
      this.gear = 1;
      this.shift = this.hold = 0;
    } else this.select(dt, shaft, gas, brake > .12, hand || Math.abs(sideways) > speed * .15);
    const ratio = e.ratios[this.gear - 1] * e.final;
    const wheels = car.wheels;
    const front = (wheels[0].rate + wheels[1].rate) * .5;
    const rear = (wheels[2].rate + wheels[3].rate) * .5;
    const turning = Math.abs(front + (rear - front) * car.rearShare);
    const tied = turning * ratio * rpmPerRad;
    const launch = Math.min(e.red * .45, 3150);
    const free = e.idle + gas * (launch - e.idle) * (.66 + .34 * Math.min(1, tied / launch));
    const target = Math.min(e.red, Math.max(free, tied));
    if (this.shift) {
      const t = 1 - this.shift / this.duration;
      this.rpm = this.from + (target - this.from) * t * t * (3 - 2 * t);
    } else this.rpm += (target - this.rpm) * Math.min(1, dt * 21);
    const clutch = this.shift ? 0 : clamp((settle - this.hold) / engage, 0, 1);
    this.load = this.shift && this.down ? .55 : gas * clutch;
    if (e.turbo) {
      const demand = gas * clamp((this.rpm - e.peak * .45) / (e.peak * .55), 0, 1);
      this.boost += (demand - this.boost) * Math.min(1, dt / (demand > this.boost ? e.lag : .12));
    }
    const low = Math.min(1, this.rpm / e.peak);
    const torque = e.torque * (.62 + .38 * low * (2 - low)) * (e.turbo ? .6 + .4 * this.boost : 1);
    const drive = torque * ratio * .9 / (car.radius * car.mass) * car.push / car.spec.push;
    const cut = this.gear === e.ratios.length && shaft * e.ratios[this.gear - 1] >= e.red;
    return cut ? 0 : gas * clutch * Math.min(car.push, drive, car.power / Math.max(speed, 1));
  }
}
