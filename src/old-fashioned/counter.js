import * as T from 'three';
import { cellar, chrome, crystal, ebony, glow, gold, hoop, lacquer, polished, steel, turned } from './cellar.js';

const pi = Math.PI;
const cushion = turned([[0,0],[.44,0],[.49,.18],[.5,.51],[.48,.78],[.42,.96],[.32,1],[0,1]],.03,.37);
const tin = turned([[0,0],[.36,0],[.47,.72],[.48,.75],[.45,.82],[.24,.92],[.24,1],[0,1]],.82,.21);
const jigger = turned([[0,0],[.5,0],[.14,.41],[.45,1],[.39,1],[.11,.42]],.86,.19);
const bowl = turned([[0,0],[.2,0],[.4,.46],[.5,1],[.44,1],[.22,.21]],.18,.12);
const leg = ()=>{
  const path = new T.CatmullRomCurve3([[.176,.015],[.172,.28],[.117,.51],[.108,.67]].map(([x,y])=>new T.Vector3(x,y,0)));
  return {geometry:new T.TubeGeometry(path,12,.011,8,false),material:polished()};
};

export function stool(k,x,z) {
  k.shade(x,z,.69,.65);
  for (let n=0;n<4;n++) {
    const angle = pi*(.25+n*.5);
    k.box(x,0,z,1,1,1,steel,leg,angle);
    k.box(x+.176*Math.cos(angle),.013,z+.176*Math.sin(angle),.028,.025,.028,ebony,'drum');
  }
  k.box(x,.256,z,.378,.99,.378,steel,hoop);
  k.box(x,.673,z,.336,.067,.336,steel,chrome);
  for (const y of [.643,.671,.698]) k.box(x,y,z,.339,.74,.339,steel,hoop);
  k.box(x,.705,z,.374,.083,.374,0xc41c1b,cushion);
  k.box(x,.724,z,.364,.33,.364,0x821619,hoop);
  k.block(x,z,.255,.255,.78);
  k.seat(x,z,.788,'red stool');
}

export function candle(k,x,y,z) {
  k.box(x,y+.008,z,.086,.016,.086,gold,chrome);
  k.box(x,y+.071,z,.079,.12,.079,0xffcb72,'drum');
  k.box(x,y+.068,z,.081,.108,.081,0xffc15b,'light');
  k.box(x,y+.136,z,.018,.036,.018,0xffaf47,glow);
}

function stem(k,x,y,z) {
  k.box(x,y+.002,z,.067,.004,.067,steel,chrome);
  k.box(x,y+.047,z,.006,.09,.006,steel,chrome);
  k.box(x,y+.09,z,.092,.064,.092,0xb6aba3,bowl);
}

function shelves(k,stock,w,levels) {
  k.box(0,1.66,.025,w,1.8,.048,0x39322a,lacquer);
  for (const s of [-1,1]) k.box(s*w/2,1.74,.139,.047,1.79,.27,ebony,lacquer);
  for (const [j,y] of levels.entries()) {
    k.box(0,y-.025,.159,w,.05,.309,ebony,lacquer);
    k.box(0,y-.008,.317,w,.008,.01,gold,lacquer);
    k.box(0,y+.016,.092,w,.023,.02,0xffb452,'light');
    for (const s of [-1,1]) k.rod([s*w*.335,y-.19,.06],[s*w*.335,y-.04,.25],.023,ebony);
    stock.row(0,y,.147,w-.08,j===levels.length-1);
  }
}

function barSide(k,stock,length,seats) {
  const x = length/2;
  k.box(x,.5,-.35,length,.968,.514,0x211916,lacquer);
  k.box(x,.066,-.33,length,.105,.542,0x503829,lacquer);
  k.box(x,1.037,-.32,length,.092,.64,0x221b18,lacquer);
  k.box(x,1.065,.001,length,.007,.012,gold,lacquer);
  k.box(x,.978,-.052,length,.033,.081,0x0f1011);
  k.box(x,1.087,-.506,length-.19,.009,.165,0x50433c,lacquer);
  for (let i=0;i<8;i++) k.box(x,1.093,-.57+i*.018,length-.2,.004,.007,steel,lacquer);
  k.box(x,2.139,-.143,length,.09,.286,0x1d1919,lacquer);
  k.box(x,2.593,-.143,length,.084,.286,0x1d1919,lacquer);
  k.box(x,2.368,-.021,length,.366,.01,0xccb28a,'glass');
  k.box(x,2.544,-.17,length,.016,.068,0xffd185,'light');
  stock.row(x,2.184,-.172,length-.17,true);
  for (let j=0;j<seats;j++) {
    const u = length*(j+.5)/seats;
    if (j%2===0 || j===seats-1) {
      k.box(u,2.086,-.15,.152,.025,.152,gold,chrome);
      k.box(u,2.073,-.15,.131,.015,.131,0xffde9c,glow);
    }
    k.rod([u,.91,-.089],[u,.858,-.038],.014,gold);
    k.rod([u,.858,-.038],[u,.903,-.01],.014,gold);
    stool(k,u,.36);
  }
}

