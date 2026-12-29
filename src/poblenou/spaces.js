import { H } from '../land.js';
import { plans, sites } from './plan.js';
import { entrances, pavement } from './doors.js';
import { Kit, dispose } from './kit.js';
import { slab } from './architecture.js';
import { reception } from './reception.js';
import { couch, plant, table } from './furniture.js';

const pi = Math.PI, steel = 0xb5b6b0, white = 0xebeae2, graphite = 0x22282a, gold = 0xffcf21;
const ground = plans.find(p=>p.id==='p0');
const entry = entrances.find(d=>d.id==='p0');
const angle = Math.atan2(14.1,-14.2);
const height = 6.38, upper = 3.35;

function portal(k,w) {
  k.box(0,1.37,.018,w,2.74,.043,0x70969d,'glass');
  for (const x of [-w/2,0,w/2]) k.box(x,1.37,.059,x===0?.025:.087,2.74,.109,graphite);
  for (const y of [.076,2.67]) k.box(0,y,.054,w,.114,.122,graphite);
  for (const side of [-1,1]) {
    k.box(side*.12,1.19,.126,.036,.68,.039,0xb6b8ad,'drum');
    k.box(side*.12,1.19,-.1,.036,.68,.039,0xb6b8ad,'drum');
  }
  for (let i=-6;i<=6;i++) k.box(i*w/14,1.36,.046,.008,2.54,.009,0x646963);
  k.box(0,2.98,.024,w,.56,.165,white);
  k.box(0,2.73,.131,.185,.069,.094,graphite,'pad');
  k.box(-w/2-.155,1.38,.128,.172,.41,.068,graphite);
  k.box(-w/2-.155,1.45,.166,.096,.056,.038,0x45f0a7,'light');
  k.box(-w/2-.155,1.28,.171,.067,.067,.024,steel);
  k.sign('PUJADES 94–96',0,3.257,.141,1.94,.178,'#34393b','#dbdbd7');
  k.at(0,-.074,pi,()=>k.sign('SORTIDA',0,2.98,.027,.75,.22,'#fff','#187354'));
}

function corner(k,level) {
  k.at(8.3,5.86,angle,()=>{
    const base = -level*upper;
    const limits = [-8.32,-5.24,-3.58,-1.08,.96,3.29,6.1,8.91,11.69];
    for (let i=1;i<limits.length;i++) {
      const a = limits[i-1], b = limits[i], x = (a+b)/2, w = b-a;
      if (i===4 && !level) portal(k,w);
      else k.box(x,base+1.62,0,w,3.24,.024,0x98bfc5,'glass');
      k.box(x,base+4.78,0,w,3.03,.024,0xb1cad0,'glass');
      if ([2,3,5,6,7].includes(i)) k.sign('itnig',x,base+1.58,.052,1.22,.55,'#ffffff',null);
      if ([1,3,6,8].includes(i)) {
        k.box(a,base+3.19,-.096,.47,height,.423,white);
        for (let j=1;j<=6;j++) k.box(a,base+j*.93,.118,.461,.012,.006,0xa7a6a1);
        for (const side of [-1,1]) k.box(a+side*.238,base+3.19,.074,.031,height,.085,steel);
      } else if (i===4 || i===5) k.box(a,base+1.6,.02,.22,3.2,.19,white);
      else k.box(a,base+3.19,.025,.048,height,.075,steel);
    }
    k.box(11.64,base+3.19,0,.15,height,.15,steel);
    for (const y of [.04,3.24,6.28]) k.box(1.69,base+y,.031,20.06,.107,.166,steel);
    k.sign('22@',0,base+4.92,.109,2.5,1.15,'#fff',null);
    k.sign('PUJADES 94–96',0,base+4.02,.108,5.45,.72,'#161c20',null);
    k.sign('itnig spaces',0,base+2.993,.117,1.72,.354,'#171c1e',null);
    k.sign('94',-1.11,base+2.21,.134,.234,.184,'#fff','#bc3331');
  });
}

function bays(k,width,level,garden) {
  const base = -level*upper;
  const n = Math.round(width/3.05), w = width/n;
  for (let i=0;i<n;i++) {
    const x = w*(i+.5);
    k.box(x,base+4.82,0,w,2.97,.024,0x8aacb6,'glass');
    if (!garden || i!==4) {
      k.box(x,base+1.6,0,w,3.19,.024,0x81a8b2,'glass');
      if (garden && i%3===0) k.sign('itnig',x,base+1.58,.052,1.31,.53,'#ffffff',null);
      if (!garden || i>=7) k.box(x,base+.86,.028,w,1.71,.025,0xb1c4c2);
    }
    k.box(i*w,base+3.19,-.036,i%3===0?.34:.068,height,.2,i%3===0?white:steel);
    k.box(x,base+3.19,0,.033,height,.065,steel);
    if (i%3===2) for (let j=0;j<25;j++) k.box(x,base+3.51+j*.112,.04,w-.12,.084,.085,0x979488);
  }
  for (const y of [.04,3.24,6.28]) k.box(width/2,base+y,.046,width,.115,.161,steel);
  if (garden && !level) {
    k.at(13.6,0,0,()=>{
      k.box(-.61,1.53,0,3.13,3.07,.027,0x5c8791,'glass');
      for (const x of [-1.22,0,1.22]) k.box(x,1.5,.116,.084,3,.12,gold);
      for (const y of [.04,2.81]) k.box(0,y,.122,2.51,.091,.14,gold);
      k.box(0,3.01,.12,3.72,.5,.31,graphite);
      k.sign('itnig   /   The Garden',0,3.01,.285,3.66,.47,'#ffd334','#202526');
      k.sign('Spaces   ·   94   ←',.02,1.48,.153,1.42,.26,'#182125','#ffd334');
    });
  }
}

