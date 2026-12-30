import * as T from 'three';
import { aloof } from '../land.js';
import { couch, plant } from '../poblenou/furniture.js';
import { motorCourt } from './court.js';
import { winnings } from './winnings.js';

const stone = 0xead6b2, white = 0xfff6df, oak = 0x985025, iron = 0x202e30, warm = 0xffd793;

function pavilion(k, x, y, z, width, bays) {
  const step = width/bays;
  k.box(x,y+1.93,z-5.15,width,3.87,.35,0x56372f);
  k.box(x,y+3.99,z-3,width+.52,.42,11,white);
  k.box(x,y+3.737,z-2.95,width+.19,.09,10.38,oak);
  k.box(x,y+3.66,z+1.99,width-.3,.036,.055,warm,'light');
  k.box(x,y+3.63,z+.08,width,.22,.21,iron);
  k.box(x,y+.105,z+.08,width,.21,.21,iron);
  for (const s of [-1,1]) k.box(x+s*(width/2-.13),y+1.9,z-2.35,.27,3.8,8.37,stone);
  for (let i=0;i<bays;i++) {
    const a = x+(i+.5)*step-width/2, fins = i%6===0 || i===bays-1;
    k.box(a,y+1.89,z-.37,step,3.75,.12,fins?iron:[0x224757,0x426575,0x335463,0x21404a][i%4]);
    if (fins) {
      for (let j=0;j<12;j++) k.box(a+(j-5.5)*step/12,y+1.91,z+.11,.12,3.66,.35,j%3===0?0xb87443:oak,'box',.25);
    } else {
      for (const v of [-1,0,1]) k.box(a+step*v*.5,y+1.89,z,.062,3.61,.12,iron);
      k.box(a,y+1.9,z+.016,step-.07,3.44,.034,0x87d8f6,'glass');
      k.box(a-.33*step,y+1.89,z-.15,.38,3.36,.1,i%3===1?0xbba888:0x56737a);
      k.box(a,y+3.45,z-.13,step-.18,.032,.02,warm,'light');
      k.box(a,y+1.33,z-.11,step,.043,.1,iron);
    }
  }
  if (y>0) {
    k.box(x,y+.55,z+2.25,width,1.1,.051,0x5bc3ef,'glass');
    k.box(x,y+1.1,z+2.25,width,.055,.085,iron);
    for (let i=0;i<=bays;i++) k.box(x-width/2+step*i,y+.54,z+2.25,.04,1.1,.06,iron);
  }
}

function residence(k) {
  pavilion(k,0,0,-.8,39,12);
  pavilion(k,-1.62,4.2,-1.4,35,11);
  pavilion(k,2.1,8.4,-3.96,24,8);
  k.box(0,4.5,-8.25,39,9,10,stone);
  k.box(2.1,10.31,-8.78,24,4.3,9.13,white);
  k.box(11,7.63,-6.11,4.88,15.26,12.42,stone);
  k.box(11,7.65,.21,2.85,13.4,.33,iron);
  for (let i=0;i<11;i++) k.box(9.71+i*.258,7.65,.54,.105,13.4,.4,oak);
  for (const x of [-18.65,-9.41,7.07,18.65]) {
    k.box(x,1.84,.85,.39,3.68,.67,stone);
    k.box(x,1.84,1.195,.044,3.52,.045,warm,'light');
    k.block(x,.85,.42,.7,3.7);
  }
  for (const x of [-14,-6,5.4,13.5]) plant(k,x,.95,2.5);
  k.box(-2,3.79,1.9,11.44,.27,3.22,iron);
  for (let i=0;i<36;i++) k.box(-7.48+i*.314,3.621,1.9,.13,.099,3.22,oak);
  for (const x of [-7.49,3.5]) {
    k.box(x,1.8,3.29,.19,3.6,.19,iron);
    k.block(x,3.29,.2,.2,3.6);
  }
  k.sign('2037',11,1.76,.774,2.38,.84,'#fff5cf','#1a292b');
}

