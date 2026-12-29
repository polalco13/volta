import * as T from 'three';
import { aloof } from '../land.js';
import { chair, couch, plant } from './furniture.js';

const pi = Math.PI, black = 0x242729, yellow = 0xffd433, maple = 0xd69558, cream = 0xf3ecd9;

function panel(k,x,y,z,w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round(1024*h/w);
  paint(canvas.getContext('2d'),canvas.width,canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w,h),aloof(new T.MeshStandardMaterial({map})));
  mesh.position.set(x,y,z);
  mesh.applyMatrix4(k.frame);
  k.root.add(mesh);
}

function chipboard(g,w,h) {
  g.fillStyle = '#b78354';
  g.fillRect(0,0,w,h);
  for (let i=1;i<=18000;i++) {
    g.save();
    g.translate((i*71.71)%w,(i*53.173)%h);
    g.rotate(Math.sin(i*238)*pi);
    g.fillStyle = ['#8c57356b','#d6996b9c','#ffe1a595','#ac7954ce','#ffdc9cca'][i%5];
    g.beginPath();
    g.moveTo(-14,-3);
    g.lineTo(7,-i%7);
    g.lineTo(14+i%17,2);
    g.lineTo(-i%13,3+i%6);
    g.fill();
    g.restore();
  }
}

function mural(g,w,h) {
  g.fillStyle = '#fffdf8';
  g.fillRect(0,0,w,h);
  g.strokeStyle = '#c99f57';
  g.lineWidth = 2.4;
  const r = w/14;
  for (let i=0;i<8;i++) for (let j=0;j<3;j++) {
    const x = i*r*2, y = j*r*2;
    g.beginPath();
    g.arc(x,y,r,0,pi*2);
    g.moveTo(x,y-r);
    g.lineTo(x+r,y-r);
    g.lineTo(x+r,y+r);
    if ((i+j)%3===1) g.lineTo(x-r,y+r);
    g.stroke();
  }
}

function sideTable(k,x,z,r,h) {
  k.shade(x,z,r*3.4,r*3.4);
  k.box(x,h*.48,z,r,h*.94,r,0xdfb57e,'drum');
  k.box(x,h-.04,z,2*r,.084,r*2,0xf1cfa0,'drum');
  k.block(x,z,r*1.6,r*1.6,h);
}

function desk(k) {
  k.at(8.86,10.76,pi,()=>{
    k.shade(0,0,5.6,1.66);
    k.box(0,.54,0,3.47,1.08,.64,0xa96a3d,'furniture');
    panel(k,0,.54,.322,3.34,.954,chipboard);
    k.sign('itnig spaces',0,.56,.331,1.08,.25,'#ffffff',null);
    for (const x of [-1.72,1.72]) k.box(x,.55,0,.084,1.1,.71,yellow);
    for (const y of [.052,1.062]) k.box(0,y,0,3.53,.1,.713,yellow);
    k.block(0,0,3.51,.7,1.12);
    k.box(-.67,1.12,-.14,.28,.022,.2,black);
    k.box(-.67,1.25,-.14,.043,.27,.048,black);
    k.box(-.67,1.39,-.14,.58,.34,.044,black,'pad');
    k.box(-.67,1.38,-.114,.042,.044,.009,0xc0c2c1,'drum');
    k.box(.96,1.13,.08,.56,.033,.24,black);
    k.box(.96,1.33,.08,.049,.4,.046,black);
    k.box(.96,1.56,.087,1.12,.64,.06,black,'pad');
    k.sign('●  LIVE',.96,1.74,.12,.52,.157,'#fff','#ce2735');
    k.sign('itnig podcast',.96,1.555,.12,1.04,.214,'#ffffff','#182324');
    k.sign('Garage   /   100',.96,1.36,.121,1,.138,'#101516','#ffd43a');
    for (let i=0;i<5;i++) k.box(-1.35,1.115+i*.014,.067,.25,.013,.21,i%2?0x36726d:cream,'box',i*.047);
  });
  k.block(9.12,11.46,.46,.53,1.8);
}

export function reception(k) {
  desk(k);
  k.at(10.03,12.1,pi,()=>{
    k.box(0,3.18,0,9.95,6.36,.17,cream);
    panel(k,.6,4.7,.095,8.7,3.23,mural);
    for (let i=0;i<16;i++) {
      const x = (i-7.5)*.615;
      k.box(x,1.56,.108,.613,3.12,.092,[maple,0xd19355,0xd29459][i%3]);
    }
    k.box(-2.39,2.13,.166,5.21,.077,.079,0x775131,'box',0,.52);
    k.box(-2.39,2.15,.17,5.21,.041,.093,0xe5cc98,'box',0,.52);
    k.box(-.43,3.19,.166,1.16,6.38,.38,cream);
    k.box(.09,3.34,.26,.086,.14,.12,black,'drum');
    k.box(1.86,3.11,.58,4.58,.5,1.03,maple);
    k.box(1.86,2.865,.59,4.58,.04,1.04,0x754421);
    k.block(0,0,9.95,.28,3.35);
  });
  k.box(6.76,1.49,11.23,.043,2.98,1.62,0x454947);
  for (let i=0;i<15;i++) {
    k.box(6.76,1.5,10.47+i*.109,.135,3,.055,0xc2c3bc);
    k.box(6.81,1.5,10.476+i*.109,.05,3,.014,0xf2eee3);
  }
  k.block(6.76,11.23,.14,1.62,3);
  k.box(11.55,1.6,7.82,1.9,3.2,2.04,cream);
  k.block(11.55,7.82,1.9,2.04,3.2);
  for (let i=0;i<10;i++) k.box(10.58,1.59,6.9+i*.2,.062,3.18,.196,0xe1b077);
  k.at(10.53,7.82,pi/2,()=>{
    k.box(0,1.82,.024,1.45,.85,.063,black);
    k.sign('itnig',0,1.95,.06,1.34,.46,'#fff','#1b2b2b');
    k.sign('P1    /    Offices   ←',0,1.625,.06,1.34,.21,'#ffd651','#1b2b2b');
  });
  couch(k,12.3,11.24,0,2.63,0x155955,0x579086);
  sideTable(k,11.31,10.25,.31,.43);
  sideTable(k,11.91,10.35,.22,.31);
  k.at(8.3,5.86,pi*.75,()=>{
    for (const side of [-1,1]) {
      const x = side*2.85;
      chair(k,x-.69,-.68,-.57,0x3e555b,false);
      chair(k,x+.69,-.68,.57,0x53646d,false);
      sideTable(k,x,-.89,.274,.51);
    }
    for (const x of [-6.4,-3.6,.33,3.66,6.15,9.4]) {
      k.box(x,6.11,-1.26,.105,.42,.105,0xe9e6d9,'drum');
      k.box(x,5.896,-1.26,.082,.026,.082,0xfff0cc,'light');
    }
    for (const x of [-1.53,1.54]) {
      k.box(x,4.81,-3.24,.015,2.98,.015,black);
      k.box(x,3.31,-3.24,.192,.25,.192,black,'drum');
      k.box(x,3.18,-3.24,.157,.02,.157,0xffecb2,'light');
    }
  });
  plant(k,3.22,11.7,2.3);
  plant(k,12.1,4.35,1.87);
}
