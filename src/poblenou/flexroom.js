import { flex } from './plan.js';
import { slab } from './architecture.js';
import { masonry, resin, timber } from './finishes.js';
import { couch, table } from './furniture.js';
import { pottedTree } from './ficus.js';

const pi = Math.PI, white = 0xfffcf6, black = 0x1b1b1a, zinc = 0xa39e94;
const h = 6.28, length = flex.outline[1][0];
const stoneAt = x => flex.outline[0][1]*(1-x/length);

function trusses(k) {
  slab(k,flex.outline,h,0xcac8c2);
  for (let x=2; x<length; x+=.24) {
    const left = stoneAt(x);
    k.box(x,h-.046,(left+11.7)/2,.035,.092,11.7-left,0xcccac4);
  }
  for (let x=2; x<length; x+=4.8) {
    const left = stoneAt(x), span = 11.72-left;
    for (const z of [7.03,10.89]) {
      k.box(x,6.17,z,4.7,.044,1.31,z<10?0xf9fcff:0xfff9e3,'light');
      for (const side of [-1,1]) k.box(x,6.09,z+side*.66,4.8,.14,.08,white);
      for (let j=-2;j<=2;j++) k.box(x+j*.96,6.11,z,.063,.078,1.32,white);
    }
    k.at(x,left,pi/2,()=>{
      k.box(span/2,4.99,0,span,.103,.118,white);
      k.box(span/2,6.05,0,span,.118,.123,white);
      for (let j=0;j<8;j++) {
        const step = span/8;
        k.box((j+.5)*step,5.52,0,Math.hypot(step,1.06),.078,.081,white,'box',0,(j%2?-1:1)*Math.atan2(1.06,step));
        if (j%2===0) k.box(j*step,5.52,0,.079,1.062,.081,white);
      }
    });
    for (const z of [left+.69,9.89]) k.at(x,z,z<9?-.154:0,()=>{
      for (const dx of [-1.57,1.57]) k.box(dx,4.62,0,.012,.82,.012,zinc);
      k.box(0,4.24,0,4.8,.055,.058,white);
      for (let i=-2;i<=2;i++) {
        const t = i*.21;
        k.box(i*.92,4.16,0,.052,.17,.052,white,'drum');
        k.box(i*.92+.08*t,4.026,0,.146,.232,.146,white,'drum',0,t);
        k.box(i*.92+.192*t,3.911+.081*t*t,0,.137,.018,.137,0xfff4d2,'light',0,t);
      }
    });
  }
  for (let x=1.2;x<length;x+=2.4) {
    k.box(x,4.97,8.52,2.388,.52,.85,0xe6e1d8);
    k.box(x,4.703,8.52,.62,.045,.67,zinc);
    for (let i=0;i<5;i++) k.box(x,4.672-i*.008,8.52,.539-i*.094,.017,.539-i*.094,i%2?0x504d4a:0xd9d8d0,'drum');
  }
  for (const x of [8.44,18.05,27.65,32.45]) {
    for (let j=0;j<14;j++) {
      const a = pi*j/13;
      k.at(x,8.91+j*.209,pi/2,()=>k.box(0,4.91-.33*Math.sin(a),0,.317,.194,.194,j%2?zinc:0xc2bdb2,'drum',0,pi/2-.37*Math.cos(a)));
    }
  }
  k.box(21.3,4.16,6.95,.062,1.91,.062,white);
  k.box(21.3,3.21,6.95,.442,.167,.567,white,'pad');
  k.box(21.53,3.21,6.84,.045,.123,.123,black,'drum',0,pi/2);
  for (let j=0;j<10;j++) k.box(21.08,3.21,6.79+j*.035,.013,.087,.015,0x5f615f);
}

function speaker(k,x) {
  k.box(x,2.92,.17,.404,.636,.332,black,'pad');
  for (const [y,d] of [[2.823,.27],[3.066,.136]]) k.at(x,.346,pi/2,()=>{
    k.box(0,y,0,.027,d,d,0x353639,'drum',0,pi/2);
    k.box(.016,y,0,.019,d*.79,d*.79,0x171719,'drum',0,pi/2);
  });
  k.box(x,3.93,.11,.015,1.45,.015,black);
}

function sideBar(k) {
  const [x,z,w,d] = flex.fixed.counters[0];
  k.at(x+w/2,z+d/2,pi,()=>{
    k.block(0,0,w,d,.94);
    k.box(0,.481,0,w,.913,d,0xd3ad86);
    k.box(0,.939,0,w+.047,.047,d+.04,0xf3d6af);
    for (let i=-2;i<=2;i++) {
      k.box(i*.79,.462,d/2,.779,.86,.036,i===0?zinc:0xe5c297);
      k.box(i*.79,.844,d/2+.033,.29,.035,.024,0x7d6854);
    }
    for (let i=0;i<28;i++) for (let j=0;j<4;j++) k.box(i*.15-2,1.035+j*.153,-.26,.146,.149,.046,0xe8dfce);
    k.box(1.47,.968,0,.682,.016,.43,0x948f86);
    k.box(1.47,1.09,-.203,.031,.28,.031,zinc,'drum');
    k.box(1.47,1.222,-.11,.037,.033,.2,zinc);
    k.box(1.47,1.193,-.013,.032,.066,.032,zinc,'drum');
    k.sign('Flexroom',0,2.21,-.19,2.4,.64,'#efb922',null);
    speaker(k,-3.69);
  });
}

