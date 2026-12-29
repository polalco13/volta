// The first ride: seven small things, each learnt by doing it. Under two minutes; Enter ends it at any time.
import { NAME } from '../city.js';
import { on, emit } from './bus.js';
const COUNT = 7;
export class Lesson {
  constructor(o) {
    Object.assign(this, o); this.i = -1; this.c = {}; this.t = 0; this.hold = 0; const up = (k, n = 1) => { if (this.i >= 0 && !this.hold) this.c[k] = (this.c[k] || 0) + n; };
    on('trick', e => up(e.id)); on('air', () => up('jump')); on('combo', e => { if (e.n > 1) up('combo'); }); on('finger', () => up('finger')); this.up = up; this.was = 0;
  }
  get on() { return this.i >= 0; }
  steps() {
    const c = this.c, K = k => this.keys.cap(k), lit = (k, on) => on ? K(k).replace('<kbd>', '<kbd class="on">') : K(k), pad = this.keys.pad, half = (...L) => L.reduce((a, x) => a + Math.min(1, x), 0) / L.length;
    return [
      { title: 'Ride', text: `Hold ${K('go')} to pedal. Steer with ${pad ? K('left') : lit('left', c.left > .3) + lit('right', c.right > .3)}`, k: half((c.m || 0) / 18, (c.left || 0) / .35, (c.right || 0) / .35) },
      { title: 'Full speed', text: pad ? `Press ${K('sprint')} all the way down. The motor takes you to 40 km/h` : `Hold ${lit('sprint', this.I.sprint)} and ${lit('go', this.I.go)} together. The motor takes you to 40 km/h`, k: (c.dash || 0) / 45, small: 'The quickest way to get anywhere, uphill too' },
      { title: 'Stop and skid', text: `Get going, brake with ${lit('brake', c.brake)}. Then ride and skid with ${lit('skid', c.skid)}`, k: half(c.brake || 0, c.skidT / .4 || 0), small: `Hold ${pad ? 'LT' : 'S'} at a stop to walk back. Stuck? Press ${pad ? '<b style="display:inline;font-size:inherit">Menu</b>, then the map' : 'R'}.` },
      { title: 'Hop', text: `Tap ${lit('hop', c.jump)}. Now hold it and let go: that goes higher`, k: half(c.jump || 0, c.high || 0) },
      { title: 'Wheelie', text: `Ride, then hold ${K('wheel')}. ${pad ? 'Left stick back' : K('brake')} lifts the nose, ${pad ? 'forward' : K('go')} brings it down`, k: (c.wheel || 0) / 2, small: 'Keep the white mark in the green. Two seconds will do' },
      { title: 'A combo', text: `Hold ${K('hop')}, let go, and in the air tap ${lit('bars', c.bars)}. Land on both wheels`, k: half(c.bars || 0, c.combo || 0), small: 'Tricks in one chain multiply. Fall, and they are gone' },
      { title: 'Manners', text: `Ring the bell with ${lit('bell', c.bell)}. Raise a finger with ${lit('finger', c.finger)}`, k: half(c.bell || 0, c.finger || 0) },
    ];
  }
  start() { this.i = 0; this.c = {}; this.t = 0; this.hold = 0; emit('lesson', { on: true }); }
  end(skipped) { if (!this.on) return; this.i = -1; this.saved.taught = true; this.save(); emit('lesson', { on: false }); this.hud.teach(null); if (!skipped) this.took = this.t; }
  update(dt) {
    if (!this.on) return; const B = this.bike, I = this.I, T = this.tricks; this.t += dt; if (this.hold) { this.hold -= dt; if (this.hold <= 0) { this.hold = 0; this.i++; this.c = {}; if (this.i > COUNT) this.end(); } return; }
    if (this.i >= COUNT) return; const v = Math.abs(B.v); if (T.mode === 'ground') { this.up('m', v * dt); if (I.sprint && I.go) this.up('dash', v * dt); if (I.steer < -.3 && v > 1) this.up('left', dt); if (I.steer > .3 && v > 1) this.up('right', dt); if (I.brake && v > .5 && this.was > 1.5) this.up('brake'); if (B.skid > .5 && this.c.brake) this.up('skidT', dt); if (this.c.skidT > .3) this.c.skid = 1; } if (T.mode === 'wheelie') this.up('wheel', dt); this.was = v;
    if (this.steps()[this.i].k >= .999) { this.sound.ping(784, .16, .06, 'triangle'); this.sound.ping(1047, .3, .06, 'triangle', .1); if (this.i === COUNT - 1) { this.i = COUNT; this.hold = 3.2; this.sound.found(); this.fx.burst('confetti', B); this.t0 = this.t; } else this.hold = .75; }
  }
  show() { if (!this.on) return null; if (this.i >= COUNT) return { title: `Ara sí. ${NAME} is yours.`, text: 'The rest is under Menu, Tricks', done: true }; const s = this.steps()[this.i]; return this.hold ? { ...s, k: 1, done: true } : { ...s, title: `${this.i + 1}/${COUNT} ${s.title}` }; }
}

