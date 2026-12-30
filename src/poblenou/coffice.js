import * as T from 'three';
import { H, aloof } from '../land.js';
import { cafe, flex, inGarage, sites } from './plan.js';
import { garage, pavement } from './doors.js';
import { Kit, dispose } from './kit.js';
import { slab } from './architecture.js';
import { garageRoom } from './garage.js';
import { furnishCafe } from './cafe.js';

const stone = 0x918d84, joint = 0x696762, plaster = 0xeee9dd, steel = 0x34383b, sill = 0xb36a31;
const [width, depth] = cafe.outline[2], ceiling = 3.95, parapet = 6.46;
const [ox, oz] = cafe.frame;

function arches(k) {
  const wall = new T.Shape();
  wall.moveTo(0,-.38);
  wall.lineTo(10.95,-.38);
  wall.lineTo(10.95,ceiling);
  wall.lineTo(0,ceiling);
  wall.closePath();
  for (const [a,,b] of cafe.study.glazing.slice(0,3)) {
    const x=(a+b)/2, w=b-a;
    const hole = new T.Path();
    hole.moveTo(a,.52);
    hole.lineTo(a,3.31);
    hole.quadraticCurveTo(x,3.93,b,3.31);
    hole.lineTo(b,.52);
    hole.closePath();
    wall.holes.push(hole);
    k.box(x,2.035,-.23,w+.035,3.17,.019,0x88afba,'glass');
    k.box(x,.525,-.14,w+.08,.096,.52,sill);
    k.box(x,.613,-.23,w,.093,.1,steel);
    for (const v of [a,b]) {
      k.box(v,1.94,-.23,.108,2.87,.14,steel);
      k.box(v,1.91,.013,.142,2.88,.085,0xaaa398);
    }
    for (let j=0; j<12; j++) {
      const u=(j+.5)/12, tilt=Math.atan(1.24*(1-2*u)/w), y=3.31+1.24*u*(1-u);
      k.box(a+w*u,y+.068,.015,w/12/Math.cos(tilt)-.005,.148,.085,0xaaa398,'box',0,tilt);
      k.box(a+w*u,y,-.235,w/12/Math.cos(tilt)+.015,.084,.085,steel,'box',0,tilt);
    }
  }
  const geometry = new T.ExtrudeGeometry(wall,{depth:.38,bevelEnabled:false}).translate(0,0,-.38);
  const mesh = new T.Mesh(geometry,aloof(new T.MeshStandardMaterial({color:stone})));
  mesh.receiveShadow = true;
  mesh.applyMatrix4(k.frame);
  k.root.add(mesh);
}

function shopfront(k) {
  const [a,,b] = cafe.study.glazing[3], span=b-a, mid=(a+b)/2;
  const [[,,end],[start]] = cafe.study.entry;
  k.box((end+start)/2,1.59,-.19,start-end,3.18,.023,0xa0c0c6,'glass');
  k.box(mid,3.55,-.2,span,.85,.39,steel);
  k.box((width+b)/2,1.8,-.18,width-b,4.35,.43,stone);
  for (const y of [.08,2.61,3.11]) k.box(mid,y,-.19,span,.09,.13,steel);
  for (const x of [a,15.11,b]) k.box(x,1.57,-.19,.093,3.14,.16,steel);
  for (const [l,,r] of cafe.study.entry) {
    const door = (l+r)/2;
    for (const x of [l,r]) k.box(x,1.57,-.17,.081,3.14,.16,steel);
    for (const s of [-1,1]) k.at(door+s*(r-l)/2,-.18,-s*1.35,()=>{
      const cx = -s*(r-l)/4;
      k.box(cx,1.31,0,(r-l)/2,2.52,.025,0xa0c0c6,'glass');
      for (const y of [.113,2.54]) k.box(cx,y,0,(r-l)/2,.095,.082,steel);
      k.box(2*cx,1.31,0,.056,2.52,.063,steel);
      k.box(1.7*cx,1.12,.065,.044,.58,.044,steel,'drum');
    });
    k.box(door,2.88,-.17,r-l,.45,.08,steel);
    k.sign('itnig',door,2.88,-.12,1.26,.352,'#ffffff','#202326');
    k.at(door,-.22,Math.PI,()=>k.sign('Pujades   /   100',0,2.86,0,1.55,.29,'#fff','#282c2d'));
    k.box(door,.017,-.048,r-l,.044,.316,joint);
  }
  k.box(mid,-.134,-.16,span,.315,.38,joint);
  k.at(mid,.72,Math.PI/2,()=>k.box(0,3.04,0,1.64,.077,span+.16,0x3e4142,'box',0,-.29));
  k.box(mid,2.67,1.509,span+.16,.32,.068,0x282c2d,'light');
  for (const [l,,r] of cafe.study.entry) k.sign('itnig',(l+r)/2,2.67,1.546,1.13,.31,'#fff','#282c2d');
  k.sign('S Y R A   C O F F E E',15.17,2.67,1.546,3.17,.313,'#fff','#282c2d');
  for (const x of [a+.1, mid, b-.1]) k.at(x,.68,Math.PI/2,()=>k.box(0,2.871,0,1.63,.045,.05,steel,'box',0,-.14));
  k.sign('100',10.46,2.05,.057,.516,.354,'#192534','#f4f3e8');
  k.box(10.46,1.41,.039,.188,.31,.069,steel);
  k.box(10.46,1.46,.076,.114,.092,.01,0x9ca9a6);
  k.box(10.46,1.34,.08,.04,.04,.018,0xfcd779,'light');
}

