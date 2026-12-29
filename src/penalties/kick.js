import { Vector3, MathUtils } from 'three';

export const spot = 11, radius = .11, post = 3.72, bar = 2.5, depth = 1.94;
const gravity = 9.81, frame = radius + .06, dt = 1 / 240;

function anticipate(x, y, previous) {
  const guess = Math.random(), direction = Math.abs(x) < .7 ? 0 : Math.sign(x);
  const repeated = direction === previous;
  const side = guess < (repeated ? .68 : .44) ? direction : guess < .82 ? (Math.random() < .5 ? 1 : -1) : 0;
  return { side, high: MathUtils.clamp((y / bar + Math.random()) * .5, 0, 1), delay: side ? -.065 + Math.random() * .15 : .115 };
}

/** Aim is in metres on the goal plane. Half power compensates for gravity at the spot; extra pace lifts the shot. */
export function kick(x, y, power, previous) {
  const speed = 16 + 17 * power, time = spot / speed, lift = gravity / 2 * (spot / 24.5) ** 2;
  const position = new Vector3(0, radius, spot), velocity = new Vector3(x / time, (y - radius + lift + .38 * power ** 6) / time, -speed);
  const dive = anticipate(x, y, previous), kmh = Math.round(velocity.length() * 3.6);
  let t = -.13, result, net, grounded = false;
  function step(keeper, clock) {
    t += dt;
    if (!result && position.z < 1.15) keeper.pose(clock, dive, t);
    if (t <= 0) return;
    velocity.y -= gravity * dt;
    position.addScaledVector(velocity, dt);
    if (position.y < radius) {
      position.y = radius; velocity.y = Math.abs(velocity.y) * .46;
      if (!grounded) velocity.multiplyScalar(.87);
      grounded = velocity.y < .1;
    }
    const { x, y, z } = position;
    if (!result) {
      if (z < 1.15 && z > -.03 && keeper.touches(position, radius)) {
        velocity.set(x * 2.7 + dive.side * 3, 1.9 + y, speed * .42); result = 'Saved';
      } else if (Math.abs(z) <= frame && Math.abs(x) < post + frame && y < bar + frame && (Math.hypot(Math.abs(x) - post, z) <= frame || Math.hypot(y - bar, z) <= frame)) {
        const upright = Math.abs(Math.abs(x) - post) < Math.abs(y - bar);
        velocity.set(upright ? Math.sign(x) * 6 : velocity.x, upright ? 2 : -4, speed * .54);
        result = upright ? 'Post' : 'Crossbar';
      } else if (z < -frame) result = y > bar ? 'Over' : Math.abs(x) > post ? 'Wide' : 'Goal';
    }
    if (result === 'Goal') {
      if (z < -depth + radius || Math.abs(x) > post - radius || y > bar - radius) {
        if (!net) net = { at: position.clone(), t };
        position.clamp(new Vector3(radius - post, radius, -depth + radius), new Vector3(post - radius, bar - radius, 0));
        velocity.set(-Math.sign(x) * .58, -.6, 1.1);
      }
    }
  }
  return { position, velocity, dive, kmh, get result() { return result; }, get net() { return net; }, get t() { return t; },
    advance(seconds, keeper, clock) {
      while (t + dt <= seconds - .13) step(keeper, clock);
      keeper.pose(clock, dive, t);
    }
  };
}
