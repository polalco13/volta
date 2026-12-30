import * as T from 'three';
import { Actor } from '../play/interview/actors.js';
import { face } from '../people/face.js';
import { aloof } from '../land.js';
import { Kit, dispose } from '../poblenou/kit.js';
import { chrome, crystal, gold, hoop, steel, turned } from './cellar.js';

const drinks = [
  ['Old Fashioned','Bourbon, bitters, orange twist',15,'rocks'],
  ['Porcini Old Fashioned','Porcini, rhubarb, truffle bonbon',15,'bonbon'],
  ['Berry Julep','Bourbon, mint, red berries',15,'julep'],
  ['Passion Jungle Bird','Dark rum, pineapple, lime',15,'coupe'],
  ['Pisco Mamacita','Pisco, pear, lemon, egg white',14,'sour'],
];

function cocktail(kind) {
  const k = new Kit(), red = 0x910e26, orange = 0xff8a0d;
  k.box(0,.002,0,.146,.004,.146,0x211c1b,'drum');
  k.box(0,.005,0,.128,.21,.128,gold,hoop);
  if (kind==='julep') {
    k.box(0,.069,0,.098,.127,.098,steel,chrome);
    for (const y of [.014,.121,.133]) k.box(0,y,0,.101,.27,.101,steel,hoop);
    for (let i=0;i<18;i++) {
      const x = .034*Math.sin(i*2.4), z = .034*Math.cos(i*2.4);
      k.box(x,.136+i*.001,z,.021,.022,.023,0xc0e1e9,'leaf',i,i);
      if (i<7) k.box(x*.68,.166,z*.68,.021,.023,.022,red,'pad');
      else k.box(x,.173,z,.026,.067,.009,i%2?0x478925:0x76952a,'leaf',i,.81);
    }
  } else if (kind==='coupe' || kind==='sour') {
    k.box(0,.01,0,.09,.007,.09,steel,chrome);
    k.box(0,.065,0,.007,.105,.007,steel,chrome);
    const goblet = turned([[0,0],[.17,.07],[.42,.42],[.5,.9],[.5,1],[0,1]]);
    k.box(0,.115,0,.139,.064,.139,kind==='sour'?0xffd294:0xef6410,goblet);
    k.box(0,.178,0,.141,.02,.141,0xffeee0,crystal);
    if (kind==='sour') k.box(0,.184,0,.135,.009,.135,0xfff3cf,'drum');
    k.box(0,.19,0,.14,.275,.14,steel,hoop);
    k.box(.053,.197,0,.024,.026,.024,red,'pad');
  } else {
    k.box(0,.013,0,.096,.014,.096,steel,chrome);
    k.box(0,.069,0,.106,.112,.106,0xffefd7,crystal);
    k.box(0,.122,0,.106,.26,.106,steel,hoop);
    k.box(0,.053,0,.09,.077,.09,0xb44304,'drum');
    k.box(0,.092,0,.065,.055,.065,0xe6e5cb,'glass',.38,.15);
    for (let i=0;i<24;i++) {
      const a = i*Math.PI/12;
      k.box(.049*Math.cos(a),.067,.049*Math.sin(a),.004,.094,.004,0xffdfae,crystal);
    }
    if (kind==='bonbon') k.box(0,.126,0,.033,.026,.031,0x4c2112,'pad',.35);
    else {
      for (let i=0;i<12;i++) k.box(.045*Math.sin(i*.22),.116+i*.002,.045*Math.cos(i*.22),.016,.025,.004,orange,'box',-i*.22);
      k.box(-.017,.122,.016,.028,.028,.028,red,'pad');
      k.rod([-.06,.127,.03],[.058,.123,-.01],.0025,gold);
    }
  }
  const glass = k.finish();
  glass.name = kind;
  return glass;
}

/** Paint the tie and braces onto the actor's own shirt so the cloth follows every pose. */
function uniform(actor,senior) {
  const map = actor.person.h.pic.body, canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d');
  g.scale(2,2);
  g.drawImage(map.image,0,0,512,512);
  if (senior) {
    g.fillStyle = '#090912c9';
    g.fillRect(184,423,146,84);
    for (const x of [0,355]) g.fillRect(x,0,157,223);
  }
  const neck = senior ? 256 : 207, belt = senior ? 395 : 362;
  g.shadowColor = '#16131b88'; g.shadowOffsetX = 3; g.shadowBlur = 5;
  for (const s of [-1,1]) {
    const x = 256+s*39;
    g.strokeStyle = senior ? '#38211c' : '#17181d'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(x,senior?52:0); g.lineTo(x+s*4,neck+45); g.lineTo(x,belt); g.stroke();
    g.strokeStyle = '#ad946b'; g.lineWidth = 1.65;
    g.strokeRect(x-4.9+s*3,neck+53,10,7);
    g.strokeRect(x-5,belt-11,10,8);
  }
  g.translate(256,neck);
  g.fillStyle = '#15141c';
  g.beginPath(); g.moveTo(-9,0); g.lineTo(9,0); g.lineTo(4,13); g.lineTo(10,belt-neck-15);
  g.lineTo(0,belt-neck-5); g.lineTo(-10,belt-neck-15); g.lineTo(-4,13); g.fill();
  g.fillStyle = '#c9ae76'; g.fillRect(-8,72,16,2);
  map.image = canvas;
  map.needsUpdate = true;
}