function frontage(k) {
  k.at(0,depth,0,()=>{
    arches(k);
    shopfront(k);
  });
}

function outside(k) {
  const [a,,b] = cafe.study.glazing[3];
  k.box(width/2,(ceiling+parapet)/2,depth-.2,width,parapet-ceiling,.4,stone);
  k.box(width/2,parapet,depth-.18,width+.07,.093,.54,joint);
  k.box((a+b)/2,4.295,depth+.019,b-a,1.993,.066,0x24292c);
  for (let row=0; row<11; row++) k.box((a+b)/2,3.45+row*.168,depth+.072,b-a,.079,.13,0x757e80);
  for (let i=0; i<=4; i++) k.box(a+i*(b-a)/4,4.29,depth+.148,.082,1.9,.096,0x555d5e);
  for (const y of [3.3,5.28]) k.box((a+b)/2,y,depth+.07,b-a+.11,.12,.258,joint);
  for (const x of [.15,5.4,10.8,13.07,15.18,17.29,19.4]) {
    const base=x<a?ceiling:5.35;
    k.box(x,(base+parapet)/2,depth+.003,.018,parapet-base,.012,joint);
  }
  k.box(.29,2.95,depth-.09,.57,6.99,.43,stone);
  k.box(19.59,2.95,depth-.09,.6,6.99,.43,0xa19e96);
}

function sideWalls(k, ring) {
  slab(k,ring,parapet-.37,0x938e83);
  for (let i=0; i<ring.length; i++) {
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length];
    if (z>depth-.1) continue;
    const length=Math.hypot(u-x,v-z);
    k.at(x,z,Math.atan2(v-z,u-x),()=>{
      k.box(length/2,2.84,.186,length+.12,7.23,.39,stone);
      k.box(length/2,parapet,.16,length+.12,.09,.49,joint);
      if (x>width-.1 && v>depth-.1) {
        k.box(length/2,3.96,-.043,length,.072,.15,joint);
        for (let j=0; j<6; j++) {
          const wx=length-2.85-j*3.86;
          k.box(wx,2.08,-.028,1.56,2.08,.055,joint);
          k.box(wx,2.09,-.063,1.29,1.9,.026,0x263336);
          k.box(wx,1.06,-.107,1.66,.102,.28,0xb5b0a7);
          for (const side of [-1,1]) k.box(wx+side*1.35,2.08,-.044,1.16,2.08,.093,0xb1aca4);
        }
      }
    });
  }
}

function cafeRoom(k) {
  const [cut] = cafe.outline[0];
  if (k.floors) {
    k.floors.run(k.point(width/2,0),k.point(width/2,depth),width,0,0,{top:ceiling});
    for (let i=0; i<3; i++) k.floors.wall(k.point(...cafe.outline[i]),k.point(...cafe.outline[i+1]));
  }
  slab(k,cafe.outline,0,0xd6c4ac,true);
  slab(k,cafe.outline,ceiling,plaster);
  k.box((width+cut)/2,ceiling/2,-.065,width-cut,ceiling,.13,plaster);
  k.box(width,ceiling/2,depth/2,.132,ceiling,depth,plaster);
  frontage(k);
  furnishCafe(k,ceiling);
  k.at(6.12,6.08,Math.PI/2,()=>{
    for (const x of [-.85,.85]) k.box(x,3.4,0,.022,1.1,.022,steel);
    k.box(0,2.73,0,2.12,.46,.075,steel);
    k.at(0,0,Math.PI,()=>k.sign('LIVE   /   itnig podcast   ↑',0,2.73,.04,2.08,.43,'#ffcb41','#202c2b'));
  });
}

export function openHouse(k) {
  garageRoom(k);
  const start = k.seats.length;
  k.at(...inGarage(0,0),Math.PI/4,()=>cafeRoom(k));
  for (const seat of k.seats.slice(start)) seat.cafe = true;
  return [...flex.outline.slice(0,5),...cafe.outline.slice(1,4).map(p=>inGarage(...p))];
}

/** Replace only the drawing of the cadastral shell. Houses keeps its street collision. */
export function coffeeHouse(streets, city) {
  const [id] = sites[cafe.site].buildings;
  city.gone.add(id);
  return {
    *add(cell) {
      if (!cell.pack.head.own) return;
      const i = cell.pack.get('gid').subarray(0,cell.pack.head.own).indexOf(id);
      if (i<0) return;
      const points = cell.pack.lines('ring').of(cell.pack.get('rings')[i]);
      const ring = Array.from({length:points.length/2},(_,n)=>[points[n*2+1]-oz,ox-points[n*2]]);
      const k = new Kit();
      k.at(...inGarage(0,0),Math.PI/4,()=>{
        sideWalls(k,ring);
        outside(k);
      });
      openHouse(k);
      const root = cell.coffeeHouse = k.finish();
      const [x,z] = pavement(garage);
      root.name = 'Itnig Café · Syra Coffee';
      for (const mesh of root.children) {
        if (mesh.name==='Poblenou · glass') {
          mesh.material.opacity = .35;
          mesh.material.color.setHex(0x677577);
        }
        if (mesh.material.isMeshStandardMaterial) {
          mesh.material.emissive.setHex(0x291e15);
          mesh.material.emissiveIntensity = .45;
        }
      }
      root.position.set(flex.frame[0],H(x,z)+streets.height(x,z)+.04,flex.frame[1]);
      root.rotation.y = -Math.PI/4;
      root.updateMatrixWorld();
      cell.group.add(root);
    },
    *remove(cell) {
      if (cell.coffeeHouse) dispose(cell.coffeeHouse);
    },
  };
}
