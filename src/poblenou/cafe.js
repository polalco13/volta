import * as T from 'three';
import { aloof } from '../land.js';
import { cafe } from './plan.js';
import { couch, espresso, plant, table } from './furniture.js';

const wood = 0xc98a49, milk = 0xfff7e6, ink = 0x242526, brass = 0xdfb363;
const [left, back, width, radius] = cafe.study.counters[0];
const right = left + width, front = back + radius;

function bar(k) {
  const a = left + radius, b = right - radius;
  const rim = new T.Shape();
  rim.moveTo(left, back);
  rim.absarc(a, back, radius, Math.PI, Math.PI/2, true);
  rim.lineTo(b, front);
  rim.absarc(b, back, radius, Math.PI/2, 0, true);
  rim.lineTo(right-.92, back);
  rim.absarc(b, back, radius-.92, 0, Math.PI/2, false);
  rim.lineTo(a, front-.92);
  rim.absarc(a, back, radius-.92, Math.PI/2, Math.PI, false);
  rim.closePath();
  const top = new T.ExtrudeGeometry(rim, { depth: .065, bevelSize: .013, bevelThickness: .009, bevelSegments: 2 }).rotateX(Math.PI/2);
  const grain = document.createElement('canvas');
  grain.width = grain.height = 256;
  const g = grain.getContext('2d');
  g.fillStyle = '#d99956';
  g.fillRect(0,0,256,256);
  for (let i=0; i<960; i++) {
    g.fillStyle = i%2 ? '#71330d20' : '#ffe99838';
    g.fillRect(i*71%256-48,Math.floor(i*76.38)%256,20+i%103,1);
  }
  const map = new T.CanvasTexture(grain);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(.52,.9);
  map.anisotropy = 4;
  const mesh = new T.Mesh(top, aloof(new T.MeshStandardMaterial({ map, roughness: .36 })));
  mesh.position.y = 1.095;
  mesh.applyMatrix4(k.frame);
  mesh.receiveShadow = true;
  k.root.add(mesh);
  const edge = rim.curves.slice(0,3);
  for (const curve of edge) {
    const count = Math.ceil(curve.getLength()/.49);
    for (let i=0; i<count; i++) {
      const p = curve.getPointAt((i+.5)/count), v = curve.getTangentAt((i+.5)/count);
      k.at(p.x, p.y, v.angle(), () => {
        const w = curve.getLength()/count;
        k.box(0,.53,-.42,w+.01,1,.69,0x6a7075);
        k.box(0,.055,-.42,w,.11,.5,ink);
        k.box(0,1.003,-.059,w+.005,.031,.04,0xffe6ad,'light');
        for (let j=0; j<7; j++) {
          const x=(j-3)*w/7;
          k.box(x,.533,-.082,w/8.5,.926,.092,0xc0c7ca,'drum');
          k.box(x-.011,.538,-.038,.014,.923,.006,0xe3e9ee);
        }
        k.block(0, -.43, w, .88, 1.1);
      });
    }
  }
  k.shade((left+right)/2,front-.45,width*1.22,2.4);
  k.block(11,1.15,width,.65,1.05);
  for (let i=0; i<92; i++) k.box(left-.4+i*.102,1.94,.07,.07,3.88,.085,0xd3b58a);
  k.box(11,.51,.49,9.3,1.02,.71,0xab845e);
  k.box(11,1.06,.5,9.38,.08,.8,milk);
  k.block(11,.49,9.3,.8,1.1);
  for (const y of [1.73,2.33]) {
    k.box(11.9,y,.26,6.6,.062,.36,wood);
    for (let j=0; j<22; j++) {
      const x=8.94+j*.28, c=[milk,0xed8767,0x305b50,0xe2af63][Math.floor(j/3)%4];
      k.box(x,y+.195,.285,.213,.325,.115,c,'pad');
      k.box(x,y+.194,.344,.157,.088,.008,ink);
      k.box(x,y+.36,.288,.21,.035,.092,c);
    }
  }
}

function pastries(k) {
  for (let i=0; i<3; i++) {
    const x = 10.37+i*.67, z = front-.37;
    k.box(x,1.118,z,.65,.028,.4,0x5b4636);
    for (let j=0; j<6; j++) {
      const u = x+(j%3-1)*.201, v = z+(j<3?-.089:.089);
      if (i===0) {
        for (let n=-2; n<=2; n++) k.box(u+n*.031,1.163,v+n*n*.012,.065,.09-Math.abs(n)*.014,.103,Math.abs(n)%2?0xd08939:0xefad52,'pad',n*.29);
      } else if (i===1) {
        k.box(u,1.182,v,.156,.095,.134,0x5a2c1c,'pad');
        for (let n=-1; n<=1; n++) k.box(u+n*.048,1.232,v,.052,.045,.055,0xffe6af,'leaf');
      } else {
        k.box(u,1.157,v,.15,.051,.15,0xc3894b,'drum');
        for (let n=0; n<5; n++) k.box(u+.047*Math.sin(n*2.7),1.182,v+.045*Math.cos(n*2.7),.02,.012,.02,0x482519,'drum');
      }
    }
    k.box(x,1.265,z-.13,.15,.085,.014,milk);
    k.box(x,1.28,z-.12,.093,.017,.007,ink);
  }
  k.box(11.04,1.24,front-.37,2.09,.284,.5,0xc7eeff,'glass');
  for (const s of [-1,1]) {
    k.box(11.04,1.382,front-.37+s*.25,2.09,.012,.015,0xd4e2e5);
    k.box(11.04+s*1.044,1.24,front-.12,.015,.284,.015,0xd4e2e5);
  }
}

