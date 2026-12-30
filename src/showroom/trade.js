import { CarBody } from '../drive/body.js';
import { CarLook } from '../drive/look.js';
import { COLOURS } from '../drive/colours.js';
import { SITE, inHall, point } from './site.js';

/** The free aisle between the turntable and the door, and the way out. */
const READY = point(0, 16.4), OUT = Math.PI - SITE.yaw;

/** The player's own car becomes this one: it stands before the open door with its nose to the street, and one sits in it. Kept where the cover keeps its choice, so it is there next time. */
export async function hand(drive, o, car, colour) {
  const { foot, ui, prepare } = o, say = (a, b) => ui.toast(a, b, '', 3200);
  if (drive.summon.active || drive.on) return say('One car at a time', 'Another one is on its way to you.');
  if (!drive.tesla) return say('The car could not load', 'Check your connection and reload the game.');
  const body = new CarBody(car.spec); body.place(READY.x, READY.z, OUT); let look = drive.tesla.id === car.id ? drive.tesla : drive.summon.garage.get(car.id);
  try {
    if (!look?.own) {
      say(car.name, 'They are bringing it to the door…');
      if (!look) { look = new CarLook(o.scene, o.streets); look.root.removeFromParent(); await look.load(); look.choose(car, colour); }
      await look.equip(prepare); if (!look.own) throw new Error(`${car.name} did not load`);
    }
  } catch (e) { console.warn('Saló Motors', e); return say('The car is not ready', 'Check your connection and ask again.'); }
  if (!foot.active || foot.away || drive.on || !inHall(foot.pos.x, foot.pos.z, 8)) return; // walked away while it was being fetched
  const B = drive.obstacles, at = { x: body.x, z: body.z, fx: body.fx, fz: body.fz, hl: body.hl, hw: body.hw }, free = () => { const mine = B.mine; B.mine = null; const yes = B.free(at); B.mine = mine; return yes; }; // the car one came in may stand there: it makes way
  let room = free(); for (let i = 0; i < 20 && !room; i++) { if (i === 12) for (const p of drive.traffic.people.p) if (!p.ctl && Math.hypot(p.x - at.x, p.z - at.z) < 3.2) p.gone = 1; await new Promise(r => setTimeout(r, 300)); room = free(); } // people walk on; whoever stands and talks there is asked to leave
  if (!foot.active || foot.away || drive.on) return;
  if (!room) return say('The way out is blocked', 'Something stands before the door. Ask again in a moment.');
  if (look === drive.tesla) { if (drive.mine.damage?.dead) { body.player = true; drive.mine = drive.body = body; } drive.mine.damage?.mend(drive.mine); drive.mine.place(body.x, body.z, body.yaw); drive.wrecked = false; drive.out = true; look.park(drive.mine); }
  else { drive.summon.swap(body, look); o.scene.add(look.root); }
  look.paint(colour);
  try { localStorage.setItem('volta-car-model', car.id); localStorage.setItem('volta-car-colour', COLOURS[colour].name); } catch {}
  const door = point(-1.6, 16.4); foot.pos.set(door.x, 0, door.z); foot.tell(); drive.enter();
  say(car.name, 'The door is open. It is yours for as long as you like.');
}
