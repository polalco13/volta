import * as T from 'three';
import { flex } from './plan.js';

function foliage() {
  const vertices = [], faces = [], colors = [], tint = new T.Color();
  for (let j=0;j<20;j++) {
    const offset = j*.009, angle = j*2.4, r = .14+.071*Math.sin(16*j);
    const point = (x,y,z) => vertices.push(x*Math.cos(angle)-z*Math.sin(angle),y+offset,x*Math.sin(angle)+z*Math.cos(angle));
    const n = vertices.length/3;
    point(.006,0,0);
    point(.47*r,.029,-.039);
    point(.51*r,.052,0);
    point(.47*r,.029,.039);
    point(r,-.024,0);
    faces.push(n,n+2,n+1,n,n+3,n+2,n+1,n+2,n+4,n+2,n+3,n+4);
    for (const value of [.3,.64,1,.75,.49]) tint.setScalar(value*(.7+.3*Math.cos(j))).toArray(colors,colors.length);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return {geometry, material:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48})};
}

export function pottedTree(k,x,z,height) {
  const r = height*.113;
  k.at(x,z,0,()=>{
    k.shade(0,0,r*5.5,r*5.5);
    k.box(0,r,0,r*1.94,r*2,r*1.94,0x985139,'drum');
    k.box(0,2*r,0,r*2.08,.065,r*2.08,0xb36e4d,'drum');
    k.box(0,2*r+.032,0,r*1.86,.02,r*1.86,0x392718,'drum');
    k.block(0,0,r*1.86,r*1.86,height);
    for (let i=0;i<5;i++) k.at(0,0,i*2.4,()=>{
      const y = height*(.68+i*.062), u = r*(1.55-i*.31);
      k.rod([0,r*2,0],[u,y,0],.028,0x684d34);
      for (let j=0;j<7;j++) {
        const t = j/6, size = (.82+.37*Math.sin(j*12+i))*height*.68;
        k.box(u+t*.065,y-r*1.38*t,(j%2?1:-1)*t*.158,size,size,size,[0x658449,0x3e6137,0x385430][(i+j)%3],foliage,i*.76+j,-.59*t);
      }
    });
  });
}

export function ficus(k) {
  const [[x,z,r]] = flex.fixed.trees;
  k.at(x,z,0,()=>{
    k.shade(0,0,4.7,4.7);
    k.box(0,.028,0,1.31,.056,1.31,0xa7a091,'drum');
    k.box(0,.057,0,1.23,.019,1.23,0x443528,'drum');
    k.block(0,0,.62,.62,2.4);
    k.rod([0,0,0],[.047,2.97,.052],.217,0x786045);
    for (let i=0;i<32;i++) {
      const a=i*2.4, radius=r*Math.sqrt(1-(i/32)**2)*(.73+.24*Math.cos(i*17));
      const y=2.11+i*.068+.2*Math.cos(i*7);
      k.at(0,0,a,()=>{
        const fork = [radius*.57,y-.4,0];
        k.rod([0,Math.min(2.81,y-.75),0],fork,.063,0x694e37);
        for (let j=0;j<6;j++) {
          const u = radius+.26*Math.cos(j*2.4), v = .37*Math.sin(j*2.4), top = y+.105*j;
          k.rod(fork,[u,top,v],.021,0x53432e);
          for (let s=0;s<3;s++) {
            const size = 1.06+.35*Math.cos(7*j+5*s);
            k.box(u+.14*Math.cos(s*2.4),top+s*.09,v+.17*Math.sin(s*2.4),size,size,size,[0x658047,0x436238,0x72933d,0x50703c][(i+j+s)%4],foliage,s*2.2,-.54+.43*j);
          }
        }
      });
    }
  });
}