const PRACTICE = {
  pigeon: [
    { title: 'Take flight', text: 'Hold <kbd>W</kbd> to flap and climb', small: 'From the ground, flap to take off again', check: ({ walk }) => walk.pigeon.flight.up && walk.pigeon.bird.mode === 'air' },
    { title: 'Bank', text: 'Turn in the air with <kbd>A</kbd> or <kbd>D</kbd>', check: ({ walk }) => Math.abs(walk.pigeon.flight.x) > .3 && walk.pigeon.bird.mode === 'air' },
    { title: 'Dive', text: 'Hold <kbd>Shift</kbd> to fold your wings', small: 'Let go and flap to pull up', check: ({ walk }) => walk.pigeon.flight.dive && walk.pigeon.bird.mode === 'air' },
    { title: 'Touch down', text: 'Hold <kbd>S</kbd> to brake and land', small: 'B refills your drops. C aims, Space drops. Fly through gold rings for secret missions.', check: ({ walk }) => walk.pigeon.flight.down },
    { title: `${NAME} from above`, text: '<kbd>N</kbd> deals a dare. <kbd>Tab</kbd> takes you back.' },
  ],
  drive: [
    { title: 'Pull away', text: 'Hold <kbd>W</kbd> to accelerate', small: 'V changes the camera. E gets you out at low speed.', check: ({ drive }) => drive.body.gas > .3 && drive.body.v > 1 },
    { title: 'Turn', text: 'Steer with <kbd>A</kbd> or <kbd>D</kbd> as you drive', small: 'Hold Space in a bend to slide', check: ({ drive }) => drive.body.speed > 1 && Math.abs(drive.body.hand) > .2 },
    { title: 'Boost', text: 'Hold <kbd>Shift</kbd> with <kbd>W</kbd> on a straight', small: 'Drive at speed to refill the boost', check: ({ drive }) => drive.boost.on },
    { title: 'Brake', text: 'Hold <kbd>S</kbd> to slow down', small: 'Keep holding at a stop to reverse', check: ({ drive }) => drive.body.pedal > .3 },
    { title: 'Car radio', text: 'Open Radio with <kbd>Y</kbd> and pick a station or song', small: 'Use [ and ] to tune. Press Y again to close the panel.', check: ({ drive }) => drive.radio.open },
    { title: 'Self-drive', text: 'Open the map with <kbd>M</kbd>, pick a place and select Self-drive', small: 'In your own car, J starts Self-drive if you already have a goal.', check: ({ drive }) => !!drive.selfDrive.path },
    { title: 'Take over', text: 'Press <kbd>J</kbd> or steer to take control', small: 'J resumes Self-drive. G clears the goal.', check: ({ drive }) => !drive.selfDrive.active },
    { title: 'Ready to race', text: 'Press <kbd>Enter</kbd> at a gold ring to race. Find one on <kbd>M</kbd>.' },
  ],
};

export class Practice {
  constructor(play, mode) {
    this.play = play;
    this.mode = mode;
    this.steps = PRACTICE[mode];
    this.i = this.k = this.hold = 0;
  }
  get on() { return !this.play.saved.lessons?.[this.mode]; }
  end() {
    (this.play.saved.lessons ||= {})[this.mode] = true;
    this.play.ui.save();
  }
  update(dt) {
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold > 0) return;
      this.k = 0;
      if (++this.i === this.steps.length) return this.end();
      if (!this.steps[this.i].check) this.hold = 3.2;
      return;
    }
    if (!this.steps[this.i].check(this.play)) return;
    this.k = Math.min(1, this.k + dt / .55);
    if (this.k === 1) {
      this.play.sound.ping(1047, .3, .06, 'triangle');
      this.hold = .7;
    }
  }
  show() {
    if (this.mode === 'drive' && this.play.drive.radio.open) return null;
    const s = this.steps[this.i];
    if (!s.check) return { ...s, done: true };
    return { ...s, title: `${this.i + 1}/${this.steps.length - 1} ${s.title}`, k: this.k, done: this.k === 1 };
  }
}
