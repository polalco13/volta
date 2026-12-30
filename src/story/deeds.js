// What the story borrows from the rest of the town: a shift, a dance, a race, an act of the feast, words overheard, and a paper given to the fire. Each is a kind of step like those of index.js: begin once, step every picture (true when it is done), stop when it is let go before its end.
// They tell how it went by S.result: undefined while it runs, null if she walked away, else 0..1.
import * as THREE from 'three';
import { handling } from '../play/moves.js'; import { gait } from '../play/gait.js'; import { bird } from '../pigeon/bird.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Runs something that takes its time; what it says counts only while its step is still the one being played. */
const run = (S, work) => { const token = S.token, i = S.i, mine = () => token === S.token && i === S.i && S.now; S.result = undefined; Promise.resolve().then(() => work(mine)).then(r => { if (mine() && r !== undefined) S.result = r; }).catch(e => { console.error('story', e); if (mine()) S.result = null; }); };
/** good: what is needed of 1. */
const judge = (S, s, good = 0) => { if (S.result === undefined) return false; if (S.result === null) { S.fail(s.fail || 'You walked away'); return false; } if (S.result < good) { S.fail(s.poor || s.fail || 'That was not enough'); return false; } return true; };
/** Ends whatever she does with her hands; the game that waits for it sees that and gives up. */
const drop = S => { const F = S.F; if (F.act && F.act.name !== 'story') F.act = null; F.ask.close(); };

