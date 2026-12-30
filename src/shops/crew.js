// The cashier and a few other customers: people of the street, borrowed as long as she is inside.
import { H } from '../land.js';

const PACE = .75;
const facing = ([a, b], [x, z]) => Math.atan2(x - a, b - z);

export function crew({ room, stage, G, foot }) {
  const people = G.traffic.people, crowd = people.crowd;
  if (!crowd || people.lent) return;
  const { p, last, k, cam } = people, { parent, visible } = crowd, { floors } = room;
  people.p = [];
  people.lent = true;
  stage.scene.add(crowd);
  crowd.visible = true;
  const put = (id, x, z, yaw) => {
    if (people.free.length <= 8) return null;
    const [a, b] = floors.out(x, z), w = yaw + floors.fa;
    const q = people.make({ id, x: a, z: b, y: floors.fy - H(a, b), yaw: w, mode: 'stand', how: 'inside', home: [a, b, w] });
    if (!q) return null;
    q.has = [];
    q.L = q.R = q.s0.L = q.s0.R = null;
    return q;
  };
  const clerk = put(...room.clerk);
  const walkers = room.people.map(([id, way], i) => {
    const yaw = facing(way[0], way[1]), q = put(id, ...way[0], yaw);
    if (q) q.each = true;
    return q && { q, way, next: 1, rest: 2 + i * 1.7, x: way[0][0], z: way[0][1], yaw };
  }).filter(Boolean);

  const turn = (w, to, dt) => {
    const a = to - w.yaw;
    w.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 5));
  };
  /** Stand still for a while and look at the shelf at the side. */
  const pause = w => {
    w.rest = 3 + (w.q.seed % 1) * 5;
    w.shelf = w.yaw + (w.q.seed % 2 > 1 ? 1.45 : -1.45);
    w.mark = null;
  };
  /** Along the shelves from stop to stop. They wait for her rather than walk through her. */
  function stroll(w, dt) {
    const { q, way } = w, to = way[w.next], dx = to[0] - w.x, dz = to[1] - w.z, d = Math.hypot(dx, dz);
    q.v = 0;
    if (w.rest > 0) {
      w.rest -= dt;
      if (w.shelf !== undefined) turn(w, w.shelf, dt);
    } else if (d < .05) {
      w.next = (w.next + 1) % way.length;
      pause(w);
    } else {
      const [hx, hz] = room.local(foot.pos), ahead = (hx - w.x) * dx / d + (hz - w.z) * dz / d;
      turn(w, facing([w.x, w.z], to), dt);
      w.mark ??= d;
      if (Math.hypot(hx - w.x, hz - w.z) > 1.15 || ahead < -.2) {
        const step = Math.min(d, PACE * dt);
        w.x += dx / d * step;
        w.z += dz / d * step;
        q.v = PACE;
        if (w.mark - d > 2.6 && d > 2) pause(w);
      }
    }
    [q.x, q.z] = floors.out(w.x, w.z);
    q.y = floors.fy - H(q.x, q.z);
    q.yaw = w.yaw + floors.fa;
  }
  let t = 0;
  return {
    draw(camera, dt) {
      t += dt;
      people.cam = camera;
      for (const q of people.p) q.t += dt;
      for (const w of walkers) stroll(w, dt);
      if (clerk) { // hands on the counter; at the till they pass things along
        const s = foot.act?.name === 'till' ? Math.sin(t * 5) : 0;
        clerk.s0.at = [[-.2 - .07 * s, 1.04 + .05 * Math.max(0, s), -.36], [.2 - .07 * s, 1.04 + .05 * Math.max(0, -s), -.36]];
      }
      people.draw(dt, foot.pos, people.clock || 0);
    },
    leave() {
      for (const q of people.p) people.free.push(q.row);
      Object.assign(people, { p, last, k, cam, lent: false });
      parent.add(crowd);
      crowd.visible = visible;
    },
  };
}
