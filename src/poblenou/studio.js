import * as T from 'three';
import { aloof } from '../land.js';
import { flex } from './plan.js';
import { timber } from './finishes.js';
import { ficus } from './ficus.js';

const pi = Math.PI, gold = 0xffc33c, metal = 0x232326, rubber = 0x101112, zinc = 0x93908a;
const [front,left,width,depth] = flex.study.stage[0];
const centre = left+depth/2;
export const panel = {
  berta: { face: 'madue', x: front-.24, z: left+.14, y: 0, yaw: -2.28 },
  bernat: { face: 'bernat', x: front+1.15, z: centre-.96, y: .22, yaw: -2.01 },
  jordi: { face: 'jordi', x: front+1.15, z: centre+.96, y: .22, yaw: -1.13 },
};
export const mark = [front-.68, centre];

function microphone(k,x,y,z,height,side=0) {
  const end = [x,height+y,z], pivot = [x+side*.52,y+height-.18,z-.13];
  const [u,v,w] = pivot;
  k.box(u,y+.016,w,.284,.032,.284,rubber,'drum');
  k.box(u,y+.043,w,.063,.078,.063,metal,'drum');
  k.rod([u,y,w],pivot,.021,metal);
  k.rod([u,v-.07,w],pivot,.037,rubber);
  k.rod([u+side*.22,v-.079,w-.055],end,.014,metal);
  k.rod([u+side*.164,v-.059,w-.041],[u+side*.228,v-.081,w-.057],.033,rubber);
  k.rod([x,y+height-.008,z],[x,y+height+.057,z+.126],.051,metal);
  k.rod([x,y+height+.036,z+.085],[x,y+height+.079,z+.172],.072,rubber);
  k.rod([x,y+height+.024,z+.062],[x,y+height+.029,z+.071],.055,zinc);
  let last = end;
  for (let j=1;j<=9;j++) {
    const t=j/9, next = [x+(u-x)*t-.046*Math.sin(pi*t),y+height-.18*t-.14*Math.sin(pi*t),z+(w-z)*t];
    k.rod(last,next,.005,rubber);
    last = next;
  }
  k.rod([u+.015,y,w],pivot,.006,rubber);
  if (side) k.rod([u,y+.006,w],[u,y+.006,.53],.009,rubber);
}

function armchair() {
  const vertices = [], faces = [];
  const contour = [[.293,.32],[.288,.53],[.288,.88],[.3,.96],[.334,1],[.39,.997],[.438,.939],[.444,.77],[.402,.38],[.364,.32]];
  for (let i=0;i<=36;i++) {
    const a=pi*(i/36-.5), side = Math.abs(Math.sin(a)), arm = Math.max(0,side-.82)/.18;
    for (const [r,y] of contour) {
      vertices.push(Math.sin(a)*r,.32+(y-.32)*(1-.47*side**3),Math.cos(a)*r-.34*arm);
      if (i===36) continue;
      const j=vertices.length/3-1, n=contour.length, b=(j+1)%n?j+1:j+1-n;
      faces.push(j,b,j+n,b,b+n,j+n);
    }
  }
  for (const offset of [0,36*contour.length]) for (let i=1;i<contour.length-1;i++) faces.push(offset,offset+i,offset+i+1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return {geometry,material:new T.MeshStandardMaterial({roughness:.96,side:T.DoubleSide})};
}

function seat(k,{x,z,y,yaw},side) {
  k.at(x,z,yaw,()=>{
    const fabric = 0xb4a995;
    for (const i of [-1,1]) for (const j of [-1,1]) k.rod([.286*i,y,j*.261],[.213*i,y+.334,j*.199],.043,0x714626);
    k.box(0,y+.306,0,.725,.155,.681,fabric,'pad');
    k.box(0,y+.406,-.043,.621,.113,.627,0xcac0ad,'pad');
    k.box(0,y,0,1,1,1,fabric,armchair);
    microphone(k,side*.098,y,-.374,1.095,side);
  });
}

function display(k) {
  k.at(front+.89,centre+3.33,pi/2-.24,()=>{
    k.shade(0,0,2.4,1.2);
    for (const s of [-1,1]) {
      k.box(.476*s,.104,0,.056,.061,.774,metal);
      k.box(.476*s,.992,0,.057,1.82,.074,metal);
      for (const end of [-1,1]) k.box(.476*s,.052,end*.326,.058,.099,.099,rubber,'drum',0,pi/2);
    }
    k.box(0,.35,0,1,.053,.051,metal);
    k.box(0,1.827,.067,2.03,1.155,.082,metal);
    k.block(0,0,2.03,.31,2.43);
    const map = new T.TextureLoader().load('./data/itnig/tertulia.webp');
    map.colorSpace = T.SRGBColorSpace;
    const screen = new T.Mesh(new T.PlaneGeometry(1.99,1.121),aloof(new T.MeshBasicMaterial({map})));
    screen.position.set(0,1.827,.11);
    screen.applyMatrix4(k.frame);
    k.root.add(screen);
  });
}

export function liveSet(k) {
  ficus(k);
  display(k);
  k.shade(front+width/2,centre,width*2.7,depth*1.73);
  for (let i=0;i<4;i++) timber(k,front+width/2,.095,centre+depth*(i-1.5)/4,width,.19,depth/4-.008);
  k.box(front+width/2,.206,centre,width+.012,.032,depth+.009,0x363533);
  k.block(front+width/2,centre,width,depth,.27);
  seat(k,panel.bernat,1);
  seat(k,panel.jordi,-1);
  k.at(front+.91,centre,0,()=>{
    k.box(0,.695,0,.624,.038,.624,0xb67e48,'drum');
    k.box(0,.46,0,.055,.48,.055,metal,'drum');
    k.box(0,.246,0,.394,.038,.394,metal,'drum');
    for (const s of [-1,1]) {
      k.box(0,.802,s*.131,.069,.175,.069,0x7d9d96,'drum');
      k.box(0,.783,s*.131,.071,.061,.071,0xf5ebdd,'drum');
      k.box(0,.908,s*.131,.032,.063,.032,0x8db0af,'drum');
      k.box(0,.947,s*.131,.038,.019,.038,0xdedbd5,'drum');
    }
  });
  k.at(front-.171,centre,pi/2,()=>{
    microphone(k,0,0,0,1.386);
    k.block(0,-.13,.14,.12,1.49);
    k.sign('FOUNDER   /   MIC',0,.854,-.107,.287,.068,'#172728','#ffc334');
  });
  k.block(panel.berta.x,panel.berta.z,.48,.41,1.76);
  k.at(panel.berta.x,panel.berta.z,panel.berta.yaw,()=>microphone(k,.157,0,-.322,1.359));
  for (const side of [-1,1]) k.box(mark[0],.014,mark[1]+side*.31,.31,.012,.05,gold,'light');
}
