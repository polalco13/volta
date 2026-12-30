import * as T from 'three';
import { Floors } from '../transit/floor.js';
import { plans } from './plan.js';
import { doors, directory } from './doors.js';
import { Kit } from './kit.js';
import { shell, partition, threshold } from './architecture.js';
import { openHouse } from './coffice.js';
import { workplace } from './workplace.js';
export { LivePitch } from './live.js';
export { CoffeeBar } from './coffee.js';
import { chair, couch, plant, table, counter, espresso, games, podcast } from './furniture.js';

const pi = Math.PI, gold = 0xffc333, pink = 0xe82c50, pine = 0x204940, timber = 0xd4a571, coal = 0x292f34;
const heights = { coworking: 4.65, garden: 4.4, studio: 3.25 };

function columns(k, items, h, color) {
  for (const [x,z] of items) {
    k.box(x,h/2,z,.49,h,.49,color,'drum');
    k.block(x,z,.44,.44,h);
    k.shade(x,z,1.9,1.9);
  }
}

function core(k, rect, h, color) {
  const [x,z,w,d] = rect;
  k.box(x+w/2,h/2,z+d/2,w,h,d,color);
  k.block(x+w/2,z+d/2,w,d,h);
}

function lounge(k, x, z, turn, color, accent) {
  k.at(x,z,turn,()=>{
    couch(k,0,1.26,0,2.52,color,accent);
    couch(k,-1.85,0,pi/2,1.07,color,accent);
    k.box(0,.35,0,1.31,.066,.72,timber,'pad');
    k.box(0,.17,0,.2,.34,.2,coal,'drum');
    k.shade(0,0,2.12,1.34);
    k.block(0,0,1.24,.68,.39);
    plant(k,1.98,1.2);
  });
}

function meeting(k, rect, edge, label, work = false) {
  partition(k, rect, edge, label);
  const [x,z,w,d] = rect;
  if (Math.min(w,d) < 3.4) {
    const length = Math.min(w,d) < 2 ? 1 : Math.max(w,d)-1.2;
    const yaw = w<d ? -pi/2 : edge===0 ? 0 : pi;
    k.at(x+w/2,z+d/2,yaw,()=>{
      table(k,[-length/2,Math.min(w,d)/2-.88,length,.73],work?'desk':'counter',pine);
    });
  } else {
    const a = w>d ? Math.min(4.2,w-2) : 1.1, b = w>d ? 1.1 : Math.min(4.2,d-2);
    table(k,[x+(w-a)/2,z+(d-b)/2,a,b],work?'work':'meeting',pine);
  }
}

function kitchen(k, x, z, width) {
  k.at(x,z,pi,()=>{
    counter(k,0,0,width,.75,0xf5ebd6);
    espresso(k,width*.22,0);
    k.box(0,1.97,-.2,width,.074,.37,timber);
    for (let i=0; i<10; i++) k.box(-width*.33+i*.15,2.085,-.2,.11,.17,.11,i%2 ? 0xf6f0dc : pine,'drum');
  });
}

