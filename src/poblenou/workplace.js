import { slab } from './architecture.js';
import { reception } from './reception.js';
import { doors } from './doors.js';
import { glazing } from './spaces.js';
import { plant, couch } from './furniture.js';

const pi = Math.PI, white = 0xf1eee6, iron = 0x282e2f, oak = 0xd4a26a, sun = 0xffcd31;
const rise = 3.35;

function outlook(k,level) {
  const y = -level*rise;
  k.box(0,y-.26,14.1,82,.35,102,0x636463);
  for (const [x,z,a,count] of [[0,14.1,pi/2,8],[29.45,0,pi,7]]) k.at(x,z,a,()=>{
    k.box(16,y-.076,2.38,44,.12,4.76,0xb4aea4);
    for (let i=0;i<13;i++) k.box(i*4,y-.079,9,2.2,.009,.094,white);
    for (let i=0;i<count;i++) {
      const u = i*7-7;
      const h = [12,16,10,14][i%4];
      k.box(u,y+h/2,21.5,6.99,h,1,[0xae795f,0xe2d2b5,0xc0ad99,0xabb2ac][i%4]);
      for (let j=0;j<3;j++) for (let v=1.42;v<h-1;v+=3.1) {
        const b = u-2.25+j*2.25;
        k.box(b,y+v,20.86,1.56,2.25,.25,0x445661);
        k.box(b,y+v,20.72,.062,2.25,.066,white);
        k.box(b,y+v-1.11,20.7,1.8,.12,.43,white);
      }
      if (u<0) continue;
      k.box(u,y+2.55,4.45,.32,5.1,.33,0x786a55,'drum');
      for (let j=0;j<8;j++) {
        const b = Math.cos(j*2.4), d = Math.sin(j*2.4);
        k.box(u+b*1.42,y+4.47+j*.33,4.5+d*1.27,2.78,2.34,2.7,[0x658047,0x80a151,0x4f6734][j%3],'leaf');
      }
      k.box(u+1,y+.52,6,4,.86,1.7,i%2?white:0x546476,'pad');
      k.box(u+1.24,y+1.04,6,2.64,.72,1.64,0x52636c,'pad');
      for (const s of [-1,1]) k.box(u+1+s*1.31,y+.28,5.21,.64,.64,.2,iron,'pad');
    }
  });
  k.at(8.3,5.86,pi*.75,()=>{
    k.box(0,y-.083,3.71,21,.14,7.44,0xb8b3a5);
    for (let i=0;i<6;i++) k.box(-2.51+i,y-.079,11.02,.52,.008,6.5,white);
    for (const x of [-5.7,6.28]) {
      k.box(x,y+2.7,5.16,.41,5.4,.4,0x735d45,'drum');
      for (let i=0;i<9;i++) k.box(x+Math.cos(i*2.39)*1.74,y+4.44+i*.38,5.16+Math.sin(i*2.39)*1.6,3.51,2.78,3.38,i%2?0x698b39:0x567138,'leaf');
    }
  });
}

function railing(k,x,z,y,w,a) {
  k.at(x,z,a,()=>{
    k.box(w/2,y+.54,0,w,1.07,.043,0x9ca5a3,'glass');
    for (const h of [.041,1.07]) k.box(w/2,y+h,0,w,.073,.069,iron);
    const n = Math.ceil(w/1.53);
    for (let i=0;i<=n;i++) k.box(w*i/n,y+.54,0,.043,1.07,.048,iron);
    for (let i=.105;i<w;i+=.105) k.box(i,y+.55,0,.009,1.03,.01,iron);
    for (let i=.12;i<1;i+=.108) k.box(w/2,y+i,0,w,.009,.01,iron);
    if (!y) k.floors.wall(k.point(0,0),k.point(w,0),0,1.12);
  });
}

