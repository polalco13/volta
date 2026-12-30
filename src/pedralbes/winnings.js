import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { aloof } from '../land.js';

const tabletop = .497;

function bullion() {
  const geometry = new RoundedBoxGeometry(1,1,1,2,.09);
  const p = geometry.attributes.position;
  for (let i=0;i<p.count;i++) {
    const scale = 1-.16*(p.getY(i)+.5);
    p.setXYZ(i,p.getX(i)*scale,p.getY(i),p.getZ(i)*scale);
  }
  geometry.computeVertexNormals();
  return {geometry,material:new T.MeshStandardMaterial({roughness:.22,metalness:.28})};
}

function bitcoin() {
  return {geometry:new T.CylinderGeometry(.5,.5,1,40),material:new T.MeshStandardMaterial({roughness:.25,metalness:.32})};
}

function artwork(k) {
  const positions = [], uv = [], indices = [];
  function print(tile,y,width,depth) {
    const start = positions.length/3;
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      const p = new T.Vector3((u-.5)*width,y,(.5-v)*depth).applyMatrix4(k.frame);
      positions.push(p.x,p.y,p.z);
      uv.push((tile%3+.004+.992*u)/3,(1-Math.floor(tile/3)+.004+.992*v)/2);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish() {
    const map = new T.TextureLoader().load('./data/pedralbes/winnings.webp');
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = aloof(new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.55}));
    const faces = new T.Mesh(geometry,material);
    faces.receiveShadow = true;
    k.root.add(faces);
  }
  return {print,finish};
}

function euros(k,print,i,count) {
  const fifty = i%3===0, w = fifty ? .145 : .154;
  for (let j=0;j<count;j++) {
    const y = tabletop+j*.034;
    k.box(0,y+.016,0,w,.032,.078,fifty?0xe8c999:0xc2d6af);
    for (const offset of [.007,.015,.022,.03]) k.box(0,y+offset,0,w+.0006,.001,.079,fifty?0xbb7849:0x79a783);
    k.box(.011,y+.017,0,.026,.034,.081,0xfff0ce);
    if (j===count-1) print(fifty?1:0,y+.0326,w,.078);
  }
}

function subscriptions(k,print,tile,count) {
  for (let j=0;j<count;j++) {
    const y = tabletop+j*.005;
    k.box(0,y+.002,0,.153,.0043,.096,tile===2?0xf9aa76:0x18437c,'pad');
    if (j===count-1) print(tile,y+.0047,.153,.096);
  }
}

export function winnings(k) {
  const {print,finish} = artwork(k);
  for (let i=0;i<5;i++) for (let j=0;j<7;j++) {
    const x = -.993+i*.173, z = 5.61+j*.111;
    const count = 2+Math.floor((5-j*.53)*Math.abs(Math.cos(i*2.42+j*1.41)));
    k.at(x,z,.11*Math.sin(i+14*j),()=>euros(k,print,i+j,count));
  }
  for (let i=0;i<5;i++) for (let j=0;j<6;j++) {
    const x = .321+i*.173, z = 5.61+j*.131;
    const count = 5+Math.floor((26-3.1*j)*Math.abs(Math.sin(i*1.25+j*1.63)));
    k.at(x,z,.17*Math.cos(i*5+j*3),()=>subscriptions(k,print,2+(i+j)%2,count));
  }
  for (let i=0;i<2;i++) for (let j=0;j<3;j++) {
    const count = 5-j-i;
    k.at(-.101+.215*i,5.62+.14*j,.055*Math.sin(i+j*3),()=>{
      for (let l=0;l<count;l++) k.box(0,tabletop+.025+.05*l,0,.201,.05,.123,0xffc241,bullion);
      print(4,tabletop+count*.05+.0007,.158,.096);
    });
  }
  for (let i=0;i<5;i++) for (let j=0;j<4;j++) {
    const count = 15-3*j-((i*3+j)%5);
    k.at(-.165+.084*i,6.04+.086*j,.46*Math.cos(i+j*7),()=>{
      for (let l=0;l<count;l++) k.box(0,tabletop+.005+.01*l,0,.073,.0095,.073,l%3?0xffbe38:0xf9a425,bitcoin);
      print(5,tabletop+count*.01+.0005,.073,.073);
    });
  }
  finish();
}
