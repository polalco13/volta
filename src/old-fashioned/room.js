import { Kit } from '../poblenou/kit.js';
import { Floors } from '../transit/floor.js';
import { doorway } from './entrance.js';
import { chrome, ebony, gold, lacquer, turned } from './cellar.js';
import { candle, counter, stool } from './counter.js';
import { photoWall, sconce, shell, tileWall, tufted } from './surfaces.js';

export { CocktailBar } from './service.js';

const pi = Math.PI;
const pedestal = turned([[0,0],[.5,0],[.49,.033],[.13,.061],[.08,.1],[.08,.88],[.28,1]],.7,.3);

function booth(k) {
  k.box(0,.222,.35,1.94,.39,.66,ebony);
  k.box(0,.439,.385,1.94,.122,.646,0xa00f15,'pad');
  k.box(0,.876,.141,1.95,.876,.181,0xffeeee,tufted);
  k.box(0,1.33,.142,1.98,.061,.19,0x6a090d,'pad');
  for (let j=1;j<4;j++) for (let i=0;i<4;i++) {
    k.box(-.975+(i+(j%2)*.5)*.4875,.438+j*.219,.233,.027,.014,.027,0x570709,'drum',pi/2,pi/2);
  }
  for (const s of [-1,1]) {
    k.box(.977*s,.625,.36,.078,.405,.725,0x820c12,'pad');
    k.at(s*.46,.445,pi,()=>k.seat(0,0,.49,'banquette'));
  }
  k.block(0,.141,1.98,.181,1.35);
  k.block(0,.474,1.98,.487,.5);
  k.shade(0,1.085,1.34,1.15);
  k.box(0,.002,1.085,.432,.714,.432,0x302725,pedestal);
  k.box(0,.731,1.085,.768,.041,.768,gold,chrome);
  k.box(0,.752,1.085,.76,.024,.76,0xe6d7c6,'drum');
  k.block(0,1.085,.646,.646,.77);
  candle(k,.153,.764,1.044);
  k.box(-.097,.771,1.087,.182,.014,.254,0x34211a,lacquer,.14);
  k.box(-.097,.78,1.087,.138,.005,.203,0xc3a372,'box',.14);
  k.box(-.097,.784,1.087,.133,.005,.198,0x211c1a,'box',.14);
  k.box(-.097,.789,1.087,.052,.006,.052,gold,chrome);
}

function stairs(k) {
  for (let i=0;i<13;i++) {
    const h = (i+1)*.198, z = -3.49-i*.249;
    k.box(-4.04,h/2,z,1.07,h,.25,0x9c7658);
    k.box(-4.04,h,z,1.08,.043,.269,ebony,lacquer);
    if (i<9) k.box(-3.546,h+.406,z,.035,.812,.035,ebony);
  }
  k.rod([-3.546,1.01,-3.49],[-3.546,2.652,-5.56],.061,ebony);
  k.block(-4.031,-5.011,1.112,3.266,2.6);
}

function light(stage,floors) {
  stage.sky.color.setHex(0xffdfb9);
  stage.sky.groundColor.setHex(0x9c5946);
  stage.sky.intensity = .115;
  stage.sun.intensity = .125;
  const lights = [
    [-2.27,2.02,-4.195,3.56,0xffca85,3.8],[-.09,2.02,-5.43,1.96,0xffd396,3.45],
    [-1.56,2.25,-5.694,4.6,0xffb351,4.7],[2.28,2.233,-6.18,3.25,0xffae49,4.3],
    [2.91,2.126,-2.62,4.15,0xffbd66,5.3],[-3.86,2.15,-1.7,3.4,0xffad59,5.6],
  ];
  stage.lamps.forEach((lamp,i)=>{
    if (!lights[i]) { lamp.intensity = 0; return; }
    const [x,y,z,power,color,range] = lights[i], [u,v] = floors.out(x,z);
    lamp.position.set(u,floors.fy+y,v);
    lamp.color.setHex(color);
    lamp.intensity = power;
    lamp.distance = range;
  });
}

export function buildRoom(door,y) {
  const {id,x,z,yaw,name} = door, floors = new Floors({x,y,z,yaw}), k = new Kit(floors);
  const gallery = photoWall(k);
  const border = [[-4.58,-6.68],[3.56,-6.68],[3.56,0],[-4.58,0]];
  floors.flat(-4.58,-6.68,3.56,0,0,{top:2.64,sound:'wood'});
  floors.block(-4.58,-6.68,3.56,0,0,2.64);
  shell(k,-.51,-3.34,8.14,6.68,2.64);
  k.at(0,-6.68,0,()=>{
    tileWall(k,-.51,8.14);
    k.at(1.29,0,0,()=>gallery(2.25));
    k.box(1.91,1.022,.172,3.31,.063,.331,ebony,lacquer);
    for (let i=0;i<6;i++) k.rod([.52+i*.557,.746,.049],[.52+i*.557,.996,.295],.022,ebony);
    k.block(1.92,.166,3.22,.334,1.06);
    for (const x of [1.01,1.772,2.535]) stool(k,x,.675);
    for (const x of [1.364,2.919]) candle(k,x,1.054,.211);
  });
  k.at(3.56,-6.68,pi/2,()=>{
    tileWall(k,3.34,6.68);
    gallery(2.044);
    for (const x of [2.85,5.36]) {
      k.at(x,0,0,()=>booth(k));
      k.sign(x<4?'BOURBON':'RYE',x,1.969,.046,.68,.349,'#d7c59f','#261c16');
      for (const s of [-1,1]) {
        k.box(x+s*.36,1.969,.051,.035,.42,.04,gold);
        k.box(x,1.969+s*.195,.051,.75,.03,.04,gold);
      }
    }
    sconce(k,4.11,2.156);
  });
  k.at(-4.58,0,-pi/2,()=>{
    tileWall(k,3.34,6.68);
    k.at(1.532,0,0,()=>booth(k));
    k.at(.24,.006,0,()=>gallery(2.631));
  });
  k.at(0,0,pi,()=>{
    tileWall(k,.51,8.14);
    doorway(k,false);
    k.at(1.84,.01,0,()=>gallery(2.49));
    sconce(k,-2.48,2.11);
  });
  stairs(k);
  counter(k);
  const root = k.finish();
  root.name = name;
  root.position.set(x,y,z);
  root.rotation.y = -yaw;
  root.updateMatrixWorld();
  return {id,plan:{name},border,root,floors,seats:k.seats,doors:[[0,0,0,'street','Carrer de Santa Teresa',-.352]],light,environment:.027,zoom:15};
}