export const DEEDS = {
  /** A shift of a trade: src/vila/work.js names them. The mission pays, not the boss. */
  shift: {
    begin(S, s) { const R = S.G.vila[s.room]; run(S, async mine => { await R.need(); if (!mine()) return; if (!R.on) await R.enter(R.post); if (!mine()) return; const r = await R.shift(0); return r ? r.score : null; }); },
    step: (S, s) => judge(S, s, s.good), stop: drop,
  },
  dance: {
    begin(S, s) { const R = S.G.vila[s.room]; run(S, async mine => { await R.need(); if (!mine()) return; await R.enter(R.post); if (!mine()) return; return new Promise(ok => { R.told = ok; R.dance(); }); }); },
    step: (S, s) => judge(S, s, s.good), stop: drop,
  },
  /** Two people talk and do not know that she listens. They stand where the room has a place for it. */
  overhear: {
    begin(S, s) { S.talk.overhear(s).catch(e => { console.error('story', e); S.talk.stop(); }); }, step: (S, s, dt) => S.talk.step(dt), stop: S => S.talk.stop(),
  },
  /** One race against one rival, who drives the car that story.json gives them. */
  race: {
    begin(S, s) { const R = S.G.drive.races, A = S.book.actors[s.rival]; run(S, async mine => { const lost = S.beaten?.[S.now.id] || 0; await R.begin(s.race, null, { name: A.name, ...A.car, skill: A.car.skill * (1 - .06 * Math.min(4, lost)) }); /* a little slower each time she has lost: the story has to go on */ if (mine() && !R.on) return null; }); },
    step(S, s) { const R = S.G.drive.races; if (S.result === undefined && R.state === 'go' && R.done.length) S.result = 0; /* there is nothing left to drive for */ if (S.result === 0) { const n = S.now.id; S.beaten = { ...S.beaten, [n]: (S.beaten?.[n] || 0) + 1 }; } if (!judge(S, s, 1)) return false; R.close(); S.G.drive.chase.vanish(); /* whoever was after her for a scrape on the way */ return true; }, stop: S => { const R = S.G.drive.races; R.stop(); },
  },
  act: {
    begin(S, s) { run(S, () => new Promise(ok => S.G.vila.festa.go(s.act, r => ok(r ? 1 : null)))); }, step: (S, s) => judge(S, s), stop: S => S.G.vila.festa.halt(),
  },
  /** A bowl of fire: she steps up to it and gives it the paper. */
  burn: {
    /** The fire is its own sign. */
    plain: true,
    to: (S, s) => S.spot(s.to),
    begin(S, s) {
      const at = S.spot(s.to), B = S.bowl = { at, t: -1, y: S.G.streets.height(at.x, at.z), g: new THREE.Group() }; B.g.position.set(at.x, B.y, at.z);
      const iron = new THREE.MeshStandardMaterial({ color: 0x24211f, roughness: .7, metalness: .5, side: THREE.DoubleSide }), bowl = new THREE.Mesh(new THREE.LatheGeometry([[.06, .5], [.3, .56], [.42, .72], [.45, .74], [.42, .7]].map(p => new THREE.Vector2(...p)), 20), iron), legs = [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .72, 6), iron); m.position.set(Math.sin(a) * .27, .33, Math.cos(a) * .27); m.rotation.set(Math.cos(a) * -.28, 0, Math.sin(a) * .28); return m; });
      B.paper = new THREE.Mesh(new THREE.PlaneGeometry(.21, .297), new THREE.MeshStandardMaterial({ color: 0xefe6cf, roughness: .9, side: THREE.DoubleSide })); B.paper.visible = false; B.g.add(bowl, ...legs, B.paper); S.G.scene.add(B.g);
      const token = S.token; import('../vila/festa-act.js').then(m => m.company(S.G)).then(c => { if (token === S.token && S.bowl === B) { B.fire = c.fire; B.fire.start(); } }).catch(e => console.error('story fire', e));
    },
    /** Close enough, and with nothing else in her hands. */
    ready: S => !!S.bowl && S.bowl.t < 0 && S.F.active && !S.F.act && !bird.on && far(S.F.pos, S.bowl.at) < 2.3,
    give(S) {
      const { F, G, bowl: B } = S, { at } = B, dx = at.x - F.pos.x, dz = at.z - F.pos.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d; B.t = 0; F.glide(); F.v = 0; F.pos.x = at.x - fx * .95; F.pos.z = at.z - fz * .95; F.yaw = G.bike.camYaw = Math.atan2(fx, -fz); B.f = [fx, fz]; S.hud.hush(); S.hud.talking(true);
      F.start('story', Infinity, { pose: () => B.t < 1.5 ? handling(F.t, .1, [-.12, 1.12, -.46], [.12, 1.12, -.46]) : gait({ t: F.t, cycle: 0, v: 0, cut: F.cut }) }); F.act.private = true; F.act.hurry = () => {}; B.paper.visible = true;
      // from beyond the fire, low: her face over the flames
      F.shot = B.shot = { from: [at.x + fx * 1.9 - fz * .75, B.y + 1.15, at.z + fz * 1.9 + fx * .75], at: [at.x - fx * .5, B.y + 1.28, at.z - fz * .5], fov: 44 };
    },
    step(S, s, dt) {
      const B = S.bowl, f = B.fire, { x, z } = B.at, y = B.y + .7; if (f) { f.step(dt); const k = 1 + 1.6 * Math.max(0, 1 - Math.abs(B.t - 2.1) / 1.3) * (B.t > 0); if (Math.random() < dt * 48 * k) f.flame(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .3, 1.5 * k); if (Math.random() < dt * 5) f.puff(x, y + .5, z, 0, .9, 0, .16, .07, 2.6, .5); f.lamp(x, y + .35, z, 13 * k * (.85 + .3 * Math.random())); }
      if (B.t >= 0) {
        B.t += dt; const u = Math.min(1, Math.max(0, (B.t - .8) / .75)), P = B.paper, [fx, fz] = B.f, r = .5 * (1 - u); P.position.set(-fx * r, 1.14 + .22 * Math.sin(u * Math.PI) - .38 * u, -fz * r); P.rotation.set(-1.1 + u * 1.5, Math.atan2(fx, fz) + u * .9, u * .5); if (u === 1 && P.visible) { P.visible = false; f?.burst(x, y + .1, z, { n: 160, v: 2.6, smoke: 2, lamp: 34 }); S.G.sound.thud?.(.12); }
        B.shot.fov = 44 - Math.min(1, B.t / 4.6) * 8;
      }
      f?.send(); return B.t > 4.6;
    },
    stop(S) { const B = S.bowl, F = S.F; if (!B) return; S.bowl = null; if (B.t >= 0) S.hud.talking(false); B.fire?.stop(); B.g.removeFromParent(); B.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); if (F.shot === B.shot) F.shot = null; if (B.t >= 0 && F.act?.name === 'story') F.act = null; },
  },
};
