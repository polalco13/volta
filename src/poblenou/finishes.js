import * as T from 'three';
import { aloof } from '../land.js';

function surface(name,span,roughness) {
  const map = new T.TextureLoader().load(`./data/itnig/${name}.webp`);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
  map.repeat.set(1/span,1/span);
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({map,roughness});
}

export function resin(k,polygon) {
  const shape = new T.Shape(polygon.map(([x,z])=>new T.Vector2(x,-z)));
  const geometry = new T.ShapeGeometry(shape).rotateX(-Math.PI/2);
  const material = surface('resin',6,.35);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const g = canvas.getContext('2d');
  g.scale(25.6,25.6);
  g.fillStyle = '#b6b6b6';
  g.fillRect(0,0,40,15);
  for (const [x,z,r] of [[1,9,6],[9,9,4],[17,7,5],[26,7,6],[31,6,3]]) {
    const light = g.createRadialGradient(x,z,0,x,z,r);
    light.addColorStop(0,'#ffffff');
    light.addColorStop(1,'#ffffff00');
    g.fillStyle = light;
    g.fillRect(x-r,z-r,r*2,r*2);
  }
  g.shadowColor = '#2c180eaa';
  g.shadowBlur = 21;
  g.strokeStyle = '#2c180e77';
  g.lineWidth = .16;
  g.beginPath();
  for (const p of polygon.slice(0,5)) g.lineTo(...p);
  g.stroke();
  const uv = geometry.attributes.uv.clone();
  for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/40,1+uv.getY(i)/15);
  geometry.setAttribute('uv1',uv);
  material.aoMap = new T.CanvasTexture(canvas);
  material.aoMap.channel = 1;
  const mesh = new T.Mesh(geometry,aloof(material));
  mesh.receiveShadow = true;
  mesh.applyMatrix4(k.frame);
  k.root.add(mesh);
}

function boards() {
  const geometry = new T.BoxGeometry();
  const {uv} = geometry.attributes;
  for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*3.2,uv.getY(i)*3);
  return {geometry, material:surface('osb',3,.73),shadow:false};
}

export function timber(k,x,y,z,w,h,d) {
  k.box(x,y,z,w,h,d,0xfffcf6,boards);
}

export function masonry(k,length,height) {
  const geometry = new T.PlaneGeometry(length,height,120,18);
  const {position,uv} = geometry.attributes, colors = [];
  for (let i=0;i<position.count;i++) {
    const u = uv.getX(i), v = uv.getY(i), x = u*length;
    uv.setXY(i,x,v*height);
    position.setZ(i,.014*Math.sin(i*76)+.006*Math.sin(i*5));
    const pier = Math.abs((x+1.6)%4.8-2.4);
    const light = (.82+.18*Math.cos(1.31*x-2.5))*(1-.46*Math.exp(-pier*3)-.46*Math.exp(-v*22)-.48*Math.exp((v-1)*11));
    colors.push(light,light,light);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const material = surface('masonry',5.7,.98);
  material.vertexColors = true;
  material.bumpMap = material.map;
  material.bumpScale = .019;
  const wall = new T.Mesh(geometry,aloof(material));
  wall.position.set(length/2,height/2,.027);
  wall.applyMatrix4(k.frame);
  wall.receiveShadow = true;
  k.root.add(wall);
}