function loft(k,level) {
  const base = level ? 0 : rise;
  for (const [x,z,a,w] of [[3.2,14.1,pi/2,14.3],[0,28.4,0,3.2],[0,14.1,0,3.2],[0,43.3,0,15.3],[15.3,43.3,pi/2,6.2]]) {
    railing(k,x,z,base,w,a);
    k.at(x,z,a,()=>{
      k.box(w/2,base-.137,0,w,.267,.18,iron);
      for (let i=.2;i<w;i+=.31) k.box(i,base-.141,-.092,.096,.096,.012,0x636a6a,'drum');
      if (!level) for (let i=1.3;i<w;i+=2.2) {
        k.box(i,base-.298,0,.33,.06,.24,iron);
        k.box(i,base-.332,0,.27,.016,.185,0xffefcb,'light');
      }
    });
  }
  for (const [x,z] of [[3.27,14.1],[3.27,21.6],[3.27,28.4],[4.2,43.32],[15.23,43.3]]) {
    k.box(x,3.19-level*rise,z,.5,6.38,.49,white);
    k.block(x,z,.5,.49,3.1);
    k.shade(x,z,2.2,2.2);
  }
  if (!level) {
    k.box(10.98,3.23,28.71,15.58,.22,29.24,white);
    k.box(1.59,3.23,35.86,3.18,.22,14.91,white);
    k.box(17.91,3.23,39.89,6.54,.22,19.22,white);
    k.box(16.85,3.23,7.04,6.1,.22,14.08,white);
    k.box(8.5,3.23,13.07,10.64,.22,2.09,white);
    k.box(15.15,4.69,21.07,.12,3,28.6,white);
    for (const z of [16.4,22,27.5,34.4,41.28]) {
      k.box(7.43,4.12,z,6.66,.08,1.21,oak);
      for (const x of [4.57,6,7.9,9.45]) k.box(x,4.42,z,.54,.35,.08,iron);
    }
  } else {
    for (const [x,z,w,d] of [[0,14.1,3.2,14.3],[0,43.3,15.3,6.2]]) {
      k.box(x+w/2,-rise-.12,z+d/2,w,.24,d,0x73787b);
      for (let i=0;i<3;i++) {
        const a = x+(w>d ? w*(i+.5)/3 : w*.52), b = z+(w>d ? d*.53 : d*(i+.5)/3);
        k.box(a,-rise+.77,b,w>d?3.7:1.28,.1,w>d?1.27:3.64,oak);
        for (const s of [-1,1]) for (const t of [-1,1]) k.box(a+s*(w>d?1.64:.53),-rise+.38,b+t*(w>d?.5:1.6),.06,.76,.062,iron);
      }
    }
  }
}

function lamps(k,plan) {
  const high = plan.level ? 3.03 : 3.12;
  for (const [x,z,w,d] of plan.fixed.tables) {
    k.at(x+w/2,z+d/2,w<d?pi/2:0,()=>{
      const l = Math.max(w,d)-.6, h = !plan.level && x<3 ? 6.38 : high;
      for (const s of [-1,1]) k.box((l/2-.23)*s,1.24+h/2,0,.012,h-2.48,.012,iron);
      k.box(0,2.49,0,l,.092,.137,white);
      k.box(0,2.44,0,l-.067,.011,.116,0xfff1d8,'light');
    });
  }
  for (const x of [4.52,10.62,14.85]) {
    k.box(x,high-.109,28.51,.211,28.4,.193,0xbfc4c1,'drum',pi/2,pi/2);
    for (let z=15;z<42;z+=2.1) k.box(x,high-.109,z,.25,.058,.25,0x8b908d,'drum',pi/2,pi/2);
  }
  for (const z of [10.1,14.03,20.65,26.8,34.8,41.75,46.6]) {
    const h = z===10.1 || z===46.6 ? 6.38-plan.level*rise : high;
    for (let x=2;x<17;x+=3.3) {
      if (x+z<14.2) continue;
      k.box(x,h-.087,z,.19,.15,.19,iron,'drum');
      k.box(x,h-.168,z,.152,.025,.152,0xfff4da,'light');
    }
  }
}

