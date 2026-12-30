import * as THREE from 'three';
import { pay, price as euro, purse } from '../play/purse.js';
import { handling, sit } from '../play/moves.js';
import { merge } from '../shapes.js';
import { can, sandwich } from './goods.js';

const offers = {
  beer: { title: 'Cold beer', call: 'Cervesa freda!', price: 2, text: 'A chilled can from the cooler.' },
  food: { title: 'Sandwich', call: 'Entrepans!', price: 5, text: 'A crusty roll with tomato, olive oil and cured ham.' },
  masseuse: { title: 'Shoulder massage', call: 'Massatge?', price: 12, text: 'Sit on the sand for a shoulder massage.' },
};
const EARSHOT = 28,
  PATIENCE = 7;
const smooth = THREE.MathUtils.smoothstep;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Vendors {
  constructor(foot) {
    this.foot = foot;
    this.goods = {};
    foot.more.push(this);
  }
  /** Where the rider stands, if this vendor should wait for them. Without an answer the vendor gives up after PATIENCE seconds. */
  customer(p) {
    const f = this.foot;
    return f.on && (this.sale?.seller === p || f.ask.now?.seller === p || (this.near === p && p.waits > this.t)) && f.pos;
  }
  update(vendors, t) {
    const f = this.foot;
    this.t = t;
    this.near = null;
    if (f.on && !f.away && !f.act && !f.air && !f.shot) {
      const reach = vendors.filter((p) => distance(p, f.pos) < 2.8).sort((a, b) => distance(a, f.pos) - distance(b, f.pos));
      this.near = reach.find((p) => p === f.ask.now?.seller) ?? reach[0] ?? null;
    }
    if (this.near && !(this.near.waits > t - 25)) this.near.waits = t + PATIENCE;
    if (f.ask.now?.seller && f.ask.now.seller !== this.near) f.ask.close();
    if (this.sale && this.sale.action !== f.act) this.clear();
    this.cry(vendors, t);
  }
  /** The nearest vendor in earshot calls out to the rider, on foot or in the saddle. The street decides who gets a word in (Street.speak). */
  cry(vendors, t) {
    const { street, ask, act, away, pos } = this.foot;
    if (away || act || ask.open || t < (this.next ?? 0)) return;
    this.next = t + 0.4;
    const near = vendors.filter((p) => p.d < EARSHOT * 1.6).sort((a, b) => a.d - b.d);
    if (!near.length) return;
    if (t > (this.fetched ?? 0) + 2) {
      this.fetched = t;
      street.voices.expect([...street.voices.wish, ...near.slice(0, 3).map((p) => [p.role, p])]);
    }
    const seller = near.find((p) => p.d < EARSHOT && !(p.quiet > t));
    if (!seller || !street.speak(seller.role, [seller])) return;
    this.next = t + 7 + 4 * Math.random();
    seller.quiet = t + 15 + 9 * Math.random();
    seller.hail = { from: t, till: t + street.voices.now.sec, x: pos.x, z: pos.z };
  }
  hint() {
    if (!this.near) return '';
    const offer = offers[this.near.role];
    return `<kbd class="tap">E</kbd> ${offer.title} · €${offer.price}`;
  }
  get purse() {
    return purse(this.foot.ui);
  }
  key(key) {
    if (key !== 'use' || !this.near) return false;
    const f = this.foot,
      seller = this.near,
      { title, price, call, text } = offers[seller.role];
    const euros = this.purse.euros;
    seller.quiet = this.t + 60;
    const options = [{ text: 'No, thanks' }];
    if (euros >= price) options.unshift({ text: `Buy for €${price}`, go: () => this.buy(seller) });
    f.ask.show({
      seller,
      chat: true,
      who: call,
      title,
      text: euros >= price ? text : 'Not enough cash. Your pocket money is topped up tomorrow.',
      rows: [
        ['Price', `€${price}`],
        ['Pocket money today', euro(euros)],
      ],
      options,
    });
    return true;
  }
  buy(seller) {
    const f = this.foot,
      { price, title } = offers[seller.role];
    if (!f.on || f.away || f.act || seller !== this.near || distance(seller, f.pos) > 2.8 || this.purse.euros < price) return;
    pay(f.ui, price);
    const massage = seller.role === 'masseuse',
      beer = seller.role === 'beer';
    const duration = massage ? 8 : 3.2;
    const sale = (this.sale = { seller });
    f.yaw = Math.atan2(seller.x - f.pos.x, f.pos.z - seller.z) + (massage ? Math.PI : 0);
    const c = Math.cos(f.yaw),
      s = Math.sin(f.yaw),
      { x, z } = f.pos;
    const focus = massage ? -0.24 : 0.22,
      height = massage ? 0.62 : 1.16;
    f.glide();
    sale.shot = f.shot = {
      from: [x + 2.45 * c + 1.12 * s, f.y + height + 0.67, z + 2.45 * s - 1.12 * c],
      at: [x + s * focus, f.y + height, z - c * focus],
      fov: 40,
    };
    if (!massage) {
      if (!this.goods[seller.role]) {
        const geometry = merge((beer ? can() : sandwich()).map((g) => (g.index ? g.toNonIndexed() : g)));
        this.goods[seller.role] = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: beer ? 0.36 : 0.85 }));
      }
      sale.item = this.goods[seller.role];
      f.bike.hero.root.add(sale.item);
    }
    f.start('beach', duration, {
      pose: (t) => {
        const k = smooth(t, 0, 0.8) * (1 - smooth(t, duration - 0.8, duration));
        if (massage) return sit(t, k, 0.055);
        const lift = smooth(t, 0.35, 1.3) * (1 - smooth(t, 1.9, 2.9));
        const pose = handling(t, 0, null, [0.22 - 0.16 * lift, 1.03 + 0.49 * lift, -0.39 + 0.15 * lift], k);
        sale.item.position.copy(pose.handR.p);
        sale.item.rotation.x = beer ? lift * 1.2 : -0.38 * lift;
        sale.item.visible = t > 0.2 && t < 2.95;
        return pose;
      },
      end: () => {
        f.wind = 1;
        this.clear();
      },
    });
    sale.action = f.act;
    f.ui.toast(title, `Paid €${price} · ${euro(this.purse.euros)} left today`, '', 2900);
  }
  serve(p) {
    if (this.sale?.seller !== p) return;
    const f = this.foot;
    if (p.role !== 'masseuse') {
      p.speed = 0;
      p.yaw = Math.atan2(f.pos.x - p.x, p.z - f.pos.z);
      return;
    }
    p.pose = 'knead';
    p.yaw = f.yaw;
    p.x = f.pos.x - 0.56 * Math.sin(f.yaw);
    p.z = f.pos.z + 0.56 * Math.cos(f.yaw);
    p.y = f.ground(p.x, p.z);
  }
  clear() {
    const sale = this.sale;
    if (this.foot.shot === sale.shot) {
      this.foot.glide();
      this.foot.shot = null;
    }
    sale.item?.removeFromParent();
    sale.seller.pose = null;
    this.sale = null;
  }
}
