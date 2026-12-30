import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aloof } from '../land.js';

export const tray = [2.28,5.25];
const pi = Math.PI;
const v = (x,y,z)=>new T.Vector3(x,y,z);
const up = v(0,1,0);
const finish = (color,roughness,metalness=0)=>aloof(new T.MeshStandardMaterial({color,roughness,metalness}));

function skin(rows, width=2, arc=()=>pi) {
  const vertices = [], faces = [], n = 48;
  const curve = x=>Math.sign(x)*Math.abs(x)**(2/width);
  for (const [j,[y,rx,rz,z=0]] of rows.entries()) {
    for (let i=0;i<=n;i++) {
      const a = (2*i/n-1)*arc(j), m = j*(n+1)+i;
      vertices.push(rx*curve(Math.sin(a)),y,z+rz*curve(Math.cos(a)));
      if (i && j) faces.push(m-n-2,m-n-1,m,m-n-2,m,m-1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

class Parts {
  pieces = new Map();

  add(material,geometry) {
    if (!this.pieces.has(material)) this.pieces.set(material,[]);
    geometry.deleteAttribute('uv');
    this.pieces.get(material).push(geometry);
  }

  link(material,a,b,r,end=r) {
    const line = b.clone().sub(a), q = new T.Quaternion().setFromUnitVectors(up,line.clone().normalize());
    this.add(material,new T.CylinderGeometry(end,r,line.length(),16).applyQuaternion(q).translate(...a.clone().lerp(b,.5).toArray()));
  }

  pod(material,p,x,y=x,z=x) {
    this.add(material,new T.SphereGeometry(1,24,16).scale(x,y,z).translate(...p.toArray()));
  }

  build() {
    const group = new T.Group();
    for (const [material,parts] of this.pieces) {
      const mesh = new T.Mesh(mergeGeometries(parts),material);
      mesh.castShadow = !material.isMeshBasicMaterial;
      group.add(mesh);
    }
    return group;
  }
}

function helmet({graphite,glass,rim,metal}) {
  const h = new Parts();
  const profile = [
    [0,.001,.002,.068],[.006,.032,.054,.045],[.017,.049,.075,.031],
    [.038,.061,.093,.019],[.076,.074,.11,.008],[.115,.083,.118,-.001],
    [.148,.086,.117,-.006],[.171,.083,.11,-.009],[.192,.076,.098,-.011],
    [.211,.064,.08,-.013],[.226,.044,.058,-.014],[.235,.022,.031,-.013],[.238,0,0,-.013],
  ];
  h.add(graphite,skin(profile));
  const angles = [0,.79,1.08,1.19,1.23,1.29,1.4,1.62,1.81,1.9,1.92,1.94,1.95];
  h.add(glass,skin(profile.map(([y,w,d,z])=>[y,w+.0014,d+.0016,z+.001]),2,i=>angles[i]));
  const edge = profile.map(([y,w,d,z],i)=>v((w+.0016)*Math.sin(angles[i]),y,z+.001+(d+.0019)*Math.cos(angles[i])));
  const path = [...edge.slice(1).reverse().map(p=>v(-p.x,p.y,p.z)),...edge];
  h.add(rim,new T.TubeGeometry(new T.CatmullRomCurve3(path),100,.00148,8,false));
  for (const s of [-1,1]) {
    h.link(metal,v(s*.077,.105,-.033),v(s*.081,.105,-.033),.009);
    h.link(graphite,v(s*.081,.105,-.033),v(s*.082,.105,-.033),.0064);
  }
  const head = h.build();
  head.position.set(0,1.563,.009);
  return head;
}

function torso(p,{ceramic,graphite,joint}) {
  p.add(graphite,skin([[1.294,.126,.094],[1.421,.159,.112],[1.461,.172,.103],[1.493,.126,.078],[1.527,.065,.061],[1.552,.052,.054],[1.625,.05,.05]],2.4));
  p.add(ceramic,skin([[1.14,.136,.092],[1.157,.14,.094],[1.261,.143,.1],[1.31,.151,.118,.007],[1.343,.157,.129,.008],[1.367,.157,.128,.008],[1.442,.148,.115,.008],[1.458,.149,.112,.006],[1.46,.133,.105,.005]],3.25));
  p.add(graphite,skin([[.998,.082,.084],[1.05,.111,.084],[1.066,.127,.089],[1.108,.135,.091],[1.141,.135,.092]],3));
  for (let i=0;i<5;i++) p.link(joint,v(0,.962+i*.021,0),v(0,.98+i*.021,0),.089+i*.004);
  p.pod(graphite,v(0,.959,0),.114,.062,.081);
  const letters = [[0,0,4,0],[2,1.5,2,5],[6,0,10,0],[6,2.5,10,2.5],[6,5,10,5],[12,0,16,0],[12,0,12,2.5],[12,2.5,16,2.5],[16,2.5,16,5],[12,5,16,5],[18,0,18,5],[18,5,22,5],[24,0,28,0],[24,5,24,2.5],[24,2.5,28,2.5],[28,2.5,28,5]];
  const point = (x,y)=>v((x-14)*.005,1.409-y*.00237,.132-y*-.00044-.0029*((x-14)/14)**4);
  for (const [x,y,a,b] of letters) p.link(graphite,point(x,y),point(a,b),.00096);
}

function leg(p,s,{ceramic,graphite,joint,metal}) {
  const x = .113*s;
  p.pod(joint,v(x,.934,0),.072,.106,.088);
  for (let i=0;i<3;i++) p.link(metal,v(x,.89+i*.03,.062),v(x+s*.053,.89+i*.03,.062),.009);
  p.add(ceramic,skin([[.535,.039,.049,.01],[.57,.048,.068,.011],[.73,.064,.082],[.832,.074,.09],[.872,.068,.08]],2.42).translate(x,0,0));
  p.link(graphite,v(x,.425,.006),v(x,.609,.013),.044,.039);
  p.link(joint,v(x-.049,.516,0),v(x+.049,.516,0),.054);
  p.pod(ceramic,v(x,.509,.043),.038,.073,.039);
  p.add(ceramic,skin([[.104,.026,.032],[.158,.027,.039],[.368,.046,.057,-.007],[.456,.042,.044]],2.23).translate(x,0,.002));
  for (const i of [-1,1]) p.link(graphite,v(x+i*.028,.124,-.012),v(x+i*.041,.42,-.014),.008,.013);
  p.link(joint,v(x,.06,0),v(x,.139,0),.03);
  p.add(graphite,skin([[.007,.059,.13,.048],[.028,.061,.133,.049],[.052,.059,.122,.043],[.085,.052,.087,.015],[.111,.036,.044,0]],2.7).translate(x,0,0));
}

function hand(p,wrist,s,{ceramic,joint,metal}) {
  const local = (x,y,z)=>s>0?v(x,y,z).add(wrist):v(-y,-z,x).add(wrist);
  p.link(metal,local(0,0,0),local(0,0,.032),.029);
  p.link(joint,local(0,0,.013),local(0,0,.027),.031);
  p.pod(ceramic,local(0,0,.066),...s>0?[.045,.019,.053]:[.019,.053,.045]);
  for (let i=0;i<5;i++) {
    const thumb = i===4, x = thumb?-.038:(i-1.5)*.021;
    let at = local(x,0,thumb?.065:.104);
    for (let j=0;j<3;j++) {
      const tip = .103+(.024-.003*Math.abs(i-1))*(j+1);
      const end = thumb?local(-.057,.011*j,.087+j*.018):local(x,s>0?.003*j:.005*j*j,tip);
      p.pod(joint,at,.0095);
      p.link(j===1?metal:ceramic,at,end,.0081,.0068);
      at=end;
    }
  }
}

function arm(p,s,m) {
  const {ceramic,graphite,metal,joint} = m;
  const shoulder = v(s*.198,1.403,0), elbow = v(s*.242,1.119,.018);
  const wrist = s>0?v(.228,1.113,.296):v(-.247,.842,.067);
  p.link(graphite,v(s*.137,1.407,0),shoulder,.073);
  p.pod(ceramic,shoulder,.062,.072,.077);
  p.link(ceramic,shoulder,v(s*.215,1.31,.005),.063,.059);
  p.link(joint,shoulder,elbow,.048,.046);
  p.link(ceramic,v(s*.216,1.304,.005),v(s*.235,1.166,.016),.058,.047);
  p.link(joint,elbow.clone().add(v(-.051,0,0)),elbow.clone().add(v(.051,0,0)),.053);
  p.link(metal,elbow,elbow.clone().add(v(s*.054,0,0)),.024);
  p.link(graphite,elbow,wrist,.042,.028);
  p.link(ceramic,elbow.clone().lerp(wrist,.12),elbow.clone().lerp(wrist,.81),.056,.04);
  for (const y of [-.013,.013]) p.link(metal,elbow.clone().lerp(wrist,.66).add(v(s*.043,y,0)),wrist.clone().add(v(s*.026,y,.002)),.005);
  hand(p,wrist,s,m);
}

function coffee(p,{ceramic,graphite,brass}) {
  const x = .226, z = .376;
  p.link(brass,v(x,1.135,z),v(x,1.149,z),.232,.244);
  p.link(graphite,v(x,1.149,z),v(x,1.152,z),.23);
  for (const s of [-1,1]) {
    const u = x+s*.092;
    p.link(ceramic,v(u,1.152,z),v(u,1.165,z),.066,.081);
    p.link(ceramic,v(u,1.165,z),v(u,1.248,z),.032,.053);
    p.link(brass,v(u,1.246,z),v(u,1.25,z),.053);
    p.link(graphite,v(u,1.25,z),v(u,1.251,z),.049);
    p.add(ceramic,new T.TorusGeometry(.022,.005,8,24).translate(u+s*.044,1.212,z));
  }
}

export function butler(k) {
  const [x,z] = tray;
  k.block(x,z,.6,.54,1.8);
  k.shade(x,z,1.25,1.46);
  const materials = {
    ceramic:finish(0xf6f7fa,.26,.12),graphite:finish(0x171b22,.49,.21),joint:finish(0x070b0e,.41,.42),
    metal:finish(0x878d96,.23,.69),glass:finish(0x080c13,.085,.47),brass:finish(0xd29942,.27,.54),
    rim:aloof(new T.MeshBasicMaterial({color:0x91ebff})),
  };
  const p = new Parts(), head = helmet(materials);
  torso(p,materials);
  for (const side of [-1,1]) {
    leg(p,side,materials);
    arm(p,side,materials);
  }
  coffee(p,materials);
  const body = p.build();
  body.name = 'Optimus · Gen 2';
  body.position.set(x,0,z);
  body.rotation.y = -.95;
  body.add(head);
  k.root.add(body);
  return {head,rim:materials.rim};
}
