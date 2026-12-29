import { Pilot } from './pilot.js';
import { TOP } from './route.js';

export class LocalPilot extends Pilot {
  constructor(line, skill, seed, home) {
    super(line, skill, seed);
    this.home = home;
  }

  watch(car, others, streets) {
    if (this.home === 'granvia') return super.watch(car, others, streets, 4);
    if (this.home === 'lescorts') return super.watch(car, others, streets, 3, .1);
    super.watch(car, others, streets);
  }

  form(dt) {
    const skill = super.form(dt), v = this.line[this.i].v;
    if (this.home === 'gracia' && v < 14) return skill * 1.1;
    if (this.home === 'montjuic' && v >= 14 && v < 34) return skill * 1.09;
    if (this.home === 'diagonal' && v >= TOP - 1) return skill * 1.1;
    return skill;
  }

  power(climb) {
    if (this.home === 'meridiana' && this.m < 110) return 1.22;
    if (this.home === 'guinardo' && climb > .015) return 1.18;
    if (this.home === 'diagonal' && this.line[this.i].v >= TOP - 1) return 1.16;
    return 1;
  }
}
