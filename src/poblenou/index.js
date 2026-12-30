import { Color } from 'three';
import { U } from '../data.js';
import { L } from '../light/chunks.js';
import { H } from '../land.js';
import { Stage } from '../inside/stage.js';
import { atGarage, cafeDoors, directory, doors, entrances, garage, mansion, pavement } from './doors.js';
import { cafe, flex, inGarage } from './plan.js';
import { Kit, dispose } from './kit.js';
import { audience, streetAudience } from './audience.js';
import { mark } from './studio.js';
import { bar, doorway } from '../old-fashioned/entrance.js';

const distance = (p,x,z) => Math.hypot(p.x-x,p.z-z);
const [,left,,right] = flex.study.entry[0];
const streetDoors = [...entrances,...cafeDoors.slice(1)];
const hallLights = [[mark[0]-.23,mark[1]-1.32,2.88],[mark[0]-.15,mark[1]+1.74,3.04],[29.24,6.65,4.48],[15.2,7.44,3.98],[...inGarage(11.9,5.6),2.95],[...inGarage(8.16,4.8),3.12]];
const insideShutter = z => z>left+.35 && z<right-.35;

function officeDoor(k,door) {
  const red = door.id === 'c0', accent = red ? 0xf32a56 : 0xf6b92b;
  k.box(0,1.34,.1,2.52,2.68,.22,0x26373c);
  for (const side of [-1,1]) {
    k.box(side*.59,1.35,.22,1.13,2.43,.04,0x506365);
    k.box(side*1.23,1.33,.25,.085,2.66,.08,accent,'light');
    k.box(side*.1,1.16,.33,.045,.58,.075,0xe2d6c3);
  }
  k.box(0,2.93,.16,3.54,.68,.44,0x202827);
  k.sign(door.name,0,2.93,.39,3.4,.56,'#ffffff',red ? '#d21b45' : '#18332f');
  k.box(0,2.56,.36,3.27,.045,.11,accent,'light');
}

function front(door,y) {
  const k = new Kit();
  if (door===bar) doorway(k,true);
  else officeDoor(k,door);
  const root = k.finish();
  root.position.set(door.x,y,door.z);
  root.rotation.y = -door.yaw;
  return root;
}

function floorMap(room) {
  const f = room.floors;
  return {
    zoom: room.zoom,
    names: [...room.doors,...(room.plan===flex ? [[...mark,0,0,'Pitch live'],[...inGarage(12.32,4.75),0,0,'Syra Coffee']] : [])].map(([a,b,,,text]) => {
      const [x,z] = f.out(a,b);
      return { x,z,text,turn:f.fa };
    }),
    draw(g, x, z, k, cx, cy, w, h, night) {
      g.setTransform(1,0,0,1,0,0);
      g.fillStyle = night ? '#222931' : '#c7dad6';
      g.fillRect(0,0,w,h);
      g.setTransform(k,0,0,k,cx-x*k,cy-z*k);
      g.beginPath();
      for (const point of room.border) g.lineTo(...f.out(...point));
      g.closePath();
      g.fillStyle = night ? '#3d4449' : '#fff8ed';
      g.fill();
      g.strokeStyle = night ? '#bcbcaf' : '#757673';
      g.lineWidth = room.zoom ? .125 : .37;
      g.beginPath();
      for (const l of f.walls) if (l.y1 > f.fy+1) { g.moveTo(l.ax,l.az); g.lineTo(l.bx,l.bz); }
      g.stroke();
      for (const [a,b,,target] of room.doors) {
        const [u,v] = f.out(a,b);
        g.fillStyle = target==='street' ? '#19955b' : '#db6433';
        const r = room.zoom ? .38 : 1;
        g.fillRect(u-r,v-r,2*r,2*r);
      }
    },
  };
}

export class Poblenou {
  constructor(below) {
    this.b = below;
    this.G = below.G;
    this.foot = below.foot;
    this.foot.more.push(this);
    this.fronts = new Map();
    for (const door of entrances) {
      const pin = this.G.gps?.blips.get('poblenou '+door.id);
      if (pin) pin.data.visit = inside => this.visit(door,inside);
    }
  }

  get on() { return !!this.room && this.foot.floor === this.room.floors; }
  get place() {
    const {id,plan} = this.room;
    if (id===mansion.id) return {street:'Pedralbes',hood:'Casa 2037',cross:'',two:true};
    if (id===bar.id) return {street:'Gràcia',hood:bar.name,cross:'',two:true};
    const atCafe = plan===flex && this.foot.pos.z>cafe.frame[1] && atGarage(this.foot.pos)[1]>flex.outline[4][1];
    return {street:id in directory?'Factorial':'Itnig',hood:atCafe?cafe.name:directory[id]??plan.name,cross:'',two:true};
  }
  get plan2d() { return this.room.map ??= floorMap(this.room); }

