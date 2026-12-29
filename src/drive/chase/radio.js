import { BCN } from '../../city.js';
import { RADIO, ROADS } from '../../cities/vilafranca-places.js';
import { police as recorded } from './police-lines.js';
import { PoliceClips } from './police-clips.js';

/** In Vilafranca some lines are its own. They have no recording: `mute`. */
const police = BCN ? recorded : { ...recorded, ...RADIO };
const headings = BCN ? { sea: 'the sea', llobregat: 'the Llobregat', mountain: 'the mountain', besos: 'the Besòs' } : ROADS;
function heading(yaw) {
  const a = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
  if (!BCN) return Object.keys(ROADS)[Math.floor(((a + 45) % 360) / 90 + 3) % 4];
  return a > 90 && a <= 180 ? 'sea' : a > 180 && a <= 270 ? 'llobregat' : a > 270 ? 'mountain' : 'besos';
}

/** An everyday word for a paint, given as 0xrrggbb. */
export function colour(hex) { const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (hi - lo < 26) return hi > 205 ? 'white' : hi > 120 ? 'silver' : hi > 60 ? 'grey' : 'black'; if (hi === r) return g > 150 ? 'yellow' : g > 90 && b < 90 ? 'orange' : 'red'; return hi === g ? 'green' : 'blue'; }

const HOLD = 4.6, REST = 1.2, GAP = 13, LEAD = 2.1;

function approaching(block, car, active) {
  const at = block.nail || block, speed = car.vx * block.dx + car.vz * block.dz;
  if (speed < 1 || block.state !== 'up') return false;
  const ahead = (at.x - car.x) * block.dx + (at.z - car.z) * block.dz;
  const time = (ahead - (block.nail ? car.front : car.hl)) / speed;
  if (ahead <= 0 || time > (active ? LEAD + .6 : LEAD) || !active && time < .45) return false;
  const x = car.x + car.vx * time - block.x, z = car.z + car.vz * time - block.z;
  return Math.abs(z * block.dx - x * block.dz) < block.half + car.hw;
}

function hazard(block) {
  if (block.nail) return `spikes-${block.nail.side}`;
  return `lane-${Math.abs(block.lane) < .5 ? 'centre' : block.lane < 0 ? 'left' : 'right'}`;
}

/** The police radio: one sentence at a time, with a click before and after. */
export class Radio {
  constructor(sound, streets, show) {
    Object.assign(this, { sound, streets, show });
    this.voice = new PoliceClips(sound);
    this.left = this.quiet = 0;
    this.car = 'car';
    this.announced = new WeakSet();
  }

  /** at: { x, z, yaw }. Urgent calls replace chatter, but never a live hazard warning. */
  say(what, at, { n = '', now = false, side } = {}) {
    const way = heading(at.yaw);
    let id = what;
    if (what === 'way') id = this.lastWay = this.lastWay === way ? 'tail' : way;
    if (what === 'heat') id = `heat-${n}`;
    if (!police[id] || this.left > 0 && this.current === id || this.next && !now) return;
    const w = this.streets.where(at.x, at.z, Math.sin(at.yaw), -Math.cos(at.yaw));
    const text = police[id].en.replace('{car}', this.car).replace('{street}', w.street || w.hood || 'a side street')
      .replace('{way}', `towards ${headings[way]}`).replace('{n}', n).replace('{side}', side || 'ahead');
    const line = { id, text };
    if (now && what !== 'seen') { this.left = 0; this.next = line; }
    else if (this.left > REST || this.warning?.left > 0) this.next ??= line;
    else this.speak(line);
  }

  warn(dt, chase) {
    const { drive, awareness } = chase;
    if (!drive.on || chase.state !== 'hunt' && chase.state !== 'search') return this.quietWarnings();
    this.voice.radio = drive.radio;
    this.voice.duck();
    if (chase.heat >= 3) {
      this.voice.load('closing-left');
      this.voice.load('closing-right');
    }
    const block = chase.blocks.list.find(b => {
      const active = this.warning?.source === (b.nail || b);
      if (this.announced.has(b) && !active) return false;
      if (!active) this.voice.load(hazard(b));
      return approaching(b, drive.body, active);
    });
    const unit = chase.units.find(u => !u.dead && u.attackSide);
    const source = block?.nail || unit || block;
    if (!source) {
      this.quietWarnings();
      if (awareness?.seesFromAir && !this.announced.has(awareness.air) && this.left <= REST && !this.next) {
        this.announced.add(awareness.air);
        this.say('air', chase.last);
      }
      return;
    }
    const id = source === unit ? `closing-${unit.attackSide}` : hazard(block);
    if (this.warning?.source === source && this.warning.id === id) {
      if (this.warning.left > 0 && (this.warning.left -= dt) <= 0) this.endWarning();
      return;
    }
    this.quietWarnings();
    if (source !== unit) this.announced.add(block);
    this.warning = { source, id, left: LEAD };
    this.left = this.quiet = 0; this.next = null;
    this.show(police[id].en, block?.nail?.side); this.click();
    this.voice.play(id);
  }

  endWarning() {
    this.voice.stop();
    this.show(null);
  }
  quietWarnings() {
    if (this.warning?.left > 0) this.endWarning();
    this.warning = null;
  }
  speak({ id, text }) {
    this.next = null; this.current = id; this.left = HOLD; this.quiet = 0;
    this.show(text); this.click(); if (police[id].mute) this.voice.stop(); else this.voice.play(id);
  }
  click() { this.sound.ping(1480, .035, .03, 'square'); this.sound.ping(990, .05, .025, 'square', .05); this.sound.one('grit2', .1, { rate: 2.2, low: 3200, send: 0 }); }
  step(dt) {
    if ((this.voice.request || this.voice.source) && !this.voice.audible) this.voice.stop();
    this.quiet += dt;
    if (this.warning?.left > 0) return;
    if (this.left > 0 && (this.left -= dt) <= 0) { this.show(null); this.click(); }
    if (this.next && this.left <= REST) this.speak(this.next);
  }
  get idle() { return this.quiet > GAP; }
  stop() {
    this.quietWarnings(); this.voice.stop(); this.voice.clips.clear();
    this.left = this.quiet = 0; this.next = this.lastWay = null; this.show(null);
  }
}
