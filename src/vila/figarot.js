import * as THREE from 'three';
import { project } from '../city.js'; import { FIGAROT } from '../cities/vilafranca-missions.js';
import { Room } from './room.js'; import { Colla } from './figarot-people.js'; import { MAT, G as GY, rooms } from './figarot-rooms.js'; import { Tower } from './figarot-tower.js';
const PI = Math.PI;
export class Figarot extends Room {
  constructor(G) { const [x, z] = project(...FIGAROT.at), yaw = FIGAROT.yaw * PI / 180; super(G, { id: 'figarot', name: 'Cal Figarot', hood: 'Castellers de Vilafranca', door: [x, z, yaw], frame: [x - Math.cos(yaw) * 3.2, z - Math.sin(yaw) * 3.2, yaw], reach: 2.8, enter: 'Go in', leave: 'Out', depth: 60, build: S => this.make(S) }); G.below.use({ frame: dt => { if (this.on && this.colla) this.colla.draw(dt); } }); }
  start() { return this; }
  make(S) { this.M = rooms(S); return { start: [2.6, 0, -1.4, 0], out: [3.2, -.8] }; }
  entered() { this.colla = new Colla(this.G, this.G.below.scene, 130); if (globalThis.LINE) { LINE.forEach((who, i) => { const w = this.S.world(-6 + i * .8, 0, -8 , PI + (i % 2 ? .5 : -.5)); const p = this.colla.add({ who, tall: 1.75, dress: 'green', low: 1, hat: i % 3 ? 'band' : 'helmet' }); Object.assign(p, w); }); return; } this.tower = new Tower(this.colla, this.S, [MAT[0], GY + .03, MAT[1]], { gap: PI, ...globalThis.TOWER }); }
  left() { this.colla.clear(); }
}
