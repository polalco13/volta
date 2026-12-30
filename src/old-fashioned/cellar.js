import * as T from 'three';
import { aloof } from '../land.js';

export const steel = 0xffe6c1, gold = 0xe7a350, ebony = 0x221b19;
export const polished = () => new T.MeshStandardMaterial({metalness:.97,roughness:.086});
export const chrome = () => ({geometry:new T.CylinderGeometry(.5,.5,1,20),material:polished(),shadow:false});
export const lacquer = () => ({geometry:new T.BoxGeometry(),material:new T.MeshStandardMaterial({roughness:.134,metalness:.24}),shadow:false});
export const hoop = () => ({geometry:new T.TorusGeometry(.5,.022,6,40).rotateX(Math.PI/2),material:polished(),shadow:false});
export const crystal = () => ({geometry:new T.CylinderGeometry(.5,.45,1,24,1,true), material:new T.MeshStandardMaterial({transparent:true,opacity:.32,roughness:.085,depthWrite:false,side:T.DoubleSide}),shadow:false});
export const glow = () => ({geometry:new T.SphereGeometry(.5,16,12),material:new T.MeshBasicMaterial({color:new T.Color(5,3.8,2.4)}),shadow:false});

export function turned(profile,metalness=.28,roughness=.103) {
  return ()=>({
    geometry:new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),
    material:new T.MeshStandardMaterial({metalness,roughness}),shadow:false,
  });
}

const shapes = [
  turned([[0,0],[.44,0],[.5,.04],[.5,.62],[.47,.68],[.19,.74],[.16,.94]]),
  turned([[0,0],[.4,0],[.48,.06],[.5,.57],[.43,.68],[.24,.75],[.18,.79],[.14,.91]]),
  turned([[0,0],[.42,0],[.47,.03],[.5,.48],[.49,.58],[.39,.66],[.22,.69],[.2,.92]]),
  turned([[0,0],[.37,0],[.42,.03],[.49,.57],[.49,.64],[.44,.69],[.23,.73],[.19,.92]]),
  turned([[0,0],[.45,0],[.5,.06],[.5,.49],[.44,.56],[.23,.65],[.14,.72],[.13,.91]]),
];
const bottles = [
  ['BOURBON','Kentucky',0x973b0d,0xf2ddac,0x972511,0],['RYE','Straight whiskey',0x6a280f,0x20201c,0xc79954,2],
  ['GIN','London dry',0x2d7d71,0xf1edd6,0x273c35,3],['RUM','Jamaica',0x813414,0xddb87e,0x45231a,4],
  ['VERMUT','Reus',0x291e1a,0x9d1c10,0xc99758,1],['MALTA','Single malt',0xc4691a,0xffedc4,0x764214,0],
  ['ABSINTHE','Verte',0x26512c,0x242920,0x8db986,1],['MEZCAL','Oaxaca',0x95a797,0xf3e3bb,0x542a1a,4],
  ['12','Barrel reserve',0x763309,0x561b1b,0xf4c96b,2],['BITTERS','Aromatic',0x3e2317,0xf7deab,0xe29b22,3],
  ['VODKA','Baltic',0x7094a1,0xdfebeb,0x264f87,1],['BRANDY','Solera',0x8c3917,0x1e2228,0xb98d47,4],
  ['PISCO','Perú',0xb7af8e,0xf2ede0,0x30332b,0],['RYE','100 proof',0xa94e12,0xeeca83,0x21241d,3],
  ['GIN','Mediterranean',0x12626c,0x1d3440,0xd78c22,2],['BOURBON','Small batch',0x622612,0x1e1713,0x962712,0],
];
const css = hex=>'#'+hex.toString(16).padStart(6,'0');

function paper() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d');
  g.textAlign = 'center';
  bottles.forEach(([name,detail,,paper],i)=>{
    g.save();
    g.translate(i%4*256,Math.floor(i/4)*256);
    g.fillStyle = css(paper);
    g.fillRect(0,0,256,256);
    g.strokeStyle = '#b98b49';
    g.lineWidth = 6;
    g.strokeRect(10,12,236,232);
    g.lineWidth = 2;
    g.strokeRect(17,19,222,218);
    const ink = paper>0xa00000 ? '#321e17' : '#f7e4ba';
    g.fillStyle = ink;
    g.font = 'bold 16px Georgia';
    g.fillText('Nº  '+(1826+i*7),128,48);
    g.font = 'bold 43px Georgia';
    g.fillText(name,128,112,202);
    g.font = 'italic 23px Georgia';
    g.fillText(detail,128,144,191);
    g.fillStyle = i%2 ? '#c29d4b' : '#9d2519';
    g.beginPath(); g.arc(128,184,24,0,Math.PI*2); g.fill();
    g.fillStyle = '#fff3ce';
    g.font = 'bold 23px Georgia';
    g.fillText('OF',128,192);
    g.fillStyle = ink;
    g.font = '13px serif';
    g.fillText('70 cl    ·    BARCELONA',128,227);
    g.restore();
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Wrap each label round its bottle in the current Kit frame. All labels share a single draw. */
export function cellar(k) {
  const vertices = [], uv = [], indices = [], p = new T.Vector3();
  let seed = 1931;
  const random = ()=>(seed = seed*16807%2147483647)/2147483647;
  function bottle(x,y,z,index,scale=1) {
    const [,,glass,,cap,type] = bottles[index];
    const h = scale*([.286,.33,.264,.296,.24][type]+random()*.036);
    const w = scale*([.083,.076,.099,.085,.098][type]+random()*.008);
    k.box(x,y,z,w,h,w,glass,shapes[type]);
    k.box(x,y+h*.94,z,w*.401,h*.126,w*.401,cap,chrome);
    k.box(x,y+h*.89,z,w*.426,.006*scale,w*.426,steel,chrome);
    k.box(x,y+h*.034,z,w*.979,.009*scale,w*.979,glass,chrome);
    const spin = (random()-.5)*.62, top = [.59,.55,.49,.56,.47][type], start = vertices.length/3;
    for (let j=0;j<=8;j++) {
      const a = spin+(j-4)*.342;
      for (const side of [0,1]) {
        const r = w*(side?.509:[.509,.494,.491,.452,.509][type]);
        p.set(x+r*Math.sin(a),y+h*(side?top:.099),z+r*Math.cos(a)).applyMatrix4(k.frame);
        vertices.push(p.x,p.y,p.z);
        uv.push((index%4+.01+.98*j/8)/4,1-(Math.floor(index/4)+.99-.98*side)/4);
      }
      if (j) {
        const b = start+2*j;
        indices.push(b-2,b,b+1,b-2,b+1,b-1);
      }
    }
  }
  function row(x,y,z,width,spirit=false) {
    const count = Math.floor(width/.116);
    for (let i=0;i<count;i++) {
      const n = Math.floor(random()*16);
      const choice = spirit ? [0,1,5,8,11,13,15][n%7] : n;
      bottle(x+width*((i+.5)/count-.5),y,z+random()*.038,choice,.93+random()*.122);
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const labels = new T.Mesh(geo,aloof(new T.MeshStandardMaterial({map:paper(),roughness:.56})));
    labels.name = 'Spirit labels';
    k.root.add(labels);
  }
  return {row,bottle,finish};
}
