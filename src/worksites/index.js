import { U, hash } from '../data.js';
import { cellOf } from '../pack.js';
import { LOOKS } from '../people/head/looks.js';
import { buildSite } from './scene.js';
import register from './active.json' with { type: 'json' };

function cueFor(site, look, roll) {
  if (site.type === 'tower') return 'tower';
  if (roll < .35 && site.type === 'metro') return 'metro';
  if (roll < .35 && site.type === 'paving') return 'paving';
  const top = look?.top?.[0];
  if (roll < .35 && ['jacket', 'stripes', 'raincoat'].includes(top)) return top;
  const person = LOOKS[look?.person];
  if (person?.years >= 18 && roll < .8) {
    if (person.sex === 'f') return 'compliment';
    if (person.sex === 'm') return 'banter';
  }
  return roll < .9 ? 'hello' : 'break';
}

function worker(people, site, side) {
  const dx = Math.cos(site.yaw), dz = Math.sin(site.yaw), u = side * (site.compact ? 1.16 : 2.06);
  const x = site.x + dx * u, z = site.z + dz * u, yaw = site.yaw - side * .83;
  const p = people.make({ id: 'builder', mode: 'stand', how: 'work', site, x, z, yaw, home: [x, z, yaw], style: side < 0 ? 0 : 3, pal: side < 0 ? 0 : 1 });
  if (!p) return;
  p.cue = site.encounter?.cue;
  p.fits = line => line.when === 'works' ? line.cue === p.cue : line.when !== 'hello';
  p.scale = side < 0 ? .97 : 1.025;
  p.s0.scale = p.scale;
  return p;
}

export class Worksites {
  constructor(street) {
    this.street = street;
    this.cells = new Map();
    this.live = new Set();
    this.next = 0;
    this.check = 0;
    for (const site of register.sites) {
      if (site.id === '04-2023G0007') continue;
      const key = `${cellOf(site.x)}_${cellOf(site.z)}`;
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push({ ...site, crew: [], visits: 0, quiet: 0 });
    }
  }

  *add(cell) {
    for (const site of this.cells.get(cell.key) || []) {
      site.sign = buildSite(site, cell, this.street.streets);
      this.live.add(site);
      yield;
    }
  }

  *remove(cell) {
    for (const site of this.cells.get(cell.key) || []) {
      if (!this.live.delete(site)) continue;
      site.encounter = null;
      this.dismiss(site);
      site.sign.map.dispose();
      site.sign.dispose();
      site.sign = null;
      yield;
    }
  }

  dismiss(site) {
    for (const p of site.crew) if (p) p.gone = 1;
    site.crew.length = 0;
  }

  staff(pos, want) {
    const people = this.street.people;
    if (!people.B.builder) return;
    for (const site of this.live) {
      const d = Math.hypot(pos.x - site.x, pos.z - site.z);
      if (d > 22) site.encounter = null;
      if (!want || U.uNight.value > .6 || d > 90) {
        this.dismiss(site);
      } else if (d < 80) {
        for (let i = 0; i < 2; i++) {
          const p = site.crew[i];
          if (!p || p.gone) site.crew[i] = worker(people, site, i ? 1 : -1);
        }
      }
    }
  }

  greet() {
    const { street } = this, { voices, camera, bike, B, t } = street;
    if (t < this.next || t < this.check || street.people.hush || street.thieves.job || street.bv > 8) return;
    this.check = t + .18;
    const eye = camera.matrixWorld.elements, look = bike.hero?.look;
    for (const site of this.live) {
      if (!site.crew.length || t < site.quiet || site.encounter?.spoken) continue;
      const dx = site.x - B.x, dz = site.z - B.z, d = Math.hypot(dx, dz);
      if (d > 20 || -dx * eye[8] - dz * eye[10] < .28 * d) continue;
      const key = `${look?.person}:${look?.top?.[0]}`;
      if (site.encounter?.key !== key) {
        const roll = hash(Math.round(site.x), Math.round(site.z) + site.visits);
        site.encounter = { key, cue: cueFor(site, look, roll) };
        for (const p of site.crew) if (p) p.cue = site.encounter.cue;
        const ready = site.crew.find(p => p && !p.gone);
        if (ready) voices.expect([['works', ready], ...voices.wish]);
      }
      if (d > 8 || !voices.open()) continue;
      const crew = site.crew.filter(p => p && !p.gone && !p.fallen && !p.ctl && street.streets.clear(B.x, B.z, p.x, p.z));
      if (!crew.length) continue;
      if (site.visits % 2 || dx * Math.cos(site.yaw) + dz * Math.sin(site.yaw) < 0) crew.reverse();
      let speaker = street.speak('works', crew);
      if (!speaker && !voices.kept && !(voices.hold > street.thieves.t)) {
        for (const p of crew) p.cue = 'hello';
        speaker = street.speak('works', crew);
      }
      if (!speaker) continue;
      site.encounter.spoken = true;
      site.visits++;
      site.quiet = t + 120;
      this.next = t + 24;
      street.bodies.face(speaker, 2.2);
      street.bodies.gest(speaker, ['metro', 'tower', 'paving'].includes(speaker.cue) ? 'point' : 'up', 1.35);
      return;
    }
  }
}
