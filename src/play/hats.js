// Something for the head, won with dares: a golden helmet, and a barretina, the red cap of Catalan shepherds, porters and one squatting figure. The shops of Vilafranca (src/vila/shop-wear.js) add what they sell.
import { model } from '../art/library.js';
/** [id, name, where one gets it if not with a dare] */
export const HATS = [['', 'None'], ['helmet', 'Golden helmet'], ['barretina', 'Barretina']];
/** What sits on the head instead of a helmet: makes the thing where it stands on her, in metres from the soles. */
export const CAPS = { barretina() { const c = model('props', 'barretina'); c.position.set(0, 1.712, -.004); c.rotation.x = .1; return c; } };
export function wear(hero, id) {
  if (!hero?.helmet || !hero.skel) return; hero.won = id === 'helmet' ? 0xd1a02a : null; const caps = hero.caps ||= {}; if (CAPS[id] && !caps[id]) { const c = caps[id] = CAPS[id](); c.updateMatrix(); c.applyMatrix4(hero.skel.boneInverses[4]); hero.body.bones[4].add(c); }
  if (hero.cap) hero.cap.visible = false; hero.cap = caps[id]; hero.capOn = !!hero.cap; hero.dye(); if (hero.cap) hero.cap.visible = hero.on;
}
