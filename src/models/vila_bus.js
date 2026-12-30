// The town bus of Vilafranca, L1 and L2: a white low bus with dark windows, as the company that runs them has them in other towns (photographs on Wikimedia Commons), a size shorter for narrow streets.
// ESTIMATED: that this town has the same white ones, and the length. INVENTED: the wine-red skirt, the green line and the lettering; no mark of any company is on it. Everything else comes from bus() in tmb_bus.js.
import { bus } from './tmb_bus.js';
export const meta = {
  id: 'vila_bus', name: 'Town bus',
  about: 'Two lines, L1 and L2, go round Vilafranca from the hospital by the bus station and back.',
  kind: 'vehicle', demo: { speed: 1, brake: 0 },
};
const WHITE = 0xf0f0ec, WINE = 0x6d1a30, LEAF = 0x6f8f3a, BLACK = 0x0c0d0f;
export const spec = {
  key: 'vila-bus', L: 10.4, axles: [-2.48, 1.86], doors: [[-4.62, -3.32], [-.98, .32]], lines: [['L1', 'Hospital - Estació'], ['L2', 'Hospital - Estació']], roof: 0xdcdcd6, podHex: 0xe4e4de, seams: [-3.6, 4.3], pods: [[-2.1, 2.4, .26], [1.4, 2.4, .28]],
  skin: (z, y, part, face) => part === 'post' ? (face === 'back' ? WHITE : BLACK) : part === 'low' && y < .47 ? WINE : WHITE,
  sides: [['left', -1.7, 1.1, .5, .96, [0, 0, 2048, 336]], ['back', -.86, .1, .56, .72, [0, 352, 1024, 160]], ['right', 2.7, 4.6, .6, .92, [0, 0, 2048, 336]]],
  art(c, k) {
    const T = (t, x, y, px, f, w, al = 'left', b = 700) => { c.font = `${b} ${px}px ${k.FONT}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(t, x, y, w); }, hex = h => '#' + h.toString(16).padStart(6, '0');
    c.fillStyle = hex(WHITE); c.fillRect(0, 0, 2048, 512); T('Autobús urbà', 430, 130, 190, hex(WINE), 1560); T('Vilafranca del Penedès', 436, 262, 92, '#4a4d50', 1500, 'left', 500); c.fillStyle = hex(LEAF); c.fillRect(436, 316, 1500, 14);
    c.fillStyle = hex(WINE); for (const [i, j] of [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2]]) { c.beginPath(); c.arc(130 + i * 78, 130 + j * 68, 37, 0, 7); c.fill(); } /* a bunch of grapes of our own */ c.strokeStyle = hex(LEAF); c.lineWidth = 16; c.beginPath(); c.moveTo(208, 96); c.quadraticCurveTo(214, 48, 262, 30); c.stroke();
    T('Autobús urbà', 40, 432, 120, hex(WINE), 940);
  },
};
export const build = (k, detail) => bus(k, detail, spec);
