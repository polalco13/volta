import { Actor } from '../play/interview/actors.js';
import { face } from '../people/face.js';
import { aloof } from '../land.js';
import { panel } from './studio.js';

export async function makeActor(role,renderer) {
  const {face:id,x,z,y,yaw} = panel[role], standing = role==='berta';
  const actor = await Actor.load(id,{face,seed:standing?14:role==='bernat'?8:27,mood:role==='bernat'?'dry, quick':'warm, quick'});
  try {
    actor.root.traverse(o=>{ if (o.isMesh) aloof(o.material); });
    actor.person.paint(renderer);
    actor.place(x,z,yaw*180/Math.PI,standing?0:.46,standing?0:.555);
    actor.root.position.y = y;
    actor.do('rest');
    actor.settle(.8);
    return actor;
  } catch (error) {
    actor.dispose();
    throw error;
  }
}