function signs(k, h) {
  const x = 11.6;
  for (const side of [-1,1]) k.box(x+side*.65,(h+3.12)/2,4.35,.014,h-3.12,.014,ink);
  k.box(x,2.78,4.35,1.76,.75,.062,ink);
  for (const yaw of [0,Math.PI]) k.at(x,4.35,yaw,()=>k.sign('itnig',0,2.78,.033,1.76,.75,'#ffffff','#15171c'));
  k.at(8.06,3.3,-.25,()=>{
    for (const side of [-1,1]) k.box(side*1.08,(h+2.55)/2,0,.013,h-2.55,.013,ink);
    k.box(0,2.27,0,2.64,.62,.082,0xdcae72);
    k.box(0,2.27,.045,2.54,.535,.019,0x492413);
    k.sign('SYRA COFFEE',-.253,2.27,.058,1.978,.473,'#3b1b10','#f4c888');
    k.box(1,2.27,.058,.452,.473,.015,0xf4c888,'light');
    k.box(1,2.385,.072,.237,.043,.012,ink);
    k.box(1,2.431,.072,.177,.045,.012,ink);
    for (const side of [-1,1]) k.box(1+side*.075,2.257,.072,.032,.217,.012,ink,'box',0,-side*.113);
    k.box(1,2.151,.072,.14,.026,.012,ink);
    k.box(1,2.265,.072,.05,.08,.013,ink,'leaf',0,-.45);
  });
}

function lights(k,h) {
  for (let i=0; i<17; i++) {
    const angle = Math.PI*(i+.5)/17, x=11-5.73*Math.cos(angle), z=1.07+4.82*Math.sin(angle);
    const y = h-.82-(i%3)*.1;
    k.box(x,(h+y)/2,z,.012,h-y,.012,0x706459);
    k.box(x,y,z,.105,.48,.105,milk,'drum');
    k.box(x,y-.205,z,.107,.079,.107,0xfff8d7,'drum');
    k.box(x,y-.24,z,.095,.01,.095,0xfff6d4,'light');
  }
  for (const z of [1.18,7.85]) {
    const start = z<2 ? 6.35 : 1;
    k.box((19+start)/2,h-.045,z,19-start,.047,.051,milk);
    for (let j=z<2?4:0; j<11; j++) {
      const x=1.18+j*1.73;
      k.box(x,h-.16,z,.11,.21,.11,milk,'drum',0,.28);
      k.box(x+.03,h-.264,z,.1,.015,.1,0xffedc1,'light');
    }
  }
}

export function furnishCafe(k,h) {
  bar(k);
  signs(k,h);
  lights(k,h);
  espresso(k,9.23,4.19);
  k.box(9.23,1.411,4.444,.727,.219,.035,ink);
  k.box(9.23,1.421,4.467,.61,.081,.017,0x64625d);
  for (let i=0; i<4; i++) {
    const x=8.96+i*.18;
    for (let j=0; j<9; j++) k.box(x,1.63+j*.03,4.26,.141,.077,.141,j<6?milk:0xda4b37,'drum');
  }
  for (const x of [8.44,8.68]) {
    k.box(x,1.24,3.89,.205,.28,.211,ink,'pad');
    k.box(x,1.501,3.89,.183,.263,.183,0x66371f,'drum');
    k.box(x,1.64,3.89,.209,.045,.209,ink,'drum');
  }
  pastries(k);
  k.box(12.89,1.19,4.25,.06,.22,.07,ink);
  k.box(12.89,1.36,4.25,.42,.265,.054,ink,'pad');
  k.box(12.89,1.36,4.278,.38,.225,.01,0x254751,'light');
  for (let i=0; i<4; i++) {
    const x=13.45+.22*i, z=4.16-.07*i;
    k.box(x,1.166,z,.104,.139,.104,0xd6ac78,'drum');
    k.box(x,1.24,z,.114,.028,.114,milk,'drum');
  }
  const s = cafe.study;
  for (const r of s.tables) table(k,r,'dining',brass);
  table(k,s.counters[1],'counter',wood);
  s.sofas.forEach(([x,z,w,d])=>couch(k,x+w/2,z+d/2,w<d?-Math.PI/2:Math.PI,Math.max(w,d),0xb87951,0xe7be71));
  for (const [x,z,height] of [[4.67,3.55,2.13],[1,9.92,2.21],[4.63,10.22,1.7],[7,10.15,1.28],[6,3.65,2.32],[15.85,1.22,2.4],[19,9.43,1.87]]) plant(k,x,z,height);
  for (const [x,z] of [[17.94,4.1],[2.65,8.85],[8.93,8.85],[17.86,7.12],[15.84,10.34]]) {
    k.box(x,.804,z,.42,.025,.285,0x888d90);
    k.box(x,.945,z-.14,.42,.289,.019,0x545e65);
    k.box(x,.945,z-.127,.37,.242,.008,0x91bac1,'light');
  }
}
