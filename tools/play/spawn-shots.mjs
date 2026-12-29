// Draws the small pictures of the places one can start from (src/play/spawn-places.js) in the game itself -> <data>/spawn/<id>.webp, 480 x 300
//   node tools/play/robot.mjs tools/play/spawn-shots.mjs [id ...]
import fs from 'node:fs'; import path from 'node:path'; import { DATA } from '../serve.mjs'; import { PLACES, ROOMS } from '../../src/play/spawn-places.js';
export default async ({ p, ev, wait, say, args, out }) => {
  const to = path.join(DATA, 'spawn'); fs.mkdirSync(to, { recursive: true }); await ev(() => { LDN.play.saved.taught = true; LDN.play.lesson.end(true); LDN.walk.begin(true); LDN.walk.learnt(); document.getElementById('ui').style.opacity = 0; }); await wait(2500);
  for (const [id, , , lat, lon, yaw, pitch = 4, up = 0] of PLACES) {
    if (ROOMS[id] || args.length && !args.includes(id)) continue; await ev(async ([lat, lon, yaw]) => { const { project } = await import('/src/city.js'), [x, z] = project(lat, lon); LDN.walk.mode() === 'still' && LDN.ride(); await LDN.walk.land(x, z, yaw * Math.PI / 180, null); await LDN.there(); }, [lat, lon, yaw]); await wait(2500);
    const at = await ev(async ([yaw, pitch, up]) => { const { unproject } = await import('/src/city.js'), q = LDN.bike.pos, S = LDN.streets, [la, lo] = unproject(q.x, q.z); LDN.shot(la, lo, 1.75 + up, yaw, pitch * Math.PI / 180, 62); LDN.bike.hero.show(false); return [la.toFixed(5), lo.toFixed(5), S.surface(q.x, q.z), S.where(q.x, q.z, 0, -1).street]; }, [yaw, pitch, up]); await wait(1400);
    const f = path.join(out, id + '.png'); await p.screenshot({ path: f }); const w = await ev(async b => { const c = new OffscreenCanvas(480, 300), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), 0, 0, 480, 300); const q = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: .8 })).arrayBuffer()); let s = ''; for (const v of q) s += String.fromCharCode(v); return btoa(s); }, fs.readFileSync(f).toString('base64')); fs.writeFileSync(path.join(to, id + '.webp'), Buffer.from(w, 'base64')); say(id, at, fs.statSync(path.join(to, id + '.webp')).size);
  }
};