export function counter(k) {
  const stock = cellar(k);
  k.block(-1.62,-5.375,3.72,2.59,1.08);
  k.at(-1.62,-6.66,0,()=>shelves(k,stock,3.68,[1.055,1.45,1.865]));
  k.at(-3.48,-5.54,-pi/2,()=>shelves(k,stock,1.54,[.69,1.135,1.58,2.025]));
  k.at(.755,-6.66,0,()=>shelves(k,stock,1.01,[1.15,1.635]));
  k.box(-1.62,2.269,-6.5,3.68,.041,.311,ebony,lacquer);
  k.box(-1.62,2.244,-6.385,3.54,.012,.043,0xffd790,'light');
  k.sign('B O U R B O N     &     R Y E',-1.62,2.407,-6.45,1.67,.151,'#edc68d','#171412');
  k.box(-1.62,.516,-6.33,3.72,1.032,.67,ebony);
  k.box(-1.62,1.03,-6.33,3.72,.04,.67,ebony,lacquer);
  k.at(-3.48,-4.08,0,()=>barSide(k,stock,3.72,4));
  k.at(.24,-4.72,-pi/2,()=>barSide(k,stock,1.93,3));
  for (const y of [2.139,2.593]) k.box(.097,y,-4.543,.286,.09,.354,ebony,lacquer);
  k.at(.24,-4.367,-pi/2,()=>stock.row(.176,2.184,-.17,.35,true));
  for (const x of [-3.401,.152]) k.box(x,1.84,-4.165,.119,1.51,.121,0x191615,lacquer);
  for (let i=0;i<8;i++) {
    const x = -3.27+i*.125;
    k.box(x,2.091,-4.36,.097,.012,.097,steel,chrome);
    k.box(x,2.04,-4.36,.007,.105,.007,steel,chrome);
    k.box(x,1.99,-4.36,.093,.069,.093,0xd1b889,bowl,0,pi);
    k.box(x,1.921,-4.36,.092,.28,.092,steel,hoop);
  }
  for (let i=0;i<3;i++) {
    k.box(-3.09+i*.099,1.083,-4.36,.102,.187+i*.027,.102,i===1?gold:steel,tin);
    k.box(-2.78+i*.076,1.083,-4.32,.066,.096+i*.013,.066,steel,jigger);
  }
  for (let j=0;j<2;j++) {
    k.box(-1.31+j*.21,1.1,-4.383,.19,.032,.24,ebony,lacquer);
    for (let i=0;i<4;i++) stock.bottle(-1.35+j*.21+i%2*.079,1.117,-4.43+Math.floor(i/2)*.098,[9,8,2,6,3,7,5,0][4*j+i],.52+.08*(i%3));
  }
  for (let i=0;i<4;i++) stem(k,-.854+i*.12,1.083,-4.53);
  for (let i=0;i<3;i++) k.box(-.154,1.083,-6.264+i*.108,.105,.205+i*.01,.105,steel,tin);
  k.box(-.31,1.13,-4.315,.17,.093,.13,0xa10f09,'pad');
  for (let i=0;i<6;i++) k.box(-.31,1.185+i*.003,-4.315,.132,.003,.111,0xf5dfb1,'box',.08*i);
  k.box(-.1,1.15,-4.65,.107,.132,.107,gold,chrome);
  for (let i=0;i<14;i++) k.box(-.1+.03*Math.sin(i),1.25,-4.65+.03*Math.cos(i),.006,.189+.025*Math.cos(i),.006,steel,chrome,0,.125*Math.sin(i));
  for (let i=0;i<5;i++) {
    stem(k,-2.62+.12*i,1.05,-6.097);
    k.box(-1.14+i*.089,1.115,-6.074,.081,.13,.081,0xf4ead8,crystal);
  }
  candle(k,-3.246,1.083,-4.246);
  candle(k,.101,1.083,-4.36);
  stock.finish();
}
