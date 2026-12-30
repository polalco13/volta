// What is said at the counter and what the scales print. All invented: the shop is real, the person behind the counter is not, and nothing here is advice.
export const MINUTES = 5;
const pick = list => list[Math.floor(Math.random() * list.length)];
const TICKETS = [
  'YOU WEIGH: one person, one bicycle key, half a croissant.',
  'YOU WEIGH: the same as yesterday. Barcelona weighs more.',
  'YOU WEIGH: less than you think and more than a pigeon.',
  'PLEASE, ONE AT A TIME. (You are alone on it. The machine is old.)',
  'YOU WEIGH: enough to ring a doorbell. Lucky street: Aribau.',
];

/** One card after another. ask: src/play/ask.js; o: { night, fell, drops, give() }. */
export function counter(ask, o) {
  const who = 'The pharmacist', show = (title, text, options) => ask.show({ chat: true, who, title, text, options }), back = { text: 'One more thing …', go: () => counter(ask, o) }, bye = { text: 'Thank you, bye!', quit: true };
  const breath = () => {
    if (o.drops) return show('You still have some', 'He looks at your cheek. “One at a time. I can see it from here.”', [back, bye]);
    show('Honey and lemon drops', '“They cure nothing,” he says and fills a paper cone. “But whoever has a sweet in the mouth stops talking, and then there is air left for running.”', [{ text: 'Take the drops', note: 'free', go: o.give }, { text: 'No, thanks', quit: true }]);
  };
  const fall = () => o.fell
    ? show('Straight off the bike', 'He picks a piece of Carrer d’Aragó out of your sleeve. “I have plasters with dragons. They are for children, but so is falling off.” You choose the green dragon.', [back, bye])
    : show('Where?', 'He walks round the counter, looks at one elbow, then at the other. “There is nothing there. Come back when you have really fallen.” He sounds a little disappointed.', [back, bye]);
  const party = () => show('For last night', '“What I have is toothpaste.” He points through the window. “What you want is the bakery. Everybody comes in here first.”', [back, bye]);
  show(o.night ? 'Bona nit! We are on night duty' : 'Bon dia! Who is next?', o.night ? 'You are the only one who came to buy something. He puts down his crossword all the same.' : pick(['You are. The number on the screen has been 42 since Tuesday.', 'A lady with a trolley lets you go first. She is only here to talk.']), [
    { text: 'I run out of breath when I run', go: breath }, { text: 'I fell off my bike', go: fall }, { text: 'Something for the morning after?', go: party }, { text: 'Just looking', quit: true },
  ]);
}

export const weigh = ask => ask.show({ chat: true, who: 'The scales', title: 'Clack, rrrrr, ding', text: pick(TICKETS), options: [{ text: 'Keep the ticket', quit: true }] });
