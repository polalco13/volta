// The plan of the flat for the small map, one for each floor.
import { FLAT, FRAME, GATE, LIFT, POOL, ROOF, STAIR, toWorld } from './place.js';

const { x: X, z: Z } = FLAT,
  rooms = [
    [['Living room', -1.2, 3.4], ['Dining room', -1.4, -3.4], ['Kitchen', 3.3, -6.6], ['Lift', 4.7, 7.6], ['Terrace', 0, -11], ['Pool', 0, -16.9]],
    [['Bedroom', -3.2, -2.2], ['Bathroom', 3.9, -6], ['Stairs', 4.3, 3.4]],
  ];

export const plan = up => ({
  zoom: 6,
  names: rooms[up].map(([text, a, b]) => {
    const [x, z] = toWorld(a, b);
    return { x, z, text, turn: FRAME.yaw };
  }),
  draw(g, x, z, k, cx, cy, w, h, night) {
    const ink = night ? '#bcbcaf' : '#6f6a62',
      box = (x0, z0, x1, z1, fill, line = true) => {
        g.beginPath();
        for (const p of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) g.lineTo(...toWorld(...p));
        g.closePath();
        if (fill) {
          g.fillStyle = fill;
          g.fill();
        }
        if (line) g.stroke();
      };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = night ? '#222931' : '#c9d6da';
    g.fillRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, cx - x * k, cy - z * k);
    g.lineWidth = 0.12;
    g.strokeStyle = ink;
    if (!up) {
      box(-ROOF.x, ROOF.z0, ROOF.x, -Z, night ? '#39403f' : '#e6dfcf');
      box(-POOL.x, POOL.z0, POOL.x, POOL.z1, night ? '#1f5e6b' : '#7fd0da');
    }
    box(-X, -Z, X, up ? STAIR.head : Z, night ? '#3d4449' : '#fff8ed');
    box(STAIR.x - STAIR.w / 2, STAIR.head, STAIR.x + STAIR.w / 2, STAIR.foot, night ? '#4b5258' : '#ece2d0');
    if (up) {
      box(1.56, -Z, X, -1.86);
      box(-0.8, -5.75, 1.4, -3.65, night ? '#565d62' : '#e3d6c2');
      return;
    }
    box(LIFT.x0, LIFT.z - LIFT.half, LIFT.x1, LIFT.z + LIFT.half, night ? '#8a6a3c' : '#dcb878');
    for (const [a, b, c, d] of [[-3.2, -4.6, 0.5, -3.3], [1.7, -5.8, 5, -4.7], [1.3, 1.9, 2.3, 4.9], [-2.95, 0.8, 0.45, 1.8], [5.25, -4.76, X, -0.36], [0.6, -Z, X, -7.4]]) box(a, b, c, d, night ? '#565d62' : '#e3d6c2');
    box(GATE.x - GATE.half, -Z - 0.15, GATE.x + GATE.half, -Z + 0.15, night ? '#39403f' : '#e6dfcf', false);
  },
});
