import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Actor } from '../play/interview/actors.js';
import { face } from '../people/face.js';
import { aloof } from '../land.js';
import { panel } from './studio.js';

function curls() {
  const locks = [], tint = new T.Color(), honey = new T.Color(0xd59b63);
  for (const side of [-1,1]) for (let i=0; i<124; i++) {
    const layer = (i%11)/10, back = Math.floor(i/11)/11, phase = i*2.39+side;
    const x = .069+layer*.033, z = -.032+back*.18+.009*Math.cos(phase), crown = .099+.023*layer;
    const points = [new T.Vector3(.012,crown-.016,z*.79),new T.Vector3(side*(.035+.013*Math.sin(phase)),crown+.007*Math.cos(phase),z),new T.Vector3(side*x*.78,crown*.68,z+.012*Math.sin(phase))];
    const length = .274+.059*Math.sin(phase)+.082*layer;
    for (let j=0;j<=32;j++) {
      const p = j/32, wave = phase+p*(22+14*Math.sin(i)+12*layer), fall = Math.max(0,p-.29);
      points.push(new T.Vector3(side*(x+.007*Math.sin(wave)+fall*.065),.035-length*p,z+.009*Math.cos(wave)-fall*(back<.42?.19:-.028)));
    }
    const lock = new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.0014+(.5+.5*Math.cos(phase))*.0028,4,false);
    const pos = lock.attributes.position, colors = new Float32Array(pos.count*3);
    for (let j=0;j<pos.count;j++) {
      const tip = Math.max(0,-pos.getY(j)/length);
      tint.setHex([0x654028,0x8b562b,0x4d3023,0x95623c,0x553321][i%5]).lerp(honey,tip*(.4+.46*layer)).toArray(colors,j*3);
    }
    lock.setAttribute('color',new T.BufferAttribute(colors,3));
    locks.push(lock);
  }
  return new T.Mesh(mergeGeometries(locks),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
}

async function presenter(h) {
  const image = await fetch('./data/heads/itnig-presenter.webp');
  if (image.ok) {
    h.pic.color.image = await createImageBitmap(await image.blob(),{colorSpaceConversion:'none'});
    h.pic.color.needsUpdate = true;
  }
  h.parts.hair.visible = false;
  h.parts.skin.material.uniforms.uDye.value.set(.49,.01);
  h.skull.add(curls());
  const body = h.parts.body.material;
  const canvas = document.createElement('canvas'), picture = body.map.image;
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext('2d');
  context.drawImage(picture,0,0);
  const cloth = context.getImageData(0,0,canvas.width,canvas.height), rgba = cloth.data;
  for (let i=0;i<rgba.length;i+=4) {
    if (rgba[i]>137 && rgba[i+1]<rgba[i]*.87 && rgba[i+2]<rgba[i+1]) continue;
    const blue = rgba[i]*.42;
    rgba[i] = blue*.43;
    rgba[i+1] = blue*.58;
    rgba[i+2] = blue;
  }
  context.putImageData(cloth,0,0);
  body.map.image = canvas;
  body.map.needsUpdate = true;
}

export async function makeActor(role,renderer) {
  const {face:id,x,z,y,yaw} = panel[role], standing = role==='berta';
  const actor = await Actor.load(id,{face,seed:standing?14:role==='bernat'?8:27,mood:role==='bernat'?'dry, quick':'warm, quick'});
  try {
    if (standing) await presenter(actor.person.h);
    actor.root.traverse(o=>{ if (o.isMesh) aloof(o.material); });
    actor.person.paint(renderer);
    actor.place(x,z,yaw*180/Math.PI,standing?0:.46,0);
    actor.root.position.y = y;
    actor.do('rest');
    actor.settle(.8);
    return actor;
  } catch (error) {
    actor.dispose();
    throw error;
  }
}
