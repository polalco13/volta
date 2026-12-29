import * as T from 'three';
import { aloof } from '../land.js';

const pi = Math.PI, plaster = 0xe9e5db, rail = 0x343b3c, birch = 0xd7b283;

export function slab(k, polygon, y, color, tiles = false, openings = []) {
  const points = ring => ring.map(([x,z]) => new T.Vector2(x,-z));
  const shape = new T.Shape(points(polygon));
  for (const ring of openings) shape.holes.push(new T.Path(points(ring)));
  const geometry = new T.ShapeGeometry(shape).rotateX(-pi/2);
  const material = aloof(new T.MeshStandardMaterial({ color, side: T.DoubleSide }));
  if (tiles) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const g = canvas.getContext('2d');
    g.fillStyle = '#ecebea';
    g.fillRect(0,0,512,512);
    for (let i=0; i<27000; i++) {
      g.fillStyle = i%2 ? '#2b211b12' : '#ffffff66';
      g.fillRect(i*67%512, (i*37 + Math.floor(i/512)*23)%512, 1 + i%3, 1);
    }
    g.strokeStyle = '#877d714d';
    for (let i=0; i<4; i++) g.strokeRect((i%2)*256, Math.floor(i/2)*256, 256, 256);
    const map = material.map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(.32, .32);
    map.anisotropy = 4;
  }
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.position.y = y;
  mesh.applyMatrix4(k.frame);
  k.root.add(mesh);
}

function edge(k, a, b, build) {
  const dx = b[0]-a[0], dz = b[1]-a[1];
  k.at(a[0], a[1], Math.atan2(dz, dx), () => build(Math.hypot(dx,dz)));
}

function glass(k, length, h, metal) {
  const count = Math.ceil(length/2.5);
  k.box(length/2,h/2,0,length,h,.022,0x9ccfce,'glass');
  for (let i=0; i<=count; i++) k.box(i*length/count, h/2, 0, .058,h,.08,metal);
  for (const y of [.08, h-.08]) k.box(length/2,y,0,length,.14,.08,metal);
}

function windows(k, w, h, level) {
  const count = Math.ceil(w/4.5), bay = w/count;
  for (let i=0; i<count; i++) {
    const top = 5.2 - level*.8 + Math.sin(i*37)*1.6;
    const x = (i+.5)*bay;
    k.box(x,top/2-2,-4,bay,top+4,.3,[0xc99572,0xe3c8a9,0xc3b8a2,0xe9ddd0][(i+1)%4]);
    for (let y=top-1.6; y> -3; y-=2.55) for (const side of [-1,1]) {
      const a = x+side*bay*.24;
      k.box(a,y,-3.8,bay*.32,1.52,.1,0x5c7581);
      k.box(a,y,-3.7,.04,1.52,.06,plaster);
      k.box(a,y-.76,-3.63,bay*.36,.08,.24,plaster);
    }
  }
  glass(k,w,h,rail);
  k.box(w/2,.27,0,w,.54,.18,plaster);
  k.box(w/2,.56,0,w+.03,.045,.24,birch);
  k.box(w/2,h-.31,0,w,.62,.18,plaster);
}

function ceiling(k, plan, w, d, h) {
  if (plan.id==='studio') {
    slab(k,plan.outline,h,rail);
    for (const x of [1.61,4.5,7.39]) k.box(x,h-.16,3.95,.069,.069,7.9,rail);
    for (const z of [1.5,3.55,5.46]) k.box(4.5,h-.24,z,9,.087,.082,rail);
    return;
  }
  slab(k,plan.outline,h,plaster);
  const factor = plan.site === 'C' || plan.site === 'A';
  for (let z=2; z<d; z+=4) {
    const xs = [];
    plan.outline.forEach(([x0,z0],i) => {
      const [x1,z1] = plan.outline[(i+1)%plan.outline.length];
      if ((z0>z)!==(z1>z)) xs.push(x0+(x1-x0)*(z-z0)/(z1-z0));
    });
    xs.sort((a,b) => a-b);
    for (let i=0; i<xs.length; i+=2) {
      const l = xs[i+1]-xs[i];
      k.box(xs[i]+l/2,h-.14,z,l,.21,.23,factor?0xffffff:0xbdb6a9);
      for (let x=xs[i]+1.8; x<xs[i+1]-1.3; x+=4) {
        k.box(x,h-.41,z,2.4,.09,.13,rail);
        k.box(x,h-.46,z,2.32,.022,.11,0xfff9df,'light');
        for (const end of [-1,1]) k.box(x+end,.5*(2*h-.41),z,.016,.41,.016,rail);
        if (factor) k.box(x,h-.23,z+.88,2.6,.15,1.22,0xc12644,'drum');
      }
    }
  }
  if (plan.id === 'flex') for (let x=4; x<w; x+=4) {
    const start = 6.1-x*.155, span = 12.9-x*.04-start;
    k.box(x,h-.85,start+span/2,.1,.1,span,plaster);
    for (const side of [-1,1]) k.box(x,h-.47,start+span/2+side*span*.25,.09,.1,span*.52,plaster,'box',pi/2,side*.18);
    k.box(x,h-.035,start+span*.43,3.8,.05,1.6,0xcde6ef,'light');
  }
}

