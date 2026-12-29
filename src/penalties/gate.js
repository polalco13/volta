import { project } from '../city.js';
import { meta } from '../models/camp_nou.js';

const [x, z] = project(...meta.at);
function landing(p) {
  const dx = p.x - x, dz = p.z - z;
  if (Math.abs(dx) > 190 || Math.abs(dz) > 210) return '';
  const u = Math.abs(.93 * dx - .367 * dz), v = Math.abs(.367 * dx + .93 * dz);
  return (u / 169) ** 2.5 + (v / 195) ** 2.5 <= 1 ? 'Take penalties at Camp Nou' : '';
}

export function campNou(foot, renderer, keys, pause) {
  let input;
  function route(e) {
    if (!input) return;
    e.stopImmediatePropagation();
    if (e.code !== 'Tab' && !(e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(e.code))) e.preventDefault();
    input.key?.(e);
  }
  addEventListener('keydown', route, true); addEventListener('keyup', route, true);
  async function enter() {
    input = {};
    pause(true);
    try {
      const match = await import('./index.js');
      await match.play({ renderer, keys, sound: foot.sound, input });
    } catch (e) {
      console.error('Camp Nou', e);
      foot.ui.toast('Could not open Camp Nou', 'Try again from the gate.', '', 3500);
    } finally {
      input = null; pause(false);
    }
  }
  const available = () => !input && !foot.away && !foot.air && !foot.sat && !foot.shot && !foot.near() && landing(foot.pos);
  foot.more.push({ landing, hint: () => available() ? '<kbd class="tap">E</kbd> Take penalties at Camp Nou' : '', key(k) {
    if (k !== 'use' || !available()) return false;
    enter(); return true;
  } });
}