export class CocktailBar {
  constructor(visit) {
    this.visit = visit;
    this.room = visit.room;
    this.actors = [];
    this.gaze = new T.Vector3();
    this.hire(0,'bm6',-2.047,-4.93,180);
    this.hire(1,'bm7',-.611,-5.368,90);
  }

  async hire(side,id,x,z,yaw) {
    let actor;
    try {
      actor = await Actor.load(id,{face,seed:side?32:17,mood:'warm, friendly'});
      if (this.closed) return actor.dispose();
      actor.root.traverse(o=>{ if (o.isMesh) aloof(o.material); });
      uniform(actor,side);
      actor.person.paint(this.visit.G.renderer);
      actor.place(x,z,yaw,0,1.09);
      this.room.root.add(actor.root);
      actor.do('rest');
      actor.look = this.gaze;
      actor.settle(.8);
      this.actors[side] = actor;
    } catch (error) {
      actor?.dispose();
      if (!this.closed) console.error('Loading Old Fashioned staff',error);
    }
  }

  local() {
    const f = this.room.floors, p = this.visit.foot.pos, x = p.x-f.fx, z = p.z-f.fz;
    return [x*f.c+z*f.s,z*f.c-x*f.s];
  }

  near() {
    const [x,z] = this.local();
    return (x>=-3.54 && x<=.78 && z>=-4.08 && z<=-2.78) || (x>=.24 && x<=1.48 && z>=-6.49 && z<-4.08);
  }

  get serving() { return this.elapsed<1 || this.preview<3; }

  order() {
    const {foot,G} = this.visit, {ui} = G, [,z] = this.local();
    const side = z<-4.08 ? 1 : 0;
    const distance = s=>Math.hypot(s.x-foot.pos.x,s.z-foot.pos.z);
    const seat = this.room.seats.filter(s=>s.name==='red stool' && distance(s)<1.02).sort((a,b)=>distance(a)-distance(b))[0];
    const tab = ui.saved.oldFashioned ?? 0;
    this.actors[side]?.listen(2);
    foot.glide();
    this.menu = {
      chat:true, who:'Bartender', title:this.room.plan.name, text:'What can I make you?', small:`Your bar tab: €${tab}`,
      options:[...drinks.map(([name,detail,price,kind])=>({text:name,note:`${detail} · €${price}`,go:()=>{
        ui.saved.oldFashioned = tab+price;
        ui.save();
        this.serve(side,kind);
        ui.toast(name,`${detail} · €${price}`,`Your bar tab: €${tab+price}`,3500);
      }})),...(seat?[{text:'Take a stool',go:()=>this.visit.sit(seat)}]:[]),{text:'Not now',quit:true}],
    };
    foot.ask.show(this.menu);
  }

  serve(side,kind) {
    if (this.glass) dispose(this.glass);
    this.glass = cocktail(kind);
    this.room.root.add(this.glass);
    const [x,z] = this.local();
    this.side = side;
    this.target = side ? T.MathUtils.clamp(z,-6.11,-4.58) : T.MathUtils.clamp(x,-3.02,-.52);
    const right = side ? this.target>-5.368 : this.target<-2.047;
    this.actors[side]?.life.play({do:[[0,'nod'],[.32,'attentive'],[1.5,'upright']],arms:[[0,'rest'],[.35,'present',right?'R':'L'],[1.47,'rest']]});
    this.elapsed = 0;
    this.preview = matchMedia('(prefers-reduced-motion: reduce)').matches ? 3 : 0;
    this.slide(0);
  }

  slide(dt) {
    const t = this.elapsed = Math.min(1,this.elapsed+dt*.88), u = t*t*(3-2*t);
    const a = T.MathUtils.lerp(this.side?-5.368:-2.047,this.target,u);
    const h = 1.083+.012*(1-u)+.126*Math.sin(t*Math.PI);
    if (this.side) this.glass.position.set(-.186+.315*u,h,a);
    else this.glass.position.set(a,h,-4.508+.315*u);
    if (t===1) this.visit.G.sound.one('gear',.09,{rate:1.55});
  }

  showDrink(dt) {
    const {foot,G} = this.visit;
    if (foot.view || foot.act || foot.ask.open || G.I.looking || Math.abs(foot.v)>.15) {
      this.preview = 3;
      return;
    }
    this.preview += dt;
    const {x,z} = this.glass.position, [u,v] = this.room.floors.out(x,z);
    const dx = u-foot.pos.x, dz = v-foot.pos.z;
    const turn = Math.atan2(dx,-dz)-G.bike.camYaw;
    const weight = 1-Math.exp(-7*dt);
    G.bike.look += (Math.atan2(Math.sin(turn),Math.cos(turn))-G.bike.look)*weight;
    G.bike.camPitch += (-Math.atan2(.55,Math.hypot(dx,dz))-G.bike.camPitch)*weight;
  }

  draw(dt) {
    const f = this.visit.foot;
    this.gaze.set(f.pos.x,f.y+(f.sat?1.32:1.625),f.pos.z);
    for (const actor of this.actors) if (actor) {
      actor.far(this.gaze.distanceTo(actor.headAt()));
      actor.update(dt);
    }
    if (this.glass && this.elapsed<1) this.slide(dt);
    if (this.glass && this.preview<3) this.showDrink(dt);
  }

  dispose() {
    this.closed = true;
    const {ask} = this.visit.foot;
    if (this.menu && ask.now===this.menu) ask.close();
    for (const actor of this.actors) actor?.dispose();
  }
}
