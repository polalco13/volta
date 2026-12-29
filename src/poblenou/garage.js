import { aisle, flex } from './plan.js';
import { shell } from './architecture.js';
import { chair } from './furniture.js';
import { liveSet } from './studio.js';

const pi = Math.PI, gold = 0xffc333, zinc = 0x616361, cream = 0xeee9dd, height = 5.7;
const [,left,,right] = flex.study.entry[0];
const span = right-left, mid = (left+right)/2;

function shutter(k) {
  const top = 4.38;
  for (const [a,b] of [[flex.outline[0][1],left],[right,flex.outline.at(-1)[1]]]) {
    k.box(.19,2.77,(a+b)/2,.4,7.36,b-a,0x948e83);
    for (let j=1; j<=6; j++) k.box(-.017,j*.89,(a+b)/2,.018,.017,b-a,0x736e67);
    k.floors?.wall([0,a],[0,b]);
  }
  k.floors?.wall([0,left],[0,right],-1,top,{edge:true});
  k.box(.19,5.42,mid,.4,2.08,span,0x948e83);
  k.box(.025,6.46,mid,.48,.092,8.35,0x716d67);
  k.box(.09,-.137,mid,.47,.29,span,zinc);
  for (const s of [-1,1]) {
    const z = mid+s*span/2;
    k.box(.18,top/2,z,.33,top,.131,gold);
    k.box(.355,top/2,z,.058,top,.077,zinc);
    k.box(1.69,top-.12,z,4.7,.1,.086,zinc);
    for (const x of [.46,2.02,3.8]) k.box(x,5,z,.055,1.42,.065,zinc);
  }
  for (let i=0; i<17; i++) {
    const x = -.69+i*.262;
    k.box(x,4.22,mid,.258,.115,span-.04,i%3 ? 0xf6bd32 : 0xe7a828);
    for (const s of [-1,1]) k.box(x,4.15,mid+s*2.7,.06,.025,.13,zinc);
  }
  k.box(-.8,4.26,mid,.105,.27,span+.08,gold);
  k.box(-.857,4.2,mid,.018,.038,span,0x493d32);
  k.at(-.035,mid,pi/2,()=>{
    k.sign('itnig',-1.91,5.29,0,1.62,.76,'#ffffff',null);
    k.sign('podcast',-.1,5.29,0,2.1,.71,'#ffffff',null);
    k.sign('●  LIVE',1.74,5.28,.01,1.12,.42,'#fff','#c52432');
  });
  k.at(.42,right-.03,pi/2,()=>k.sign('100',.45,2.38,.49,.43,.27,'#272e2e','#fff6e3'));
}

function terrace(k) {
  for (const side of [-1,1]) {
    const z = side<0 ? 6.63 : 12.51;
    k.box(1.55,1.055,z,1.91,.083,.46,0xbb7740,'furniture');
    k.block(1.55,z,1.91,.46,1.1);
    for (const x of [.72,2.38]) {
      for (const t of [-1,1]) k.box(x,.51,z+t*.15,.038,1.02,.038,cream);
      k.box(x,.32,z,.04,.046,.33,cream);
    }
    for (const x of [.91,1.55,2.19]) {
      const a = z-side*.47;
      k.box(x,.74,a,.373,.056,.373,cream,'drum');
      for (const s of [-1,1]) {
        for (const t of [-1,1]) k.box(x+t*.129,.37,a+s*.14,.021,.735,.021,cream,'drum',0,t*.117);
        k.box(x,.24,a+s*.14,.316,.025,.026,cream);
        k.box(x+s*.15,.24,a,.026,.025,.28,cream);
      }
      k.block(x,a,.36,.36,.77);
      k.at(x,a,side<0 ? 0 : pi,()=>k.seat(0,0,.766,'stool'));
    }
    k.box(1.18,1.16,z,.1,.143,.1,cream,'drum');
    k.box(1.18,1.234,z,.09,.006,.09,0x633320,'drum');
  }
  for (const x of [3.15,5.84,8.53]) {
    for (let i=0; i<16; i++) {
      const z=6.14+i*.36, y=4.03-.54*Math.sin(i*pi/16);
      k.at(x,z,pi/2,()=>k.box(0,y,0,.373,.02,.02,0x352c20,'box',0,-.29*Math.cos(i*pi/16)));
      if (i%2) {
        k.box(x,y-.07,z,.067,.135,.067,0x362b26,'drum');
        k.box(x,y-.19,z,.114,.146,.114,0xffdb91,'light');
      }
    }
    for (const z of [6.14,11.9]) k.box(x,4.85,z,.021,1.7,.021,0x352c20);
  }
}

function connection(k) {
  const [[end,z],[start]] = flex.outline.slice(4);
  const a = 2.92, b = 5.67, centre = (a+b)/2;
  k.box((start+end)/2,4.74,z,end-start,1.92,.17,cream);
  for (const [l,r] of [[start,a],[b,end]]) {
    k.floors?.wall([l,z],[r,z]);
    k.box((l+r)/2,1.9,z,r-l,3.8,.028,0xa0b9bd,'glass');
    const n = Math.ceil((r-l)/1.45);
    for (let i=0;i<=n;i++) k.box(l+i*(r-l)/n,1.9,z,.066,3.8,.12,cream);
    for (const y of [.08,2.64,3.77]) k.box((l+r)/2,y,z,r-l,.095,.13,cream);
  }
  for (const x of [a,b]) k.box(x,1.88,z,.116,3.76,.18,gold);
  k.box(centre,3.26,z,b-a,1.08,.16,0x202c2b);
  k.sign('●  LIVE    /    itnig podcast',centre,3.26,z+.086,b-a,.56,'#ffcb41','#202c2b');
  k.at(centre,z,pi,()=>k.sign('itnig café    /    SYRA',0,3.26,.086,b-a,.56,'#fff6df','#202c2b'));
}

export function garageRoom(k) {
  shell(k,flex,height);
  shutter(k);
  connection(k);
  for (const [x,z] of flex.study.seats) chair(k,x,z,aisle.yaw,gold,false);
  for (const seat of k.seats) seat.spectator = true;
  liveSet(k);
  terrace(k);
}
