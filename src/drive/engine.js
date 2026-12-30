export function engineSpeed(car, revs = 0) {
  const petrol = car.spec?.petrol;
  if (!petrol) return 0;
  const idle = petrol.idle || 850, red = petrol.red || 6500;
  return Math.max(car.gearbox?.rpm || idle, idle + (red - idle) * .76 * revs);
}

export class Engine {
  constructor(sound) { this.sound = sound; this.start = false; this.revs = this.rpm = this.share = 0; this.name = 'P'; }
  ignite() { this.start = true; }
  step(dt, drive, occupied = true) {
    const car = drive.body, wiring = drive.car && drive.theft?.left > 0;
    this.running = occupied && drive.on !== false && !!car && !wiring && !car.damage?.dead;
    if (!this.running) {
      this.start = false;
      this.revs = this.rpm = this.share = 0;
      this.name = 'P';
      return;
    }
    const spec = car.spec, petrol = spec?.petrol, v = car.v, stopped = car.speed < .3 && !drive.throttle;
    if (this.start) {
      this.start = false;
      this.sound.one('gear', .16, { rate: .8 });
      if (petrol) { this.sound.one('grit1', .3, { rate: .7 }); this.revs = .22; }
    }
    if (!petrol) {
      this.revs = this.rpm = 0;
      this.share = Math.min(1, Math.abs(v) / (spec?.top || car.top || 1));
      this.name = v < -.3 ? 'R' : stopped ? 'P' : 'D';
      return;
    }
    const revs = drive.revs || 0;
    this.revs += (revs - this.revs) * (1 - Math.exp(-dt * (revs > this.revs ? 7 : 10)));
    this.rpm = engineSpeed(car, this.revs);
    this.share = Math.min(1, this.rpm / (petrol.red || 6500));
    this.name = v < -.3 ? 'R' : stopped ? 'N' : String(car.gearbox?.gear || 1);
  }
}
