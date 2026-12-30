// The day of Sant Fèlix, 30 August, as an act of the Festa Major: Plaça de la Vila full of people, and she in the pinya of the green shirts. All of it is in diada-day.js and is fetched when she goes there for the first time.
/** The way in for her: from the corner of Plaça de Sant Joan to the green shirts. A lane that stays open. */
export const LANE = [[51.6, 39.35], [40.95, 26.12]];
export const diada = G => {
  let day = null, built = null; const [a, b] = LANE;
  return {
    id: 'diada', order: 2, name: 'The day of the towers', when: '30 August, Sant Fèlix, noon', text: 'The square is packed to the walls. Three rounds and a pilar with the green shirts: you choose what they try, and you help to hold it up.', metres: a, yaw: Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI, clock: 'noon',
    need: () => built ||= import('./diada-day.js').then(async m => { day = await new m.Day(G).build(); }).catch(e => { built = null; throw e; }),
    play: () => day.play(), stop: () => day?.stop(),
  };
};
