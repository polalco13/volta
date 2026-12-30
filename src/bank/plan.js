// Where Banc Barcelona stands and what is where in it. No three.js: the rules and their test read it too.
// Its front covers the blank ground floor of a real house on the west side of Plaça de Catalunya, 18 m wide, that has no shop in Volta. Local metres: x to the right as one walks in, -z into the house, y from the marble of the hall.

const x = -100.9, z = 30.25;
export const BANK = { name: 'Banc Barcelona', street: 'Plaça de Catalunya', x, z, yaw: -2.1465, width: 18, height: 5.9 };
const c = Math.cos(BANK.yaw), s = Math.sin(BANK.yaw);
export const toOwn = p => { const dx = p.x - x, dz = p.z - z; return [dx * c + dz * s, dz * c - dx * s]; };
export const toWorld = (a, b) => [x + a * c - b * s, z + a * s + b * c];
/** Where one stands before the door, and where one comes in. */
export const STEP = 2.1, HALL = -3.1;

export const COUNTER = { x: 5.55, z: -7.8 }, TELLERS = [-6.98, -4.12, 4.12, 6.98].map(a => [a, -8.75]);
/** Behind the rope only the staff may walk. */
export const ROPE = -8.9;
export const WALL = -12.45, STAIRS = { top: -13, foot: -19, steps: 24, half: 1.9, clear: 3.85 };
export const RESERVE = { y: -4.32, half: 4.85, back: -27.2, high: 4.25 };
export const CASH = [0, -23.1], GOLD = [3.6, -25.2];
/** The round of the guard: where he goes, which way he looks there (0 is towards the vault) and for how many seconds. */
export const ROUND = [[2.2, -1.5, Math.PI, 6], [-1.2, -5.2], [0, -7.9, 0, 3.5], [1.4, -5.2], [5.3, -6.1, .1, 5], [1.6, -4.2]];
/** Where on his round he stays for a chat while the vault is open. */
export const CHAT = 4;
