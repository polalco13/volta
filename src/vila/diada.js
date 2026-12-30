// The day of Sant Fèlix, 30 August, as an act of the Festa Major: Plaça de la Vila full of people, and she in the pinya of the green shirts. All of it is in diada-day.js and is fetched when she goes there for the first time.
import { LANE } from './diada-square.js';
export const diada = G => {
  let day = null, built = null; const [a, b] = LANE;
  return {
    id: 'diada', order: 2, name: 'The day of the towers', when: '30 August, Sant Fèlix, noon', text: 'The square is packed to the walls. Three rounds and a pilar with the green shirts: you choose what they try, and you help to hold it up.', metres: a, yaw: Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI, clock: 'noon',
    need: () => built ||= import('./diada-day.js').then(async m => { day = await new m.Day(G).build(); }).catch(e => { built = null; throw e; }),
    play: () => day.play(), stop: () => day?.stop(),
  };
};