function stairs(k,up) {
  const [x,z] = up ? doors.p1[0] : doors.p0.find(d=>d[3]==='p1');
  k.at(x,z,0,()=>{
    k.block(0,-1.89,1.37,3.78,3.21);
    for (let i=0;i<18;i++) {
      const y = (up?-1:1)*rise*(i+1)/18;
      k.box(0,y-.096,-.105-i*.21,1.38,.192,.21,oak);
      k.box(0,y,-.007-i*.21,1.38,.019,.027,0x976637);
      for (const s of [-1,1]) k.box(s*.68,y+.49,-.105-i*.21,.025,.985,.028,iron);
    }
    for (const s of [-1,1]) k.box(s*.68,1+(up?-1:1)*1.72,-1.89,5.04,.054,.064,iron,'box',pi/2,up?.725:-.725);
    for (const s of [-1,1]) k.box(s*.61,2.795,0,.017,.83,.017,iron);
    k.box(0,2.38,0,1.55,.373,.122,iron);
    k.sign(up?'P0   /   Reception':'P1   /   Offices',0,2.38,.068,1.48,.319,'#ffd437','#24282a');
  });
}

function worktops(k,plan) {
  for (const [i,[x,z,w,d]] of plan.fixed.tables.entries()) {
    k.at(x+w/2,z+d/2,w<d?pi/2:0,()=>{
      const span = Math.max(w,d), side = i%2 ? 1 : -1;
      k.box(0,.69,0,span-.1,.067,.25,0x60666a);
      k.box(-span*.25,.797,side*.44,.205,.026,.267,[0xd56541,0x407169,0x386887][i%3],'box',.1);
      k.box(-span*.25,.813,side*.44,.193,.007,.255,0xfffaeb,'box',.1);
      k.box(-span*.25,.818,side*.44,.015,.013,.19,iron,'box',-.33);
      k.box(.59,.863,0,.137,.17,.137,0xbc7752,'drum');
      for (let j=0;j<7;j++) k.box(.59+.065*Math.sin(j),.993+j*.009,.046*Math.cos(j),.164,.036,.081,j%2?0x58874b:0x366446,'leaf',j,.45);
      k.box(-.67,.962,-side*.41,.095,.361,.095,0x506764,'drum');
      k.box(-.67,1.152,-side*.41,.067,.06,.067,iron,'drum');
    });
  }
}

function wallGarden(k,level) {
  const x = level ? 18.1 : 20;
  k.at(x,19.5,pi/2,()=>{
    k.box(0,1.58,.074,7.63,3.04,.13,0x936b47);
    for (let i=0;i<76;i++) k.box(i*.1-3.75,1.58,.155,.069,3.04,.084,i%3?oak:0xbc8757);
    k.sign('itnig',0,1.8,.224,2.64,1.13,'#fff',null);
    k.sign('S  P  A  C  E  S',0,1.19,.224,1.64,.261,'#fff',null);
    for (const side of [-1,1]) {
      k.box(side*2.83,.38,.35,1.81,.76,.53,iron);
      k.block(side*2.83,.35,1.81,.54,1.38);
      for (let j=0;j<44;j++) {
        const u = side*2.83+Math.sin(j*4.9)*.74, d = .34+Math.cos(j*2.4)*.17, h = .32+j%5*.132;
        k.box(u,.72+h*.4,d,.161,h,.075,[0x407446,0x619343,0x386857][j%3],'leaf',j,.44*Math.sin(j));
      }
    }
  });
  if (!level) {
    for (let i=0;i<4;i++) {
      const x = 7.07+i*1.41;
      k.box(x,4.24,46.94,.014,4.26,.014,iron);
      k.box(x,2.22,46.94,.391,.245,.391,iron,'drum');
      k.box(x,2.09,46.94,.36,.025,.36,0xffdb94,'light');
    }
    k.at(9.14,49.39,pi,()=>{
      k.box(0,1.74,0,3.21,1.36,.087,oak);
      k.sign('Bon profit!',0,1.85,.048,3.11,1.13,'#fff','#18453e');
      k.sign('itnig   /   cuina',0,1.39,.056,1.74,.215,'#ffd64b','#18453e');
    });
    k.at(4,26.99,pi/2,()=>k.sign('←   Reception       Studio   →',0,1.69,.019,2.84,.39));
  }
}

