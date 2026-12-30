import * as T from 'three';
import { freeHelicopter, loadHelicopter } from '../drive/chase/helicopter.js';
import { aloof } from '../land.js';
import { Kit } from '../poblenou/kit.js';
import { Floors } from '../transit/floor.js';
import { butler, tray } from './butler.js';
import { villa } from './villa.js';
import { park } from './court.js';

const gate = 25.45;

function sunset() {
  const dome = new T.SphereGeometry(160,48,32);
  const colors = [], p = dome.attributes.position;
  for (let i=0;i<p.count;i++) {
    const h = Math.max(0,p.getY(i)/160);
    const c = new T.Color(0xffddaa).lerp(new T.Color(0x489fd2),Math.min(1,Math.sqrt(h*1.72)));
    colors.push(c.r,c.g,c.b);
  }
  dome.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(dome,aloof(new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false})));
}

export function estate(door,y) {
  const {id,name,yaw} = door, x = door.x+gate*Math.sin(yaw), z = door.z-gate*Math.cos(yaw);
  const floors = new Floors({x,y,z,yaw}), k = new Kit(floors), time = {value:0};
  const border = villa(k,time), {head,rim} = butler(k), root = k.finish();
  root.name = name;
  root.position.set(x,y,z);
  root.rotation.y = -yaw;
  root.add(sunset());
  root.updateMatrixWorld();
  return {id,plan:{name},border,root,floors,seats:k.seats,doors:[[0,gate,0,'street','Back to Barcelona']],time,head,rim};
}

export class Service {
  constructor(visit) {
    this.visit = visit;
    this.room = visit.room;
    this.cars = [];
    this.ready = Promise.all([this.arrive(),park(this)]);
  }

  async arrive() {
    const model = await loadHelicopter(this.visit.G.drive);
    if (!model) return;
    if (this.closed) return freeHelicopter(model);
    model.traverse(o=>{ if (o.isMesh) aloof(o.material); });
    this.aircraft = model;
    this.rotor = model.getObjectByName('Rotor');
    this.fan = model.getObjectByName('Fenestron');
    this.room.root.add(model);
    this.draw(0);
  }

  near() {
    const p = this.visit.foot.pos, [x,z] = this.room.floors.out(...tray);
    return Math.hypot(p.x-x,p.z-z)<2.48;
  }

  async speak() {
    if (this.pending || this.source) return;
    const {sound,ui} = this.visit.G;
    sound.start();
    ui.toast('Tesla · Butler','Your helicopter has arrived, sir.', 'It’s the police, sir. They can’t find parking.',5500);
    if (!sound.c) return;
    this.pending = true;
    try {
      const response = await fetch('./data/voices/pedralbes.mp3');
      if (!response.ok || this.closed) return;
      const buffer = await sound.c.decodeAudioData(await response.arrayBuffer());
      if (this.closed) return;
      const source = this.source = sound.c.createBufferSource();
      source.buffer = buffer;
      source.connect(sound.m.ui);
      source.onended = ()=>{ source.disconnect(); this.source = null; };
      source.start();
    } catch (error) {
      if (!this.closed) console.warn('Playing the butler’s greeting',error);
    } finally { this.pending = false; }
  }

  draw(dt) {
    const {time,head,rim} = this.room, t = time.value += dt;
    head.rotation.set(.07+.043*Math.sin(t*(this.source?8:2)),.19*Math.sin(t*.85),.032);
    rim.color.setScalar(this.source ? 1.4+.48*Math.sin(t*21) : .74);
    rim.color.r *= .29;
    if (!this.aircraft) return;
    this.aircraft.position.set(-7+7*Math.sin(t*.32),11.7+.66*Math.cos(t*1.8),26+1.6*Math.cos(t*.32));
    this.aircraft.rotation.set(.06,.68+.23*Math.sin(t*.4),.072*Math.cos(t),'YXZ');
    this.rotor.rotation.y = t*41.4;
    this.fan.rotation.x = t*372;
  }

  dispose() {
    this.closed = true;
    if (this.source) {
      this.source.stop();
      this.source.disconnect();
      this.source = null;
    }
    for (const {car,finish} of this.cars) {
      car.dispose();
      finish.dispose();
    }
    this.cars.length = 0;
    this.aircraft?.removeFromParent();
    freeHelicopter(this.aircraft);
  }
}