  frame() {
    if (this.room && !this.on) this.end();
    const people = this.G.traffic.people;
    const close = !this.foot.away && distance(this.foot.pos,garage.x,garage.z)<48;
    if (this.outside && (!close || this.outside.gone)) {
      this.outside.leave();
      this.outside = null;
    }
    if (close && !this.outside && people.crowd && !people.lent) this.outside = streetAudience(people,this.ground(garage)+.04);
    for (const door of entrances) {
      if (door===garage || ['p0','garden','cafe'].includes(door.id)) continue;
      const near = distance(this.foot.pos,door.x,door.z)<120;
      let root = this.fronts.get(door);
      if (near && !root) {
        root = front(door,this.ground(door));
        this.b.street.add(root);
        this.fronts.set(door,root);
      }
      if (root) root.visible = near;
    }
  }

  ground(door) {
    const [x,z] = pavement(door);
    return H(x,z) + this.G.streets.height(x,z);
  }

  near() {
    const f = this.foot;
    if (!f.on || f.away) return;
    const [x,z] = atGarage(f.pos);
    if (x>=-3.35 && x<=.35 && insideShutter(z)) return garage;
    let nearest, range = 3.35;
    for (const door of streetDoors) {
      if (door===garage) continue;
      const d = distance(f.pos,door.x,door.z);
      if (d<range) { nearest = door; range = d; }
    }
    return nearest;
  }

  async visit(door,inside) {
    const {walk,drive,ui} = this.G;
    if (this.busy) return;
    if (this.foot.tied()) return;
    if (this.foot.away || drive?.races.on) {
      ui.toast(door.name,'Return to the street first.','',2600);
      return;
    }
    if (drive?.on) drive.leave(false);
    await walk.set(...pavement(door),door.yaw);
    walk.glide(0);
    if (inside) await this.enter(door);
  }

  async enter(door, crossing) {
    if (this.busy || this.near()!==door) return;
    this.busy = true;
    const f = this.foot;
    f.glide();
    try {
      if (door===bar) this.lounge ??= await import('../old-fashioned/room.js');
      else if (door===mansion) this.future ??= await import('../pedralbes/estate.js');
      else this.builder ??= await import('./rooms.js');
      if (this.near()!==door) return;
      if (!this.stage) {
        this.stage = new Stage(this.b);
        this.stage.scene.name = 'Poblenou';
        this.stage.scene.background = new Color(0xb7d9ed);
        this.stage.sky.intensity = 1.15;
        this.stage.sun.intensity = 1.6;
      }
      this.entrance = door;
      this.outsideView = f.view;
      this.go(door.id,'street',crossing);
      f.loss.stop();
      if (door===garage) return;
      if (door===bar) return this.G.ui.toast(bar.name,'Walk up to either side of the counter.','Press E or tap to order a cocktail.',3600);
      const hints = {villa:'Meet the robot butler beside the pool.',p0:'Press E at reception to join the live podcast in the garage.',garden:'Join the live podcast at the yellow bar.',cafe:'Order coffee at the counter. Walk left to the live podcast.',c0:'Turn right past the desk for the lift.'};
      this.G.ui.toast(door.name,hints[door.id] ?? 'Walk in and find a seat.', 'Press E beside a chair or at a marked door.',4000);
    } catch (error) {
      console.error('Entering '+door.name,error);
      this.G.ui.toast(door.name,'Unable to enter. Press E to try again.','',3500);
    } finally { this.busy = false; }
  }

  unload() {
    this.coffee?.dispose();
    this.coffee = null;
    this.service?.dispose();
    this.service = null;
    this.customers?.leave();
    this.customers = null;
    this.live?.dispose();
    this.live = null;
    if (this.room) dispose(this.room.root);
    this.room = null;
  }