function itnig(k, plan) {
  const p = plan.fixed;
  const lobby = plan.id==='p0';
  for (const rect of p.cores.slice(lobby?1:0)) core(k,rect,3.03,0xe2dfd7);
  for (const [x,z] of p.trees.slice(lobby?2:0)) plant(k,x,z,1.72);
  for (const r of p.tables) table(k,r,'hotdesk');
  if (lobby) {
    const [two,one,focus,meet,small,phone,studio,dining] = p.rooms;
    meeting(k,two,3,'Office 2',true);
    meeting(k,one,1,'Office 1',true);
    meeting(k,focus,3,'Focus');
    meeting(k,meet,2,'Meeting');
    meeting(k,small,3,'Meeting');
    meeting(k,phone,0,'Phone');
    core(k,studio,3.38,0x35413b);
    k.at(21,36.55,pi,()=>{
      k.sign('itnig  /  podcast',0,1.85,0,2.38,.46);
      k.sign('Live show check-in inside',0,1.455,0,2.38,.28,'#fff','#b7202f');
    });
    partition(k,dining,0,'Kitchen');
    couch(k,1.1,37.7,pi/2,4.76,0x48515a,gold);
    couch(k,2.88,40.44,0,2.54,0x48515a,gold);
    table(k,[2,45.55,1.2,.88],'meeting',pine);
    table(k,[7,46.6,4.25,1.07],'dining',gold);
    kitchen(k,17.4,48.95,6.65);
    counter(k,18,44.9,5.9,1.05,0xf0e3c9);
  } else {
    const [office,meet,play,dining] = p.rooms;
    meeting(k,office,2,'Office 3',true);
    meeting(k,meet,0,'Meet');
    partition(k,play,3,'Games');
    partition(k,dining,0,'Kitchen');
    p.games.forEach((rect,i)=>games(k,rect,i===1));
    kitchen(k,25.9,48.95,5.5);
    table(k,[24.1,45.45,3.3,1.07],'dining',pine);
    couch(k,8.5,10.91,pi,4.78,pine,gold);
    couch(k,5.45,13,pi/2,2.89,pine,gold);
    for (let i=0; i<4; i++) couch(k,1.07,30.4+i*3.1,pi/2,2.83,0xba6441,0xead6ac);
    for (const rect of p.stairs.slice(1)) core(k,rect,1.12,timber);
  }
}

function venue(k, plan) {
  const p = plan.fixed, s = plan.study;
  switch (plan.id) {
    case 'coworking':
      columns(k,s.columns,heights.coworking,0xac9f8d);
      s.rooms.forEach((r,i)=>meeting(k,r,i<2?2:3,i<2?'Meeting':'Focus'));
      s.tables.slice(0,2).forEach(r=>table(k,r));
      k.box(21.1,.74,11.05,.8,.08,6.7,timber);
      k.block(21.1,11.05,.8,6.7,.78);
      for (let i=0; i<4; i++) chair(k,20.36,8.8+i*1.52,pi/2);
      couch(k,16.4,8.3,pi,2.7,0x535553,0xb95828);
      couch(k,17.33,12.1,0,2.95,0x535553,0xb95828);
      counter(k,5.5,15,3,.8,gold,'itnig');
      k.sign('itnig',19.74,2.1,.065,3.6,.95,'#fff','#b45230');
      break;
    case 'studio':
      for (let i=0; i<72; i++) k.box(.062+i*.125,1.6,.084,.115,3.2,.15,i%3?0x473632:0x513b33,'drum');
      for (const x of [.09,8.91]) {
        for (let i=0;i<25;i++) k.box(x,1.6,.2+i*.244,.161,3.2,.215,i%2?0x312c29:0x282625,'drum');
        for (const z of [1.71,4.35,6.52]) {
          k.box(x,1.74,z,.45,1.9,1.18,0x1b201e,'pad');
          k.box(x,2.68,z,.45,.029,1.06,0xffd697,'light');
        }
      }
      for (const s of [-1,1]) {
        k.at(4.5+s*2.92,5.46,s*1.01,()=>{
          k.box(0,1.03,0,.039,2.06,.039,coal,'drum');
          for (let i=0;i<3;i++) k.box(0,.04,0,.63,.057,.044,coal,'box',i*pi/3);
          k.box(0,2.17,0,.81,.64,.41,coal,'pad');
          k.box(0,2.17,-.206,.77,.6,.033,0xffefd8,'light');
          k.block(0,0,.46,.4,2.3);
        });
      }
      k.box(4.5,.008,3.55,5.17,.014,4.02,0xcac0ad);
      podcast(k,4.5,3.55);
      plant(k,1.38,.94,2);
      plant(k,7.77,1.08,1.65);
      k.sign('itnig',4.5,2.19,.23,2.24,.89,'#fff',null);
      k.sign('LIVE   /   check in by the door',4.5,1.65,.23,2.68,.289,'#fff','#ae3326');
      break;
    case 'garden':
      for (const [x,z,w,d] of p.counters) counter(k,x+w/2,z+d/2,w,d,coal);
      espresso(k,9.3,2.91);
      for (const r of p.tables.slice(0,2)) table(k,r,'dining',pine);
      table(k,s.tables[0],'meeting',timber);
      table(k,s.tables[1],'counter',timber);
      for (let i=0; i<4; i++) {
        const r = 1.69+i*.465;
        for (let j=0; j<16; j++) k.at(21.65,4.05,(j+.5)*pi/16-pi/2,()=>{
          k.box(r,.135*(i+1),0,.5,.27*(i+1),r*.214,0xe3bd88);
          if (j%3===1) k.box(r,.27*(i+1)+.048,0,.38,.096,.43,(i+j)%2?gold:pine,'pad');
        });
        for (const side of [-1,1]) k.box(20.1,.135*(i+1),4.05+side*r,3.1,.27*(i+1),.47,0xe3bd88);
      }
      for (const side of [-1,1]) k.block(20,4.05+side*2.35,3.2,1.8,1.15);
      k.block(23.27,4.05,2.95,5,1.15);
      k.at(24.77,4.05,pi/2,()=>k.sign('itnig    /    The Garden',0,2.36,0,3.6,1.6));
      for (const z of [.32,7.08]) k.box(10.4,3.24,z,20.8,.26,.23,gold);
      plant(k,.99,1.22);
      break;
    case 'flex':
      for (const poly of p.pods.slice(1)) {
        const x = poly.reduce((sum,v)=>sum+v[0],0)/poly.length, z = poly.reduce((sum,v)=>sum+v[1],0)/poly.length;
        k.at(x,z,Math.atan2(poly[1][1]-poly[0][1],poly[1][0]-poly[0][0]),()=>meeting(k,[-1.42,-1.42,2.84,2.84],0,'Meet'));
      }
      break;
  }
}

