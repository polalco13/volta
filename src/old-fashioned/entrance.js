import * as T from 'three';
import { aloof } from '../land.js';

export const bar = {
  id:'old-fashioned', name:'The Original Old Fashioned', x:-859.29, z:-1221.04, yaw:.878,
  address:'Carrer de Santa Teresa 1, Gràcia',
};

const black = 0x141819, brass = 0xd8ad6b;

export function doorway(k, outside) {
  k.box(0,1.31,0,3.22,2.7,.1,black);
  k.box(0,.264,.098,.983,.525,.087,black);
  if (outside) {
    const map = new T.TextureLoader().load('./data/old-fashioned/window.webp');
    map.colorSpace = T.SRGBColorSpace;
    const window = new T.Mesh(new T.PlaneGeometry(2.94,1.96),aloof(new T.MeshBasicMaterial({map})));
    window.position.set(0,1.5,.073);
    k.root.add(window);
  }
  for (const x of [-1,0,1]) {
    const h = x ? 1.48 : 1.96, y = 2.48-h/2;
    if (!outside) k.box(x,y,.066,.91,h,.025,0x25252a,'light');
    k.box(x,y,.127,.91,h,.018,0x91afbb,'glass');
    for (const dx of [-.16,.16]) k.box(x+dx,y,.15,.025,h,.056,black);
    for (let j=0;j<=(x?3:4);j++) k.box(x,2.48-.49*j,.15,.97,.038,.06,black);
    if (x) {
      k.box(x,.5,.08,.966,1,.046,black);
      for (const dx of [-.33,.33]) k.box(x+dx,.51,.108,.014,.63,.03,brass);
      for (const dy of [-.32,.32]) k.box(x,.51+dy,.108,.67,.015,.03,brass);
    }
  }
  for (const x of [-1.53,-.5,.5,1.53]) k.box(x,1.29,.135,.11,2.58,.15,black);
  k.box(0,2.58,.13,3.15,.16,.19,black);
  k.box(-.425,1.13,.25,.033,.41,.035,brass,'pad');
  for (const y of [.94,1.32]) k.box(-.425,y,.22,.053,.05,.1,brass);
  if (!outside) {
    k.sign('Santa Teresa  ·  1',0,2.58,.235,1.26,.14,'#ffe7bc','#151412');
    return;
  }
  k.box(0,2.97,.145,3.54,.66,.42,black);
  k.sign('THE ORIGINAL OLD FASHIONED',0,3.04,.365,3.25,.285,'#ffe5ac','#111516');
  k.sign('B O U R B O N   &   R Y E    ·    C O C K T A I L   H O U S E',0,2.81,.365,2.46,.133,'#dec088','#111516');
  k.at(-1.38,.96,Math.PI/2,()=>{
    k.box(-.41,2.51,0,1.08,.04,.05,black);
    k.box(.1,2.51,0,.62,.27,.12,black);
    for (const side of [0,Math.PI]) k.at(.1,0,side,()=>k.sign('BAR',0,2.51,.065,.57,.235,'#fffada','#201d1c'));
  });
  for (const s of [-1,1]) {
    const x = s*1.35;
    k.box(x,.43,.423,.43,.88,.4,black,'pad');
    for (let i=0;i<54;i++) {
      const a = i*2.4, r = .32*Math.sqrt(i/54), u = x+r*Math.sin(a), z = .44+r*Math.cos(a);
      const y = 1.06-r*r*1.6+.035*Math.sin(i*49);
      k.box(u,y-.065,z,.151,.166,.12,[0x4a7030,0x304922,0x587539][i%3],'leaf',a,a);
      if (i%3) {
        k.box(u,y+.034,z,.032,.035,.038,0xffac41,'leaf');
        for (let j=0;j<5;j++) {
          const angle = j*1.257+a;
          k.box(u+.024*Math.cos(angle),y+.025+.015*Math.sin(angle),z+.025*Math.sin(angle),.055,.043,.039,i%4?0xfeb2b0:0xfff0ce,'leaf',angle,a);
        }
      }
    }
  }
  k.box(1.53,2.05,.34,.15,.24,.14,0xffe6a1,'light');
  for (const y of [1.9,2.2]) k.box(1.53,y,.34,.23,.068,.21,black);
  k.sign('1',-1.54,1.8,.22,.11,.14,'#fff2d6','#161712');
}
