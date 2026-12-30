import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const colours = [0xffce14,0xf6f1e7,0xb7a58d,0xfad121,0xd7c8b3,0xfcf9f0,0xffcf18];

function strut(from,to,foot,top) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), axis = b.clone().sub(a);
  const geometry = new T.CylinderGeometry(top,foot,axis.length(),8);
  const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  return geometry.applyQuaternion(rotation).translate(...a.lerp(b,.5)).toNonIndexed();
}

function shell(perforated) {
  const parts = [];
  const seat = new RoundedBoxGeometry(.45,.034,.43,1,.016);
  const p = seat.attributes.position;
  for (let i=0;i<p.count;i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i,p.getY(i)+.441+.38*x*x-.018*Math.exp(-((z+.215)**2)/.0015));
  }
  parts.push(seat);
  for (const s of [-1,1]) {
    parts.push(strut([s*.212,.006,-.206],[s*.188,.437,-.154],.012,.022));
    parts.push(strut([s*.214,.006,.234],[s*.187,.448,.135],.012,.023));
    if (!perforated) parts.push(strut([s*.187,.427,.135],[s*.197,.718,.19],.023,.018));
  }
  const h = perforated ? .395 : .138;
  const back = new RoundedBoxGeometry(.438,h,.025,2,.012);
  const { position, uv, normal } = back.attributes;
  for (let i=0;i<position.count;i++) {
    const x = position.getX(i), y = position.getY(i), t = x/.219, v = y/h+.5;
    const curve = Math.max(0,Math.abs(t)-.8)**2;
    position.setXYZ(i,x,.839+y-h/2-.022*t*t-.64*curve*(v-.5),position.getZ(i)+.254+y*.19-.057*t*t-(perforated?.055*(1-v)**6:0));
    normal.setX(i,normal.getX(i)+.52*t*normal.getZ(i));
    normal.setY(i,normal.getY(i)-.19*normal.getZ(i));
    uv.setXY(i,t*.5+.5,v);
  }
  parts.push(back);
  const material = new T.MeshStandardMaterial({roughness:.43});
  if (perforated) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0,0,512,512);
    g.globalCompositeOperation = 'destination-out';
    for (let i=0;i<29;i++) for (let j=0;j<25;j++) {
      g.beginPath();
      g.arc(32+i*16,40+j*18,5.1,0,2*Math.PI);
      g.fill();
    }
    material.map = new T.CanvasTexture(canvas);
    material.map.anisotropy = 4;
    material.alphaTest = .44;
    for (const part of parts.slice(0,-1)) part.attributes.uv.array.fill(0);
  }
  return {geometry:mergeGeometries(parts),material};
}

const openBack = () => shell(false);
const meshBack = () => shell(true);

export function stackChair(k,x,z,yaw) {
  const [u,v] = k.point(x,z), n = Math.abs(Math.round(u*57+v*93))%colours.length;
  k.at(x,z,yaw+.038*Math.cos(u*32+v*19),()=>{
    k.shade(0,0,.98,.92);
    k.box(0,0,0,1,1,1,colours[n],n===1 || n===2 || n===5 ? meshBack : openBack);
    k.block(0,.03,.4,.39,.84);
    k.seat(0,0,.46,'chair');
  });
}
