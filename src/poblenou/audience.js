import { H } from '../land.js';
import { aisle, flex, inGarage, toWorld } from './plan.js';
import { panel } from './studio.js';

const guests = ['student_f','office_man','linen_woman','student_m','mum','dad','polo_man','office_woman','skater'];

const spectatorCount = 40;
const frontRows = flex.study.seats.map(([x],i)=>({i,priority:x+8*Math.sin(i*53.41)}));
const spectators = new Set(frontRows.sort((a,b)=>b.priority-a.priority).slice(0,spectatorCount).map(({i})=>i));
const seatOffset = .059;
const guestAt = i => guests[(i*7+Math.floor(i/9))%guests.length];

/** Seat the distant crowd visible through the shutter. Release their street rows before borrowing the crowd indoors. */
export function streetAudience(people,ground) {
  const cast = new Set();
  function place(id,a,b,angle,sit,y=0) {
    if (people.free.length<=8) return;
    const [x,z] = toWorld(flex,a,b), yaw = angle+Math.PI/4, deck = ground+y-H(x,z);
    const guest = people.make({id,x,z,y:deck,deck,yaw,mode:sit?'sit':'stand',sit,home:[x,z,yaw]});
    guest.has = [];
    guest.R = guest.L = guest.s0.R = guest.s0.L = sit?'lap':null;
    cast.add(guest);
  }
  for (const [role,{x,z,y,yaw}] of Object.entries(panel)) {
    place({berta:'office_woman',bernat:'office_man',jordi:'polo_man'}[role],x,z,yaw,y ? .46 : 0,y);
  }
  flex.study.seats.forEach(([x,z],i)=>{
    if (spectators.has(i)) place(guestAt(i),x+seatOffset*Math.sin(aisle.yaw),z-seatOffset*Math.cos(aisle.yaw),aisle.yaw,.46);
  });
  return {
    get gone() { return !cast.size || cast.values().next().value.gone; },
    leave() {
      for (let i=people.p.length-1;i>=0;i--) {
        const p = people.p[i];
        if (!cast.has(p)) continue;
        people.p.splice(i,1);
        p.gone = true;
        people.free.push(p.row);
      }
    },
  };
}

/** Borrow the street crowd for one room. Call leave() before loading another room to release the animation rows. */
export function audience(visit) {
  const {room,stage,G} = visit, people = G.traffic.people, crowd = people.crowd;
  if (!crowd || people.lent) return;
  const {p,last,k,cam} = people, {parent,visible} = crowd;
  people.p = [];
  people.lent = true;
  stage.scene.add(crowd);
  crowd.visible = true;
  const show = room.id==='flex';
  if ((show || room.id==='p0') && people.free.length>8) {
    const [x,z] = room.floors.out(...show?inGarage(12.29,3.69):[9.12,11.43]);
    const yaw = room.floors.fa + (show ? Math.PI*1.25+.14 : -.12);
    const host = people.make({ id:show?'waiter':'office_woman', x,z,y:room.floors.fy-H(x,z),yaw,mode:'stand',how:'inside',home:[x,z,yaw] });
    host.has = [];
    host.L = host.R = host.s0.L = host.s0.R = null;
    host.s0.at = [[-.18,1.18,-.44],[.21,1.2,-.44]];
  }
  let customer = 0;
  for (const [i,seat] of room.seats.entries()) {
    if (people.free.length<=8) break;
    const {spectator} = seat;
    if (show) {
      if (seat.cafe ? customer++%3!==1 : !spectator || !spectators.has(i)) continue;
    } else if ((i*13)%17>4) continue;
    const {high} = seat, yaw = room.floors.fa + seat.yaw;
    const offset = seat.name==='sofa' ? .19 : spectator ? seatOffset : 0;
    const x = seat.x+offset*Math.sin(yaw), z = seat.z-offset*Math.cos(yaw);
    const id = guestAt(i);
    const guest = people.make({ id, x,z,y:room.floors.fy-H(x,z),yaw,mode:'sit',sit:high,how:'inside',home:[x,z,yaw] });
    if (!guest) break;
    if (spectator) {
      guest.spectator = true;
      guest.has = [];
      guest.R = guest.L = guest.s0.R = guest.s0.L = 'lap';
    }
    seat.taken = true;
  }
  return {
    applaud() {
      const mix = G.sound.m;
      if (!mix) return;
      const c = mix.c, rate = c.sampleRate, buffer = c.createBuffer(1,rate*2.4,rate);
      const data = buffer.getChannelData(0);
      for (let i=0;i<320;i++) {
        const start = Math.floor(Math.random()*rate*2.25);
        const gain = .07*Math.sin(Math.PI*start/data.length);
        let last = 0;
        for (let j=0;j<rate*.086;j++) {
          last = .68*last+.32*(2*Math.random()-1);
          data[start+j] += gain*last*Math.exp(-j/(rate*.014));
        }
      }
      const source = c.createBufferSource();
      source.buffer = buffer;
      source.connect(mix.ui);
      source.start();
      return source;
    },
    draw(camera,dt,cheer = 0) {
      people.cam = camera;
      for (const guest of people.p) {
        guest.t += dt;
        guest.gaze = -.055 + Math.sin(guest.t*2+guest.seed)*.038 + Math.min(1,cheer)*Math.sin(guest.t*12)*.12;
        if (!guest.spectator) {
          if (guest.mode==='stand') guest.s0.at[1][1] = 1.21+.064*Math.sin(guest.t*3.5);
        } else if (cheer>.12 && guest.seed<8) {
          const spread = .047+.105*Math.abs(Math.sin(guest.t*(10+guest.seed*.4)));
          guest.s0.at = [[-spread,.91,-.32],[spread,.91,-.32]];
        } else guest.s0.at = null;
      }
      people.draw(dt,visit.foot.pos,people.clock || 0);
    },
    leave() {
      for (const guest of people.p) people.free.push(guest.row);
      Object.assign(people,{p,last,k,cam,lent:false});
      parent.add(crowd);
      crowd.visible = visible;
    },
  };
}
