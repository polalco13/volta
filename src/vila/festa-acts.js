// Hangs the acts of the streets on the feast (festa.js). Fetched once the town stands; people, beasts and fire come only when an act begins.
import { cercavila } from './festa-cercavila.js'; import { foc } from './festa-foc.js';
export function hang(festa, G) { festa.use(cercavila(G)); festa.use(foc(G)); }