  go(id, from, crossing) {
    const hall = id==='flex' || id==='cafe';
    const ground = hall ? this.ground(garage)+.04 : this.ground(this.entrance);
    let room;
    if (id===bar.id) room = this.lounge.buildRoom(this.entrance,ground);
    else if (id===mansion.id) room = this.future.estate(this.entrance,ground);
    else room = this.builder.buildRoom(id,this.entrance,ground,from);
    const [x,z,yaw,,,facing = yaw] = room.doors.find(d=>d[3]===from);
    const f = this.foot, floors = room.floors;
    const checkIn = hall && from!=='street';
    let landing = [x+1.4*Math.sin(yaw),z-1.4*Math.cos(yaw)];
    if (id==='p0' && from==='street') landing = [8.77,7.55];
    if (checkIn) landing = [mark[0]-.41,mark[1]];
    let heading = (checkIn ? Math.PI/2 : facing)+floors.fa;
    if (crossing) {
      const aligned = Math.abs(crossing.z-z)<1.17;
      landing = [.42,aligned ? z : crossing.z];
      if (!aligned) heading = crossing.yaw;
    }
    const [a,b] = floors.out(...landing);
    this.outside?.leave();
    this.outside = null;
    this.unload();
    this.room = room;
    this.stage.scene.add(room.root);
    this.stage.scene.environmentIntensity = room.environment ?? .7;
    this.light(room);
    f.view = 0;
    f.land(floors,a,b,floors.fy,heading);
    f.blend = null;
    f.last = [a,b,f.y];
    this.G.walk.head = f.yaw;
    this.G.bike.look = this.G.bike.camPitch = 0;
    this.b.mode = 'below';
    if (room.id===mansion.id) this.service = new this.future.Service(this);
    if (room.id===bar.id) this.service = new this.lounge.CocktailBar(this);
    if (room.plan.shell) this.customers = audience(this);
    if (hall) {
      this.coffee = new this.builder.CoffeeBar(this);
      this.live = new this.builder.LivePitch(this);
      if (id==='flex') this.G.ui.toast('Itnig Podcast',checkIn?'You’re at the mic. Press E to pitch your startup.':'Sit in an audience chair to hear Bernat and Jordi on La Tertulia.',checkIn?'Return at the sign beside the shutter.':'Follow the aisle to the mic to pitch your startup.',3500);
    }
    this.G.sound.ping(740,.19,.04);
  }

  light({plan,floors,light}) {
    if (light) return light(this.stage,floors);
    const {sky,sun,lamps} = this.stage;
    const hall = plan===flex;
    sky.intensity = hall ? 1.69 : plan.shell ? 1.26 : 1.15;
    sky.color.setHex(hall ? 0xfffcf8 : 0xfff3e2);
    sky.groundColor.setHex(hall ? 0xb9afa1 : 0x8a7a66);
    sun.intensity = hall ? 1.04 : plan.shell ? 1.23 : 1.6;
    const pools = hall ? hallLights : [[8.5,8.7,2.57],[5.3,13.3,2.73],[2.5,22,3.05],[12,26,2.76],[4.5,36,2.8],[14.5,45.55,2.93]];
    lamps.forEach((lamp,i)=>{
      if ((!hall && !plan.shell) || !pools[i]) { lamp.intensity = 0; return; }
      const [x,z,h] = pools[i], [u,v] = floors.out(x,z);
      lamp.position.set(u,floors.fy+h,v);
      lamp.color.setHex(i%2 ? 0xffe6c1 : 0xfff7e4);
      lamp.distance = 8.5;
      lamp.intensity = hall ? [5,6,9,13,6,5][i] : i===0 ? 5 : 10;
    });
  }

  leave(exit = this.room.doors[0], crossing) {
    const f = this.foot;
    const d = exit[6] ?? this.entrance;
    const point = crossing ? this.room.floors.out(-.8,crossing.z) : pavement(d);
    f.land(null,...point,undefined,crossing?.yaw ?? d.yaw+Math.PI);
    f.last = null;
    this.G.walk.head = f.yaw;
    if (f.left && !f.left.away && !f.left.dock) f.loss.start();
    this.end();
  }

  end() {
    this.foot.view = this.outsideView;
    this.beforeSeat = null;
    this.unload();
  }

  lift() {
    const here = this.room;
    this.foot.ask.show({ title:'Factorial · Illacuna', bell:true, options:[
      ...Object.entries(directory).filter(([id])=>id!==here.id).map(([id,text])=>({text,go:()=>{
        if (this.on && here===this.room) this.go(id,'lift');
      }})),
      {text:'Stay here',quit:true},
    ] });
  }

  sit(seat) {
    const f = this.foot, yaw = this.room.floors.fa + seat.yaw;
    this.beforeSeat = [f.pos.x,f.pos.z];
    f.glide();
    f.pos.set(seat.x+.32*Math.sin(yaw),0,seat.z-.32*Math.cos(yaw));
    f.sat = seat;
    if (seat.spectator) this.live.listen();
    this.G.walk.head = yaw;
    f.play('sit',{ high: seat.high, face:yaw });
    this.G.ui.hint('<kbd class="tap">E</kbd> Stand up');
    f.h = '';
  }

