import * as T from 'three';
import { aloof } from '../land.js';
import { cafe } from './plan.js';
import { stackChair } from './chairs.js';
import { couch, espresso, table } from './furniture.js';
import { pottedTree } from './ficus.js';

const wood = 0xc98a49, zinc = 0xc3bdb5, milk = 0xfff7e6, ink = 0x242526, brass = 0xdfb363;
const [left, back, width, radius] = cafe.study.counters[0];
const right = left + width, front = back + radius;

function fluting() {
  const geometry = new T.CylinderGeometry(.5,.5,1,16);
  const colors = [], {normal} = geometry.attributes;
  for (let i=0;i<normal.count;i++) {
    const x = normal.getX(i), value = .6+.35*Math.exp(-((x+.38)**2)*7)+.096*x;
    colors.push(value,value,value);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return {geometry, material:new T.MeshStandardMaterial({roughness:.27,metalness:.31,vertexColors:true}),shadow:false};
}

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
          k.box(x,.533,-.082,w/7,.926,.092,0xedeff2,fluting);
        }
        k.block(0, -.43, w, .88, 1.1);
      });
    }
  }
  k.shade((left+right)/2,front-.45,width*1.22,2.4);
  k.block(11,1.15,width,.65,1.05);
  k.box(11,1.92,.025,9.37,3.84,.086,0x806344);
  for (let i=0; i<92; i++) k.box(left-.4+i*.102,1.94,.093,.069,3.88,.085,0xc0a37d);
  k.box(11,.51,.49,9.3,1.02,.71,0xab845e);
  k.box(11,1.06,.5,9.38,.08,.8,milk);
  k.block(11,.49,9.3,.8,1.1);
  for (const y of [1.61,2.13]) {
    k.box(9.26,y,.26,3.32,.062,.36,wood);
    for (let j=0; j<11; j++) {
      const x=7.91+j*.261, c=[milk,0xbb5538,0x305b50,0xe2af63][Math.floor(j/3)];
      k.box(x,y+.185,.285,.213,.315,.115,c,'pad');
      k.box(x,y+.194,.344,.118,.123,.008,0xe0c095);
      k.box(x,y+.213,.349,.089,.012,.008,ink);
      k.box(x,y+.36,.288,.211,.035,.092,c);
    }
  }
  for (const x of [12,14.31]) {
    k.box(x,1.93,.167,1.645,3.35,.072,0xd6c6b3);
    k.box(x,1.78,.208,1.46,3.45,.036,0xe4d9c8);
    k.box(x+.55,1.16,.234,.152,.036,.053,ink);
  }
  k.box(14.31,2.23,.243,1.17,1.14,.074,ink);
  k.sign('SYRA COFFEE',14.31,2.617,.284,1,.257,'#ffe7b0','#232221');
  for (let i=0;i<6;i++) k.box(14.23,2.38-i*.109,.284,.73-(i%3)*.07,.023,.01,0xd1bb99);
  for (const x of [8.14,8.29,8.44,8.59]) {
    k.box(x,1.277,3.51,.127,.352,.127,zinc,'drum');
    k.box(x,1.46,3.51,.137,.025,.137,ink,'drum');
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
  const cap = new T.CylinderGeometry(.276,.276,2.09,24,1,false,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2);
  const cover = new T.Mesh(cap,aloof(new T.MeshStandardMaterial({color:0xc2dedc,transparent:true,opacity:.158,roughness:.08,side:T.DoubleSide,depthWrite:false})));
  cover.position.set(11.04,1.112,front-.37);
  cover.applyMatrix4(k.frame);
  k.root.add(cover);
  for (const s of [-1,1]) {
    k.box(11.04,1.121,front-.37+s*.269,2.09,.019,.012,zinc);
    k.box(11.04,1.379,front-.37+s*.061,2.09,.005,.012,0xf6ecd7);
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
    for (let j=0; j<17; j++) {
      const y = 1.63+j*.019;
      k.box(x,y,4.26,.115,.076,.115,0xe0503e,'drum');
      k.box(x,y-.031,4.26,.123,.009,.123,0xffdac7,'drum');
    }
  }
  for (const x of [8.44,8.68]) {
    k.box(x,1.24,3.89,.205,.28,.211,ink,'pad');
    k.box(x,1.501,3.89,.183,.263,.183,0x66371f,'drum');
    k.box(x,1.64,3.89,.209,.045,.209,ink,'drum');
  }
  pastries(k);
  k.box(12.89,1.19,4.25,.06,.22,.07,ink);
  k.box(12.89,1.36,4.25,.42,.265,.054,ink,'pad');
  k.sign('Order here',12.89,1.36,4.28,.384,.23,'#fff','#173631');
  k.box(12.33,1.11,4.756,.212,.009,.191,0xb87943,'drum');
  for (let i=0; i<4; i++) {
    const x=13.45+.22*i, z=4.16-.07*i;
    k.box(x,1.166,z,.104,.139,.104,0xd6ac78,'drum');
    k.box(x,1.24,z,.114,.028,.114,milk,'drum');
  }
  const s = cafe.study;
  for (const r of s.tables) table(k,r,'dining',brass,stackChair);
  table(k,s.counters[1],'counter',wood,stackChair);
  s.sofas.forEach(([x,z,w,d])=>couch(k,x+w/2,z+d/2,w<d?-Math.PI/2:Math.PI,Math.max(w,d),0xb87951,0xe7be71));
  for (const [x,z,height] of [[4.67,3.55,2.13],[1,9.92,2.21],[4.63,10.22,1.7],[7,10.15,1.28],[6,3.65,2.32],[15.85,1.22,2.4],[19.42,9.43,1.87]]) pottedTree(k,x,z,height);
  for (const [x,z] of [[17.94,4.1],[2.65,8.85],[8.93,8.85],[17.86,7.12],[15.84,10.34]]) {
    k.box(x,.804,z,.42,.025,.285,0x888d90);
    k.box(x,.945,z-.14,.42,.289,.019,0x545e65);
    k.box(x,.945,z-.127,.37,.242,.008,0x91bac1,'light');
  }
}
