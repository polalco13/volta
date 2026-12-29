import { flex } from './plan.js';

const pi = Math.PI, ink = 0x152727, gold = 0xffc33c, rust = 0x9e4935, metal = 0x202126;

const [front,left,width,depth] = flex.study.stage[0];
const centre = left+depth/2;
export const panel = {
  berta: { face: 'f04', x: front-.09, z: left-.24, y: 0, yaw: -2.82 },
  bernat: { face: 'bernat', x: front+1.15, z: centre-.96, y: .22, yaw: -2.01 },
  jordi: { face: 'jordi', x: front+1.15, z: centre+.96, y: .22, yaw: -1.13 },
};
export const mark = [front-.68, centre];

function microphone(k, x, y, z, height) {
  k.box(x,y+.025,z,.29,.05,.29,metal,'drum');
  k.box(x,y+height/2,z,.022,height,.022,metal,'drum');
  k.box(x,y+height,z,.061,.14,.061,metal,'drum');
  k.box(x,y+height-.028,z,.067,.022,.067,gold,'drum');
  k.box(x,y+height+.06,z,.083,.093,.083,0x303033,'pad');
}

export function liveSet(k) {
  k.box(front+width/2,.11,centre,width,.22,depth,0xad7547,'furniture');
  k.block(front+width/2,centre,width,depth,.27);
  k.box(front-.01,.15,centre,.024,.025,5,gold,'light');
  k.at(front+width-.12,centre,pi/2,()=>{
    k.box(0,1.92,0,5.08,3.54,.18,ink);
    k.block(0,0,5.08,.18,3.7);
    for (const side of [-1,1]) for (let i=0;i<8;i++) {
      k.box(side*(1.71+i*.11),1.92,.14,.063,3.54,.08,i===0?gold:0xc38a5b,i===0?'light':'box');
    }
    k.sign('itnig',0,2.77,.12,3,1.15,'#ffc334','#142927');
    k.sign('P O D C A S T',0,2.26,.13,1.78,.31,'#fff','#142927');
    k.sign('●  LIVE',0,3.43,.13,.87,.27,'#fff','#cf3036');
  });
  for (const {x,z,y,yaw} of [panel.bernat,panel.jordi]) k.at(x,z,yaw,()=>{
    k.shade(0,0,1.3,1.3);
    for (const side of [-1,1]) {
      for (const end of [-1,1]) k.box(.29*side,y+.18,end*.26,.052,.36,.052,metal);
      k.box(.35*side,y+.52,0,.115,.37,.74,rust,'pad');
    }
    k.box(0,y+.38,0,.72,.16,.71,0xbc593a,'pad');
    k.box(0,y+.72,.31,.8,.68,.17,rust,'pad');
    microphone(k,-.24,y,-.42,1.11);
  });
  k.box(front+.71,.78,centre,.55,.09,.55,0xd39861,'drum');
  k.box(front+.71,.49,centre,.085,.54,.085,metal,'drum');
  for (const side of [-1,1]) k.box(front+.71,.91,centre+side*.124,.092,.17,.092,0xffefda,'drum');
  microphone(k,front-.18,0,centre,1.4);
  k.block(front-.18,centre,.13,.13,1.59);
  k.block(panel.berta.x,panel.berta.z,.48,.41,1.76);
  k.at(panel.berta.x,panel.berta.z,panel.berta.yaw,()=>microphone(k,-.18,0,-.34,1.39));
  k.at(front-.05,centre,pi/2,()=>k.sign('FOUNDER   /   MIC',0,1.07,.125,.55,.11,'#172728','#ffc334'));
  for (const side of [-1,1]) k.box(mark[0],.014,mark[1]+side*.31,.31,.012,.05,gold,'light');
}