function commons(k,level) {
  const x = level ? 8.67 : 2.19, z = level ? 12.57 : 23.8;
  k.box(x,.008,z,level?6.58:3.96,.014,3.89,level?0xc19474:0x74746b);
  const a = level ? 8.86 : 2.67, b = level ? 12.64 : 22.87;
  for (const s of [-1,1]) {
    const h = .411+s*.066;
    k.box(a+s*.37,h,b+s*.22,.8,.046,.8,0xe2bc8c,'drum');
    k.box(a+s*.37,h/2,b+s*.22,.23,h,.23,0xba7c45,'drum');
  }
  k.block(a,b,1.42,.96,.52);
  if (!level) {
    couch(k,2,24.49,0,2.64,0x42494c,sun);
    couch(k,.93,22.94,pi/2,1.96,0x42494c,0x8caa95);
    for (let i=0;i<10;i++) {
      const z = 11.13+i*.267;
      for (let j=0;j<4;j++) {
        k.box(19.22,.393+j*.575,z,.15,.563,.256,0x858f90);
        k.box(19.13,.43+j*.575,z,.03,.096,.037,iron);
      }
    }
    k.at(19.02,12.41,pi/2,()=>k.sign('Lockers   /   Bikes',0,2.61,0,2.32,.34));
    for (let i=0;i<24;i++) k.box(2.51,.023,43.33+i*.26,4.95,.044,.249,i%2?0xb08457:0xbe8e60);
    for (let i=0;i<5;i++) plant(k,.55+i*.92,48.95,1.33+i%3*.45);
    for (let j=0;j<3;j++) for (let i=0;i<7;i++) {
      const x = 10.49+i*.777, y = 1.12+j*.54;
      k.box(x,y,34.36,.71,.495,.116,0x899793);
      k.box(x,y,34.29,.625,.405,.045,0x425758,'glass');
    }
    for (const x of [10.68,13.03,15.39]) k.box(x,1.16,34.22,.047,2.28,.069,iron);
    k.at(12.98,34.21,pi,()=>k.sign('Phone booths',0,2.54,.029,1.92,.293));
  }
}

export function workplace(k,plan) {
  const {outline,level} = plan, top = 6.38-level*rise;
  k.floors.flat(0,0,29.45,49.5,0,{top});
  const floor = level ? [...outline.slice(0,-1),[15.3,49.5],[15.3,43.3],[0,43.3],[0,28.4],[3.2,28.4],[3.2,14.1]] : outline;
  const openings = level ? [[[12.64,7.72],[14,7.72],[14,11.5],[12.64,11.5]]] : [];
  slab(k,floor,0,level?0xb6b8b7:0x81888b,true,openings);
  slab(k,outline,top,white);
  outline.forEach((v,i)=>{
    const q = outline[(i+1)%outline.length];
    k.floors.wall(v,q,-1,top);
    if (i<2 || i===outline.length-1) return;
    const dx = q[0]-v[0], dz = q[1]-v[1], w = Math.hypot(dx,dz);
    k.at(...v,Math.atan2(dz,dx),()=>{
      k.box(w/2,top/2,-.08,w+.12,top,.16,white);
      k.box(w/2,.081,.017,w,.162,.042,iron);
    });
  });
  glazing(k,level);
  outlook(k,level);
  loft(k,level);
  lamps(k,plan);
  stairs(k,level);
  if (!level) reception(k);
  worktops(k,plan);
  wallGarden(k,level);
  commons(k,level);
  return outline;
}