  update() {
    const f = this.foot;
    const walking = !f.act && !f.ask.open && !f.shot && !this.busy && Math.abs(f.v)>.1;
    if (walking && Math.abs(f.pos.x-cafeDoors[0].x)<.55) {
      for (const door of cafeDoors) {
        if (Math.abs(f.pos.z-door.z)>.72) continue;
        const inward = f.v*Math.sin(f.yaw);
        if (!f.away && inward>.1 && !f.tied()) return this.enter(door);
        if (this.coffee && inward<-.1) return this.leave(doors.flex.find(d=>d[6]===door));
      }
    }
    if (walking && distance(f.pos,garage.x,garage.z)<5) {
      const [x,z] = atGarage(f.pos), inward = f.v*Math.cos(f.yaw-garage.yaw);
      if (insideShutter(z)) {
        if (!f.away && x>-.52 && inward>.1 && !f.tied()) this.enter(garage,{z,yaw:f.yaw});
        if (this.on && this.room.plan===flex && x<.38 && inward<-.1) return this.leave(doors.flex[0],{z,yaw:f.yaw});
      }
    }
    if (!this.on) return;
    if (f.act?.name==='sit' && (this.G.I.go || this.G.I.hop)) { f.sat = null; f.play('rise'); }
    if (this.beforeSeat && !f.act && !f.sat) {
      f.pos.set(this.beforeSeat[0],0,this.beforeSeat[1]);
      this.beforeSeat = f.shot = null;
      this.G.ui.hint('');
    }
  }

  action() {
    if (!this.on) {
      const d = this.near();
      return d && ['Enter '+d.name,()=>this.enter(d)];
    }
    const f = this.foot, room = this.room;
    if (f.act || f.sat || this.live?.card || this.service?.serving) return;
    if (room.id===bar.id && this.service.near()) return ['Order a cocktail',()=>this.service.order()];
    if (this.coffee?.near()) return ['Order a coffee · Syra Coffee',()=>this.coffee.order()];
    if (this.live?.near()) return ['Pitch live on the Itnig Podcast',()=>this.live.start()];
    for (const door of room.doors) {
      const [x,z,,target,label] = door;
      let reach = room.id===bar.id ? 1.18 : 2.05;
      if (room.id==='p0') reach = {flex:3.18,street:1.5}[target] ?? reach;
      if (door===doors.flex[0]) reach = 1.62;
      if (door[6]?.id==='cafe') reach = 1.56;
      if (distance(f.pos,...room.floors.out(x,z))>reach) continue;
      if (target==='street') return ['Leave · '+label,()=>this.leave(door)];
      if (target==='lift') return ['Choose a floor',()=>this.lift()];
      if (target==='flex') return ['Join the live podcast · Garage',()=>this.go('flex',room.id)];
      return [label,()=>this.go(target,room.id)];
    }
    let best, range = 1.24;
    for (const seat of room.seats) {
      if (seat.taken) continue;
      const d = distance(f.pos,seat.x,seat.z);
      if (d>=range) continue;
      if (d>.05 && room.floors.room(f.pos.x,f.y+1.22,f.pos.z,(seat.x-f.pos.x)/d,(seat.z-f.pos.z)/d,d)<d) continue;
      best = seat;
      range = d;
    }
    if (room.id===mansion.id && this.service.near() && !best) return ['Talk to the Tesla butler',()=>this.service.speak()];
    if (best) return [best.spectator?'Sit and listen to Bernat & Jordi':'Sit on the '+best.name,()=>this.sit(best)];
  }

  hint() { const action = this.action(); return action ? '<kbd class="tap">E</kbd> '+action[0] : ''; }
  key(k) {
    if (k!=='use') return false;
    if (this.busy) return true;
    const action = this.action();
    if (!action) return false;
    action[1]();
    return true;
  }

  render(finish,camera,dt) {
    const b = this.b, f = this.foot, scene = this.stage.scene;
    b.mode = 'below'; b.depth = 1; b.open(null); b.above.tick();
    if (b.hero.parent!==scene) scene.add(b.hero);
    if (camera.parent && camera.parent!==scene) scene.add(camera);
    this.stage.follow(f.pos.x,f.y,f.pos.z);
    this.customers?.draw(camera,dt);
    this.live?.draw(camera,dt);
    this.coffee?.draw(dt);
    this.service?.draw(dt);
    const night = U.uNight.value, wet = U.uWet.value;
    const open = this.room.plan===flex && !this.live.card && !this.live.showing;
    const house = open && [...this.G.cells.live.values()].find(cell=>cell.coffeeHouse)?.coffeeHouse;
    finish.paint = (r,s,c)=>{
      const clear = r.autoClear, background = s.background;
      if (house) {
        const visible = house.visible;
        house.visible = false;
        try { r.render(b.street,c); } finally { house.visible = visible; }
        r.clearDepth();
        r.autoClear = false;
        s.background = null;
      }
      b.swap();
      const lamps = L.lSh.value.z;
      if (this.room.light) L.lSh.value.z = 1;
      try { r.render(s,c); } finally {
        L.lSh.value.z = lamps;
        b.swap();
        r.autoClear = clear;
        s.background = background;
      }
      U.uNight.value = U.uWet.value = 0;
    };
    try { finish.render(scene,camera,1.1); }
    finally { finish.paint = null; U.uNight.value = night; U.uWet.value = wet; }
  }
}