function pool(k,time) {
  const surface = aloof(new T.MeshBasicMaterial({color:0xffffff}));
  surface.onBeforeCompile = shader=>{
    shader.uniforms.seconds = time;
    shader.fragmentShader = 'uniform float seconds;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
      vec2 p = vUv * vec2(17.,10.);
      float t = seconds*.84;
      float ripple = sin(17.*p.y+sin(p.x*3.+t)+t)+.6*sin(27.*p.y-6.*p.x-t);
      vec2 q = p+vec2(.042,.073)*ripple;
      float edge = min(min(p.x,17.-p.x),min(p.y,10.-p.y));
      float caustic = abs(sin(5.*q.x+t+cos(4.*q.y-t)) + sin(5.2*q.y+sin(7.*q.x+t)));
      vec2 tile = smoothstep(vec2(.963),vec2(1.),fract(q*5.));
      vec3 blue = mix(vec3(.026,.245,.37),vec3(.028,.69,.76),smoothstep(.0,2.8,edge));
      diffuseColor.rgb = blue*(.91+.084*ripple)+.098*(tile.x+tile.y)+vec3(.38,.6,.51)*pow(1.-clamp(caustic,0.,1.),9.)+.52*pow(abs(ripple/1.6),10.);
    `);
  };
  surface.defines.USE_UV = 1;
  const water = new T.Mesh(new T.PlaneGeometry(17,10).rotateX(-Math.PI/2),surface);
  water.position.set(0,.012,14);
  k.root.add(water);
  k.block(0,14,17,10,.88);
  for (const s of [-1,1]) {
    k.box(0,.017,14+5.19*s,17.74,.092,.38,white);
    k.box(8.69*s,.017,14,.38,.092,10,white);
    k.box(5.64+s*.34,.368,19,.052,.77,.052,iron,'drum');
    k.box(5.64+s*.34,.725,18.69,.06,.064,.66,iron,'pad');
    k.box(5.64+s*.34,.36,18.39,.052,.76,.052,iron,'drum');
  }
}

function palm(k,x,z,h) {
  k.shade(x,z,3.3,3.3);
  k.block(x,z,.46,.46,h);
  k.box(x,h*.5,z,.38,h,.38,0x725336,'drum');
  for (let i=0;i<14;i++) {
    k.box(x,(i+.5)*h/14,z,.42,.115,.42,0x946d4b,'drum');
    k.at(x,z,i*2.4,()=>{
      const a = .35+.46*Math.cos(i*1.14), color = [0x367157,0x47692d,0x7d963b][i%3];
      for (let j=0;j<5;j++) {
        const v = (j+.5)*.51;
        k.box(v,h+v*(a-.27*v),0,.87,.098,.71-.098*j,color,'leaf',0,a-.54*v);
      }
    });
  }
}

function grounds(k) {
  k.box(0,-.22,12,46,.42,31,0xcbbb9e);
  for (let i=0;i<23;i++) k.box(-22+i*2,-.032,12,1.983,.063,31,i%4===0?0xd7c8ac:0xe1d1b6);
  for (let i=0;i<16;i++) k.box(0,0,2*i,46,.002,.014,0xa69b88);
  for (const s of [-1,1]) {
    k.box(22.7*s,1.14,12,.54,2.29,30,0x2a5536,'pad');
    k.box(s*12.32,.56,26,21.28,1.12,.54,stone);
    k.box(s*12.32,1.17,26,21.28,.071,.63,white);
    for (let i=0;i<23;i++) {
      const x = s*(26+6*Math.cos(i*6.05)), h = 3+7*Math.abs(Math.sin(i*28.62));
      k.box(x,h*.53,i*2-15,4,h,4,0x284c35,'leaf');
    }
    for (const z of [1,8,18,24]) palm(k,s*(z===8?20.84:18.41),z,6+Math.sin(z)*1.6);
    palm(k,s*9.75,20.56,6.59);
    k.box(s*1.61,1.55,26,.36,3.1,.4,iron);
  }
  k.box(0,3.14,26,3.61,.2,.47,iron);
  k.at(0,26,Math.PI,()=>k.sign('←   PEDRALBES',0,2.72,.1,2.85,.56,'#ffecbb','#183130'));
  for (let i=0;i<84;i++) {
    const a = i*2.4, r = 65+i%9*4, h = 18+7*Math.sin(i*.39)+4*Math.cos(a*2);
    k.box(r*Math.cos(a),-3,r*Math.sin(a),49,h,41,i%3===0?0x789888:0x658778,'leaf');
  }
  for (const z of [10.26,13.25,16.23]) {
    k.box(12.52,.172,z,3.31,.27,1.46,oak,'pad');
    k.box(12.27,.356,z,2.87,.17,1.4,white,'pad');
    k.box(13.71,.685,z,1.16,.19,1.4,white,'pad',0,.54);
    k.block(12.62,z,3.46,1.46,.92);
    k.shade(12.62,z,5.7,2.85);
  }
}

function terrace(k) {
  couch(k,0,4.42,Math.PI,3.16,0xf5ebd6,0xb86a38);
  k.box(0,.22,5.95,2.15,.42,.86,0x794329,'pad');
  k.box(0,.457,5.95,2.34,.079,.97,0x312c29,'pad');
  k.shade(0,5.95,3.99,1.62);
  k.block(0,5.95,2.33,.96,.58);
  winnings(k);
}

export function villa(k,time) {
  const border = [[-22,-.58],[22,-.58],[22,25.79],[-22,25.79]];
  k.floors.flat(-22,-.58,22,25.79,0);
  border.forEach((p,i)=>k.floors.wall(p,border[(i+1)%4],0,4));
  grounds(k);
  residence(k);
  pool(k,time);
  motorCourt(k);
  terrace(k);
  return border;
}
