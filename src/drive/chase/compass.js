import { carTouch, wallTouch, postTouch } from '../touch.js';

const COUNT = 96, STEP = 2 * Math.PI / COUNT, REACH = 10;
const PAINT = ['', '#edb168', '#ff4836'];

function pressure(chase, c) {
  const { streets: S, room, drive, units } = chase, { x, z, hw } = c;
  const walls = Array.from(S.solid.near(x, z, REACH + hw), i => S.side(i));
  const posts = [...S.posts.near(x, z, REACH + hw)];
  const cars = Array.from(room.cars(x, z, REACH + hw, c), ([x, z, fx, fz, hl, hw]) => ({ x, z, fx, fz, hl, hw }));
  cars.push(...drive.obstacles.heap);
  if (drive.obstacles.mine) cars.push(drive.obstacles.mine);
  const cops = units.filter(u => !u.dead && u.far(c) < REACH + u.body.hl + hw);
  const arcs = new Uint8Array(COUNT), lane = { hl: REACH / 2, hw };
  for (let i = 0; i < COUNT; i++) {
    lane.fx = Math.sin(i * STEP); lane.fz = -Math.cos(i * STEP);
    lane.x = x + lane.fx * lane.hl; lane.z = z + lane.fz * lane.hl;
    if (cops.some(u => carTouch(lane, u.body))) arcs[i] = 2;
    else if (walls.some(w => wallTouch(lane, ...w)) || posts.some(p => postTouch(lane, ...p)) || cars.some(b => carTouch(lane, b))) arcs[i] = 1;
  }
  return arcs;
}

function chirp(m, angle, near) {
  if (!m) return;
  const c = m.c, at = c.currentTime, tone = c.createOscillator(), gain = c.createGain(), pan = c.createStereoPanner();
  pan.pan.value = Math.sin(angle);
  tone.frequency.setValueAtTime(810, at);
  tone.frequency.exponentialRampToValueAtTime(Math.cos(angle) < 0 ? 470 : 1320, at + .095);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(.035 + .04 * near, at + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, at + .15);
  tone.connect(gain).connect(pan).connect(m.ui); tone.start(at); tone.stop(at + .16);
  tone.onended = () => pan.disconnect();
  return tone;
}

export class Compass {
  constructor(parent) {
    const canvas = this.canvas = document.createElement('canvas');
    canvas.width = canvas.height = 440;
    canvas.style.cssText = 'position:absolute;pointer-events:none;width:min(34vmin,300px);height:auto;transform:translate(-50%,-50%);';
    parent.prepend(canvas); this.g = canvas.getContext('2d'); this.g.scale(2, 2); this.g.translate(110, 110);
    this.wait = this.tick = 0;
  }
  position(x, y, angle) {
    const s = this.canvas.style;
    s.left = `${x}%`; s.top = `${y}%`; s.transform = `translate(-50%,-50%) rotate(${angle}rad)`;
  }
  arc(start, end, width, colour) {
    const g = this.g;
    g.beginPath(); g.arc(0, 0, 91, start - Math.PI / 2, end - Math.PI / 2);
    g.lineWidth = width + 4; g.strokeStyle = '#100a08bf'; g.stroke();
    g.lineWidth = width; g.strokeStyle = colour; g.stroke();
  }
  block(dt, chase, c, yaw, x, y) {
    this.position(x, y, -yaw);
    if ((this.wait -= dt) > 0) return;
    this.wait = .1;
    const arcs = pressure(chase, c); this.g.clearRect(-110, -110, 220, 220);
    for (let i = 0, j; i < COUNT; i = j) {
      j = i + 1; while (j < COUNT && arcs[j] === arcs[i]) j++;
      if (arcs[i]) this.arc((i - .5) * STEP, (j - .5) * STEP, arcs[i] === 2 ? 10 : 5, PAINT[arcs[i]]);
    }
  }
  scan(dt, awareness, chase, c, yaw, x, y) {
    if ((this.tick -= dt) <= 0) this.canvas.hidden = true;
    if ((this.wait -= dt) > 0) return;
    let nearest, distance = Infinity;
    for (const u of chase.units) {
      if (u.dead || awareness.showCop(u)) continue;
      const d = u.far(c); if (d < distance) { distance = d; nearest = u; }
    }
    if (!nearest) { this.wait = .15; return; }
    const bearing = Math.atan2(nearest.x - c.x, c.z - nearest.z) - yaw;
    const angle = Math.round(bearing / (Math.PI / 4)) * Math.PI / 4, near = Math.max(0, 1 - distance / 160);
    this.wait = 1.65 - near * 1.25; this.tick = .26;
    this.tone = chirp(chase.sound.m, angle, near);
    this.canvas.hidden = false; this.position(x, y, angle);
    this.g.clearRect(-110, -110, 220, 220); this.arc(-.16, .16, 5 + near * 6, '#89e4ff');
  }
  stop() { this.tone?.stop(); this.canvas.remove(); }
}
