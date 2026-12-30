// Hangs the acts of the streets, and the dress of the streets, on the feast (festa.js). Fetched once the town stands; people, beasts, fire and cloths come only when they are wanted.
import { cercavila } from './festa-cercavila.js'; import { foc } from './festa-foc.js'; import { Deck } from './festa-deck.js';
export function hang(festa, G) { festa.use(cercavila(G)); festa.use(foc(G)); festa.deck(new Deck(G)); }
