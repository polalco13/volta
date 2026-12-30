import * as T from 'three';
import { aloof } from '../land.js';
import { ebony, gold, chrome, glow } from './cellar.js';

function paint(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  let seed = 134;
  const random = ()=>(seed = seed*16807%2147483647)/2147483647;
  draw(g,random);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function grain(g,random,strength) {
  const {width:w,height:h} = g.canvas, pixels = g.getImageData(0,0,w,h);
  for (let i=0;i<pixels.data.length;i+=4) {
    const offset = (random()-.5)*strength;
    for (let j=0;j<3;j++) pixels.data[i+j]+=offset;
  }
  g.putImageData(pixels,0,0);
}

function planks(g,random) {
  g.fillStyle = '#391e16';
  g.fillRect(0,0,1024,1024);
  for (let i=0;i<32;i++) {
    let x = -random()*312;
    while (x<1024) {
      const len = 162+random()*230, y = i*32;
      g.fillStyle = `hsl(${19+random()*6} 51% ${29+random()*16}%)`;
      g.fillRect(x,y,len-1,31.2);
      for (let n=0;n<170;n++) {
        g.fillStyle = n%3?'#3b1a100f':'#ffc89012';
        g.fillRect(x+len*random()*.72,y+random()*31,random()*.28*len,random()*1.4);
      }
      g.fillStyle = '#f9c08739'; g.fillRect(x,y,len,1);
      x+=len;
    }
  }
  grain(g,random,11);
}

export function shell(k,x,z,width,depth,height) {
  for (const ceiling of [false,true]) {
    const map = ceiling ? paint(512,512,(g,r)=>{
      g.fillStyle = '#d7bc96'; g.fillRect(0,0,512,512); grain(g,r,81);
    }) : paint(1024,1024,planks);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(width/(ceiling?2.1:4.7),depth/(ceiling?2.1:4.7));
    const mat = new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:ceiling?.006:.003,roughness:ceiling?.93:.36});
    const mesh = new T.Mesh(new T.PlaneGeometry(width,depth),aloof(mat));
    mesh.position.set(x,ceiling?height:0,z);
    mesh.rotation.x = (ceiling?1:-1)*Math.PI/2;
    mesh.receiveShadow = !ceiling;
    k.root.add(mesh);
  }
}

export function tileWall(k,x,width) {
  k.box(x,1.32,-.05,width,2.7,.095,0x6a5845);
  for (let i=0;i<10;i++) {
    const n = Math.ceil(width/.37), w = width/n;
    for (let j=0;j<n;j++) k.box(x+(j-(n-1)/2)*w,1.01+i*.173,.003,w-.004,.169,.015,(i*17+j)%9?0x302b2a:0x382f2b);
  }
  for (let i=.05;i<width;i+=.1) k.box(x-width/2+i,.47,.02,.096,.94,.045,0x544536);
  for (const y of [.07,.95,2.58]) k.box(x,y,.045,width,.085,.071,ebony);
}

export function photoWall(k) {
  const map = new T.TextureLoader().load('./data/old-fashioned/prints.webp');
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = aloof(new T.MeshStandardMaterial({map,roughness:.5}));
  let first = 7;
  return width=>{
    gallery(k,width,first,material);
    first = (first+5)%16;
  };
}

function gallery(k,width,first,material) {
  const scale = width/2.5;
  const prints = [
    [.26,.22,.35,.27],[.7,.2,.26,.35],[1.49,.23,.23,.31],[1.92,.34,.48,.55],[2.34,.2,.28,.32],
    [.29,.64,.48,.36],[1.02,.8,.71,.62],[1.62,.79,.32,.26],[2.15,.84,.47,.27],[2.35,.55,.26,.21],
    [.29,1.16,.5,.56],[.74,1.31,.27,.25],[1.15,1.29,.35,.23],[1.62,1.19,.39,.39],[2.1,1.25,.39,.3],
  ];
  const points = [], uv = [], faces = [];
  for (const [i,[x,y,w,h]] of prints.entries()) {
    const u = x*scale, v = 2.56-y, tile = (first+i)%16;
    k.box(u,v,.034,w*scale+.019,h+.019,.047,0x33231a);
    k.box(u,v,.06,w*scale,h,.009,i%4?0xf0d7b4:0xac8553);
    for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      points.push(u+(a-.5)*(w*scale-.063),v+(b-.5)*(h-.063),.067);
      uv.push((tile%4+.01+.98*a)/4,1-(Math.floor(tile/4)+.99-.98*b)/4);
    }
    const n = i*4;
    faces.push(n,n+1,n+2,n,n+2,n+3);
    for (const side of [-1,1]) {
      k.box(u+side*w*scale/2,v,.061,.014,h+.018,.023,0xd7b682);
      k.box(u,v+side*h/2,.061,w*scale,.016,.024,0xf5dfbd);
    }
  }
  const pictures = new T.BufferGeometry();
  pictures.setAttribute('position',new T.Float32BufferAttribute(points,3));
  pictures.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  pictures.setIndex(faces);
  pictures.computeVertexNormals();
  const art = new T.Mesh(pictures,material);
  art.applyMatrix4(k.frame);
  k.root.add(art);
  sconce(k,1.14*scale,2.25);
}

export function sconce(k,x,y) {
  k.box(x,y+.13,.055,.16,.077,.16,gold,chrome,Math.PI/2,Math.PI/2);
  k.rod([x,y+.16,.07],[x,y+.15,.245],.028,gold);
  k.box(x,y+.123,.242,.085,.069,.085,gold,chrome);
  k.box(x,y,.242,.215,.215,.215,0xffdb9c,glow);
}

export function tufted() {
  const map = paint(512,512,(g,r)=>{
    g.fillStyle = '#8c0b10'; g.fillRect(0,0,512,512);
    for (let y=-128;y<700;y+=128) for (let x=y%256?0:-128;x<700;x+=256) {
      const cushion = g.createRadialGradient(x+8,y-51,3,x,y,145);
      cushion.addColorStop(0,'#ec4d42'); cushion.addColorStop(.27,'#c82b27'); cushion.addColorStop(1,'#560608');
      g.fillStyle = cushion; g.beginPath(); g.moveTo(x,y-129); g.lineTo(x+129,y); g.lineTo(x,y+129); g.lineTo(x-129,y); g.fill();
    }
    for (let y=0;y<=512;y+=128) for (let x=y%256?128:0;x<=512;x+=256) {
      const dot = g.createRadialGradient(x,y,0,x,y,57);
      dot.addColorStop(0,'#410609'); dot.addColorStop(.2,'#360505f5'); dot.addColorStop(1,'#65050600');
      g.fillStyle = dot; g.fillRect(x-57,y-57,114,114);
    }
    grain(g,r,13);
  });
  map.wrapS = T.RepeatWrapping; map.repeat.x = 2;
  return {geometry:new T.BoxGeometry(),material:new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.016,roughness:.4})};
}
