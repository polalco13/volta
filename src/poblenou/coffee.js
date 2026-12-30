import * as T from 'three';
import { cafe, inGarage } from './plan.js';
import { aloof } from '../land.js';

const drinks = [['Espresso',200],['Cortado',220],['Flat white',300],['Latte',320],['Cappuccino',300],['Americano',250]];
const euros = cents => `€${(cents/100).toFixed(2)}`;
const [ox,oz] = cafe.frame;

function takeaway() {
  const cup = new T.Group();
  const part = (geometry,color,y) => {
    const mesh = new T.Mesh(geometry,aloof(new T.MeshStandardMaterial({color})));
    mesh.position.y = y;
    mesh.castShadow = true;
    cup.add(mesh);
    return mesh;
  };
  part(new T.CylinderGeometry(.051,.036,.127,32,1,true),0xd6ac78,.064);
  part(new T.CylinderGeometry(.047,.042,.041,32,1,true),0x935334,.067);
  part(new T.TorusGeometry(.051,.003,6,32).rotateX(Math.PI/2),0xfff0d7,.127);
  part(new T.CylinderGeometry(.05,.049,.004,32),0x6a371d,.122);
  const foam = part(new T.CircleGeometry(.039,32).rotateX(-Math.PI/2),0xffe6c6,.1245);
  return {cup,foam};
}

export class CoffeeBar {
  constructor(visit) {
    this.visit = visit;
  }

  near() {
    const {x,z} = this.visit.foot.pos;
    return z-oz>9.15 && z-oz<14.42 && ox-x>4.45 && ox-x<6.68;
  }

  order() {
    const {foot,G} = this.visit, {ui} = G;
    const tab = ui.saved.syra ?? {cups:0,cents:0};
    const serve = (name,cents) => {
      tab.cups++;
      tab.cents += cents;
      ui.saved.syra = tab;
      ui.save();
      foot.wind = 1;
      if (!this.drink) {
        this.drink = takeaway();
        this.visit.room.root.add(this.drink.cup);
      }
      this.drink.foam.visible = name!=='Espresso' && name!=='Americano';
      this.drink.cup.scale.y = name==='Espresso' ? .56 : name==='Cortado' ? .73 : 1;
      this.progress = 0;
      G.sound.one('gear',.1,{rate:1.4});
      ui.toast(`Syra Coffee · ${name}`,`${euros(cents)} added to your café tab · ${euros(tab.cents)} total`,'Stamina restored',3800);
    };
    foot.glide();
    this.menu = {
      chat:true, who:'Barista', title:'Syra Coffee', text:'What can I get you?',
      small:`Your café tab: ${euros(tab.cents)}. A coffee restores your stamina.`,
      options:[...drinks.map(([name,cents])=>({text:name,note:euros(cents),go:()=>serve(name,cents)})),{text:'Not now',quit:true}],
    };
    foot.ask.show(this.menu);
  }

  draw(dt) {
    if (!this.drink || this.progress===1) return;
    this.progress = Math.min(1,this.progress+dt*1.35);
    const t = 1-(1-this.progress)**3;
    const [x,z] = inGarage(12.32,4.14+.62*t);
    this.drink.cup.position.set(x,1.115+.09*Math.sin(Math.PI*t),z);
  }

  dispose() {
    const {ask} = this.visit.foot;
    if (this.menu && ask.now===this.menu) ask.close();
  }
}