function entrance(k) {
  k.at(6.7,0,pi/2,()=>{
    for (const z of [5.12,6.54,8.04,10.04,11.81]) k.box(z,2.35,0,.076,4.7,.114,white);
    for (const y of [2.78,4.62]) k.box(8.47,y,0,6.78,.09,.13,white);
    for (const [a,b] of [[5.12,8.04],[10.04,11.81]]) {
      k.block((a+b)/2,0,b-a,.08,4.6);
      k.box((a+b)/2,1.37,0,b-a,2.74,.026,0xb6cbca,'glass');
      k.box((a+b)/2,.057,0,b-a,.114,.104,white);
    }
    k.box(8.47,3.71,0,6.78,1.78,.025,0xb5c9ca,'glass');
    k.box(9.02,2.97,0,.48,.21,.17,0x175e4e);
    k.sign('SORTIDA',9.02,2.98,.09,.46,.184,'#fff','#185747');
    k.at(9.02,0,pi,()=>k.sign('SORTIDA',0,2.98,.09,.46,.184,'#fff','#185747'));
  });
  couch(k,8.56,5.52,pi-.154,2.42,0x875239,0xbf9779);
  k.box(8.72,.408,6.81,1.06,.048,.61,0xe4c49e,'pad');
  for (const x of [8.31,9.13]) for (const z of [6.61,7.01]) k.box(x,.195,z,.034,.39,.034,zinc);
  k.block(8.72,6.81,1.06,.61,.43);
  pottedTree(k,7.46,10.96,2.13);
}

function booth(k,x,z,yaw,w,d) {
  k.at(x,z,yaw,()=>{
    for (const s of [-1,1]) {
      timber(k,s*w/2,1.43,-d/2,.129,2.86,d);
      k.block(s*w/2,-d/2,.129,d,2.86);
      timber(k,s*(w/2-.081),1.43,.04,.173,2.86,.125);
    }
    timber(k,0,1.43,-d,w,2.86,.12);
    timber(k,0,2.78,0,w,.246,.18);
    k.box(0,2.79,-d/2,w,.115,d,0x987552);
    k.block(0,-d,w,.12,2.86);
    for (let i=0;i<22;i++) {
      const u = -w/2+.18+i*(w-1.42)/22;
      k.box(u,1.348,0,(w-1.42)/22,2.66,.018,0xa69b8c,'glass');
      k.box(u,1.348,.01,.018,2.66,.034,i%2?0x918b82:0xc1b8aa);
    }
    k.block(-.55,0,w-1.1,.032,2.71);
    k.shade(0,-d/2,w*1.7,d*2.7);
    table(k,[-.54,-d/2-.34,1.08,.68],'meeting');
  });
}

export function warehouse(k) {
  const {outline} = flex;
  k.floors?.flat(0,0,length,14.4,0,{top:h});
  resin(k,outline);
  for (const i of [0,1,2,3,5]) {
    const [x,z] = outline[i], [u,v] = outline[i+1], w = Math.hypot(u-x,v-z);
    k.floors?.wall([x,z],[u,v],-1,h);
    k.at(x,z,Math.atan2(v-z,u-x),()=>{
      k.box(w/2,h/2,-.08,w+.017,h,.16,0xece9df);
      if (i===0) {
        masonry(k,w,h);
        k.box(w/2,3.71,.19,w,.127,.127,white,'drum',0,pi/2);
        for (let x=.8;x<w;x+=4.8) {
          k.box(x,h/2,.095,.31,h,.154,0xc7b49d);
          for (let j=0;j<55;j++) k.box(x,j*.11,.174,.307,.009,.009,0x928572);
        }
        speaker(k,21.88);
        for (const x of [10.26,20.05,27.93]) k.box(x,1.89,.216,.127,3.78,.127,white,'drum');
      }
    });
  }
  trusses(k);
  sideBar(k);
}

export function lounge(k) {
  entrance(k);
  booth(k,29.52,3.42,pi/2,3.88,3.12);
  booth(k,30.3,8.86,pi-.26,3.7,2.21);
  for (const [x,height] of [[11.1,1.19],[12.32,1.6],[18.88,1.03],[22.21,1.64],[23.25,1.22],[25.6,1.5]]) pottedTree(k,x,stoneAt(x)+.43,height);
}