function factorial(k, plan) {
  const p = plan.fixed, s = plan.study;
  for (const rect of p.cores) core(k,rect,3.38,0xe6e1d7);
  columns(k,p.columns,3.38,0xf1ede6);
  const [lx,lz,yaw] = doors[plan.id].at(-1);
  k.at(lx,lz,yaw+pi,()=>k.sign(directory[plan.id],-2.28,1.65,.18,2.26,.51,'#fff','#b6193c'));
  if (plan.id==='c0') {
    k.at(5.18,28.46,pi/2,()=>counter(k,0,0,3.1,.84,pink,'factorial'));
    couch(k,1.05,29.3,pi/2,3.72,pink,0xffa4ac);
    k.at(3.55,25.58,0,()=>k.sign('factorial',0,2.18,0,4.1,.93,'#fff','#d52347'));
    k.box(3.68,1.58,25.47,7.33,3.16,.16,0xd52347);
    k.block(3.68,25.47,7.33,.16,3.2);
    lounge(k,27.5,24.5,.76,pink,0xffceb7);
    lounge(k,24.4,31,pi,0xdc4058,0xefe6d6);
    for (const x of [10.2,16.7,23.2,30.1]) table(k,[x,7.1,3.7,1.25]);
    for (const z of [8.6,14.7,21.26]) plant(k,9.14,z,2.4);
    meeting(k,[8.6,15.2,6.1,4.8],1,'Welcome');
  } else if (plan.id==='a') {
    for (const x of [4,11.2,18.3,25.6,32.7,40,47.1,53.1]) table(k,[x,2.2,3.53,1.3]);
    for (const x of [4,11,41,48]) table(k,[x,10,3.66,1.3]);
    for (const x of [8,45]) lounge(k,x,15.6,0,pink,0xf09b7a);
    k.sign('factorial',28,2.14,.12,4,.86,'#fff','#cf163d');
  } else {
    for (const r of s.tables) table(k,r,r[0]<19?'dining':'work',pink);
    for (const [x,z] of s.trees) plant(k,x,z,2.36);
    for (const r of s.rooms) meeting(k,r,0,'Focus');
    lounge(k,25.7,28.4,pi/2,pink,0xf2bcaf);
    if (plan.level===1) {
      for (let row=0; row<5; row++) for (let col=0; col<8; col++) chair(k,8.2+col*.76,7.18+row*1.18,0,pink,false);
      k.sign('factorial     /     Town hall',10.87,1.87,2,6.6,3.1,'#fff','#bd143f');
      k.floors.wall([7.57,2],[14.17,2],0,3.4);
      lounge(k,10,17,0,0xcd3154,0xf7baa3);
    } else if (plan.level===3) {
      for (const x of [5,11,17,23]) table(k,[x,21.34,4.1,1.23]);
    } else if (plan.level===4) {
      for (const x of [4,9,14]) meeting(k,[x,19.5,4.5,3.83],2,'Quiet');
    }
    for (let i=0;i<5;i++) {
      const x = 23.4 + i*2.72;
      k.box(x,.45,18.6,1.97,.9,.65,timber);
      k.block(x,18.6,1.97,.65,.9);
      for (const offset of [-.6,0,.6]) k.box(x+offset,1.12,18.6,.76,.67,.59,0x547847,'leaf');
    }
  }
}