export function glazing(k,level) {
  corner(k,level);
  k.at(0,14.1,pi/2,()=>bays(k,35.45,level,true));
  k.at(29.45,0,pi,()=>bays(k,15.25,level,false));
}

function ribbons(k,polygon,bottom,top,floors) {
  const h = (top-bottom)/floors;
  polygon.forEach(([x,z],i)=>{
    const [a,b] = polygon[(i+1)%polygon.length];
    const width = Math.hypot(a-x,b-z), count = Math.round(width/1.53), w = width/count;
    k.at(a,b,Math.atan2(z-b,x-a),()=>{
      k.box(width/2,bottom+(top-bottom)/2,-.33,width,top-bottom,.43,0x626963);
      for (let row=0;row<floors;row++) {
        const y = bottom+row*h;
        k.box(width/2,y+.68,0,width+.21,1.36,.38,0x868986);
        for (let j=0;j<8;j++) {
          k.box(width/2,y+.08+j*.166,.223,width+.274,.098,.156,0xd1d2cd);
          k.box(width/2,y+.127+j*.166,.267,width+.273,.026,.097,0xe3e3db);
        }
        const pane = h-1.36;
        for (let j=0;j<count;j++) {
          const q = (j*5+i*11+row*13)%17, mid = w*(j+.5);
          k.box(mid,y+1.36+pane/2,-.034,w-.024,pane,.063,[0x485c71,0x607d95,0x637b8e,0x566e84][q%4]);
          k.box(w*j,y+1.36+pane/2,.017,.066,pane,.174,steel);
          if (q<7) {
            const drop = pane*(1-q*.126);
            k.box(mid,y+h-drop/2,.003,w-.102,drop,.019,q%3?0x9aadb6:0xb1b5b4);
            k.box(mid,y+h-drop,.02,w-.109,.032,.032,0x808689);
          }
        }
        k.box(width/2,y+1.394,.077,width,.071,.26,steel);
        k.box(width/2,y+h-.064,.048,width,.128,.18,0x464e54);
      }
      k.box(width/2,top+.38,.036,width+.18,.76,.32,0xcacbc6);
      k.box(width/2,top+.77,.047,width+.252,.07,.43,white);
      k.box(0,(top+bottom)/2,0,.13,top-bottom,.14,steel);
    });
  });
  slab(k,polygon,top+.16,0x948f85);
}

function outside(k) {
  const shell = ground.shell;
  const roof = [[3.17,15.07],[15.7,3.02],[29.44,3.04],[29.47,46.47],[3.31,46.53]];
  ribbons(k,shell,height,23.3,5);
  ribbons(k,roof,23.3,29.2,2);
  for (const z of [8,20,32,41]) {
    k.box(18,30.23,z,6,2.1,4,0xb9b8b2);
    for (let i=0;i<5;i++) k.box(18,29.61+i*.25,z+2,5.6,.12,.19,0x666e70);
  }
  k.box(29.34,3,24.76,.24,7,49.57,0xb5b0a7);
  k.box(14.72,3,49.47,29.49,7,.2,0xb5b0a7);
  slab(k,shell,0,0x666969);
  slab(k,shell,height,0xf2eee7);
  k.box(14.72,1.36,30.6,22.07,3.3,37.14,0xc8bdae);
  k.box(16.24,1.42,6.72,.21,3.1,13.43,0xbb976b);
  k.box(14.61,4.84,30.63,22.1,3.08,37.3,0xe7ded2);
  slab(k,[[3.2,11.8],[14.12,11.8],[14.12,.06],[29.45,.06],[29.45,49.5],[3.2,49.5]],3.26,white);
  k.box(8.5,4.74,11.75,11.32,3.1,.2,white);
  k.box(14.1,4.74,7.43,.2,3.1,9.21,0xd4ac7d);
  k.box(21.86,3.28,3.22,14.34,6.5,.19,white);
  reception(k);
  for (const z of [15.1,22.2,29.33,36.4,43.32]) k.box(3.21,3.19,z,.51,height,.5,white);
  for (const z of [18.4,32.8,40.5]) {
    table(k,[1.15,z-1.94,1.1,3.95],'meeting',0x44484a);
    plant(k,1.46,z+2.55,1.83);
  }
  couch(k,1.1,24.26,pi/2,2.96,0x384146,gold);
  for (const z of [25.9,29.6]) plant(k,1.22,z,1.38);
  glazing(k,0);
}

/** Draw the two stepped building parts once, in the cell that owns the street wall. Keep the cadastral collision. */
export function spacesHouse(streets,city) {
  const ids = sites[ground.site].buildings;
  for (const id of ids) city.gone.add(id);
  return {
    *add(cell) {
      if (!cell.pack.head.own || !cell.pack.get('gid').subarray(0,cell.pack.head.own).includes(ids[1])) return;
      const k = new Kit();
      outside(k);
      const root = cell.spacesHouse = k.finish();
      const [x,z] = pavement(entry), [ox,oz,degrees] = ground.frame;
      root.name = 'Itnig Spaces · Pujades 94–96';
      for (const mesh of root.children) {
        if (mesh.name==='Poblenou · glass') {
          mesh.material.opacity = .35;
          mesh.material.color.setHex(0x646e75);
        }
        if (mesh.material.isMeshStandardMaterial) mesh.material.emissive.setHex(0x211c16);
      }
      root.position.set(ox,H(x,z)+streets.height(x,z),oz);
      root.rotation.y = -degrees*pi/180;
      root.updateMatrixWorld();
      cell.group.add(root);
    },
    *remove(cell) {
      if (cell.spacesHouse) dispose(cell.spacesHouse);
    },
  };
}