export function shell(k, plan, h) {
  const {id, level, outline} = plan, terrace = id === 'c2';
  const border = terrace ? [[0,0], ...outline.slice(3)] : outline;
  const w = Math.max(...border.map(p=>p[0])), d = Math.max(...border.map(p=>p[1]));
  k.floors?.flat(0,0,w,d,0,{top:h});
  slab(k,border,0,plan.site === 'C' ? 0xcac6bf : 0xb9b5aa,true);
  ceiling(k,plan,w,d,h);
  border.forEach((a,i) => {
    const b = border[(i+1)%border.length];
    if (id==='flex' && (i===4 || i===border.length-1)) return;
    k.floors?.wall(a,b,-1,h+1);
    edge(k,a,b,length => {
      const window = length>3.9 && id!=='studio' && id!=='flex' && (id==='garden' ? i===5 : plan.site==='C' || plan.site==='A' || a[0]===0 || a[1]===d);
      if (terrace && i===0) {
        k.box(9.65,.58,0,19.3,1.16,.22,plaster);
        k.at(19.3,0,0,()=>windows(k,length-19.3,h,level));
      } else if (terrace && i===border.length-1) {
        windows(k,length-19,h,level);
        k.box(length-9.5,.58,0,19,1.16,.22,plaster);
      } else if (window) windows(k,length,h,level??0);
      else {
        const color = id==='studio' ? 0x383435 : id==='coworking' && i===0 ? 0xb45230 : plaster;
        k.box(length/2,h/2,-.08,length+.11,h,.16,color);
        if (id==='flex' && i===0) for (let row=0; row<16; row++) for (let x=.41; x<length-.82; x+=.82) {
          k.box(x+(row%2)*.41,row*.32+.16,.018,.8,.309,.045,[0xb19c85,0xc5ac91,0xbea993][(row+Math.floor(x*7))%3]);
        }
      }
      k.box(length/2,.07,.07,length,.14,.09,rail);
    });
  });
  if (id==='garden') {
    for (const [x,z,u,v] of plan.fixed.glazing) {
      k.floors.wall([x,z],[u,v]);
      edge(k,[x,z],[u,v],l=>glass(k,l,h,rail));
    }
  }
  if (terrace) {
    for (let z=.11; z<19; z+=.22) k.box(9.65,.018,z,19.3,.025,.21,0xc19363);
    for (const [a,b] of [[[0,19],[8,19]], [[11,19],[19.3,19]], [[19.3,19],[19.3,0]]]) {
      k.floors.wall(a,b);
      edge(k,a,b,l=>glass(k,l,h,rail));
    }
    for (const x of [4,14]) for (const z of [3,15]) k.box(x,1.53,z,.075,3.06,.075,rail);
    for (let x=4; x<14; x+=2) k.box(x+1,3.06,9,1.99,.07,12,0xe8c88e);
  }
  return border;
}

/** An open doorway occupies the middle of edge 0 (top), 1 (right), 2 (bottom) or 3 (left). */
export function partition(k, rect, open, name, height = 2.85) {
  const [x,z,w,d] = rect;
  const points = [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
  points.forEach((a,i) => edge(k,a,points[(i+1)%4], length => {
    const gap = i===open ? Math.min(1.34,length-.15) : 0;
    const pane = (l,r) => {
      if (r-l < .03) return;
      k.floors.wall(k.point(l,0), k.point(r,0), 0,height);
      k.at(l,0,0,()=>glass(k,r-l,height,rail));
      k.box((l+r)/2,.29,0,r-l,.58,.11,birch);
      k.box((l+r)/2,1.36,0,r-l,.056,.055,0xe7d8c0);
    };
    if (gap) {
      pane(0,(length-gap)/2);
      pane((length+gap)/2,length);
      k.at(length/2,0,pi,()=>k.sign(name,0,height-.28,.095,Math.min(length-.1,1.55),.32));
    } else pane(0,length);
    k.box(length/2,height-.1,0,length,.21,.14,birch);
  }));
}

export function threshold(k, [x,z,yaw,target,label], accent) {
  k.at(x,z,yaw+pi,()=>{
    const stair = (target==='p0' && label.startsWith('P0')) || target==='p1';
    const width = target==='studio' ? 1.26 : 1.62;
    if (stair) {
      for (let i=0; i<14; i++) k.box(0,.085*(i+1),-.12-i*.24,1.48,.17*(i+1),.24,birch);
      for (const side of [-1,1]) for (let i=0;i<14;i++) k.box(side*.72,.55+.17*i,-.12-i*.24,.03,1.08,.03,rail);
      k.block(0,-1.62,1.47,3.24,2.6);
    } else {
      k.box(0,1.15,.095,width,2.3,.12,target==='lift' ? 0x888d89 : 0x375058);
      k.box(0,1.15,.163,.025,2.3,.02,rail);
      for (const side of [-1,1]) {
        k.box(side*width/2,1.18,.15,.085,2.36,.1,accent);
        if (target!=='lift') k.box(side*.11,1.06,.2,.04,.57,.076,plaster);
      }
      if (target==='lift') k.box(1,1.25,.17,.13,.34,.1,accent,'light');
    }
    k.sign(label,0,2.48,.19,width+.16,.34,'#fff',target==='street' ? '#15694e' : '#242f37');
  });
}