export function buildRoom(id, entrance, ground, from = 'street') {
  if (id==='cafe') id = 'flex';
  const plan = plans.find(p=>p.id===id);
  const back = {p0:'Reception', studio:'Recording studio', garden:'The Garden'};
  const exits = [...doors[id]];
  if (id==='flex' && from==='street') {
    const arrival = exits.findIndex(exit=>exit[6]===entrance);
    if (arrival>0) exits.unshift(...exits.splice(arrival,1));
  }
  const [ox,oz,degrees] = plan.frame ?? [entrance.x,entrance.z,0];
  const y = ground + Math.max(0,plan.level??0) * (plan.shell?3.35:3.75);
  const floors = new Floors({x:ox,z:oz,y,yaw:degrees*pi/180});
  const k = new Kit(floors), h = heights[id] ?? 3.38;
  const office = id in directory;
  let border;
  if (id==='flex') {
    border = openHouse(k);
    venue(k,plan);
    if (back[from]) {
      exits.unshift([3.13,6.41,pi,from,back[from]]);
      k.box(3.13,1.22,6.28,.055,2.44,.05,coal);
      k.sign('←   '+back[from],3.13,2.26,6.32,1.55,.36,'#18302f','#ffca41');
    }
  } else if (plan.shell) {
    border = workplace(k,plan);
    itnig(k,plan);
    if (id==='p0') threshold(k,exits.find(d=>d[3]==='studio'),gold);
  } else {
    border = shell(k,plan,h);
    if (office) factorial(k,plan);
    else venue(k,plan);
    for (const door of exits) {
      if (door[3]==='flex') {
        const [x,z,yaw] = door;
        k.at(x,z,yaw+pi,()=>{
          k.box(0,1.71,.024,1.94,.81,.083,coal);
          if (id==='garden') {
            k.box(0,.66,0,.062,1.32,.06,coal);
            k.block(0,0,1.88,.08,2.12);
          }
          k.sign('●  LIVE   /   itnig podcast',0,1.88,.07,1.86,.42,'#fff','#b7202f');
          k.sign('Garage   ·   Pujades 100',0,1.54,.07,1.86,.26,'#242527','#ffd33f');
        });
      } else threshold(k,door,office?pink:gold);
    }
  }
  const root = k.finish();
  root.name = plan.name;
  root.position.set(ox,y,oz);
  root.rotation.y = -floors.fa;
  root.updateMatrixWorld();
  return {id,plan,border,root,floors,seats:k.seats,doors:exits};
}
